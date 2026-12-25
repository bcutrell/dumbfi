"""Checks that site/tax-dashboard shows the same figures as the Dash dashboard."""

import json
import runpy
import shutil
import subprocess
from pathlib import Path

import pytest

from dumbfi.dashboard.app import _build_lot_chart, _build_return_chart, _build_ticker_chart
from dumbfi.dashboard.data import build_snapshots

REPO_ROOT = Path(__file__).resolve().parents[3]
SITE = REPO_ROOT / "site" / "tax-dashboard"
DUMP_JS = """
const site = process.argv[1];
const T = require(site + "/lots.js");
const days = T.buildSnapshots(require(site + "/prices.js"));
for (const s of days) {
  s.colors = Object.fromEntries(T.TICKERS.map((t) => [t, T.gainColor(t, s.gains[t])]));
  for (const l of s.lots) l.color = T.gainColor(l.ticker, l.gainPct);
}
console.log(JSON.stringify(days));
"""


@pytest.fixture(scope="module")
def python_days():
    return build_snapshots()[0]


@pytest.fixture(scope="module")
def site_days():
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    result = subprocess.run(
        [node, "-e", DUMP_JS, str(SITE)], capture_output=True, text=True, check=True
    )
    return json.loads(result.stdout)


def approx(values):
    return pytest.approx(values, rel=1e-9, abs=1e-9)


def test_prices_match_csv():
    """If this fails, run python/scripts/export_dashboard_prices.py."""
    script = runpy.run_path(str(REPO_ROOT / "python/scripts/export_dashboard_prices.py"))
    assert (SITE / "prices.js").read_text(encoding="utf-8") == script["render"]()


def test_snapshots_match(python_days, site_days):
    assert [d["date"] for d in site_days] == [d.date for d in python_days]
    for js, py in zip(site_days, python_days):
        assert js["totalValue"] == approx(py.total_value)
        assert js["weights"] == approx(py.weights)
        assert js["drift"] == approx(py.drift)
        assert len(js["lots"]) == len(py.lots)
        for a, b in zip(js["lots"], py.lots):
            assert (a["ticker"], a["lotIndex"], a["isLongTerm"]) == (
                b.ticker,
                b.lot_index,
                b.is_long_term,
            )
            assert [a["value"], a["weight"], a["gainPct"]] == approx([b.value, b.weight, b.gain_pct])


def test_charts_match(python_days, site_days):
    for trace in _build_ticker_chart(python_days, False).data:
        assert [d["weights"][trace.name] * 100 for d in site_days] == approx(list(trace.y))
        assert [d["gains"][trace.name] for d in site_days] == approx(list(trace.customdata))
        assert [d["colors"][trace.name] for d in site_days] == list(trace.marker.color)

    for i, trace in enumerate(_build_lot_chart(python_days, False).data):
        assert [d["lots"][i]["weight"] * 100 for d in site_days] == approx(list(trace.y))
        assert [d["lots"][i]["color"] for d in site_days] == list(trace.marker.color)

    returns = _build_return_chart(python_days).data[0]
    assert [d["returnPct"] for d in site_days] == approx(list(returns.y))
