from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Literal

Timeframe = Literal["1w", "4w", "QTD", "YTD", "all"]
# Accept both canonical and lowercase quarter/year aliases from the UI.
TIMEFRAME_REGEX = "^(1w|4w|QTD|YTD|qtd|ytd|all)$"

_TIMEFRAME_ALIASES = {
    "1w": "1w",
    "4w": "4w",
    "qtd": "QTD",
    "ytd": "YTD",
    "all": "all",
}


def normalize_timeframe(timeframe: str) -> Timeframe:
    """Normalize client timeframe values (e.g. qtd/ytd) to canonical API values."""
    key = timeframe.strip().lower()
    if key not in _TIMEFRAME_ALIASES:
        raise ValueError(f"Unsupported timeframe: {timeframe}")
    return _TIMEFRAME_ALIASES[key]  # type: ignore[return-value]


def get_date_range(timeframe: str, now: datetime | None = None) -> tuple[datetime, datetime] | None:
    """Return [start, end] UTC datetimes for supported report timeframes."""
    normalized = normalize_timeframe(timeframe)
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)

    if normalized == "all":
        return None
    if normalized == "1w":
        start_date = current - timedelta(weeks=1)
    elif normalized == "4w":
        start_date = current - timedelta(weeks=4)
    elif normalized == "QTD":
        quarter_index = (current.month - 1) // 3
        start_date = datetime(current.year, quarter_index * 3 + 1, 1, tzinfo=timezone.utc)
    elif normalized == "YTD":
        start_date = datetime(current.year, 1, 1, tzinfo=timezone.utc)
    else:
        raise ValueError(f"Unsupported timeframe: {timeframe}")

    return start_date, current
