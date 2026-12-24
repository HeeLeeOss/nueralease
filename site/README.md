# The Nueralease site

The site is a set of static files made from `spec/README.md`, `spec/schemas/` and `registry/declarations/`. It shows what was declared. It does not certify that anything is safe.

With Node.js 20.19 or later installed, in the repository's main folder:

```
npm ci
npm run site:build         # writes the site to _site/, which is not committed
npm run site:test          # builds the site in a temporary folder and tests it
npm run site:screenshots   # retakes test/screenshots/ (needs Chrome or Chromium)
```

`npm test` includes the site tests. To look at the site, open `_site/index.html` in a browser.

## Pages

| Address | Content |
|---|---|
| `index.html` | What the project is, how to read a declaration, and the list of declarations |
| `spec/index.html` | The specification |
| `declarations/<hex>/index.html` | One declaration. `<hex>` is the name of its registry folder |

Links between pages are relative, so the site works at any address.

## Reading channels for models

The same build writes plain files for models to read.

| Address | Content |
|---|---|
| `llms.txt` | A short guide with links to everything below, laid out as [llmstxt.org](https://llmstxt.org) describes |
| `llms-full.txt` | `llms.txt` followed by the markdown copy of every page |
| `<page>.md` | A markdown copy of each page, for example `index.html.md` and `declarations/<hex>/index.html.md` |
| `index.json` | Every declaration with its id, verifiability and verdict, and the addresses of its page and markdown copy |
| `spec/v0.1/<name>.schema.json` | Each schema, unchanged, at the address in its `$id` |
| `.well-known/nueralease.json` | The project's own well-known file. The project runs no agents, so it lists no keys and no declarations |

These files use full addresses under `https://heeleeoss.github.io/nueralease/` (`SITE` in `scripts/channels.mjs`), so their links still work when a file is read on its own. In the markdown copies, text from a declaration or a reviewer is always in a code span or a code block.

## Files

- `scripts/site.mjs` reads the registry and writes the pages. It stops if any declaration fails `registry-check`.
- `scripts/channels.mjs` makes the reading channels.
- `site/templates.mjs` holds the page templates, and `site/style.css` the styles.
- `scripts/site-screenshots.mjs` takes the screenshots.

## Rules the pages keep

- Everything is in the HTML as served. There are no scripts.
- Every page carries the statement that the site certifies nothing as safe.
- A page shows the flag *The two explanations disagree* only when the verdict is `disagree`, and the label *not human-verifiable* only when the format is `opaque`. A page can have both.
- Text from a declaration is shown as text. Web addresses in it are not made into links. In an independent explanation, markdown works for paragraphs, lists, emphasis, code and tables; links, images, headings and HTML are shown as typed.
- *Invented example* is shown when a declaration has `"example": true` under `ext`. This is a habit of the seeded declarations, not part of the specification.
- Every key is marked *unverified key*, because this registry does not check who holds a key.

## Tools used

[markdown-it](https://github.com/markdown-it/markdown-it) (MIT) turns markdown into HTML when the site is built. It is a development tool and is not copied into the repository or the site.
