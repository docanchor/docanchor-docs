# Docanchor website

The website for [Docanchor](https://github.com/docanchor/docanchor), served at
**https://docanchor.pages.dev/**. Docanchor itself, its docs, and its issues live in the
[main repository](https://github.com/docanchor/docanchor).

The website is the static `site/` folder: HTML, CSS, and JavaScript without dependencies or a build step.

| File | What it is |
|---|---|
| `index.html` | Landing page |
| `benchmarks/index.html` | Every benchmark, its limits, and the results that we withdrew |
| `docs/index.html` | Guide |
| `app.js` | The animated and interactive parts. They respect reduced motion |
| `recorded.js`, `llms-full.txt` | Written by `tools/record.py`. Do not edit |

`tools/record.py` runs the real checker on the examples of the page, and copies the benchmark results of the main
repository into the pages: the values marked with `data-n` and the tables between comments. Run it after each release:

```text
python3 tools/record.py ../docanchor   # a clone of docanchor/docanchor
```

Do not type a benchmark number into a page. The prose must agree with the `README.md` of the main repository.
To look at the site, run `python3 -m http.server --directory site`.
The site is served from Cloudflare Pages (project `docanchor`). GitHub Pages is not used.

## How it deploys

The [deploy workflow](.github/workflows/deploy.yml) runs on every push to `main`
that changes `site/`, and on demand. It uploads `site/` with a pinned Wrangler version.

It needs two secrets, set on the `docanchor` organization or on this repository. Without them it
skips with a notice.

1. `CLOUDFLARE_ACCOUNT_ID`: the account ID that `npx wrangler@4.159.0 whoami` prints.
2. `CLOUDFLARE_API_TOKEN`: in the Cloudflare dashboard, open **My Profile → API Tokens →
   Create Token → Create Custom Token**, give it the account permission **Pages Write** (older
   dashboards call it **Cloudflare Pages → Edit**), and create it. Store it without echoing it:
   `gh secret set CLOUDFLARE_API_TOKEN --org docanchor --repos docanchor-docs` (the command prompts
   for the value).

Create the Cloudflare Pages project once, after `npx wrangler@4.159.0 login`; the workflow does
not create it:

```text
npx wrangler@4.159.0 pages project create docanchor --production-branch main --force
```

Wrangler now sends new Pages projects to Workers. `--force` keeps the project on Pages, with the
`pages.dev` address; later commands need no flag. The `docanchor` project already exists.

To deploy by hand, run from the repository root:

```text
npx wrangler@4.159.0 pages deploy site --project-name docanchor --branch main
```

`site/_headers` sets security and cache headers on Cloudflare Pages.

## Absolute URLs

Internal links, assets, and scripts are relative. Only these lines hold the site URL; change all
of them if the site moves, for example to a custom domain:

- `site/index.html`: lines marked `site-url` (canonical, `og:url`, `og:image`, `twitter:image`)
  and the `url` in the `SoftwareApplication` JSON-LD.
- `site/docs/index.html` and `site/benchmarks/index.html`: the lines marked `site-url`.
- `site/llms.txt`, `site/sitemap.xml` (`<loc>`) and `site/robots.txt` (`Sitemap:`).
- The main repository's `README.md` (Website link), and the website field of both repositories
  (`gh repo edit --homepage <url>`).

A custom domain can be added later in **Workers & Pages → docanchor → Custom domains**.

## Search engines and agents

- `robots.txt` allows every crawler, including AI search and agent crawlers, and lists the sitemap.
- `llms.txt` and `llms-full.txt` give agents a short and a full plain-text summary.
- The page has `SoftwareApplication` structured data.
- **IndexNow** (Bing, Yandex, Seznam, Naver, and others): the key file is
  `site/af83e24b5969ec49b7603348dc2605b2.txt`. After a deployment that changes content, notify them:

  ```text
  curl "https://api.indexnow.org/indexnow?url=https://docanchor.pages.dev/&key=af83e24b5969ec49b7603348dc2605b2"  # gitleaks:allow (public IndexNow key, served as a file)
  ```

- **Google** does not support IndexNow. Verify the site in Google Search Console as a
  **URL prefix** property for `https://docanchor.pages.dev/`, with the HTML file
  `site/google4dcafa1fef06d189.html` (it verified the old address the same way).
  `site/_redirects` serves it at its exact URL, because Cloudflare Pages otherwise redirects `.html` URLs. Keep the file byte-exact and deployed;
  removing it un-verifies the property. The sitemap to submit is `https://docanchor.pages.dev/sitemap.xml`.
- **Bing Webmaster Tools** can import the verified site from Search Console.

## The name

The project was called Archlens until December 2026. Other, unrelated projects use that name, so
the site, the repository, and the plugin moved to Docanchor. The old Cloudflare Pages project,
`archlens-docs`, gets one last deployment of the `redirect/` folder, which sends every path to the
new address with a 301:

```text
npx wrangler@4.159.0 pages deploy redirect --project-name archlens-docs --branch main
```

## Checks before publishing

- `node --check site/app.js`
- Serve `site/` locally (`python3 -m http.server` inside it) and check both themes at desktop and
  360 px width, with and without reduced motion.
- Every `href="#..."` target exists, and every local asset returns 200.
- Click every example: the five edits in each language, both kinds of link, the six steps, and the diagram.
- With JavaScript off, the page still shows the static content and no dead controls.
