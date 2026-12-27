from datetime import date, timedelta

import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from prediction import forecast_sales

app = FastAPI(title="RetailIntel Forecast Service", version="1.0.0")


class Observation(BaseModel):
    date: date
    sales: float = Field(ge=0)


class ForecastRequest(BaseModel):
    history: list[Observation] = Field(min_length=2)
    horizon: int = Field(default=30, ge=1, le=90)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/forecast")
def forecast(request: ForecastRequest):
    frame = pd.DataFrame([item.model_dump() for item in request.history])
    frame = frame.sort_values("date").drop_duplicates(subset="date", keep="last")
    if len(frame) < 2:
        raise HTTPException(status_code=422, detail="At least two distinct dates are required")

    predictions = forecast_sales(frame, request.horizon)
    last_date = frame["date"].max()
    return {
        "model": "linear-regression",
        "horizon": request.horizon,
        "forecast": [
            {"date": (last_date + timedelta(days=index)).isoformat(), "sales": value}
            for index, value in enumerate(predictions, start=1)
        ],
        "metrics": predictions.metrics,
    }
