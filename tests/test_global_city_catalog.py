import json
import unittest
from pathlib import Path


class GlobalCityCatalogTests(unittest.TestCase):
    def test_catalog_has_broad_global_coverage_and_valid_coordinates(self):
        path = Path(__file__).resolve().parents[1] / "config" / "global_major_cities.json"
        cities = json.loads(path.read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(cities), 50)
        names = [item["name"] for item in cities]
        self.assertEqual(len(names), len(set(names)))
        for city in cities:
            self.assertTrue(city["name"])
            self.assertTrue(city["country"])
            self.assertGreaterEqual(city["latitude"], -90)
            self.assertLessEqual(city["latitude"], 90)
            self.assertGreaterEqual(city["longitude"], -180)
            self.assertLessEqual(city["longitude"], 180)
            self.assertTrue(city["timezone_name"])


if __name__ == "__main__":
    unittest.main()
