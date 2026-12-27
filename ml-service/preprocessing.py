import pandas as pd


def prepare_daily_history(history: pd.DataFrame) -> pd.DataFrame:
    frame = history.copy()
    frame["date"] = pd.to_datetime(frame["date"], errors="coerce", utc=True)
    frame["sales"] = pd.to_numeric(frame["sales"], errors="coerce")
    frame = frame.dropna(subset=["date", "sales"])
    frame = frame[frame["sales"] >= 0]
    return frame.groupby("date", as_index=False)["sales"].sum().sort_values("date")
