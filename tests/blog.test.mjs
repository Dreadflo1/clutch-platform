// Blog builder: Markdown subset, copy rules (banned words, emoji), JSON-LD, sitemap block,
// and the committed HTML matching a fresh build (so nobody ships a stale page).
import assert from 'assert';
import { readFileSync } from 'node:fs';
const B = await import(process.cwd() + '/tools/build-blog.mjs');
let pass = 0; const t = async (n, f) => { await f(); pass++; console.log('ok', n); };

await t('front matter parses keys and body', () => {
  const { meta, body } = B.parseFrontMatter('---\ntitle: A: b\nlang: en\n---\n## Hi\n');
  assert.equal(meta.title, 'A: b'); assert.equal(meta.lang, 'en'); assert.equal(body.trim(), '## Hi');
});

await t('markdown subset renders headings, lists, inline', () => {
  const { html, toc } = B.mdToHtml('## One two\n\n1. **a**\n2. `b`\n\n- [x](/y)\n\ntext *em*\n\n> quote');
  assert.match(html, /<h2 id="one-two">One two<\/h2>/);
  assert.match(html, /<ol><li><strong>a<\/strong><\/li><li><code>b<\/code><\/li><\/ol>/);
  assert.match(html, /<ul><li><a href="\/y">x<\/a><\/li><\/ul>/);
  assert.match(html, /<p>text <em>em<\/em><\/p>/);
  assert.match(html, /<blockquote><p>quote<\/p><\/blockquote>/);
  assert.deepEqual(toc, [{ id: 'one-two', text: 'One two' }]);
});

await t('html is escaped and unsafe links are neutralised', () => {
  const { html } = B.mdToHtml('<script>x</script> [a](javascript:alert(1)) [b](https://ext.example)');
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('javascript:'));
  assert.match(html, /href="https:\/\/ext.example" target="_blank" rel="noopener"/);
});

await t('FAQ section becomes question/answer pairs', () => {
  const { faq } = B.mdToHtml('## FAQ\n\n### Q one?\n\nAnswer **one**.\n\n### Q two?\n\nTwo.\n\n## After\n\n### Not a q\n\nx');
  assert.deepEqual(faq, [{ q: 'Q one?', a: 'Answer one.' }, { q: 'Q two?', a: 'Two.' }]);
});

await t('copy check flags banned words and emoji, not lookalikes', () => {
  assert.equal(B.checkCopy('Place your bets now').length, 1);
  assert.equal(B.checkCopy('real stakes here').length, 1);
  assert.equal(B.checkCopy('no gambling').length, 1);
  assert.equal(B.checkCopy('win \u{1F3C6}').length, 1);
  assert.equal(B.checkCopy('better players, between rounds, mise \u00e0 jour, tournoi Paris').length, 0);
});

await t('sitemap block is inserted once and replaced on rebuild', () => {
  const posts = [{ meta: { slug: 'a', date: '2026-12-01' } }];
  const once = B.updateSitemap('<urlset>\n</urlset>', posts);
  const twice = B.updateSitemap(once, [...posts, { meta: { slug: 'b', date: '2026-12-02' } }]);
  assert.equal((twice.match(/blog:start/g) || []).length, 1);
  assert.match(twice, /blog\/b\.html/); assert.match(twice, /<lastmod>2026-12-02<\/lastmod>/);
});

await t('every post builds with BlogPosting, breadcrumbs, canonical and a tracked CTA', () => {
  const { posts, files } = B.build({ write: false });
  assert.ok(posts.length >= 1);
  for (const p of posts) {
    const html = files[`blog/${p.meta.slug}.html`];
    assert.match(html, /"@type":"BlogPosting"/);
    assert.match(html, /"@type":"BreadcrumbList"/);
    assert.match(html, new RegExp(`rel="canonical" href="https://www.clutch.best/blog/${p.meta.slug}.html"`));
    assert.match(html, new RegExp(`href="/\\?ref=blog-${p.meta.slug}"`));
    assert.ok(!/ratingValue|aggregateRating/.test(html), 'no ratings in structured data');
    assert.equal(B.checkCopy(html.replace(/<meta name="clutch:classification"[^>]*>/, '')).length, 0, 'generated page is clean');
  }
});

await t('committed blog files match a fresh build', () => {
  const { files } = B.build({ write: false });
  for (const [rel, content] of Object.entries(files)) assert.equal(readFileSync(rel, 'utf8'), content, `${rel} is stale: run node tools/build-blog.mjs`);
});

console.log(`blog: ${pass}/8 passed`);
