import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AUTHOR_ID = 'A5063598592';
const PROFILE_URL = `https://openalex.org/${AUTHOR_ID}`;
const ORCID = '0000-0002-0448-209X';
const ENDPOINT =
  `https://api.openalex.org/authors/${AUTHOR_ID}` +
  '?select=id,display_name,works_count,cited_by_count,summary_stats,counts_by_year,updated_date';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/metrics.json');

function isValidCount(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function normalizeCountsByYear(raw) {
  if (!Array.isArray(raw)) return null;
  const cleaned = [];
  for (const item of raw) {
    if (
      !item ||
      !isValidCount(item.year) ||
      !isValidCount(item.works_count) ||
      !isValidCount(item.cited_by_count)
    ) {
      return null;
    }
    cleaned.push({
      year: Math.trunc(item.year),
      worksCount: Math.trunc(item.works_count),
      citedByCount: Math.trunc(item.cited_by_count),
    });
  }
  cleaned.sort((a, b) => a.year - b.year);
  return cleaned;
}

async function readExistingSnapshot() {
  try {
    const text = await readFile(OUTPUT_PATH, 'utf8');
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function main() {
  const headers = {
    Accept: 'application/json',
    'User-Agent': 'lgrando-site-metrics/1.0 (https://lgrando.com.br; mailto:leo@lgrando.com.br)',
  };

  if (process.env.OPENALEX_API_KEY) {
    headers.Authorization = `Bearer ${process.env.OPENALEX_API_KEY}`;
  }

  let data;
  try {
    const response = await fetch(ENDPOINT, {
      headers,
      signal: AbortSignal.timeout(15000),
    });

    if (response.status !== 200) {
      console.warn(
        `[update:metrics] OpenAlex returned HTTP ${response.status}. Keeping previous snapshot.`,
      );
      return;
    }

    data = await response.json();
  } catch (error) {
    console.warn(
      `[update:metrics] Failed to fetch OpenAlex metrics (${error?.message || error}). Keeping previous snapshot.`,
    );
    return;
  }

  const worksCount = data?.works_count;
  const citedByCount = data?.cited_by_count;
  const hIndex = data?.summary_stats?.h_index;
  const i10Index = data?.summary_stats?.i10_index;
  const countsByYear = normalizeCountsByYear(data?.counts_by_year);

  if (
    !isValidCount(worksCount) ||
    !isValidCount(citedByCount) ||
    !isValidCount(hIndex) ||
    !isValidCount(i10Index) ||
    countsByYear === null
  ) {
    console.warn(
      '[update:metrics] OpenAlex payload did not contain valid numeric metrics. Keeping previous snapshot.',
    );
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const rawUpdated = typeof data?.updated_date === 'string' ? data.updated_date.slice(0, 10) : '';
  const openAlexUpdatedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawUpdated) ? rawUpdated : today;

  const corePayload = {
    source: 'OpenAlex',
    profileUrl: PROFILE_URL,
    orcid: ORCID,
    worksCount: Math.trunc(worksCount),
    citedByCount: Math.trunc(citedByCount),
    hIndex: Math.trunc(hIndex),
    i10Index: Math.trunc(i10Index),
    countsByYear,
    openAlexUpdatedDate,
  };

  const existing = await readExistingSnapshot();
  const existingComparable = existing ? { ...existing } : null;
  if (existingComparable) {
    delete existingComparable.fetchedAt;
  }

  const unchanged =
    existingComparable !== null &&
    JSON.stringify(existingComparable) === JSON.stringify(corePayload);

  if (unchanged) {
    console.log(
      `[update:metrics] Metrics unchanged (citations=${corePayload.citedByCount}, works=${corePayload.worksCount}, h-index=${corePayload.hIndex}, updated=${corePayload.openAlexUpdatedDate}).`,
    );
    return;
  }

  const nextSnapshot = {
    ...corePayload,
    fetchedAt: today,
  };

  await writeFile(OUTPUT_PATH, `${JSON.stringify(nextSnapshot, null, 2)}\n`, 'utf8');
  console.log(
    `[update:metrics] Updated src/data/metrics.json (citations=${nextSnapshot.citedByCount}, works=${nextSnapshot.worksCount}, h-index=${nextSnapshot.hIndex}, i10-index=${nextSnapshot.i10Index}, updated=${nextSnapshot.openAlexUpdatedDate}).`,
  );
}

main();
