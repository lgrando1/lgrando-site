import type { CollectionEntry } from 'astro:content';

export type PostEntry = CollectionEntry<'posts'>;

export interface GroupedPost {
  key: string;
  primary: PostEntry;
  ptEntry?: PostEntry;
  enEntry?: PostEntry;
}

export function getPostTranslations(
  posts: PostEntry[],
  entry: PostEntry,
): { ptEntry?: PostEntry; enEntry?: PostEntry } {
  const key = entry.data.translationKey;
  if (!key) {
    return entry.data.lang === 'pt-BR' ? { ptEntry: entry } : { enEntry: entry };
  }

  let ptEntry: PostEntry | undefined;
  let enEntry: PostEntry | undefined;

  for (const candidate of posts) {
    if (candidate.data.translationKey !== key) continue;
    if (candidate.data.lang === 'pt-BR') {
      if (ptEntry) {
        throw new Error(
          `Duplicate pt-BR post for translationKey "${key}": "${ptEntry.data.slug}" and "${candidate.data.slug}".`,
        );
      }
      ptEntry = candidate;
    } else if (candidate.data.lang === 'en') {
      if (enEntry) {
        throw new Error(
          `Duplicate en post for translationKey "${key}": "${enEntry.data.slug}" and "${candidate.data.slug}".`,
        );
      }
      enEntry = candidate;
    }
  }

  return { ptEntry, enEntry };
}

export function groupPostsForListing(posts: PostEntry[]): GroupedPost[] {
  const groups = new Map<string, { ptEntry?: PostEntry; enEntry?: PostEntry }>();

  for (const entry of posts) {
    const key = entry.data.translationKey || `slug:${entry.data.slug}`;
    const existing = groups.get(key) ?? {};

    if (entry.data.lang === 'pt-BR') {
      if (existing.ptEntry) {
        throw new Error(
          `Duplicate pt-BR post for translationKey "${key}": "${existing.ptEntry.data.slug}" and "${entry.data.slug}".`,
        );
      }
      existing.ptEntry = entry;
    } else if (entry.data.lang === 'en') {
      if (existing.enEntry) {
        throw new Error(
          `Duplicate en post for translationKey "${key}": "${existing.enEntry.data.slug}" and "${entry.data.slug}".`,
        );
      }
      existing.enEntry = entry;
    }

    groups.set(key, existing);
  }

  const result: GroupedPost[] = [];
  for (const [key, pair] of groups.entries()) {
    const primary = pair.enEntry ?? pair.ptEntry;
    if (!primary) continue;
    result.push({
      key,
      primary,
      ptEntry: pair.ptEntry,
      enEntry: pair.enEntry,
    });
  }

  return result.sort((a, b) => {
    const diff = b.primary.data.date.getTime() - a.primary.data.date.getTime();
    if (diff !== 0) return diff;
    return a.primary.data.slug.localeCompare(b.primary.data.slug);
  });
}
