# DumbFi

A goofy collection of finance games and tools. You might learn something by accident.

![The DumbFi home page](docs/home-page.png)

It all lives on one website: plain HTML, CSS and JavaScript in `site/`, with no build step.

## Run it

```bash
git clone https://github.com/bcutrell/dumbfi.git
cd dumbfi
make site
```

Then open <http://localhost:8000>.

## What's in `site/`

| Path | What it is |
| --- | --- |
| `index.html`, `home.css`, `home.js` | The home page |
| `assets/` | The shared look: colors, cards, buttons, font and moving background |
| `games/showdown/` | Beat the Legends |
| `rebalance/` | Rebalance Rumble |
| `tax-dashboard/` | Tax Lot Dashboard |
| `how-it-works/` | How the sausage is made: data sources, tests, shortcuts and AI. Update it when a tool's numbers or rules change |

A tool's card on the home page says "In progress" until its folder has an `index.html`. Then it turns into "Playable" by itself.

To add a tool, make a folder with an `index.html`, link `assets/dumbfi.css`, and copy one of the `<article data-page="…">` cards on the home page.

## Publishing

Every push to `main` that changes `site/` is published by `.github/workflows/pages.yml`. It needs GitHub Pages switched on once: Settings → Pages → Source → GitHub Actions.

## Older experiments

`python/` and `go/` hold the earlier versions of these ideas. They are being replaced by the website.

## Disclaimer

This is not financial advice. It's not even good comedy.
