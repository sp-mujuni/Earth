import unittest
from datetime import datetime, timezone

from earth.weather.snapshots import select_current_snapshots

NOW = datetime(2026, 12, 7, 20, 15, tzinfo=timezone.utc)


def snapshot(
    valid_at: str,
    issued_at: str = "2026-12-07T19:00:00+00:00",
    *,
    name: str = "Kampala",
    latitude: float = 0.3476,
    longitude: float = 32.5825,
    temperature_c: float = 20.0,
) -> dict:
    return {
        "location_name": name,
        "latitude": latitude,
        "longitude": longitude,
        "valid_at": valid_at,
        "issued_at": issued_at,
        "temperature_c": temperature_c,
    }


class ForecastSnapshotTests(unittest.TestCase):
    def test_prefers_latest_valid_hour_not_the_earliest_in_window(self):
        rows = [
            snapshot("2026-12-07T14:00:00+00:00", temperature_c=14.0),
            snapshot("2026-12-07T18:00:00+00:00", temperature_c=18.0),
            snapshot("2026-12-07T20:00:00+00:00", temperature_c=20.0),
            snapshot("2026-12-07T23:00:00+00:00", temperature_c=23.0),
        ]
        selected = select_current_snapshots(rows, NOW)
        self.assertEqual(selected[("Kampala", 0.3476, 32.5825)]["temperature_c"], 20.0)

    def test_falls_back_to_nearest_upcoming_hour(self):
        rows = [
            snapshot("2026-12-07T22:00:00+00:00", temperature_c=22.0),
            snapshot("2026-12-07T21:00:00+00:00", temperature_c=21.0),
        ]
        selected = select_current_snapshots(rows, NOW)
        self.assertEqual(selected[("Kampala", 0.3476, 32.5825)]["temperature_c"], 21.0)

    def test_newest_issue_wins_for_the_same_valid_hour(self):
        rows = [
            snapshot(
                "2026-12-07T20:00:00+00:00",
                "2026-12-07T18:00:00+00:00",
                temperature_c=19.0,
            ),
            snapshot(
                "2026-12-07T20:00:00+00:00",
                "2026-12-07T19:30:00+00:00",
                temperature_c=20.0,
            ),
        ]
        selected = select_current_snapshots(rows, NOW)
        self.assertEqual(selected[("Kampala", 0.3476, 32.5825)]["temperature_c"], 20.0)

    def test_each_location_is_selected_independently(self):
        rows = [
            snapshot("2026-12-07T20:00:00+00:00", temperature_c=20.0),
            snapshot(
                "2026-12-07T20:00:00+00:00",
                name="Nairobi",
                latitude=-1.2921,
                longitude=36.8219,
                temperature_c=17.0,
            ),
        ]
        selected = select_current_snapshots(rows, NOW)
        self.assertEqual(len(selected), 2)
        self.assertEqual(selected[("Nairobi", -1.2921, 36.8219)]["temperature_c"], 17.0)

    def test_naive_now_is_rejected(self):
        with self.assertRaises(ValueError):
            select_current_snapshots([], datetime(2026, 12, 7, 20, 15))


if __name__ == "__main__":
    unittest.main()
