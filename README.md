# oyka website

Served by GitHub Pages at https://amrkhale7-ux.github.io (branch `main`, root). Page text, design and the file list live in `settings.json` and `library.json`, edited from `/admin` (`admin.html` + `cms-config.yml`, Sveltia CMS, GitHub backend).

- PDFs go to `files/` and covers to `covers/`; the admin panel creates these folders itself.
- GitHub Pages runs no build step, so the link-preview tags in `index.html` are written by hand. `build.js` and `netlify.toml` are only used if the site is ever hosted on Netlify again.

## Identity
- Logo: `oyka-logo.svg` (the same wordmark is built into `index.html`). Writing `oyka` as the logo name in the panel shows it.
- Colours follow the Egypt + Saudi identity: burgundy, olive, gold and ivory. Titles use Unbounded, Arabic text uses Cairo.
- If a file has no cover, the page draws the PDF's first page as its cover in the browser, using pdf.js in `/pdfjs/` (Apache-2.0).
- Icons: game-icons.net (CC BY 3.0), credited in the footer.
