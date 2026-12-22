import type { APIRoute } from 'astro';
import roadmapData from '../../data/roadmap_data.json';

interface RawItem {
  id: number;
  date: string;
  title: string;
  verifiedTitle?: string;
  canonical_url?: string;
  domain?: string;
  resourceType?: string;
  mentions?: number;
  state?: 'ok' | 'review';
  links?: string[];
  tags?: string[];
}

interface RawTrack {
  name: string;
  items: RawItem[];
}

const normalize = (value: string): string =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const cleanGithubTitle = (value: string): string =>
  String(value || '')
    .replace(/^GitHub\s*-\s*/i, '')
    .replace(/\s*·\s*GitHub$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

const toHref = (value: string): string => {
  const s = String(value || '').trim();
  if (!s) return '';
  return s.startsWith('http://') || s.startsWith('https://') ? s : `https://${s}`;
};

const extractDomain = (value: string): string => {
  const href = toHref(value);
  if (!href) return '';
  try {
    return new URL(href).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
};

const csvEscape = (value: unknown): string => {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const GET: APIRoute = () => {
  const tracks = (roadmapData.tracks as RawTrack[]) || [];
  const okItems = tracks
    .flatMap((track) =>
      (track.items || [])
        .filter((item) => (item.state ?? 'ok') === 'ok')
        .map((item) => ({ item, trackName: track.name })),
    )
    .sort((a, b) =>
      a.item.date < b.item.date ? 1 : a.item.date > b.item.date ? -1 : b.item.id - a.item.id,
    );

  const deduped: Array<{
    item: RawItem;
    trackName: string;
    latestDate: string;
    count: number;
    mentions: number;
    tags: string[];
    tagKeys: Set<string>;
  }> = [];
  const byKey = new Map<string, (typeof deduped)[number]>();

  for (const entry of okItems) {
    const { item, trackName } = entry;
    const rawKey = String(item.canonical_url || item.links?.[0] || '').trim().toLowerCase();
    const key = rawKey
      ? rawKey.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '')
      : `id:${item.id}`;

    const itemTags = (item.tags || [])
      .map((tg) => String(tg).trim())
      .filter((tg) => tg && normalize(tg) !== '#simulacao');

    const existing = byKey.get(key);
    if (!existing) {
      const tagKeys = new Set<string>();
      const mergedTags: string[] = [];
      for (const tg of itemTags) {
        const tk = normalize(tg);
        if (!tk || tagKeys.has(tk)) continue;
        tagKeys.add(tk);
        mergedTags.push(tg);
      }
      const group = {
        item,
        trackName,
        latestDate: item.date || '',
        count: 1,
        mentions: typeof item.mentions === 'number' && item.mentions > 0 ? item.mentions : 1,
        tags: mergedTags,
        tagKeys,
      };
      byKey.set(key, group);
      deduped.push(group);
    } else {
      existing.count += 1;
      existing.mentions = Math.max(
        existing.mentions,
        typeof item.mentions === 'number' && item.mentions > 0 ? item.mentions : 1,
        existing.count,
      );
      for (const tg of itemTags) {
        const tk = normalize(tg);
        if (!tk || existing.tagKeys.has(tk)) continue;
        existing.tagKeys.add(tk);
        existing.tags.push(tg);
      }
      if ((item.date || '') > existing.latestDate) {
        existing.latestDate = item.date || existing.latestDate;
        existing.item = item;
        existing.trackName = trackName;
      }
    }
  }

  const header = ['Recurso', 'URL', 'Tipo', 'Trilha', 'Tags', 'Dominio', 'Mencoes'];
  const rows = [header.map(csvEscape).join(',')];

  for (const group of deduped) {
    const { item, trackName } = group;
    const resourceTitle = cleanGithubTitle(item.verifiedTitle || item.title || '');
    const rawUrl = item.links?.[0] || item.canonical_url || '';
    const domain = item.domain ? String(item.domain).replace(/^www\./, '') : extractDomain(rawUrl);
    const row = [
      resourceTitle,
      toHref(rawUrl),
      item.resourceType || 'Referência',
      trackName,
      group.tags.join('; '),
      domain,
      group.mentions,
    ];
    rows.push(row.map(csvEscape).join(','));
  }

  const csvBody = `\uFEFF${rows.join('\r\n')}\r\n`;

  return new Response(csvBody, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
    },
  });
};
