from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Literal

Timeframe = Literal["1w", "4w", "QTD", "YTD", "all"]
TIMEFRAME_REGEX = "^(1w|4w|QTD|YTD|all)$"


def get_date_range(timeframe: Timeframe, now: datetime | None = None) -> tuple[datetime, datetime] | None:
    """Return [start, end] UTC datetimes for supported report timeframes."""
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)

    if timeframe == "all":
        return None
    if timeframe == "1w":
        start_date = current - timedelta(weeks=1)
    elif timeframe == "4w":
        start_date = current - timedelta(weeks=4)
    elif timeframe == "QTD":
        quarter_index = (current.month - 1) // 3
        start_date = datetime(current.year, quarter_index * 3 + 1, 1, tzinfo=timezone.utc)
    elif timeframe == "YTD":
        start_date = datetime(current.year, 1, 1, tzinfo=timezone.utc)
    else:
        raise ValueError(f"Unsupported timeframe: {timeframe}")

    return start_date, current
