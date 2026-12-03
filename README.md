# Socioeconomic Factors Associated with Household Income per Capita in Egypt

This DEPI project analyzes household income and living conditions using the 2021 Egypt Household Income, Expenditure, and Consumption Survey (HIECS). The analysis covers regional and urban–rural differences, education, employment, expenditure, housing, and household assets.

## Submission

- [Live Dashboard](https://egypt-household-income-dashboard-ai.vercel.app/) — Explore weighted survey indicators, ask Thoth AI about the dashboard, and use the ML Predictor to estimate a household's economic category.
- [Python Notebook](Python/Socioeconomic%20Factors%20Associated%20with%20Household%20Income%20per%20Capita%20in%20Egypt.ipynb) — Review the data preparation, statistical analysis, and model evaluation.

A [Streamlit version](Python/Dashboard/) is also available for running the published dashboard inside Streamlit.

## Project files

| Path | Contents |
| --- | --- |
| `index.html` | Published dashboard with embedded aggregate survey data |
| [`Python/`](Python/) | Analysis notebook and dashboard generation sources |
| [`SQL/`](SQL/) | Data cleaning, analytical schema, queries, and ERD |
| [`Power BI/`](Power%20BI/) | Power BI report |
| [`Tableau/`](Tableau/) | Tableau workbook |
| [`Python/api/`](Python/api/), `gemini-server.js`, `thoth-data-engine.js` | Thoth AI handlers and dashboard data retrieval. Root `api/` contains the Vercel entry points. |
| [`Python/ml_predictor/`](Python/ml_predictor/) | Flask API, fitted preprocessing pipeline, XGBoost model, and evaluation metrics |

The public dashboard uses aggregated results. The source survey workbooks are kept outside the repository. Vercel serves the dashboard and Thoth AI, with `GEMINI_API_KEY` configured on the server. Render serves the ML Predictor, which loads the trained model at startup.

## Team

- Abdulmonim Farrag — Team Leader
- Toqa Tamer
- Eyad Wael
- Saifelden Mohamed
- Mohamed Taher

**Instructor** Dr. Amal Mahmoud
