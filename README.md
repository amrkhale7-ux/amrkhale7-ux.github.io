# oyka website

Served by GitHub Pages at https://amrkhale7-ux.github.io (branch `main`, root). Page text, design and the file list live in `settings.json` and `library.json`, edited from `/admin` (`admin.html` + `cms-config.yml`, Sveltia CMS, GitHub backend).

- PDFs go to `files/` and covers to `covers/`; the admin panel creates these folders itself.
- GitHub Pages runs no build step, so the link-preview tags in `index.html` are written by hand. `build.js` and `netlify.toml` are only used if the site is ever hosted on Netlify again.
