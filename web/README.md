# EARTH Web

Next.js 15 dashboard for the EARTH intelligence API.

## Local development

Terminal 1 — from the repository root:

```bash
python -m pip install -r requirements-api.txt
uvicorn api.main:app --reload --host 127.0.0.1 --port 8000
```

Terminal 2:

```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000. The API's interactive documentation is at
http://localhost:8000/docs.

Set `NEXT_PUBLIC_EARTH_API_URL` to the API's `/api/v1` base URL when deploying.
Set `EARTH_CORS_ORIGINS` on the API to the exact frontend origin(s).

## Features

- Operational API status and UTC clock
- Stored forecast and observation counts
- Location network view with search
- Forecast timeline and hourly record table
- Hazard intelligence status and transparent roadmap
- Responsive dark observatory interface

The frontend does not fabricate weather readings. When no forecast has been ingested,
it shows the configured starter geography and an explicit empty-data state.


## Global comfort scenarios

The **Global comfort scenarios** view compares the current stored forecast for each
city in `config/global_major_cities.json` with a counterfactual planning envelope
and adaptation recommendations. The current snapshot is the latest valid hour at or
before the present UTC time, falling back to the nearest upcoming hour. The starter
catalog spans major cities in Africa, Europe, the Americas, Asia and Oceania.

The forecast feed is model output, not a verified weather-station observation.
Cities without recent data remain marked as awaiting ingestion. The target
scenario is not a physical weather-control output; rainfall and regional wind
are not assumed to be controllable.

To ingest the global catalog, configure `EARTH_INGEST_TOKEN` in the API
environment and call the secured endpoint:

```powershell
$headers = @{ "X-Earth-Ingest-Token" = $env:EARTH_INGEST_TOKEN }
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8000/api/v1/ingest/major-cities?forecast_days=3" -Headers $headers
```

Then refresh the Global comfort scenarios view. API response and scenario
semantics are described in `../docs/GLOBAL_COMFORT_SCENARIOS.md`.
