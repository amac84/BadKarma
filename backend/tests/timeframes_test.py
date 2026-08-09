"""Lightweight unit checks that do not require third-party packages."""

from datetime import datetime, timezone
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.utils.timeframes import get_date_range, normalize_timeframe


def test_normalize_timeframe_aliases():
    assert normalize_timeframe("qtd") == "QTD"
    assert normalize_timeframe("YTD") == "YTD"
    assert normalize_timeframe("4w") == "4w"


def test_get_date_range_qtd_and_all():
    now = datetime(2026, 8, 5, 12, 0, tzinfo=timezone.utc)
    start, end = get_date_range("qtd", now=now)
    assert start == datetime(2026, 7, 1, tzinfo=timezone.utc)
    assert end == now
    assert get_date_range("all", now=now) is None


if __name__ == "__main__":
    test_normalize_timeframe_aliases()
    test_get_date_range_qtd_and_all()
    print("timeframe checks passed")
