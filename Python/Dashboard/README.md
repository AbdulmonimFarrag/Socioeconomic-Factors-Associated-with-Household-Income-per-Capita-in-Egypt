# Streamlit Dashboard

This Streamlit app displays the [published Egypt Household Survey dashboard](https://egypt-household-income-dashboard-ai.vercel.app/). Thoth AI and the ML Predictor use the same hosted backends as the live dashboard.

## Run locally

From the repository root, install the app's dependencies and start Streamlit.

```bash
python -m pip install -r Python/Dashboard/requirements.txt
python -m streamlit run Python/Dashboard/build_dashboard_streamlit.py
```

To launch from Jupyter, open [the Streamlit notebook](Socioeconomic%20Factors%20Associated%20with%20Household%20Income%20per%20Capita%20in%20Egypt.ipynb) and run its launch cell in the same Python environment. The notebook opens the published dashboard in your browser.
