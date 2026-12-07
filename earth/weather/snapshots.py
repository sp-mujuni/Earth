"""Selection of current forecast snapshots for the global city view."""
from __future__ import annotations

from collections.abc import Iterable, Mapping
from datetime import datetime, timezone
from typing import Any

SnapshotKey = tuple[str, float, float]


def _timestamp(value: str) -> datetime:
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        raise ValueError("forecast timestamps must be timezone-aware")
    return parsed.astimezone(timezone.utc)


def _is_preferred(candidate: dict[str, Any], current: dict[str, Any], now: datetime) -> bool:
    """Prefer the latest valid hour at or before now, then the nearest future hour."""
    candidate_valid = _timestamp(candidate["valid_at"])
    current_valid = _timestamp(current["valid_at"])
    candidate_is_past = candidate_valid <= now
    current_is_past = current_valid <= now

    if candidate_is_past != current_is_past:
        return candidate_is_past
    if candidate_valid != current_valid:
        return candidate_valid > current_valid if candidate_is_past else candidate_valid < current_valid

    return _timestamp(candidate["issued_at"]) > _timestamp(current["issued_at"])


def select_current_snapshots(
    rows: Iterable[Mapping[str, Any]],
    now: datetime,
) -> dict[SnapshotKey, dict[str, Any]]:
    """Return one current snapshot per location.

    The latest valid hour at or before ``now`` wins. When no past or current hour
    is available, the nearest upcoming hour is used instead. The newest issue wins
    when multiple records share the same valid hour.
    """
    if now.tzinfo is None or now.utcoffset() is None:
        raise ValueError("now must be timezone-aware")
    moment = now.astimezone(timezone.utc)
    selected: dict[SnapshotKey, dict[str, Any]] = {}
    for row in rows:
        record = dict(row)
        key = (record["location_name"], record["latitude"], record["longitude"])
        current = selected.get(key)
        if current is None or _is_preferred(record, current, moment):
            selected[key] = record
    return selected
