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

To add a tool, make a folder with an `index.html`, link `assets/dumbfi.css`, and copy one of the `<article>` cards on the home page. Its link preview picture goes in `assets/previews/`.

## Publishing

Every push to `main` that changes `site/` is published by `.github/workflows/pages.yml`, but only if the tests pass. It needs GitHub Pages switched on once: Settings → Pages → Source → GitHub Actions.

## Tests and data

`make test` runs the money math tests with Node 22 or newer. There is nothing to install. They also run on every pull request that changes the site.

`make game-data` downloads market history again and rewrites the game's data file. `data/sample_prices.csv` holds the 2024 prices behind the Tax Lot Dashboard.

This site grew out of earlier Python and Go experiments. The [last version with that code](https://github.com/bcutrell/dumbfi/tree/18234155fadffdb899e0108a7525e56b7e80eacd) is still here to poke at.

## Disclaimer

This is not financial advice. It's not even good comedy.
