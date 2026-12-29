# HelioTrace

A web dashboard and machine learning model for forecasting solar wind speed one hour ahead.

Live: https://heliotrace.vercel.app

## Features

- Near-real-time solar wind readings from NOAA, with 1, 6 and 24 hour trends
- CSV export
- One-hour speed forecast on the Predict page

## Machine learning

**Problem:** predict the change in solar wind speed over the next hour.

**Data.** NASA OMNI hourly files: wind speed, density, temperature, magnetic field strength and its north-south component. Missing values, stored as sequences of 9s, are converted to nulls during cleaning.

**Exploratory analysis.** Distributions, long-term trends, correlations, and autocorrelation to check for the Sun's roughly 27-day rotation.

**Features (36).**

- The last readings of all five measurements (now, and 1, 2, 3, 6 and 12 hours ago)
- How much speed, density and field strength changed over 6 hours
- How much those three varied over 12 hours

The target is the change in speed, so the model only has to learn what the persistence baseline gets wrong.

**Data split.** Chronological, with no shuffling: 2022 and earlier for training, 2023 for validation, 2024 onward for testing. Tuning used time-ordered cross-validation.

**Model comparison** (2023 validation):

| Model | MAE (km/s) | RMSE (km/s) |
|---|---|---|
| Gradient boosting | 9.14 | 13.83 |
| Random forest | 9.22 | 13.81 |
| Ridge | 9.38 | 14.07 |
| Linear regression | 9.38 | 14.07 |
| Assume no change | 9.39 | 14.12 |

Tree-based models outperformed linear models, suggesting that the useful patterns are non-linear.

**Final test** (2024 onward):

| | MAE (km/s) | RMSE (km/s) |
|---|---|---|
| Assume no change | 9.81 | 14.83 |
| Gradient boosting | 9.50 | 14.39 |

For detecting fast wind (500 km/s or more), the model's F1 score is 0.949, compared with 0.946 for the baseline.

**Interpretation.** The model improves MAE by about 3%. R² is around 0.98 for both the model and the baseline, so it should not be read as a sign of model skill on its own.

## Getting started

```bash
npm install
npm run dev
```

The model runs in the browser with ONNX Runtime and needs no backend. Required files: `public/model.onnx` and `public/meta.json`.

## Built with

React, Vite, Three.js, Python, scikit-learn, ONNX Runtime

## Limitations

- Forecasts are experimental and are not space weather warnings.
- Live NOAA readings are measured a bit differently from the training data, so real accuracy may not match the test numbers.
- No forecast is produced when recent readings are missing.

## Future work

Forecasting 24 hours ahead, where there may be more room to improve on persistence.
