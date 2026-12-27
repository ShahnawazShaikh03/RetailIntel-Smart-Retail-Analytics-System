import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

from preprocessing import prepare_daily_history


class ForecastValues(list):
    def __init__(self, values, metrics):
        super().__init__(values)
        self.metrics = metrics


def forecast_sales(history: pd.DataFrame, horizon: int) -> ForecastValues:
    frame = prepare_daily_history(history)
    if len(frame) < 2:
        raise ValueError("At least two distinct valid observations are required")

    x_values = np.arange(len(frame), dtype=float).reshape(-1, 1)
    y_values = frame["sales"].to_numpy(dtype=float)

    evaluation_size = max(1, min(len(frame) // 5, 14))
    if len(frame) - evaluation_size >= 2:
        evaluation_model = LinearRegression()
        evaluation_model.fit(x_values[:-evaluation_size], y_values[:-evaluation_size])
        evaluation_predictions = np.maximum(0, evaluation_model.predict(x_values[-evaluation_size:]))
        actual = y_values[-evaluation_size:]
        metrics = {
            "mae": round(float(mean_absolute_error(actual, evaluation_predictions)), 2),
            "rmse": round(float(np.sqrt(mean_squared_error(actual, evaluation_predictions))), 2),
            "r2": round(float(r2_score(actual, evaluation_predictions)), 4) if len(actual) > 1 else None,
        }
    else:
        metrics = {"mae": None, "rmse": None, "r2": None}

    model = LinearRegression()
    model.fit(x_values, y_values)
    future_x = np.arange(len(frame), len(frame) + horizon, dtype=float).reshape(-1, 1)
    predictions = np.maximum(0, model.predict(future_x))
    return ForecastValues([round(float(value), 2) for value in predictions], metrics)
