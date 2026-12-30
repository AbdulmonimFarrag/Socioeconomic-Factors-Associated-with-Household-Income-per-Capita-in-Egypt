# Socioeconomic Factors Associated with Household Income per Capita in Egypt

> **📎 Project Name :**  
> Socioeconomic Factors Associated with Household Income per Capita in Egypt

> **📌 Project Overview:**  
> This DEPI project uses Egypt’s 2021 Household Income, Expenditure, and Consumption Survey (HIECS) to study socioeconomic factors associated with household income per capita. The analysis covers regional and urban–rural differences, education, employment, expenditure, housing, and household assets.

> **👥 Team Members:**
>
> - Abdulmonim Farrag — Team Leader
> - Toqa Tamer
> - Eyad Wael
> - Saifelden Mohamed
> - Mohamed Taher

> **📎🎓 Instructor**  
> Dr. Amal Mahmoud

> **🎯 Project Objectives:**
>
> - Clean, validate, and integrate household and individual survey data.
> - Build an analytical data model and calculate survey-weighted indicators.
> - Identify socioeconomic factors associated with income per capita and compare results across regions and population groups.
> - Present the findings through interactive dashboards, with Thoth AI for questions about the data and an ML Predictor for estimating household economic categories.

> **📦 Project Scope :**
>
> - Python and SQL workflows for data preparation, exploratory analysis, and data modeling.
> - Survey-weighted indicators and visualizations covering income, expenditure, education, employment, housing, and household assets.
> - Power BI, Tableau, and a public web dashboard, plus the Streamlit notebook.
> - An XGBoost household classifier and a Gemini-powered assistant grounded in dashboard data.
> - Public delivery and documentation using aggregated results in the web dashboard. Source survey workbooks are kept outside the repository.

> **📅 Project Plan (5 Weeks)**
>
> | Week | Phase | Main deliverables |
> | --- | --- | --- |
> | 1 | Project definition and data understanding | Research questions, requirements, data dictionary, and source assessment |
> | 2 | Data preparation | Cleaning, translation, missing-value treatment, validation, and dataset integration |
> | 3 | Data modeling and analysis | SQL schema, analytical queries, weighted statistics, and initial findings |
> | 4 | Dashboard development | Python dashboard, Tableau and Power BI views, filters, and KPIs |
> | 5 | Testing and delivery | QA, findings validation, GitHub publishing, and final presentation |

## Submission

| Deliverable | What to open |
| --- | --- |
| [Live Dashboard](https://egypt-household-income-dashboard-ai.vercel.app/) | Explore the indicators, ask Thoth AI, and try the ML Predictor. |
| [Python analysis notebook](Python/Socioeconomic%20Factors%20Associated%20with%20Household%20Income%20per%20Capita%20in%20Egypt.ipynb) | Review data preparation, statistical analysis, and model evaluation. |
| [Streamlit notebook](Python/Dashboard/Socioeconomic%20Factors%20Associated%20with%20Household%20Income%20per%20Capita%20in%20Egypt.ipynb) | Open the published dashboard from the Streamlit notebook. |
| [SQL](SQL/) | Browse the data cleaning scripts, schema, analytical queries, and ERD. |
| [Power BI](Power%20BI/) | Download the Power BI report. |
| [Tableau](Tableau/) | Download the Tableau workbook. |
| [Infography](Infography/Infography.png) | View the project infographic. |
| [Final presentation](Presentation/Socioeconomic%20Factors%20Associated%20with%20Household%20Income%20per%20Capita%20in%20Egypt.pptx) | Download the PowerPoint presentation. |
| [Final project videos]([https://drive.google.com/drive/folders/1ITRonlR4SQXJOSdqsXYPMOh5jyTmqMrF?usp=drive_link](https://drive.google.com/drive/folders/1ITRonlR4SQXJOSdqsXYPMOh5jyTmqMrF?usp=drive_link)) | Watch the final project videos on Google Drive. |

Vercel serves the live dashboard and [Thoth AI handlers](Python/api/). Render serves the [ML Predictor](Python/ml_predictor/), which loads the trained model at startup.
