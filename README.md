# oyka website

Static site, no build step. Page text, design and file list live in `content/settings.json` and `content/library.json`, edited from `/admin` (Sveltia CMS, GitHub backend).

- PDFs: `files/`  ·  cover images: `covers/`
- `backend.repo` in `admin/config.yml` is `amrkhale7-ux/oyka`.
- If the Netlify address is not oyka.netlify.app, change it in `index.html` (canonical, og tags), `robots.txt`, `sitemap.xml` and `admin/config.yml`.

- build.js runs on Netlify on every save and writes the link-preview tags, robots.txt and sitemap.xml from content/settings.json.
