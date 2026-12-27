import sys
import unittest
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from prediction import forecast_sales
from preprocessing import prepare_daily_history
from app import ForecastRequest, Observation, forecast


class ForecastTests(unittest.TestCase):
    def test_preprocessing_sorts_and_combines_duplicate_days(self):
        source = pd.DataFrame(
            [
                {"date": "2025-01-02", "sales": 12},
                {"date": "2025-01-01", "sales": 5},
                {"date": "2025-01-02", "sales": 8},
            ]
        )

        result = prepare_daily_history(source)

        self.assertEqual(result["sales"].tolist(), [5, 20])
        self.assertTrue(result["date"].is_monotonic_increasing)

    def test_forecast_is_nonnegative_and_reports_holdout_metrics(self):
        history = pd.DataFrame(
            [{"date": f"2025-01-{day:02d}", "sales": day * 10} for day in range(1, 11)]
        )

        result = forecast_sales(history, 4)

        self.assertEqual(len(result), 4)
        self.assertTrue(all(value >= 0 for value in result))
        self.assertGreaterEqual(result.metrics["mae"], 0)
        self.assertGreaterEqual(result.metrics["rmse"], 0)

    def test_forecast_api_returns_dates_values_and_metrics(self):
        request = ForecastRequest(
            history=[
                Observation(date=f"2025-01-{day:02d}", sales=day * 10)
                for day in range(1, 6)
            ],
            horizon=3,
        )

        result = forecast(request)

        self.assertEqual(len(result["forecast"]), 3)
        self.assertEqual(result["forecast"][0]["date"], "2025-01-06")
        self.assertIn("mae", result["metrics"])


if __name__ == "__main__":
    unittest.main()
