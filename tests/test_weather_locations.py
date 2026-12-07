import json
import unittest
from pathlib import Path

from earth.weather.models import GeoLocation


class WeatherLocationConfigTests(unittest.TestCase):
    def test_default_location_config_matches_ingestion_input(self):
        path = Path(__file__).resolve().parents[1] / "config" / "weather_locations.json"
        payload = json.loads(path.read_text(encoding="utf-8"))
        locations = [GeoLocation(**item) for item in payload]
        self.assertGreaterEqual(len(locations), 1)
        self.assertTrue(all(item.name for item in locations))

    def test_example_location_config_remains_loadable(self):
        path = (
            Path(__file__).resolve().parents[1]
            / "config"
            / "weather_locations.example.json"
        )
        payload = json.loads(path.read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(payload), 1)


if __name__ == "__main__":
    unittest.main()
