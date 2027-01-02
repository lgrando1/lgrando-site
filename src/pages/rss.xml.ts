import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { site } from '../data/site';
import { groupPostsForListing } from '../lib/posts';

const escapeXml = (value: string): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

interface FeedItem {
  title: string;
  link: string;
  date: Date;
  description: string;
  category: string;
}

export const GET: APIRoute = async () => {
  const [posts, publications, events] = await Promise.all([
    getCollection('posts'),
    getCollection('publications'),
    getCollection('events'),
  ]);

  const uniquePosts = groupPostsForListing(posts).map((g) => g.primary);

  const items: FeedItem[] = [
    ...uniquePosts.map((entry) => ({
      title: entry.data.title,
      link: `${site.url}/post/${entry.data.slug}/`,
      date: entry.data.date,
      description: entry.data.summary || entry.data.title,
      category: entry.data.kind === 'class-archive' ? 'Class Archive' : 'Technical Note',
    })),
    ...publications.map((entry) => ({
      title: entry.data.title,
      link: `${site.url}/publications/${entry.id}/`,
      date: entry.data.date,
      description:
        entry.data.abstract ||
        entry.data.summary ||
        `${entry.data.authors.join(', ')}. ${entry.data.venue}.`,
      category: 'Publication',
    })),
    ...events.map((entry) => ({
      title: entry.data.title,
      link: `${site.url}/talk/${entry.id}/`,
      date: entry.data.date,
      description: entry.data.summary || entry.data.abstract || entry.data.event,
      category: 'Talk',
    })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  const lastBuildDate = (items[0]?.date ?? new Date()).toUTCString();
  const feedUrl = `${site.url}/rss.xml`;

  const itemsXml = items
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.link)}</guid>
      <pubDate>${item.date.toUTCString()}</pubDate>
      <category>${escapeXml(item.category)}</category>
      <description>${escapeXml(item.description)}</description>
    </item>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(site.displayTitle)}</title>
    <link>${escapeXml(`${site.url}/`)}</link>
    <description>${escapeXml(site.defaultDescription)}</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
};
