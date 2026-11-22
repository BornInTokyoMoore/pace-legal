# pace-legal

Static site and legal documents for Pace (https://usepace.fit), deployed by Cloudflare Workers Builds when `main` is pushed.

## Structure

- `index.html`, `styles.css`, `assets/`: the home page, shared styling, fonts and images
- `source/`: canonical policy Markdown sources (the source of truth for the legal pages)
- `build.py` and `template.html`: generate `privacy.html`, `health-privacy.html` and `terms.html` from `source/`
- `.assetsignore`: the allowlist of files Cloudflare uploads. Nothing else in this repository is served.

## Updating policies

1. Edit the Markdown files in `source/`.
2. Run `python3 build.py` (needs the `markdown` package, see `requirements.txt`).
3. Review the regenerated HTML, then commit and push.

## Publishing a new file

Add a `!/path/to/file` line to `.assetsignore`. A file that is not listed there is not uploaded, so a forgotten line gives a 404 for that file and never exposes anything else.

## Deployment

`wrangler.toml` serves the repository root as static assets, filtered by `.assetsignore`. No build command is needed. The deploy command in the Worker's build settings should be the default, `npx wrangler deploy`, with no `--assets` flag.

## Operator

Born in Tokyo Digital LLC · EIN 42-2068679
