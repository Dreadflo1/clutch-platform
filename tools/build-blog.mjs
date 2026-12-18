// Build the /blog section from Markdown: blog/posts/*.md -> blog/<slug>.html + blog/index.html,
// and refresh the blog block of sitemap.xml. No dependencies, no build step on Vercel:
// run `node tools/build-blog.mjs` and commit the generated HTML with the post.
//
// Post format: front matter between --- lines, then Markdown.
//   title, description, slug, lang (en|fr), game (lol|valorant|dota2|all), date, updated (YYYY-MM-DD),
//   keyword (main query, for the record), draft (true = not built).
// A "## FAQ" section whose "### questions" are followed by answers also becomes FAQPage JSON-LD.
// The build fails on banned vocabulary or emoji (CLUTCH is skill-based, never gambling).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const SITE = 'https://www.clutch.best';
const DISCORD = 'https://discord.gg/abyzAXMKu';

export const GAMES = {
  lol: { name: 'League of Legends', short: 'LoL', page: { en: '/lol-1v1.html', fr: '/lol-1v1-fr.html' }, ref: 'lol',
    legal: 'CLUTCH is not endorsed by Riot Games and does not reflect the views of Riot Games or anyone officially involved in producing or managing Riot Games properties. League of Legends is a trademark of Riot Games, Inc.' },
  valorant: { name: 'Valorant', short: 'Valorant', page: { en: '/valorant-1v1.html', fr: '/valorant-1v1-fr.html' }, ref: 'valorant',
    legal: 'CLUTCH is not endorsed by Riot Games and does not reflect the views of Riot Games or anyone officially involved in producing or managing Riot Games properties. Valorant is a trademark of Riot Games, Inc.' },
  dota2: { name: 'Dota 2', short: 'Dota 2', page: { en: '/dota2-1v1.html', fr: '/dota2-1v1-fr.html' }, ref: 'dota2',
    legal: 'CLUTCH is not endorsed by Valve Corporation. Dota 2 and Steam are trademarks of Valve Corporation.' },
  all: { name: 'All games', short: 'Duels', page: { en: '/', fr: '/' }, ref: 'all', legal: '' },
};

const T = {
  en: { blog: 'Blog', home: 'Open CLUTCH', toc: 'In this guide', updated: 'Updated', related: 'Keep reading',
    by: 'CLUTCH team', min: 'min read', ctaH: (g) => g === 'all' ? 'Prove it in a duel' : `Settle your ${GAMES[g].short} 1v1 for real`,
    ctaP: 'Challenge a rival, play your match, and the result is read from the game data, not from anyone\u2019s word.',
    cta: (g) => g === 'all' ? 'Start a duel' : `Start a ${GAMES[g].short} duel`, more: (g) => `How ${GAMES[g].name} duels work`,
    note: 'Free beta. You start with 500 CLU, internal credits with no cash value. 18+ only.',
    indexTitle: 'CLUTCH Blog: 1v1 guides for LoL, Valorant and Dota 2',
    indexDesc: 'Rules, setups and tips for 1v1 duels in League of Legends, Valorant and Dota 2. Written by the CLUTCH team for players who want to settle it in game.',
    indexH: 'Win the 1v1. Then prove it.', indexLede: 'Rules, custom-game setups and matchup tips for League of Legends, Valorant and Dota 2 duels. Short, current, and written for players who would rather settle it in game than in the chat.' },
  fr: { blog: 'Blog', home: 'Ouvrir CLUTCH', toc: 'Dans ce guide', updated: 'Mis \u00e0 jour', related: '\u00c0 lire aussi',
    by: '\u00c9quipe CLUTCH', min: 'min de lecture', ctaH: (g) => g === 'all' ? 'Prouve-le en duel' : `R\u00e8gle ton 1v1 ${GAMES[g].short} pour de vrai`,
    ctaP: 'D\u00e9fie un rival, joue ton match, et le r\u00e9sultat est lu dans les donn\u00e9es du jeu, pas sur parole.',
    cta: (g) => g === 'all' ? 'Lancer un duel' : `Lancer un duel ${GAMES[g].short}`, more: (g) => `Comment marchent les duels ${GAMES[g].name}`,
    note: 'B\u00eata gratuite. Tu commences avec 500 CLU, des cr\u00e9dits internes sans valeur mon\u00e9taire. R\u00e9serv\u00e9 aux 18 ans et plus.' },
};

// Vocabulary rule: CLUTCH is a skill-based contest. These words never ship.
const BANNED = /\b(bets?|betting|wagers?|wagering|odds|stakes?|casino|jackpot|gambl\w*|parier|pariez|paris sportifs)\b/i;
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/u;

export function checkCopy(text, where = 'post') {
  const lines = text.split('\n');
  const errors = [];
  lines.forEach((l, i) => {
    if (/^\s*(slug|keyword):/.test(l)) return; // front matter ids are not copy
    const b = l.match(BANNED); if (b) errors.push(`${where}:${i + 1} banned word "${b[0]}"`);
    if (EMOJI.test(l)) errors.push(`${where}:${i + 1} emoji`);
  });
  return errors;
}

export function parseFrontMatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error('missing front matter');
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^"(.*)"$/, '$1').trim();
  }
  return { meta, body: m[2] };
}

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function inline(s) {
  let out = esc(s);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, href) => {
    const safe = /^(https:\/\/|\/|#)/.test(href) ? href : '#';
    const ext = /^https:\/\//.test(safe) && !safe.startsWith(SITE);
    return `<a href="${safe}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
  });
  return out;
}

// Small Markdown subset: ## / ### headings, paragraphs, - and 1. lists, > quotes, inline code/bold/italic/links.
export function mdToHtml(md) {
  const html = [], toc = [], faq = [];
  let para = [], list = null, quote = [], inFaq = false, q = null;
  const flushPara = () => { if (para.length) { const t = para.join(' '); html.push(`<p>${inline(t)}</p>`); if (q) q.a.push(t); para = []; } };
  const flushList = () => { if (list) { html.push(`<${list.tag}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); if (q) q.a.push(list.items.join('. ')); list = null; } };
  const flushQuote = () => { if (quote.length) { html.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`); quote = []; } };
  const flushAll = () => { flushPara(); flushList(); flushQuote(); };
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trimEnd();
    let m;
    if (!line.trim()) { flushAll(); continue; }
    if ((m = line.match(/^(#{2,3})\s+(.*)$/))) {
      flushAll();
      const level = m[1].length, text = m[2].trim(), id = slugify(text);
      html.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
      if (level === 2) { toc.push({ id, text }); inFaq = /^(faq|questions|questions fr[eé]quentes)$/i.test(text); q = null; }
      else if (inFaq) { q = { q: text, a: [] }; faq.push(q); }
      continue;
    }
    if ((m = line.match(/^\s*(?:[-*]|(\d+)\.)\s+(.*)$/))) {
      flushPara(); flushQuote();
      const tag = m[1] ? 'ol' : 'ul';
      if (list && list.tag !== tag) flushList();
      if (!list) list = { tag, items: [] };
      list.items.push(m[2]);
      continue;
    }
    if ((m = line.match(/^>\s?(.*)$/))) { flushPara(); flushList(); quote.push(m[1]); continue; }
    if (list && /^\s{2,}\S/.test(raw)) { list.items[list.items.length - 1] += ' ' + line.trim(); continue; }
    flushList(); flushQuote(); para.push(line.trim());
  }
  flushAll();
  return { html: html.join('\n'), toc, faq: faq.map(f => ({ q: f.q, a: f.a.join(' ').replace(/\*\*|`|\[([^\]]+)\]\([^)]+\)/g, '$1') })) };
}

const readingMinutes = (md) => Math.max(1, Math.round(md.split(/\s+/).length / 220));

function shell({ lang, title, description, canonical, jsonld, body, game, alternate }) {
  const legal = GAMES[game]?.legal || `${GAMES.lol.legal.replace('League of Legends is a trademark', 'League of Legends and Valorant are trademarks')} ${GAMES.dota2.legal}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}"/>
<meta name="robots" content="index, follow, max-image-preview:large"/>
<link rel="canonical" href="${canonical}"/>
${alternate || ''}<link rel="alternate" type="application/rss+xml" title="CLUTCH Blog" href="${SITE}/blog/feed.xml"/>
<meta property="og:type" content="${jsonld.some(j => j['@type'] === 'BlogPosting') ? 'article' : 'website'}"/>
<meta property="og:url" content="${canonical}"/>
<meta property="og:title" content="${esc(title.replace(/ \| CLUTCH$/, ''))}"/>
<meta property="og:description" content="${esc(description)}"/>
<meta property="og:image" content="${SITE}/og-image.jpg"/>
<meta property="og:site_name" content="CLUTCH"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="clutch:classification" content="skill-based competitive gaming; not gambling; no house edge; no betting lines; outcomes decided by player skill"/>
<link rel="stylesheet" href="/blog/blog.css"/>
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<div class="wrap">
  <div class="head">
    <a class="mk" href="/" aria-label="CLUTCH home"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.6-3 8.6-7 10-4-1.4-7-5.4-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg></a>
    <a class="nm" href="/">CLUTCH</a>
    <a class="sec" href="/blog/">${T[lang].blog}</a>
    <a class="back" href="/?ref=blog">${T[lang].home}</a>
  </div>
${body}
  <div class="foot">
    <a href="/">CLUTCH home</a>
    <a href="/blog/">Blog</a>
    <a href="/lol-1v1.html">League of Legends 1v1</a>
    <a href="/valorant-1v1.html">Valorant 1v1</a>
    <a href="/dota2-1v1.html">Dota 2 1v1</a>
    <a href="/lol-1v1-fr.html">LoL 1v1 (FR)</a>
    <a href="/valorant-1v1-fr.html">Valorant 1v1 (FR)</a>
    <a href="/dota2-1v1-fr.html">Dota 2 1v1 (FR)</a>
    <a href="${DISCORD}" target="_blank" rel="noopener">Discord</a>
    <a href="/terms.html">Terms</a>
  </div>
  <p class="legal">${esc(legal)}</p>
</div>
</body>
</html>
`;
}

const card = (p) => `<a class="card" href="/blog/${p.meta.slug}.html"><span class="tag">${esc(GAMES[p.meta.game].short)}${p.meta.lang === 'fr' ? ' \u00b7 FR' : ''}</span><h3>${esc(p.meta.title)}</h3><p>${esc(p.meta.description)}</p></a>`;

export function renderPost(p, all) {
  const { meta } = p, lang = meta.lang, t = T[lang], g = GAMES[meta.game];
  const url = `${SITE}/blog/${meta.slug}.html`;
  const { html, toc, faq } = mdToHtml(p.body);
  const related = all.filter(o => o !== p && o.meta.lang === lang)
    .sort((a, b) => (b.meta.game === meta.game) - (a.meta.game === meta.game) || b.meta.date.localeCompare(a.meta.date)).slice(0, 3);
  const jsonld = [
    { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: meta.title, description: meta.description, inLanguage: lang,
      datePublished: meta.date, dateModified: meta.updated || meta.date, mainEntityOfPage: url, image: `${SITE}/og-image.jpg`,
      author: { '@type': 'Organization', name: 'CLUTCH', url: SITE }, publisher: { '@type': 'Organization', name: 'CLUTCH', url: SITE } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'CLUTCH', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blog/` },
      { '@type': 'ListItem', position: 3, name: meta.title, item: url }] },
  ];
  if (faq.length) jsonld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  const ref = `blog-${meta.slug}`.slice(0, 60);
  const moreLink = meta.game !== 'all' ? ` <a href="${g.page[lang]}">${t.more(meta.game)}</a>.` : '';
  const body = `  <p class="crumbs"><a href="/">CLUTCH</a> / <a href="/blog/">Blog</a></p>
  <span class="tag">${esc(g.short)}</span>
  <h1>${esc(meta.title)}</h1>
  <p class="meta">${t.by} \u00b7 ${t.updated} <time datetime="${meta.updated || meta.date}">${meta.updated || meta.date}</time> \u00b7 ${readingMinutes(p.body)} ${t.min}</p>
  ${meta.lede ? `<p class="lede">${inline(meta.lede)}</p>` : ''}
  ${toc.length > 2 ? `<nav class="toc" aria-label="${t.toc}"><b>${t.toc}</b><ol>${toc.map(h => `<li><a href="#${h.id}">${inline(h.text)}</a></li>`).join('')}</ol></nav>` : ''}
  <article>
${html}
  </article>
  <section class="box">
    <h2>${esc(t.ctaH(meta.game))}</h2>
    <p>${t.ctaP}${moreLink}</p>
    <a class="cta" href="/?ref=${ref}">${esc(t.cta(meta.game))}</a>
    <p class="note">${t.note}</p>
  </section>
  ${related.length ? `<section class="related"><h2>${t.related}</h2><div class="cards">${related.map(card).join('')}</div></section>` : ''}`;
  return shell({ lang, title: `${meta.title} | CLUTCH`, description: meta.description, canonical: url, jsonld, body, game: meta.game });
}

export function renderIndex(posts) {
  const t = T.en, url = `${SITE}/blog/`;
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'Blog', name: 'CLUTCH Blog', url, description: t.indexDesc,
    blogPost: posts.map(p => ({ '@type': 'BlogPosting', headline: p.meta.title, url: `${SITE}/blog/${p.meta.slug}.html`, datePublished: p.meta.date })) }];
  const body = `  <h1>${t.indexH}</h1>
  <p class="lede">${t.indexLede}</p>
  <div class="list cards">${posts.map(card).join('\n')}</div>
  <section class="box">
    <h2>${t.ctaH('all')}</h2>
    <p>${t.ctaP}</p>
    <a class="cta" href="/?ref=blog-index">${t.cta('all')}</a>
    <p class="note">${t.note}</p>
  </section>`;
  return shell({ lang: 'en', title: t.indexTitle, description: t.indexDesc, canonical: url, jsonld, body, game: 'all' });
}

export function renderFeed(posts) {
  const items = posts.map(p => `  <item><title>${esc(p.meta.title)}</title><link>${SITE}/blog/${p.meta.slug}.html</link><guid>${SITE}/blog/${p.meta.slug}.html</guid><pubDate>${new Date(p.meta.date + 'T08:00:00Z').toUTCString()}</pubDate><description>${esc(p.meta.description)}</description></item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>CLUTCH Blog</title><link>${SITE}/blog/</link><description>${esc(T.en.indexDesc)}</description>\n${items}\n</channel></rss>\n`;
}

export function updateSitemap(xml, posts) {
  const block = ['  <!-- blog:start (generated by tools/build-blog.mjs) -->',
    `  <url>\n    <loc>${SITE}/blog/</loc>\n    <lastmod>${posts.map(p => p.meta.updated || p.meta.date).sort().pop() || ''}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    ...posts.map(p => `  <url>\n    <loc>${SITE}/blog/${p.meta.slug}.html</loc>\n    <lastmod>${p.meta.updated || p.meta.date}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`),
    '  <!-- blog:end -->'].join('\n');
  if (/<!-- blog:start[\s\S]*?<!-- blog:end -->/.test(xml)) return xml.replace(/  <!-- blog:start[\s\S]*?<!-- blog:end -->/, block);
  return xml.replace('</urlset>', `${block}\n</urlset>`);
}

export function loadPosts(dir = new URL('blog/posts/', ROOT)) {
  const errors = [], posts = [];
  for (const f of readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    errors.push(...checkCopy(src, f));
    const p = parseFrontMatter(src);
    const m = p.meta;
    for (const k of ['title', 'description', 'slug', 'lang', 'game', 'date']) if (!m[k]) errors.push(`${f}: missing ${k}`);
    if (m.slug && !/^[a-z0-9-]+$/.test(m.slug)) errors.push(`${f}: bad slug`);
    if (m.lang && !T[m.lang]) errors.push(`${f}: lang must be en or fr`);
    if (m.game && !GAMES[m.game]) errors.push(`${f}: unknown game ${m.game}`);
    if (m.description && m.description.length > 160) errors.push(`${f}: description over 160 chars (${m.description.length})`);
    if (m.draft === 'true') continue;
    posts.push(p);
  }
  posts.sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.meta.slug.localeCompare(b.meta.slug));
  return { posts, errors };
}

export function build({ write = true } = {}) {
  const { posts, errors } = loadPosts();
  if (errors.length) throw new Error('blog build failed:\n' + errors.join('\n'));
  const files = {};
  for (const p of posts) files[`blog/${p.meta.slug}.html`] = renderPost(p, posts);
  files['blog/index.html'] = renderIndex(posts);
  files['blog/feed.xml'] = renderFeed(posts);
  const smPath = new URL('sitemap.xml', ROOT);
  files['sitemap.xml'] = updateSitemap(existsSync(smPath) ? readFileSync(smPath, 'utf8') : '<urlset></urlset>', posts);
  if (write) for (const [rel, content] of Object.entries(files)) writeFileSync(new URL(rel, ROOT), content);
  return { posts, files };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { const { posts } = build(); console.log(`blog: built ${posts.length} post(s), index, feed and sitemap`); }
  catch (e) { console.error(e.message); process.exit(1); }
}
