// بيتشغل على Netlify مع كل حفظ: بيحط عنوان ووصف وصورة المعاينة من content/settings.json جوه الصفحة.
// لو حصلت أي مشكلة بيسيب الصفحة زي ما هي والموقع يفضل شغال.
const fs = require('fs');
try {
  const s = JSON.parse(fs.readFileSync('content/settings.json', 'utf8'));
  const site = s.site || {}, share = s.share || {};
  const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let url = String(site.url || '').trim().replace(/\/+$/, '');
  if (!/^https:\/\/[^\/\s"<>]+$/.test(url)) url = 'https://oyka.netlify.app';
  const abs = p => { p = String(p || '').trim(); return /^https:\/\//.test(p) ? p : /^\/(?!\/)/.test(p) ? url + p : url + '/og.jpg'; };
  const title = site.title || 'oyka', desc = site.description || '';
  const meta = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${esc(url)}/">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc((s.brand || {}).logo_text || 'oyka')}">`,
    `<meta property="og:title" content="${esc(share.title || title)}">`,
    `<meta property="og:description" content="${esc(share.description || desc)}">`,
    `<meta property="og:url" content="${esc(url)}/">`,
    `<meta property="og:image" content="${esc(abs(share.image))}">`,
    `<meta property="og:locale" content="ar_EG">`,
    `<meta name="twitter:card" content="summary_large_image">`
  ].join('\n');
  const html = fs.readFileSync('index.html', 'utf8');
  const re = /<!--meta:start-->[\s\S]*?<!--meta:end-->/;
  if (!re.test(html)) throw new Error('markers missing');
  fs.writeFileSync('index.html', html.replace(re, `<!--meta:start-->\n${meta}\n<!--meta:end-->`));
  fs.writeFileSync('robots.txt', `User-agent: *\nDisallow: /admin/\nSitemap: ${url}/sitemap.xml\n`);
  fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(url)}/</loc></url></urlset>\n`);
  console.log('oyka build: meta updated for', url);
} catch (e) {
  console.log('oyka build: skipped (' + e.message + '), page left as is');
}
