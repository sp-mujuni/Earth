# Global comfort scenarios

## Purpose

EARTH's global city network tracks forecast conditions and presents a transparent
comfort-planning scenario beside each city forecast. The scenario is a
counterfactual adaptation target, not an atmospheric control output.

## Data semantics

- The city catalog is a curated starter set of major cities, not every city or a
  complete global weather grid.
- The current provider integration retrieves forecast model output. It must be
  labelled as a forecast snapshot, not a direct observation from a weather station.
- A true "actual observed" column requires station observations and source-specific
  quality/provenance. Never relabel forecast data as measured observations.
- City coordinates are representative points. City-wide extremes require spatial
  grids and local station networks.

## Comfort planning envelope

Initial screening defaults: temperature 18–26 °C, wind speed at or below 30 km/h,
and relative humidity 30–60%. These are configurable planning thresholds, not
universal human-comfort standards. Thermal comfort depends on radiant temperature,
shade, clothing, activity, acclimatization, age, health, indoor/outdoor exposure and
local climate. Use heat index or UTCI and locally validated standards before making
health claims.

Rainfall is deliberately not "corrected" to zero. It supports ecosystems and water
security. Heavy-rainfall impacts should be managed through drainage, catchment
planning, retention, floodplain policy, warnings and evacuation readiness. Wind is
not assumed to be controllable. Local urban heat adaptation can reduce exposure but
does not change regional atmospheric circulation.

## API

- `GET /api/v1/global-cities`: all catalog cities with their current forecast
  snapshot. The snapshot is the latest valid hour at or before the current UTC
  time, falling back to the nearest upcoming hour. Forecast points older than
  six hours are treated as unavailable rather than presented as current.
- `GET /api/v1/comfort-scenarios`: side-by-side forecast and target scenario.
- `POST /api/v1/ingest/major-cities`: secured batch ingestion for the catalog.

Ingestion is provider-dependent and sequential. A catalog of dozens of cities may
take several minutes and should be scheduled with provider rate limits, retries,
caching and observability. The endpoint reports per-city failures; missing data is
never replaced by synthetic values.

## Future scientific work

1. Add measured observations from national meteorological services and WMO-linked
   station networks, with quality flags and licensing.
2. Expand from city points to gridded coverage and rural regions.
3. Add local climatological normals, heat stress (UTCI/WBGT), river gauges,
   catchment hydrology, soil moisture and drought indices.
4. Model adaptation interventions using validated urban canopy, hydrological and
   exposure models. Report uncertainty and scenario assumptions.
5. Do not represent geoengineering proposals as operational controls; any research
   on atmospheric intervention requires independent scientific, legal, ecological
   and governance review.
