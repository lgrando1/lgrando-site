#!/usr/bin/env python3
"""ETL estático do Dashboard Leo-Tracker (Neon PostgreSQL + Intervals.icu).

Lê exclusivamente variáveis de ambiente:
  - NEON_DATABASE_URL
  - INTERVALS_ATHLETE_ID
  - INTERVALS_API_KEY

Gera snapshot semanal validado em src/data/leo-tracker.json com escrita atômica.
"""

from __future__ import annotations

import json
import math
import os
import statistics
import sys
import tempfile
import time
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any, Callable, Iterable, Sequence, TypeVar
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from zoneinfo import ZoneInfo

SCHEMA_VERSION = 1
TIMEZONE_NAME = "America/Sao_Paulo"
TZ = ZoneInfo(TIMEZONE_NAME)

NEON_START_DATE = "2025-12-30"
CYCLING_START_DATE = "2026-05-01"

ALLOWED_RIDE_TYPES = frozenset(
    {"Ride", "VirtualRide", "GravelRide", "MountainBikeRide"}
)

OUTPUT_PATH = (
    Path(__file__).resolve().parent.parent / "src" / "data" / "leo-tracker.json"
)

RETRY_DELAYS_SECONDS = (2, 5, 10)
NEON_CONNECT_TIMEOUT = 30
INTERVALS_HTTP_TIMEOUT = 25

T = TypeVar("T")


def parse_iso_date(value: Any) -> date | None:
    """Converte date, datetime ou string ISO-8601 em datetime.date."""
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        raw = value.strip()
        if len(raw) < 10:
            return None
        try:
            return date.fromisoformat(raw[:10])
        except ValueError:
            return None
    return None


def week_start_of(d: date) -> date:
    """Retorna o domingo inicial da semana [dom..sáb], compatível com W-SUN left/left."""
    days_since_sunday = (d.weekday() + 1) % 7
    return d - timedelta(days=days_since_sunday)


def safe_float(value: Any) -> float | None:
    """Converte números válidos para float finito, rejeitando NaN/Infinity/bool."""
    if value is None or isinstance(value, bool):
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num):
        return None
    return num


def classify_readiness(tsb: float | None) -> str:
    """Classifica prontidão conforme faixas padrão do modelo impulso-resposta."""
    if tsb is None:
        return "no_data"
    if tsb < -20.0:
        return "high_fatigue"
    if tsb < -10.0:
        return "productive_overload"
    if tsb <= 5.0:
        return "ideal"
    if tsb <= 10.0:
        return "fresh"
    return "detraining_or_rest"


def _row_get(row: Any, key: str, index: int, alt_key: str | None = None) -> Any:
    if isinstance(row, dict):
        if key in row:
            return row[key]
        if alt_key and alt_key in row:
            return row[alt_key]
        return None
    if isinstance(row, (tuple, list)) and index < len(row):
        return row[index]
    return None


def build_snapshot(
    weights: Iterable[Any],
    measurements: Iterable[Any],
    nutrition: Iterable[Any],
    activities: Iterable[Any],
    wellness: Iterable[Any] | None = None,
    today_brt: date | None = None,
    generated_at: str | None = None,
) -> dict[str, Any]:
    """Função pura de agregação semanal (testável offline sem I/O)."""
    if today_brt is None:
        today_brt = datetime.now(TZ).date()
    if generated_at is None:
        generated_at = datetime.now(TZ).replace(microsecond=0).isoformat()

    neon_start = date.fromisoformat(NEON_START_DATE)
    cycling_start = date.fromisoformat(CYCLING_START_DATE)

    # 1. Peso diário deduplicado (mantém último registro válido do dia)
    weight_by_day: dict[date, float] = {}
    for row in weights:
        d = parse_iso_date(_row_get(row, "data", 0))
        val = safe_float(_row_get(row, "peso_kg", 1))
        if d is None or val is None or val <= 0:
            continue
        if neon_start <= d <= today_brt:
            weight_by_day[d] = val

    if not weight_by_day:
        raise ValueError("Nenhum registro válido de peso encontrado no período.")

    # 2. Cintura diária deduplicada (mantém último registro válido > 0 do dia)
    waist_by_day: dict[date, float] = {}
    for row in measurements:
        d = parse_iso_date(_row_get(row, "data", 0, alt_key="log_date"))
        val = safe_float(_row_get(row, "waist_cm", 1))
        if d is None or val is None or val <= 0:
            continue
        if neon_start <= d <= today_brt:
            waist_by_day[d] = val

    # 3. Nutrição agregada por dia (soma múltiplas refeições no mesmo dia)
    nutrition_by_day: dict[date, dict[str, float]] = {}
    for row in nutrition:
        d = parse_iso_date(_row_get(row, "data", 0))
        if d is None or not (neon_start <= d <= today_brt):
            continue
        kcal = max(0.0, safe_float(_row_get(row, "kcal", 1)) or 0.0)
        prot = max(0.0, safe_float(_row_get(row, "proteina", 2)) or 0.0)
        carbs = max(0.0, safe_float(_row_get(row, "carbo", 3)) or 0.0)
        fat = max(0.0, safe_float(_row_get(row, "gordura", 4)) or 0.0)
        if kcal == 0.0 and (prot + carbs + fat) == 0.0:
            continue
        slot = nutrition_by_day.setdefault(
            d, {"kcal": 0.0, "prot": 0.0, "carbs": 0.0, "fat": 0.0}
        )
        slot["kcal"] += kcal
        slot["prot"] += prot
        slot["carbs"] += carbs
        slot["fat"] += fat

    # 4. Atividades de ciclismo (Intervals.icu, desde 2026-05-01 fixo, ordenadas asc)
    parsed_rides: list[dict[str, Any]] = []
    for item in activities:
        if not isinstance(item, dict):
            continue
        if item.get("deleted"):
            continue
        ride_type = item.get("type")
        if ride_type not in ALLOWED_RIDE_TYPES:
            continue
        start_local_raw = item.get("start_date_local")
        d = parse_iso_date(start_local_raw)
        if d is None or not (cycling_start <= d <= today_brt):
            continue

        tss = safe_float(item.get("icu_training_load"))
        distance_m = safe_float(item.get("distance"))
        moving_s = safe_float(item.get("moving_time"))
        ctl = safe_float(item.get("icu_ctl"))
        atl = safe_float(item.get("icu_atl"))
        cadence = safe_float(item.get("average_cadence"))

        # Ignora stubs privados sem métricas numéricas úteis
        if tss is None and distance_m is None and moving_s is None:
            continue

        parsed_rides.append(
            {
                "sort_key": str(start_local_raw),
                "date": d,
                "tss": max(0.0, tss or 0.0),
                "distance_km": max(0.0, (distance_m or 0.0) / 1000.0),
                "duration_h": max(0.0, (moving_s or 0.0) / 3600.0),
                "ctl": ctl,
                "atl": atl,
                "cadence": cadence if (cadence is not None and cadence > 0.0) else None,
            }
        )

    parsed_rides.sort(key=lambda r: r["sort_key"])

    first_ride_date: date | None = parsed_rides[0]["date"] if parsed_rides else None
    first_ride_week_start: date | None = (
        week_start_of(first_ride_date) if first_ride_date is not None else None
    )

    # 5. Wellness diário (CTL/ATL reais inclusive em dias de descanso)
    wellness_by_day: dict[date, tuple[float, float]] = {}
    for item in wellness or ():
        if not isinstance(item, dict):
            continue
        d = parse_iso_date(item.get("id") or item.get("date"))
        if d is None or not (cycling_start <= d <= today_brt):
            continue
        w_ctl = safe_float(item.get("ctl"))
        w_atl = safe_float(item.get("atl"))
        if w_ctl is not None and w_atl is not None:
            wellness_by_day[d] = (w_ctl, w_atl)

    # 6. Grade semanal calendário contínua (7 em 7 dias, sem perder semanas)
    all_valid_dates: list[date] = (
        list(weight_by_day.keys())
        + list(waist_by_day.keys())
        + list(nutrition_by_day.keys())
        + [r["date"] for r in parsed_rides]
    )
    first_week_start = week_start_of(min(all_valid_dates))
    last_week_start = week_start_of(max(all_valid_dates))

    week_starts: list[date] = []
    cursor = first_week_start
    while cursor <= last_week_start:
        week_starts.append(cursor)
        cursor += timedelta(days=7)

    week_label_by_start = {
        ws: f"S{idx + 1}" for idx, ws in enumerate(week_starts)
    }

    # Agrupamentos por semana
    weights_by_week: dict[date, list[float]] = {ws: [] for ws in week_starts}
    for d in sorted(weight_by_day):
        ws = week_start_of(d)
        if ws in weights_by_week:
            weights_by_week[ws].append(weight_by_day[d])

    waists_by_week: dict[date, list[float]] = {ws: [] for ws in week_starts}
    for d in sorted(waist_by_day):
        ws = week_start_of(d)
        if ws in waists_by_week:
            waists_by_week[ws].append(waist_by_day[d])

    nutrition_by_week: dict[date, list[dict[str, float]]] = {
        ws: [] for ws in week_starts
    }
    for d in sorted(nutrition_by_day):
        ws = week_start_of(d)
        if ws in nutrition_by_week:
            nutrition_by_week[ws].append(nutrition_by_day[d])

    rides_by_week: dict[date, list[dict[str, Any]]] = {
        ws: [] for ws in week_starts
    }
    daily_tss: dict[date, float] = {}
    daily_activity_load: dict[date, tuple[float, float]] = {}
    for ride in parsed_rides:
        ws = week_start_of(ride["date"])
        if ws in rides_by_week:
            rides_by_week[ws].append(ride)
        daily_tss[ride["date"]] = daily_tss.get(ride["date"], 0.0) + ride["tss"]
        if ride["ctl"] is not None and ride["atl"] is not None:
            daily_activity_load[ride["date"]] = (ride["ctl"], ride["atl"])

    # 7. Série diária de CTL/ATL (usa /wellness; fallback com decaimento exponencial 42d/7d)
    daily_ctl_atl: dict[date, tuple[float, float]] = {}
    if first_ride_date is not None:
        end_load_date = min(last_week_start + timedelta(days=6), today_brt)
        prev_ctl: float | None = None
        prev_atl: float | None = None
        day_cursor = first_ride_date
        while day_cursor <= end_load_date:
            if day_cursor in wellness_by_day:
                cur_ctl, cur_atl = wellness_by_day[day_cursor]
            elif day_cursor in daily_activity_load:
                cur_ctl, cur_atl = daily_activity_load[day_cursor]
            elif prev_ctl is not None and prev_atl is not None:
                tss_day = daily_tss.get(day_cursor, 0.0)
                cur_ctl = prev_ctl + (tss_day - prev_ctl) / 42.0
                cur_atl = prev_atl + (tss_day - prev_atl) / 7.0
            else:
                tss_day = daily_tss.get(day_cursor, 0.0)
                cur_ctl = tss_day / 42.0
                cur_atl = tss_day / 7.0

            daily_ctl_atl[day_cursor] = (cur_ctl, cur_atl)
            prev_ctl, prev_atl = cur_ctl, cur_atl
            day_cursor += timedelta(days=1)

    # 8. Cintura semanal com interpolação estritamente interna proporcional ao tempo
    weekly_waist: list[float | None] = []
    weekly_waist_measured: list[bool] = []
    measured_indices: list[int] = []
    for idx, ws in enumerate(week_starts):
        vals = waists_by_week[ws]
        if vals:
            weekly_waist.append(round(statistics.mean(vals), 1))
            weekly_waist_measured.append(True)
            measured_indices.append(idx)
        else:
            weekly_waist.append(None)
            weekly_waist_measured.append(False)

    for pos in range(len(measured_indices) - 1):
        i_start = measured_indices[pos]
        i_end = measured_indices[pos + 1]
        if i_end - i_start <= 1:
            continue
        v_start = weekly_waist[i_start]
        v_end = weekly_waist[i_end]
        assert v_start is not None and v_end is not None
        span_days = (week_starts[i_end] - week_starts[i_start]).days
        for j in range(i_start + 1, i_end):
            ratio = (week_starts[j] - week_starts[i_start]).days / span_days
            weekly_waist[j] = round(v_start + (v_end - v_start) * ratio, 1)

    # 9. Montagem das semanas
    weeks_payload: list[dict[str, Any]] = []
    prev_weight_kg: float | None = None
    cycling_weeks_count = 0

    for idx, ws in enumerate(week_starts):
        we = ws + timedelta(days=6)
        week_num = idx + 1
        week_label = f"S{week_num}"
        is_last = idx == len(week_starts) - 1
        is_partial = is_last and (ws <= today_brt <= we)
        days_elapsed = (
            max(1, min(7, (today_brt - ws).days + 1)) if is_partial else 7
        )

        # Antropometria
        w_vals = weights_by_week[ws]
        if w_vals:
            weight_kg: float | None = round(statistics.mean(w_vals), 2)
            weight_samples = len(w_vals)
            weight_std_kg: float | None = (
                round(statistics.stdev(w_vals), 2) if weight_samples >= 2 else None
            )
            weight_delta_kg: float | None = (
                round(weight_kg - prev_weight_kg, 2)
                if prev_weight_kg is not None
                else None
            )
        else:
            weight_kg = None
            weight_samples = 0
            weight_std_kg = None
            weight_delta_kg = None
        prev_weight_kg = weight_kg

        # Nutrição (divisor = days_logged)
        n_days = nutrition_by_week[ws]
        days_logged = len(n_days)
        if days_logged > 0:
            kcal_day: int | None = round(
                sum(d["kcal"] for d in n_days) / days_logged
            )
            protein_g_day: float | None = round(
                sum(d["prot"] for d in n_days) / days_logged, 1
            )
            carbs_g_day: float | None = round(
                sum(d["carbs"] for d in n_days) / days_logged, 1
            )
            fat_g_day: float | None = round(
                sum(d["fat"] for d in n_days) / days_logged, 1
            )
            protein_g_per_kg: float | None = (
                round(protein_g_day / weight_kg, 2)
                if (weight_kg is not None and weight_kg > 0)
                else None
            )
        else:
            kcal_day = None
            protein_g_day = None
            carbs_g_day = None
            fat_g_day = None
            protein_g_per_kg = None

        # Ciclismo
        is_cycling_active = (
            first_ride_week_start is not None and ws >= first_ride_week_start
        )
        if is_cycling_active:
            cycling_weeks_count += 1
            w_rides = rides_by_week[ws]
            rides_count = len(w_rides)
            tss_week: int | None = round(sum(r["tss"] for r in w_rides))
            dist_week: float | None = round(
                sum(r["distance_km"] for r in w_rides), 1
            )
            dur_week: float | None = round(
                sum(r["duration_h"] for r in w_rides), 1
            )
            cad_vals = [
                r["cadence"] for r in w_rides if r["cadence"] is not None
            ]
            cad_week: int | None = (
                round(statistics.mean(cad_vals)) if cad_vals else None
            )

            cutoff_day = min(we, today_brt)
            ctl_week: float | None = None
            atl_week: float | None = None
            tsb_week: float | None = None
            probe = cutoff_day
            while probe >= ws:
                if probe in daily_ctl_atl:
                    c_val, a_val = daily_ctl_atl[probe]
                    ctl_week = round(c_val, 1)
                    atl_week = round(a_val, 1)
                    tsb_week = round(ctl_week - atl_week, 1)
                    break
                probe -= timedelta(days=1)
        else:
            rides_count = 0
            tss_week = None
            ctl_week = None
            atl_week = None
            tsb_week = None
            dist_week = None
            dur_week = None
            cad_week = None

        # Marco estritamente público e estático (nunca texto privado de banco/API)
        note: str | None = None
        if week_num == 1:
            note = "Início do acompanhamento longitudinal"
        elif first_ride_week_start is not None and ws == first_ride_week_start:
            note = "Entrada do ciclismo (Intervals.icu)"

        weeks_payload.append(
            {
                "week_num": week_num,
                "week_label": week_label,
                "week_start": ws.isoformat(),
                "week_end": we.isoformat(),
                "is_partial": is_partial,
                "days_elapsed": days_elapsed,
                "anthropometry": {
                    "weight_kg": weight_kg,
                    "weight_std_kg": weight_std_kg,
                    "weight_samples": weight_samples,
                    "weight_delta_kg": weight_delta_kg,
                    "waist_cm": weekly_waist[idx],
                    "waist_measured": weekly_waist_measured[idx],
                },
                "nutrition": {
                    "kcal_day": kcal_day,
                    "protein_g_day": protein_g_day,
                    "carbs_g_day": carbs_g_day,
                    "fat_g_day": fat_g_day,
                    "protein_g_per_kg": protein_g_per_kg,
                    "days_logged": days_logged,
                },
                "cycling": {
                    "active": is_cycling_active,
                    "rides_count": rides_count,
                    "tss": tss_week,
                    "ctl": ctl_week,
                    "atl": atl_week,
                    "tsb": tsb_week,
                    "distance_km": dist_week,
                    "duration_h": dur_week,
                    "cadence_rpm": cad_week,
                },
                "note": note,
            }
        )

    # 10. KPIs consolidados
    valid_weight_weeks = [
        w for w in weeks_payload if w["anthropometry"]["weight_kg"] is not None
    ]
    if not valid_weight_weeks:
        raise ValueError("Nenhuma semana com peso médio válido foi gerada.")

    weight_initial_kg = valid_weight_weeks[0]["anthropometry"]["weight_kg"]
    weight_current_kg = valid_weight_weeks[-1]["anthropometry"]["weight_kg"]
    weight_delta_kg = round(weight_current_kg - weight_initial_kg, 2)
    weight_min_kg = min(
        w["anthropometry"]["weight_kg"] for w in valid_weight_weeks
    )
    weight_latest_std_kg = valid_weight_weeks[-1]["anthropometry"]["weight_std_kg"]

    # KPI Cintura: direto da série diária real deduplicada (last non-null)
    if waist_by_day:
        sorted_waist_days = sorted(waist_by_day.keys())
        first_waist_date = sorted_waist_days[0]
        last_waist_date = sorted_waist_days[-1]
        waist_initial_cm: float | None = round(waist_by_day[first_waist_date], 1)
        waist_current_cm: float | None = round(waist_by_day[last_waist_date], 1)
        waist_delta_cm: float | None = round(
            waist_current_cm - waist_initial_cm, 1
        )
        waist_last_date_iso: str | None = last_waist_date.isoformat()
        waist_last_week_label: str | None = week_label_by_start.get(
            week_start_of(last_waist_date)
        )
        waist_carried_forward = last_waist_date < last_week_start
    else:
        waist_initial_cm = None
        waist_current_cm = None
        waist_delta_cm = None
        waist_last_date_iso = None
        waist_last_week_label = None
        waist_carried_forward = False

    # KPI Fitness
    active_cycling_weeks = [
        w for w in weeks_payload if w["cycling"]["active"]
    ]
    if active_cycling_weeks:
        last_cyc = active_cycling_weeks[-1]["cycling"]
        kpi_ctl = last_cyc["ctl"]
        kpi_atl = last_cyc["atl"]
        kpi_tsb = last_cyc["tsb"]
        total_distance_km = round(
            sum(w["cycling"]["distance_km"] or 0.0 for w in active_cycling_weeks),
            1,
        )
        total_duration_h = round(
            sum(w["cycling"]["duration_h"] or 0.0 for w in active_cycling_weeks),
            1,
        )
        total_rides = sum(w["cycling"]["rides_count"] for w in active_cycling_weeks)
    else:
        kpi_ctl = None
        kpi_atl = None
        kpi_tsb = None
        total_distance_km = 0.0
        total_duration_h = 0.0
        total_rides = 0

    last_week = weeks_payload[-1]
    if last_week["is_partial"]:
        partial_week_payload: dict[str, Any] = {
            "is_partial": True,
            "week_num": last_week["week_num"],
            "week_label": last_week["week_label"],
            "week_start": last_week["week_start"],
            "week_end": last_week["week_end"],
            "days_elapsed": last_week["days_elapsed"],
        }
    else:
        partial_week_payload = {
            "is_partial": False,
            "week_num": None,
            "week_label": None,
            "week_start": None,
            "week_end": None,
            "days_elapsed": None,
        }

    snapshot: dict[str, Any] = {
        "schema_version": SCHEMA_VERSION,
        "generated_at": generated_at,
        "timezone": TIMEZONE_NAME,
        "period": {
            "start_date": NEON_START_DATE,
            "cycling_start_date": CYCLING_START_DATE,
            "first_ride_date": (
                first_ride_date.isoformat() if first_ride_date else None
            ),
            "latest_week_start": last_week["week_start"],
            "latest_week_end": last_week["week_end"],
            "total_weeks": len(weeks_payload),
            "cycling_weeks": cycling_weeks_count,
        },
        "partial_week": partial_week_payload,
        "kpis": {
            "weight": {
                "initial_kg": weight_initial_kg,
                "current_kg": weight_current_kg,
                "delta_kg": weight_delta_kg,
                "min_kg": weight_min_kg,
                "latest_std_kg": weight_latest_std_kg,
            },
            "waist": {
                "initial_cm": waist_initial_cm,
                "current_cm": waist_current_cm,
                "delta_cm": waist_delta_cm,
                "last_measured_date": waist_last_date_iso,
                "last_measured_week_label": waist_last_week_label,
                "is_carried_forward": waist_carried_forward,
            },
            "fitness": {
                "ctl": kpi_ctl,
                "atl": kpi_atl,
                "tsb": kpi_tsb,
                "readiness_zone": classify_readiness(kpi_tsb),
                "total_distance_km": total_distance_km,
                "total_duration_h": total_duration_h,
                "total_rides": total_rides,
            },
        },
        "weeks": weeks_payload,
    }

    validate_snapshot(snapshot)
    return snapshot


def validate_snapshot(snapshot: dict[str, Any]) -> None:
    """Garante invariantes estruturais, contábeis e ausência de NaN/Infinity."""
    weeks = snapshot.get("weeks")
    if not isinstance(weeks, list) or not weeks:
        raise ValueError("Snapshot inválido: lista 'weeks' vazia.")

    current_kg = snapshot["kpis"]["weight"]["current_kg"]
    if current_kg is None or current_kg <= 0:
        raise ValueError("Snapshot inválido: kpis.weight.current_kg inválido.")

    waist_cm = snapshot["kpis"]["waist"]["current_cm"]
    if waist_cm is not None and waist_cm <= 0:
        raise ValueError("Snapshot inválido: kpis.waist.current_cm deve ser > 0 ou null.")

    sum_rides = sum(w["cycling"]["rides_count"] for w in weeks)
    if sum_rides != snapshot["kpis"]["fitness"]["total_rides"]:
        raise ValueError("Snapshot inválido: divergência em total_rides.")

    sum_dist = round(
        sum(w["cycling"]["distance_km"] or 0.0 for w in weeks if w["cycling"]["active"]),
        1,
    )
    if abs(sum_dist - snapshot["kpis"]["fitness"]["total_distance_km"]) > 0.2:
        raise ValueError("Snapshot inválido: divergência em total_distance_km.")

    # Garante serialização estrita (rejeita NaN / Infinity)
    json.dumps(snapshot, ensure_ascii=False, allow_nan=False)


def require_env(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise RuntimeError(f"Variável de ambiente obrigatória ausente: {name}")
    return value


def ensure_sslmode_require(database_url: str) -> str:
    """Adiciona sslmode=require se a URL de conexão ainda não especificar sslmode."""
    parsed = urlsplit(database_url)
    params = dict(parse_qsl(parsed.query, keep_blank_values=True))
    if "sslmode" not in params:
        params["sslmode"] = "require"
    return urlunsplit(
        (parsed.scheme, parsed.netloc, parsed.path, urlencode(params), parsed.fragment)
    )


def retry_with_backoff(
    operation: Callable[[], T],
    label: str,
    retryable_exceptions: tuple[type[BaseException], ...],
    delays: Sequence[int] = RETRY_DELAYS_SECONDS,
) -> T:
    """Executa operação de rede/banco com backoff exponencial e logs sanitizados."""
    attempts = len(delays) + 1
    for attempt in range(1, attempts + 1):
        try:
            return operation()
        except retryable_exceptions as exc:
            if attempt == attempts:
                raise RuntimeError(
                    f"{label}: falhou após {attempts} tentativas ({type(exc).__name__})."
                ) from None
            delay = delays[attempt - 1]
            print(
                f"[leo-tracker] {label}: erro transitório ({type(exc).__name__}); "
                f"nova tentativa em {delay}s ({attempt}/{attempts})...",
                file=sys.stderr,
            )
            time.sleep(delay)
    raise RuntimeError(f"{label}: falha inesperada.")


def fetch_neon_data(
    database_url: str,
) -> tuple[list[tuple[Any, ...]], list[tuple[Any, ...]], list[tuple[Any, ...]]]:
    """Consulta somente leitura no PostgreSQL (Neon) com queries parametrizadas."""
    import psycopg

    safe_url = ensure_sslmode_require(database_url)

    def _run_queries() -> (
        tuple[list[tuple[Any, ...]], list[tuple[Any, ...]], list[tuple[Any, ...]]]
    ):
        with psycopg.connect(
            safe_url,
            connect_timeout=NEON_CONNECT_TIMEOUT,
            options="-c default_transaction_read_only=on",
        ) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT data, peso_kg FROM peso "
                    "WHERE peso_kg IS NOT NULL AND data >= %s "
                    "ORDER BY data ASC",
                    (NEON_START_DATE,),
                )
                weights = list(cur.fetchall())

                cur.execute(
                    "SELECT log_date AS data, waist_cm FROM body_measurements "
                    "WHERE waist_cm IS NOT NULL AND waist_cm > 0 AND log_date >= %s "
                    "ORDER BY log_date ASC",
                    (NEON_START_DATE,),
                )
                measurements = list(cur.fetchall())

                cur.execute(
                    "SELECT data, kcal, proteina, carbo, gordura FROM consumo "
                    "WHERE data >= %s "
                    "ORDER BY data ASC",
                    (NEON_START_DATE,),
                )
                nutrition = list(cur.fetchall())
        return weights, measurements, nutrition

    return retry_with_backoff(
        _run_queries,
        label="Neon PostgreSQL",
        retryable_exceptions=(psycopg.OperationalError, psycopg.InterfaceError, TimeoutError),
    )


class _TransientHttpError(Exception):
    pass


def fetch_intervals_resource(
    athlete_id: str,
    api_key: str,
    resource: str,
    oldest: str,
    newest: str,
    optional: bool = False,
) -> list[dict[str, Any]]:
    """Consulta endpoint REST v1 do Intervals.icu sem expor credenciais em logs."""
    import requests

    url = f"https://intervals.icu/api/v1/athlete/{athlete_id}/{resource}"
    params = {"oldest": oldest, "newest": newest}

    def _get() -> list[dict[str, Any]]:
        resp = requests.get(
            url,
            params=params,
            auth=("API_KEY", api_key),
            headers={"Accept": "application/json"},
            timeout=INTERVALS_HTTP_TIMEOUT,
        )
        if resp.status_code == 200:
            payload = resp.json()
            if not isinstance(payload, list):
                raise RuntimeError(
                    f"Intervals.icu /{resource}: payload JSON inesperado (esperada lista)."
                )
            return payload
        if resp.status_code in (429, 500, 502, 503, 504):
            raise _TransientHttpError(f"HTTP {resp.status_code}")
        if optional and resp.status_code in (403, 404):
            print(
                f"[leo-tracker] Aviso: Intervals.icu /{resource} retornou HTTP "
                f"{resp.status_code}; usando fallback exponencial para CTL/ATL.",
                file=sys.stderr,
            )
            return []
        raise RuntimeError(
            f"Intervals.icu /{resource}: erro HTTP {resp.status_code}."
        )

    return retry_with_backoff(
        _get,
        label=f"Intervals.icu /{resource}",
        retryable_exceptions=(
            _TransientHttpError,
            requests.Timeout,
            requests.ConnectionError,
        ),
    )


def _strip_volatile_fields(data: dict[str, Any]) -> dict[str, Any]:
    comparable = dict(data)
    comparable.pop("generated_at", None)
    return comparable


def write_snapshot_atomic(
    snapshot: dict[str, Any], output_path: Path = OUTPUT_PATH
) -> bool:
    """Escreve o JSON de forma atômica apenas se os dados efetivos mudaram."""
    if output_path.exists():
        try:
            existing = json.loads(output_path.read_text(encoding="utf-8"))
            if isinstance(existing, dict) and _strip_volatile_fields(
                existing
            ) == _strip_volatile_fields(snapshot):
                return False
        except (OSError, json.JSONDecodeError):
            pass

    serialized = (
        json.dumps(snapshot, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    )
    output_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=output_path.parent,
            prefix=".leo-tracker.",
            suffix=".tmp",
            delete=False,
        ) as handle:
            tmp_path = Path(handle.name)
            handle.write(serialized)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_path, output_path)
        return True
    except BaseException:
        if tmp_path is not None and tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise


def main() -> int:
    try:
        neon_url = require_env("NEON_DATABASE_URL")
        athlete_id = require_env("INTERVALS_ATHLETE_ID")
        api_key = require_env("INTERVALS_API_KEY")

        now_brt = datetime.now(TZ).replace(microsecond=0)
        today_brt = now_brt.date()
        today_iso = today_brt.isoformat()

        weights, measurements, nutrition = fetch_neon_data(neon_url)
        activities = fetch_intervals_resource(
            athlete_id=athlete_id,
            api_key=api_key,
            resource="activities",
            oldest=CYCLING_START_DATE,
            newest=today_iso,
            optional=False,
        )
        wellness = fetch_intervals_resource(
            athlete_id=athlete_id,
            api_key=api_key,
            resource="wellness",
            oldest=CYCLING_START_DATE,
            newest=today_iso,
            optional=True,
        )

        snapshot = build_snapshot(
            weights=weights,
            measurements=measurements,
            nutrition=nutrition,
            activities=activities,
            wellness=wellness,
            today_brt=today_brt,
            generated_at=now_brt.isoformat(),
        )

        changed = write_snapshot_atomic(snapshot, OUTPUT_PATH)
        if changed:
            print(
                f"[leo-tracker] Atualizado {OUTPUT_PATH.relative_to(OUTPUT_PATH.parent.parent.parent)} "
                f"({snapshot['period']['total_weeks']} semanas, "
                f"{snapshot['period']['cycling_weeks']} semanas de ciclismo)."
            )
        else:
            print("[leo-tracker] Sem alterações nos dados; snapshot preservado.")
        return 0
    except Exception as exc:
        print(f"[leo-tracker] ERRO: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
