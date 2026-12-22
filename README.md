# plated web viewer

A stateless web page that shows [plated](https://github.com/simonhoellein/plated) recipes in the browser. Anyone with a link can read a recipe or print it as a card, without installing plated.

- **Recipe mode**: a responsive reading view for phones and desktops.
- **Print mode**: the actual plated cards in A4, A5 or A6, using the default plated card style. Print them or save them as PDF from the browser.
- **PDF**: save what's on screen as a PDF named after the recipe: the cards at the chosen paper size in print mode, the reading view in recipe mode. It uses the browser's print dialog ("Save as PDF"), so text stays sharp and the fonts are embedded.
- **Open file**: open or drop a `.plated.json` file. The file never leaves the browser. Files from plated's **Export as plated file** show their category name and colour, even for custom categories.
- **Copy link / Download**: pass the recipe on, or save it as a `.plated.json` file to import into plated. The download includes the category name and colour, so plated keeps the category on import.

## How links work

In plated, right-click a recipe and choose **Copy share link**. The link looks like this:

```
https://plated.example.com/#v1.<compressed recipe>
```

The recipe and its category name and colour are compressed with deflate and base64url-encoded into the URL fragment, the part after `#`. Browsers never send the fragment to the server, so the server only ever delivers the same static files and doesn't know which recipe you are looking at. Nothing is stored and there is no backend. The page makes no network requests besides its own files. The CSP sets `connect-src 'none'`.

`?mode=print` in front of the `#` opens the link straight in print mode.

Links grow with the recipe. Typical recipes stay around 1–3 KB. plated warns when a link gets longer than 8000 characters, because some chat apps cut long links.

Card style and custom categories stay in your plated library and aren't part of the link. The viewer always uses the default style. Recipes in a custom category keep their category name and colour.

## Development

```sh
npm install
npm start          # http://localhost:8080 (PORT=… to change)
npm test
```

There's no build step. `public/` is served as is.

### Shared code from plated

The card renderer, the data model and the link codec come from plated and are copied to `public/vendor/plated/`. Don't edit them there. `plated.json` pins the plated commit or branch they come from.

```sh
npm run sync                          # fetch the pinned ref from GitHub and copy the files
npm run sync -- --from ../plated      # copy from a local checkout instead
npm run check                         # fail if public/vendor differs from the pinned ref (CI runs this)
```

`npm run sync` also generates `public/vendor/fonts/` from the `@fontsource` packages.

The **Update plated** workflow (`.github/workflows/update-plated.yml`) keeps the pin on the latest plated release. When plated publishes a release, its **Notify plated-web** workflow sends a `repository_dispatch`. The workflow then sets `ref` to the release tag, runs `npm run sync`, `npm run check` and `npm test`, opens a pull request and starts CI on it. It also runs once a day and by hand, closes older update pull requests and ignores drafts and pre-releases. It needs *Allow GitHub Actions to create and approve pull requests* under Settings → Actions → General.

## Hosting

The viewer is plain static files, so any static host works. Serve them with the security headers from `scripts/headers.js`. `nginx/security-headers.conf` and `public/_headers` contain the same headers, and `npm test` checks that the three match.

### Docker

```sh
docker run -d -p 8080:8080 ghcr.io/simonhoellein/plated-web:main
# or from Docker Hub
docker run -d -p 8080:8080 simonhoellein/plated-web:main
```

The image is built from the `Dockerfile` (unprivileged nginx on port 8080) by the `Docker` workflow on every push to `main` and for `v*` tags. It goes to GHCR and, when the repository variable `DOCKER_USER` and the secret `DOCKER_KEY` (a Docker Hub access token with read & write access) are set, to Docker Hub. Put it behind a reverse proxy that terminates TLS: browsers only allow the clipboard (Copy link) on HTTPS and `localhost`.

To build locally:

```sh
docker build -t plated-web .
```

### Cloudflare

`wrangler.toml` deploys `public/` as Workers static assets, and `public/_headers` sets the headers.

```sh
npx wrangler deploy
```

Or run the **Deploy to Cloudflare** workflow by hand. It needs the repository secrets `CLOUDFLARE_API_TOKEN` (permission *Workers Scripts: Edit*) and `CLOUDFLARE_ACCOUNT_ID`.

Cloudflare Pages works too: `npx wrangler pages deploy public --project-name plated-web`.

### Point plated at your viewer

In plated, open **Settings → General → Web viewer for links** and enter the address of your viewer, for example `https://recipes.example.org`. Copied links use that address from then on.

## License

MIT, see [LICENSE](LICENSE). The files in `public/vendor/plated/` are from plated (MIT). Fonts in `public/vendor/fonts/` are under their own licences (SIL OFL), see the `@fontsource` packages.
