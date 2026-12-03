"""Display the hosted Egypt Household Survey dashboard in Streamlit."""

import streamlit as st

TITLE = "Socioeconomic Factors Associated with Household Income per Capita in Egypt"
DASHBOARD_URL = "https://egypt-household-income-dashboard-ai.vercel.app/"

st.set_page_config(page_title=TITLE, layout="wide")
st.link_button("Open dashboard in a new tab", DASHBOARD_URL)
st.iframe(DASHBOARD_URL, height=850, alt=TITLE)
