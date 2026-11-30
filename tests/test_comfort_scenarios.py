import unittest

from earth.weather.comfort import ComfortTarget, build_comfort_scenario


class ComfortScenarioTests(unittest.TestCase):
    def test_hot_conditions_produce_adaptation_target_not_weather_control(self):
        result = build_comfort_scenario({
            "temperature_c": 39.5,
            "wind_speed_kmh": 12.0,
            "relative_humidity_pct": 45.0,
            "precipitation_mm": 0.0,
        })
        self.assertEqual(result["target_temperature_c"], 26.0)
        self.assertFalse(result["physical_weather_control"])
        self.assertEqual(result["scenario_type"], "counterfactual_comfort_planning_target")
        self.assertTrue(result["recommended_adaptations"])

    def test_cold_and_wind_extremes_are_flagged(self):
        result = build_comfort_scenario({
            "temperature_c": -8.0,
            "wind_speed_kmh": 65.0,
            "relative_humidity_pct": 20.0,
            "precipitation_mm": 0.0,
        })
        self.assertEqual(result["target_temperature_c"], 18.0)
        self.assertEqual(result["target_wind_speed_kmh"], 30.0)
        self.assertEqual(result["target_humidity_pct"], 30.0)

    def test_rainfall_is_not_removed_from_scenario(self):
        result = build_comfort_scenario({
            "temperature_c": 23.0,
            "wind_speed_kmh": 10.0,
            "relative_humidity_pct": 50.0,
            "precipitation_mm": 18.0,
        })
        self.assertEqual(
            result["precipitation_scenario"],
            "unchanged; manage impacts through adaptation",
        )
        self.assertTrue(any("drainage" in item for item in result["recommended_adaptations"]))

    def test_missing_values_remain_missing(self):
        result = build_comfort_scenario({})
        self.assertIsNone(result["target_temperature_c"])
        self.assertIsNone(result["target_wind_speed_kmh"])

    def test_custom_target_is_supported(self):
        target = ComfortTarget(20, 25, 25, 35, 55)
        result = build_comfort_scenario({"temperature_c": 30}, target)
        self.assertEqual(result["target_temperature_c"], 25)


if __name__ == "__main__":
    unittest.main()
