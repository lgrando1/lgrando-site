import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const VERIFIED_PATH = path.resolve(ROOT, 'compilado_verificado.json');
const ROADMAP_PATH = path.resolve(ROOT, 'src/data/roadmap_data.json');

const BLOCKED_URL_PATTERNS = [
  'pikashowsapks.pro',
  'aistash.co',
  'deeptech.buzz',
  'thefunctionalart.com/cgi-sys/suspendedpage.cgi',
];

const CHALLENGE_TITLE_PATTERNS = [
  /client challenge/i,
  /making sure you['’]?re not a bot!?/i,
];

const PERENNIAL_DOMAINS = new Set([
  'github.com',
  'arxiv.org',
  'huggingface.co',
  'complexityexplorer.org',
  'ocw.mit.edu',
  'cs50.harvard.edu',
  'online.stanford.edu',
  'stanford.edu',
  'mit.edu',
  'harvard.edu',
  'kaggle.com',
  'freecodecamp.org',
  'inventwithpython.com',
  'roadmap.sh',
  'deeplearning.ai',
  'nature.com',
  'spectrum.ieee.org',
  'ieeexplore.ieee.org',
  'w3schools.com',
  'archive.org',
  'developer.mozilla.org',
  'python.org',
  'docs.python.org',
  'ccl.northwestern.edu',
  'comses.net',
  'scikit-learn.org',
  'pytorch.org',
  'tensorflow.org',
  'pandas.pydata.org',
  'streamlit.io',
  'coursera.org',
  'edx.org',
  'unicamp.br',
  'usp.br',
  'unesp.br',
  'gov.br',
  'lgrando.com.br',
]);

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  middot: '·',
  bull: '•',
  copy: '©',
  reg: '®',
  trade: '™',
};

function decodeHtmlEntities(input) {
  if (!input || typeof input !== 'string') return '';
  let text = input;
  // Decode up to 2 passes to handle double-encoded entities cleanly
  for (let pass = 0; pass < 2; pass += 1) {
    const next = text.replace(/&(?:#(\d+)|#x([0-9a-fA-F]+)|([a-zA-Z]+));/g, (match, dec, hex, named) => {
      if (dec) {
        const code = Number.parseInt(dec, 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      if (hex) {
        const code = Number.parseInt(hex, 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      const lower = named.toLowerCase();
      return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)
        ? NAMED_ENTITIES[lower]
        : match;
    });
    if (next === text) break;
    text = next;
  }
  return text.replace(/\s+/g, ' ').trim();
}

function cleanGithubTitle(input) {
  if (!input || typeof input !== 'string') return '';
  let text = decodeHtmlEntities(input);
  text = text.replace(/^GitHub\s*-\s*/i, '');
  text = text.replace(/\s*·\s*GitHub$/i, '');
  return text.replace(/\s+/g, ' ').trim();
}

function stripAccents(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const ACADEMIC_ARTICLE_DOMAINS = new Set([
  'ieeexplore.ieee.org',
  'sciencedirect.com',
  'springer.com',
  'link.springer.com',
  'mdpi.com',
  'scielo.br',
  'scielo.org',
  'inria.hal.science',
  'plos.org',
  'dl.acm.org',
  'acm.org',
  'pnas.org',
  'science.org',
  'frontiersin.org',
  'openreview.net',
  'proceedings.mlr.press',
  'semanticscholar.org',
  'researchgate.net',
]);

const BOOK_PLATFORM_DOMAINS = new Set([
  'inventwithpython.com',
  'books-sol.sbc.org.br',
  'gutenberg.org',
  'openstax.org',
]);

const COURSE_PLATFORM_DOMAINS = new Set([
  'coursera.org',
  'edx.org',
  'ocw.mit.edu',
  'cs50.harvard.edu',
  'deeplearning.ai',
  'complexityexplorer.org',
  'freecodecamp.org',
  'classcentral.com',
  'online.stanford.edu',
  'udemy.com',
  'khanacademy.org',
]);

const TOOL_PLATFORM_DOMAINS = new Set([
  'huggingface.co',
  'kaggle.com',
  'colab.research.google.com',
  'ollama.com',
  'streamlit.io',
  'roadmap.sh',
  'comses.net',
]);

const NEWS_ESSAY_DOMAINS = new Set([
  'revistapesquisa.fapesp.br',
  'agencia.fapesp.br',
  'pesquisaparainovacao.fapesp.br',
  'bv.fapesp.br',
  'fapesp.br',
  'exame.com',
]);

const TOOL_HINT_RE =
  /\b(ferramenta|ferramentas|tool|tools|app|apps|software|plataforma|cli|ide|editor|biblioteca|library|framework|simulador|simulator|netlogo|ollama|docker|streamlit|jupyter|colab|huggingface|kaggle|extension|plugin|gerador|dashboard|api|mcp|agent|agente)\b|#ferramenta|#tools?|#software|#opensource|#app|#python|#linux|#docker/;

function matchesDomain(host, setOrDomain) {
  if (!host) return false;
  if (typeof setOrDomain === 'string') {
    return host === setOrDomain || host.endsWith(`.${setOrDomain}`);
  }
  if (setOrDomain.has(host)) return true;
  for (const dom of setOrDomain) {
    if (host.endsWith(`.${dom}`)) return true;
  }
  return false;
}

function inferResourceType({ title, verifiedTitle, tags, primaryUrl, primaryDomain }) {
  const titleBlob = stripAccents(`${title || ''} ${verifiedTitle || ''}`);
  const tagsBlob = stripAccents((tags || []).join(' '));
  const fullBlob = `${titleBlob} ${tagsBlob}`.trim();
  const urlLower = String(primaryUrl || '').toLowerCase();
  const host = String(primaryDomain || '').toLowerCase();

  const isExplicitBook =
    /(?:^|\b|#)(?:livro|livros|ebook|e-book|textbook)\b/.test(fullBlob) ||
    /(?:^|\s)#books?\b/.test(tagsBlob) ||
    /(?:^|[\s:(\[-])book\b/.test(titleBlob);

  const isExplicitCourse =
    /(?:^|\b|#)(?:curso|cursos|course|courses|bootcamp|mooc)\b/.test(fullBlob);

  const isGeneralCourse =
    isExplicitCourse || /(?:^|\b|#)(?:tutorial|tutoriais)\b/.test(fullBlob);

  // 1. Domain/URL priority rules BEFORE generic textual heuristics
  // 1a. arXiv & DOI -> Artigo (unless clearly Livro or Curso)
  if (
    matchesDomain(host, 'arxiv.org') ||
    host === 'doi.org' ||
    urlLower.includes('doi.org/') ||
    urlLower.includes('/doi/')
  ) {
    if (isExplicitBook) return 'Livro';
    if (isExplicitCourse) return 'Curso';
    return 'Artigo';
  }

  // 1b. GitHub/GitLab/Codeberg (primary URL only) -> Repositório (unless explicit Livro or Curso)
  if (host === 'github.com' || host === 'gitlab.com' || host === 'codeberg.org') {
    if (isExplicitBook) return 'Livro';
    if (isExplicitCourse) return 'Curso';
    return 'Repositório';
  }

  // 1c. News, essays, scientific journalism, and gov.br -> Artigo or Referência (never Repositório)
  if (matchesDomain(host, 'nature.com')) {
    if (isExplicitBook) return 'Livro';
    if (isExplicitCourse) return 'Curso';
    return 'Artigo';
  }

  if (urlLower.includes('anthropic.com/news') || matchesDomain(host, NEWS_ESSAY_DOMAINS)) {
    if (isExplicitBook) return 'Livro';
    if (isExplicitCourse) return 'Curso';
    return 'Referência';
  }

  if (matchesDomain(host, 'gov.br')) {
    if (isExplicitCourse) return 'Curso';
    if (isExplicitBook) return 'Livro';
    return 'Referência';
  }

  // 1d. Other academic publishers & journals -> Artigo (unless Livro/Curso)
  if (matchesDomain(host, ACADEMIC_ARTICLE_DOMAINS)) {
    if (isExplicitBook) return 'Livro';
    if (isExplicitCourse) return 'Curso';
    return 'Artigo';
  }

  // 1e. Dedicated book/course/tool platforms by primary domain
  if (matchesDomain(host, BOOK_PLATFORM_DOMAINS)) {
    return 'Livro';
  }

  if (matchesDomain(host, COURSE_PLATFORM_DOMAINS)) {
    if (isExplicitBook) return 'Livro';
    return 'Curso';
  }

  if (matchesDomain(host, TOOL_PLATFORM_DOMAINS)) {
    if (isExplicitBook) return 'Livro';
    if (isExplicitCourse) return 'Curso';
    return 'Ferramenta';
  }

  // 2. General textual / tag heuristics fallback
  if (isExplicitBook) return 'Livro';
  if (isGeneralCourse) return 'Curso';
  if (/#artigos?\b|\bpaper\b|\bpreprint\b|\bartigo\b/.test(fullBlob)) return 'Artigo';
  if (TOOL_HINT_RE.test(fullBlob)) return 'Ferramenta';
  return 'Referência';
}

function isBlockedUrl(urlStr) {
  const lower = String(urlStr || '').toLowerCase();
  return BLOCKED_URL_PATTERNS.some((pat) => lower.includes(pat));
}

function isChallengeTitle(titleStr) {
  const decoded = decodeHtmlEntities(titleStr);
  return CHALLENGE_TITLE_PATTERNS.some((re) => re.test(decoded));
}

function cleanRawLink(raw) {
  let s = String(raw || '').trim();
  // Strip stray leading emojis / symbols like 🔗
  s = s.replace(/^[^\x21-\x7E]+/, '').trim();
  // Strip trailing unmatched punctuation
  s = s.replace(/[.,;)]+$/, '').trim();
  if (!s) return '';

  // Unwrap Google search wrapper links when q is a full URL
  if (/^https?:\/\/(?:www\.)?google\.com\/search\?/i.test(s)) {
    try {
      const parsed = new URL(s);
      const q = parsed.searchParams.get('q');
      if (q && /^https?:\/\//i.test(q.trim())) {
        s = q.trim();
      }
    } catch {
      // keep original
    }
  }
  return s;
}

function isLikelyUrl(s) {
  if (!s || /\s/.test(s)) return false;
  if (/^https?:\/\//i.test(s)) return true;
  // Require a valid TLD-like dot (exclude tokens like cs.AI or CERT.br? CERT.br IS a valid Brazilian domain!)
  if (s.includes('.')) {
    // Exclude arXiv category codes like cs.AI, stat.ML
    if (/^[a-z]{2,6}\.[A-Z]{2}$/.test(s)) return false;
    return true;
  }
  return false;
}

function urlLookupKeys(raw) {
  const s = cleanRawLink(raw);
  if (!isLikelyUrl(s)) return [];
  const withScheme = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    const host = u.hostname.toLowerCase();
    const hostNoWww = host.replace(/^www\./, '');
    const pathQuery = (u.pathname + u.search).replace(/\/+$/, '');
    const keys = [
      withScheme.replace(/\/+$/, '').toLowerCase(),
      `${host}${pathQuery}`.toLowerCase(),
      `${hostNoWww}${pathQuery}`.toLowerCase(),
    ];
    return [...new Set(keys)];
  } catch {
    return [s.replace(/\/+$/, '').toLowerCase()];
  }
}

function getHostname(urlStr) {
  try {
    const withScheme = /^https?:\/\//i.test(urlStr) ? urlStr : `https://${urlStr}`;
    return new URL(withScheme).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

function isPerennialDomain(urlStr) {
  const host = getHostname(urlStr);
  if (!host) return false;
  if (PERENNIAL_DOMAINS.has(host)) return true;
  for (const dom of PERENNIAL_DOMAINS) {
    if (host.endsWith(`.${dom}`)) return true;
  }
  return false;
}

async function main() {
  const verifiedRaw = JSON.parse(await readFile(VERIFIED_PATH, 'utf8'));
  const roadmapRaw = JSON.parse(await readFile(ROADMAP_PATH, 'utf8'));

  // Build sanitized lookup index from compilado_verificado.json
  const lookup = new Map();
  let blockedExcluded = 0;
  let challengeDemoted = 0;
  let entitiesDecoded = 0;
  let githubTitlesCleaned = 0;
  let httpPreserved = 0;

  for (const domEntry of verifiedRaw.domains || []) {
    for (const entry of domEntry.links || []) {
      const rawUrl = String(entry.url || '').trim();
      const rawCanonical = String(entry.canonical_url || rawUrl).trim();
      const rawFinal = String(entry.final_url || rawUrl).trim();

      if (
        isBlockedUrl(domEntry.domain) ||
        isBlockedUrl(rawUrl) ||
        isBlockedUrl(rawCanonical) ||
        isBlockedUrl(rawFinal)
      ) {
        blockedExcluded += 1;
        continue;
      }

      const rawTitle = String(entry.title || '');
      const decodedTitle = decodeHtmlEntities(rawTitle);
      if (decodedTitle !== rawTitle.replace(/\s+/g, ' ').trim()) {
        entitiesDecoded += 1;
      }

      let state = entry.state === 'ok' ? 'ok' : 'review';
      let cleanTitle = cleanGithubTitle(decodedTitle);
      if (cleanTitle !== decodedTitle) {
        githubTitlesCleaned += 1;
      }

      if (isChallengeTitle(decodedTitle)) {
        if (state === 'ok') challengeDemoted += 1;
        state = 'review';
        cleanTitle = '';
      }

      // Prioritize final_url (or resolved url) when state === "ok"; preserve http:// when required
      const preferredUrl = state === 'ok' ? rawFinal || rawUrl || rawCanonical : rawCanonical || rawUrl;
      if (preferredUrl.startsWith('http://')) {
        httpPreserved += 1;
      }

      const sanitized = {
        url: preferredUrl,
        canonical_url: rawCanonical || preferredUrl,
        title: cleanTitle,
        state,
        mentions: typeof entry.mentions === 'number' && entry.mentions > 0 ? entry.mentions : 1,
      };

      for (const candidate of [rawUrl, rawCanonical, rawFinal]) {
        for (const key of urlLookupKeys(candidate)) {
          const prev = lookup.get(key);
          // Prefer ok over review, or higher mentions
          if (
            !prev ||
            (prev.state !== 'ok' && sanitized.state === 'ok') ||
            (prev.state === sanitized.state && sanitized.mentions > prev.mentions)
          ) {
            lookup.set(key, sanitized);
          }
        }
      }
    }
  }

  let totalVisibleItems = 0;
  let totalReviewItems = 0;
  let totalEssentialItems = 0;
  let deadOrBlockedLinksDropped = 0;
  const typeCounts = {};

  const nextTracks = (roadmapRaw.tracks || []).map((track) => {
    const nextItems = (track.items || []).map((item) => {
      // Collect source links (supports re-running idempotently on already-sanitized roadmap_data.json)
      const rawLinkList =
        Array.isArray(item.rawLinks) && item.rawLinks.length > 0
          ? item.rawLinks
          : Array.isArray(item.verifiedLinks) && item.verifiedLinks.length > 0
            ? item.verifiedLinks.map((vl) => vl.canonical_url || vl.url)
            : Array.isArray(item.links) && item.links.length > 0
              ? item.links
              : item.canonical_url
                ? [item.canonical_url]
                : [];

      const seenUrls = new Set();
      const verifiedLinks = [];

      for (const rawLink of rawLinkList) {
        const cleaned = cleanRawLink(rawLink);
        if (!cleaned || isBlockedUrl(cleaned) || !isLikelyUrl(cleaned)) {
          if (cleaned) deadOrBlockedLinksDropped += 1;
          continue;
        }

        const keys = urlLookupKeys(cleaned);
        let match = null;
        for (const k of keys) {
          if (lookup.has(k)) {
            match = lookup.get(k);
            break;
          }
        }

        if (!match) {
          // Not present in compilado_verificado.json (e.g., dead link or excluded domain)
          deadOrBlockedLinksDropped += 1;
          continue;
        }

        const dedupKey = match.url.replace(/\/+$/, '').toLowerCase();
        if (seenUrls.has(dedupKey)) continue;
        seenUrls.add(dedupKey);
        verifiedLinks.push(match);
      }

      const okLinks = verifiedLinks.filter((l) => l.state === 'ok');
      const itemState = okLinks.length > 0 ? 'ok' : 'review';

      const primaryLink = okLinks[0] || verifiedLinks[0] || null;

      const maxMentions =
        okLinks.length > 0
          ? Math.max(...okLinks.map((l) => l.mentions || 1))
          : verifiedLinks.length > 0
            ? Math.max(...verifiedLinks.map((l) => l.mentions || 1))
            : 1;

      const cleanItemTitle = cleanGithubTitle(item.title || '');
      const cleanSummary = decodeHtmlEntities(item.summary || '');
      const verifiedTitle =
        primaryLink && primaryLink.state === 'ok' && primaryLink.title
          ? cleanGithubTitle(primaryLink.title)
          : '';
      const cleanTags = (item.tags || []).map((t) => String(t).trim()).filter(Boolean);
      const primaryUrl = primaryLink ? primaryLink.url : '';
      const primaryDomain = getHostname(primaryUrl || (primaryLink ? primaryLink.canonical_url : ''));
      const resourceType = inferResourceType({
        title: cleanItemTitle,
        verifiedTitle,
        tags: cleanTags,
        primaryUrl,
        primaryDomain,
      });

      const essential =
        itemState === 'ok' &&
        (maxMentions >= 2 || okLinks.some((l) => isPerennialDomain(l.url)));

      if (itemState === 'ok') {
        totalVisibleItems += 1;
        typeCounts[resourceType] = (typeCounts[resourceType] || 0) + 1;
        if (essential) totalEssentialItems += 1;
      } else {
        totalReviewItems += 1;
      }

      const baseItem = {
        id: item.id,
        date: item.date,
        title: cleanItemTitle,
        verifiedTitle,
        summary: cleanSummary,
        canonical_url: primaryLink ? primaryLink.canonical_url : '',
        domain: primaryDomain,
        resourceType,
        mentions: maxMentions,
        state: itemState,
        essential,
        links: okLinks.map((l) => l.url),
        verifiedLinks: okLinks,
        tags: cleanTags,
      };
      if (item.title_pt) baseItem.title_pt = cleanGithubTitle(item.title_pt);
      if (item.title_en) baseItem.title_en = cleanGithubTitle(item.title_en);
      return baseItem;
    });

    const visibleCount = nextItems.filter((i) => i.state === 'ok').length;
    return {
      name: track.name,
      count: visibleCount,
      totalCount: nextItems.length,
      items: nextItems,
    };
  });

  const output = {
    source: roadmapRaw.source,
    verifiedAt: new Date().toISOString().slice(0, 10),
    totalItems: totalVisibleItems,
    totalReviewItems,
    totalEssentialItems,
    tracks: nextTracks,
  };

  await writeFile(ROADMAP_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

  console.log('[sanitize-roadmap] Done:');
  console.log(`  Blocked/hijacked/suspended entries excluded from CV: ${blockedExcluded}`);
  console.log(`  Challenge titles demoted to review: ${challengeDemoted}`);
  console.log(`  Titles with HTML entities decoded: ${entitiesDecoded}`);
  console.log(`  GitHub titles cleaned: ${githubTitlesCleaned}`);
  console.log(`  http:// URLs preserved: ${httpPreserved}`);
  console.log(`  Dead/blocked/invalid raw links dropped: ${deadOrBlockedLinksDropped}`);
  console.log(`  Visible (state="ok") items: ${totalVisibleItems}`);
  console.log(`  Hidden (state="review") items: ${totalReviewItems}`);
  console.log(`  Essential items (mentions>=2 or perennial domain): ${totalEssentialItems}`);
  console.log('  Resource types (state="ok"):');
  for (const [type, cnt] of Object.entries(typeCounts).sort((a, b) => b[1] - a[1])) {
    console.log(`    - ${type}: ${cnt}`);
  }
  for (const t of nextTracks) {
    console.log(`    - ${t.name}: ${t.count} ok / ${t.totalCount} total`);
  }
}

main();
