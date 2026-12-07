"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  Activity,
  Check,
  ChevronDown,
  Cloud,
  CloudRain,
  Compass,
  Database,
  Droplets,
  Globe2,
  LayoutDashboard,
  Map,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Thermometer,
  Waves,
  Wind,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  api,
  globalWeather,
  type ForecastPoint,
  type GlobalWeather,
  type Location,
  type Overview,
} from "@/lib/api";

type View = "overview" | "weather" | "global" | "locations" | "hazards";

const NAV: { id: View; label: string; icon: typeof Globe2 }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "weather", label: "Weather intelligence", icon: Cloud },
  { id: "global", label: "Global comfort", icon: Globe2 },
  { id: "locations", label: "Geographic network", icon: Map },
  { id: "hazards", label: "Hazard watch", icon: ShieldAlert },
];

const FALLBACK_LOCATIONS: Location[] = [
  { name: "Kampala", latitude: 0.3476, longitude: 32.5825, timezone_name: "Africa/Kampala", latest_forecast_at: null, forecast_points: 0 },
  { name: "Entebbe", latitude: 0.0512, longitude: 32.4637, timezone_name: "Africa/Kampala", latest_forecast_at: null, forecast_points: 0 },
  { name: "Jinja", latitude: 0.4479, longitude: 33.2026, timezone_name: "Africa/Kampala", latest_forecast_at: null, forecast_points: 0 },
  { name: "Mbarara", latitude: -0.6072, longitude: 30.6545, timezone_name: "Africa/Kampala", latest_forecast_at: null, forecast_points: 0 },
  { name: "Gulu", latitude: 2.7746, longitude: 32.299, timezone_name: "Africa/Kampala", latest_forecast_at: null, forecast_points: 0 },
];

const CHART = {
  accent: "#55e0cf",
  grid: "#1c3039",
  axis: "#7c949c",
  surface: "#0d171e",
};

const dateText = (value: string | null, fallback = "Awaiting first collection") =>
  value
    ? new Date(value).toLocaleString([], {
        timeZone: "UTC",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }) + " UTC"
    : fallback;

const utcTimeText = (value: string | null) =>
  value
    ? new Date(value).toLocaleString([], {
        timeZone: "UTC",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }) + " UTC"
    : "—";

const numberText = (value: number | null | undefined, digits = 0) =>
  value == null ? "—" : value.toLocaleString(undefined, { maximumFractionDigits: digits });

const temperatureText = (value: number | null | undefined) =>
  value == null ? "—" : `${value.toFixed(1)}°`;

type TooltipEntry = {
  name?: string;
  value?: number | string | null;
  color?: string;
  payload?: { day?: string };
};

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipEntry>;
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  const day = payload[0]?.payload?.day;
  return (
    <div className="chart-tooltip">
      <span className="chart-tooltip-label">
        {day ? `${day} · ${label}` : label}
      </span>
      {payload.map((entry) => (
        <span className="chart-tooltip-row" key={entry.name ?? String(entry.value)}>
          <i style={{ background: entry.color ?? CHART.accent }} />
          <span>{entry.name}</span>
          <strong>
            {entry.value == null
              ? "—"
              : typeof entry.value === "number"
                ? entry.value.toFixed(1)
                : entry.value}
          </strong>
        </span>
      ))}
    </div>
  );
}

function LocationSelect({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="select" ref={root}>
      <button
        type="button"
        className="select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <MapPin size={13} />
        <span>{value}</span>
        <ChevronDown size={13} className={open ? "chevron open" : "chevron"} />
      </button>
      {open && (
        <div className="select-menu" role="listbox" aria-label="Select a location">
          {options.map((option) => (
            <button
              type="button"
              role="option"
              aria-selected={option === value}
              className={option === value ? "select-option selected" : "select-option"}
              key={option}
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
            >
              <span>{option}</span>
              {option === value && <Check size={13} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PanelHead({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="panel-head">
      <div>
        <h2 className="panel-title">{title}</h2>
        {sub && <p className="panel-sub">{sub}</p>}
      </div>
      {action && <div className="panel-action">{action}</div>}
    </div>
  );
}

function StatCard({
  label,
  value,
  note,
  icon,
  tone = "cyan",
}: {
  label: string;
  value: string | number;
  note: string;
  icon: ReactNode;
  tone?: "cyan" | "blue" | "amber" | "green";
}) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <strong className="stat-value">{value}</strong>
      <span className="stat-note">{note}</span>
    </div>
  );
}

function EmptyState({ title, note }: { title: string; note: string }) {
  return (
    <div className="empty-state">
      <Database size={20} />
      <strong>{title}</strong>
      <span>{note}</span>
    </div>
  );
}

function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "good" | "warn" | "accent";
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function OverviewView({
  overview,
  places,
  selected,
  onSelect,
  onInspect,
  chart,
  forecast,
  health,
  loading,
}: {
  overview: Overview | null;
  places: Location[];
  selected: string;
  onSelect: (value: string) => void;
  onInspect: (value: string) => void;
  chart: { time: string; day: string; temperature: number | null; rain: number | null }[];
  forecast: ForecastPoint[];
  health: boolean;
  loading: boolean;
}) {
  const current = forecast[0];
  return (
    <>
      <section className="stats-grid" aria-label="System overview">
        <StatCard label="Monitored locations" value={overview?.locations_monitored ?? "—"} note="Distinct points in store" icon={<Globe2 />} />
        <StatCard label="Forecast points" value={overview?.forecast_points != null ? numberText(overview.forecast_points) : "—"} note="Persisted hourly model output" icon={<Cloud />} tone="blue" />
        <StatCard label="Verified observations" value={overview?.observation_points != null ? numberText(overview.observation_points) : "—"} note="Measured station records" icon={<Activity />} tone="amber" />
        <StatCard label="API status" value={health ? "Online" : "Offline"} note={health ? "Services responding" : "Awaiting connection"} icon={<Database />} tone={health ? "green" : "amber"} />
      </section>

      <div className="split-grid">
        <section className="panel">
          <PanelHead
            title="Atmospheric outlook"
            sub={`${selected.toUpperCase()} · NEXT 72 HOURS`}
            action={
              <LocationSelect
                value={selected}
                options={places.map((place) => place.name)}
                onChange={onSelect}
              />
            }
          />
          {chart.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chart} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
                  <defs>
                    <linearGradient id="temperatureFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART.accent} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={CHART.accent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={CHART.grid} strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="time" tick={{ fill: CHART.axis, fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={30} />
                  <YAxis tick={{ fill: CHART.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={36} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#31505a", strokeDasharray: "4 4" }} />
                  <Area
                    type="monotone"
                    dataKey="temperature"
                    name="Temperature °C"
                    stroke={CHART.accent}
                    strokeWidth={2}
                    fill="url(#temperatureFill)"
                    dot={false}
                    activeDot={{ r: 4, fill: CHART.accent, stroke: CHART.surface }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title={loading ? "Loading atmospheric data" : "No forecast stored yet"}
              note={loading ? "Synchronizing with the EARTH API." : "Run an ingestion cycle to populate this timeline."}
            />
          )}
          <div className="chart-foot">
            <span>Source: provider forecast model output</span>
            <span>{current?.temperature_c != null ? `Current point ${current.temperature_c.toFixed(1)}°C` : "No current point"}</span>
          </div>
        </section>

        <section className="panel">
          <PanelHead
            title="Network snapshot"
            sub="ACTIVE INGESTION NETWORK"
            action={<Badge>{places.length} POINTS</Badge>}
          />
          <div className="location-list">
            {[...places]
              .sort((left, right) => {
                if (left.name === selected) return -1;
                if (right.name === selected) return 1;
                return right.forecast_points - left.forecast_points || left.name.localeCompare(right.name);
              })
              .slice(0, 5)
              .map((place) => {
                const isCurrent = place.name === selected;
                return (
                  <button
                    type="button"
                    key={place.name}
                    className={isCurrent ? "location-row active" : "location-row"}
                    onClick={() => onInspect(place.name)}
                  >
                    <span className="location-ident">
                      <span className="location-dot" />
                      <span>
                        <strong>{place.name}</strong>
                        <small>
                          {place.latitude.toFixed(3)}°, {place.longitude.toFixed(3)}°
                        </small>
                      </span>
                    </span>
                    <span className="location-reading">
                      <strong>{isCurrent && current?.temperature_c != null ? temperatureText(current.temperature_c) : "—"}</strong>
                      <small>{place.forecast_points ? `${place.forecast_points} points` : "No data"}</small>
                    </span>
                  </button>
                );
              })}
          </div>
          <div className="panel-foot-note">
            <Compass size={13} />
            Coordinate-anchored points. Forecast coverage expands through provider ingestion.
          </div>
        </section>
      </div>

      <section className="panel">
        <PanelHead
          title="Data integrity and freshness"
          sub="PROVENANCE-AWARE STATUS"
          action={<Badge tone={health ? "good" : "warn"}>{health ? "LIVE DATABASE" : "DATABASE OFFLINE"}</Badge>}
        />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Dataset</th>
                <th>Records</th>
                <th>Latest retrieval (UTC)</th>
                <th>Classification</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Weather forecasts</td>
                <td>{numberText(overview?.forecast_points ?? 0)}</td>
                <td>{dateText(overview?.latest_retrieval_at ?? null)}</td>
                <td><Badge tone="accent">Model output</Badge></td>
              </tr>
              <tr>
                <td>Weather observations</td>
                <td>{numberText(overview?.observation_points ?? 0)}</td>
                <td>Awaiting station ingestion</td>
                <td><Badge>Measured data</Badge></td>
              </tr>
              <tr>
                <td>Historical simulations</td>
                <td>Not ingested</td>
                <td>Archived separately</td>
                <td><Badge tone="warn">Synthetic</Badge></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function WeatherView({
  selected,
  places,
  onSelect,
  forecast,
  chart,
}: {
  selected: string;
  places: Location[];
  onSelect: (value: string) => void;
  forecast: ForecastPoint[];
  chart: { time: string; day: string; temperature: number | null; rain: number | null }[];
}) {
  const current = forecast[0];
  return (
    <>
      <section className="stats-grid" aria-label="Selected location conditions">
        <StatCard label="Selected location" value={selected} note="Geographic reference point" icon={<Compass />} />
        <StatCard label="Temperature" value={current?.temperature_c != null ? `${current.temperature_c.toFixed(1)}°C` : "—"} note="First available forecast point" icon={<Thermometer />} tone="amber" />
        <StatCard label="Precipitation" value={current?.precipitation_mm != null ? `${current.precipitation_mm.toFixed(1)} mm` : "—"} note="Forecast interval total" icon={<CloudRain />} tone="blue" />
        <StatCard label="Humidity" value={current?.relative_humidity_pct != null ? `${current.relative_humidity_pct}%` : "—"} note="Relative humidity" icon={<Droplets />} tone="green" />
      </section>

      <section className="panel">
        <PanelHead
          title="Forecast timeline"
          sub={`HOURLY PROVIDER OUTPUT · ${selected.toUpperCase()}`}
          action={
            <div className="panel-actions">
              <LocationSelect value={selected} options={places.map((place) => place.name)} onChange={onSelect} />
              <Badge>{forecast.length} RECORDS</Badge>
            </div>
          }
        />
        {chart.length ? (
          <div className="chart-wrap chart-wrap-tall">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="weatherTemperatureFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART.accent} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={CHART.accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={CHART.grid} strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: CHART.axis, fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={30} />
                <YAxis tick={{ fill: CHART.axis, fontSize: 9 }} axisLine={false} tickLine={false} width={36} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#31505a", strokeDasharray: "4 4" }} />
                <Area
                  type="monotone"
                  dataKey="temperature"
                  name="Temperature °C"
                  stroke={CHART.accent}
                  strokeWidth={2}
                  fill="url(#weatherTemperatureFill)"
                  dot={false}
                  activeDot={{ r: 4, fill: CHART.accent, stroke: CHART.surface }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState title="No stored forecast" note="Ingest data through the secured API, then refresh this view." />
        )}
      </section>

      <section className="panel">
        <PanelHead title="Hourly records" sub="FIRST 24 FORECAST POINTS" action={<Badge>{current ? `NEXT VALID ${utcTimeText(current.valid_at)}` : "NO RECORD"}</Badge>} />
        {forecast.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Valid time (UTC)</th>
                  <th>Temp °C</th>
                  <th>Rain mm</th>
                  <th>Rain chance</th>
                  <th>Wind km/h</th>
                  <th>Pressure hPa</th>
                  <th>Source</th>
                </tr>
              </thead>
              <tbody>
                {forecast.slice(0, 24).map((point, index) => (
                  <tr key={`${point.valid_at}-${index}`}>
                    <td className="mono">{dateText(point.valid_at)}</td>
                    <td>{point.temperature_c ?? "—"}</td>
                    <td>{point.precipitation_mm ?? "—"}</td>
                    <td>{point.precipitation_probability_pct == null ? "—" : `${point.precipitation_probability_pct}%`}</td>
                    <td>{point.wind_speed_kmh ?? "—"}</td>
                    <td>{point.surface_pressure_hpa ?? "—"}</td>
                    <td><span className="source-tag">{point.source}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No rows to display" note="Forecast records will appear after a successful ingestion." />
        )}
      </section>
    </>
  );
}

function GlobalView({
  data,
  error,
  loading,
  search,
  onSearch,
  onRefresh,
}: {
  data: GlobalWeather | null;
  error: string;
  loading: boolean;
  search: string;
  onSearch: (value: string) => void;
  onRefresh: () => void;
}) {
  const cities = data?.cities.filter((city) =>
    `${city.city} ${city.country ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  ) ?? [];

  return (
    <>
      <div className="notice notice-warning">
        <strong>Data distinction</strong>
        <span>
          This feed provides model forecasts, not verified station observations. The target column is a
          counterfactual comfort-planning scenario, not a forecast or a physical weather-control result.
          Rainfall remains unchanged and is managed through adaptation.
        </span>
      </div>

      <section className="stats-grid" aria-label="Global city coverage">
        <StatCard label="Cities in catalog" value={data?.catalog_size ?? "—"} note="Curated major-city network" icon={<Globe2 />} />
        <StatCard label="Forecast snapshots" value={data?.cities_with_forecasts ?? "—"} note="Current provider availability" icon={<Cloud />} tone="blue" />
        <StatCard label="Awaiting ingestion" value={data?.cities_awaiting_ingestion ?? "—"} note="No recent stored forecast" icon={<Database />} tone="amber" />
        <StatCard label="Scenario type" value="PLANNING" note="Not atmospheric control" icon={<Activity />} tone="green" />
      </section>

      <section className="panel">
        <PanelHead
          title="City weather comparison"
          sub="CURRENT PROVIDER SNAPSHOT VS COMFORT TARGET"
          action={
            <div className="panel-actions">
              <label className="search-field">
                <Search size={13} />
                <input
                  value={search}
                  onChange={(event) => onSearch(event.target.value)}
                  placeholder="Search city or country"
                  aria-label="Search global cities"
                />
              </label>
              <button type="button" className="button" onClick={onRefresh} disabled={loading}>
                <RefreshCw size={13} className={loading ? "spin" : ""} />
                {loading ? "Loading" : "Refresh"}
              </button>
            </div>
          }
        />
        {error && <div className="notice notice-warning">Unable to load global scenarios: {error}</div>}
        {!data && !error && <EmptyState title="Loading global city catalog" note="Reading the shared EARTH API." />}
        {data && (
          <>
            <div className="table-wrap">
              <table className="global-table">
                <thead>
                  <tr>
                    <th>City</th>
                    <th>Current forecast</th>
                    <th>Comfort target</th>
                    <th>Planning response</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {cities.map((city) => (
                    <tr key={city.city}>
                      <td>
                        <strong className="city-name">{city.city}</strong>
                        <span className="muted block">{city.country ?? "—"}</span>
                        <span className="mono muted block">{city.latitude.toFixed(2)}, {city.longitude.toFixed(2)}</span>
                      </td>
                      <td>
                        {city.weather ? (
                          <>
                            <strong>{city.weather.temperature_c == null ? "—" : `${city.weather.temperature_c.toFixed(1)}°C`}</strong>
                            <span className="muted block">
                              Rain {city.weather.precipitation_mm ?? "—"} mm · Wind {city.weather.wind_speed_kmh ?? "—"} km/h
                            </span>
                            <span className="muted block">Humidity {city.weather.relative_humidity_pct ?? "—"}%</span>
                            <span className="mono muted block">{utcTimeText(city.weather.valid_at)}</span>
                          </>
                        ) : (
                          <span className="muted">No recent forecast stored</span>
                        )}
                      </td>
                      <td>
                        {city.comfort_scenario ? (
                          <>
                            <strong>
                              {city.comfort_scenario.target_temperature_c == null
                                ? "—"
                                : `${city.comfort_scenario.target_temperature_c.toFixed(1)}°C`}
                            </strong>
                            <span className="muted block">Wind target ≤ {city.comfort_scenario.target_wind_speed_kmh ?? "—"} km/h</span>
                            <span className="muted block">Humidity target {city.comfort_scenario.target_humidity_pct ?? "—"}%</span>
                            <span className="muted block">Rain: unchanged</span>
                          </>
                        ) : (
                          <span className="muted">Awaiting weather data</span>
                        )}
                      </td>
                      <td>
                        {city.comfort_scenario ? (
                          <ul className="scenario-actions">
                            {city.comfort_scenario.recommended_adaptations.slice(0, 2).map((item, index) => (
                              <li key={index}>{item}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="muted">Ingest forecast data to calculate a planning scenario.</span>
                        )}
                      </td>
                      <td>
                        <Badge tone={city.weather ? "good" : "warn"}>
                          {city.weather ? "FORECAST AVAILABLE" : "AWAITING INGESTION"}
                        </Badge>
                        <span className="muted block small">
                          {city.weather ? "Model output · not station observation" : "No current record"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="panel-foot">
              {data.comfort_scenario_notice} · Source: {data.data_source} · Updated{" "}
              {new Date(data.generated_at).toLocaleString()}
            </div>
          </>
        )}
      </section>

      <section className="panel">
        <PanelHead title="How to interpret the target column" sub="ADAPTATION, NOT WEATHER CONTROL" />
        <div className="interpretation-grid">
          <div className="interpretation-card">
            <Thermometer size={17} />
            <div>
              <strong>Heat and cold</strong>
              <p>Targets show a comfort planning envelope of 18–26°C, with heat-health, shade, cooling or cold-shelter actions.</p>
            </div>
          </div>
          <div className="interpretation-card">
            <Wind size={17} />
            <div>
              <strong>Wind and humidity</strong>
              <p>Targets indicate exposure goals. The system recommends protection and building adaptation, not changing atmospheric circulation.</p>
            </div>
          </div>
          <div className="interpretation-card">
            <CloudRain size={17} />
            <div>
              <strong>Heavy rainfall</strong>
              <p>Rainfall is not erased. Flood resilience uses drainage, retention, catchment and river monitoring.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function LocationsView({
  places,
  search,
  onSearch,
  onSelect,
}: {
  places: Location[];
  search: string;
  onSearch: (value: string) => void;
  onSelect: (value: string) => void;
}) {
  const filtered = places.filter((place) => place.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <section className="panel">
      <PanelHead
        title="Geographic monitoring network"
        sub="POINT LOCATIONS / COORDINATE-BASED COVERAGE"
        action={
          <label className="search-field">
            <Search size={13} />
            <input
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              placeholder="Filter locations"
              aria-label="Filter locations"
            />
          </label>
        }
      />
      <div className="location-grid">
        {filtered.map((place) => (
          <button type="button" className="location-card" key={place.name} onClick={() => onSelect(place.name)}>
            <span className="location-card-head">
              <strong>{place.name}</strong>
              <MapPin size={13} />
            </span>
            <span className="mono muted">{place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}</span>
            <span className="location-card-stat">
              {place.forecast_points ? `${place.forecast_points} forecast points` : "Awaiting data"}
            </span>
            <span className="location-card-foot">
              {place.timezone_name ?? "Unresolved timezone"}
              <ChevronDown size={12} className="card-arrow" />
            </span>
          </button>
        ))}
      </div>
      {!filtered.length && <EmptyState title="No matching locations" note="Try a different search term." />}
      <p className="panel-note">
        Starter locations, not a complete planetary map. Expand coverage using stations, gridded cells,
        administrative boundaries and hydrological catchments.
      </p>
    </section>
  );
}

function HazardsView() {
  return (
    <>
      <div className="notice notice-warning">
        <strong>Hazard intelligence</strong>
        <span>
          This view is not yet connected to authoritative warning feeds or catchment models. It deliberately
          avoids presenting rainfall-only heuristics as official alerts.
        </span>
      </div>
      <section className="stats-grid" aria-label="Hazard intelligence status">
        <StatCard label="Flood intelligence" value="NOT ACTIVE" note="Needs catchment and river data" icon={<Waves />} />
        <StatCard label="Drought intelligence" value="NOT ACTIVE" note="Needs long-term baselines" icon={<Activity />} tone="amber" />
        <StatCard label="Heat monitoring" value="FOUNDATION" note="Forecast temperature available" icon={<Thermometer />} tone="green" />
        <StatCard label="Official alerts" value="NOT CONNECTED" note="Regional warning feeds pending" icon={<ShieldAlert />} tone="blue" />
      </section>
      <section className="panel">
        <PanelHead title="Hazard intelligence roadmap" sub="CAPABILITIES BEING BUILT" />
        <div className="roadmap">
          <div className="roadmap-row">
            <span className="roadmap-icon"><Waves size={16} /></span>
            <span>
              <strong>Flood susceptibility</strong>
              <small>Rainfall · river gauges · terrain · soil saturation</small>
            </span>
            <Badge>PLANNED</Badge>
          </div>
          <div className="roadmap-row">
            <span className="roadmap-icon"><Activity size={16} /></span>
            <span>
              <strong>Drought conditions</strong>
              <small>Climate normals · soil moisture · evapotranspiration</small>
            </span>
            <Badge>PLANNED</Badge>
          </div>
          <div className="roadmap-row">
            <span className="roadmap-icon"><Thermometer size={16} /></span>
            <span>
              <strong>Heat stress</strong>
              <small>Temperature · humidity · duration · exposure</small>
            </span>
            <Badge tone="good">FOUNDATION</Badge>
          </div>
        </div>
      </section>
    </>
  );
}

export default function Home() {
  const [view, setView] = useState<View>("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [selected, setSelected] = useState("Kampala");
  const [forecast, setForecast] = useState<ForecastPoint[]>([]);
  const [health, setHealth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [clock, setClock] = useState<Date | null>(null);
  const [globalData, setGlobalData] = useState<GlobalWeather | null>(null);
  const [globalError, setGlobalError] = useState("");
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [overviewResponse, locationsResponse, healthResponse] = await Promise.all([
        api.overview(),
        api.locations(),
        api.health(),
      ]);
      setOverview(overviewResponse);
      setLocations(locationsResponse);
      setHealth(healthResponse.status === "operational");
    } catch (caught) {
      setHealth(false);
      setError(caught instanceof Error ? caught.message : "Unable to reach the EARTH API");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setClock(new Date());
    void refresh();
    const refreshTimer = window.setInterval(() => void refresh(), 60_000);
    const clockTimer = window.setInterval(() => setClock(new Date()), 1_000);
    return () => {
      window.clearInterval(refreshTimer);
      window.clearInterval(clockTimer);
    };
  }, [refresh]);

  useEffect(() => {
    let cancelled = false;
    api
      .forecast(selected, 72)
      .then((data) => {
        if (!cancelled) setForecast(data);
      })
      .catch(() => {
        if (!cancelled) setForecast([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selected, overview?.forecast_points]);

  const loadGlobal = useCallback(async () => {
    setGlobalLoading(true);
    setGlobalError("");
    try {
      setGlobalData(await globalWeather());
    } catch (caught) {
      setGlobalError(caught instanceof Error ? caught.message : "Unable to load global city scenarios");
    } finally {
      setGlobalLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGlobal();
  }, [loadGlobal]);

  const chart = useMemo(
    () =>
      forecast.map((point) => {
        const date = new Date(point.valid_at);
        return {
          time: date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }),
          day: date.toLocaleDateString([], { weekday: "short", timeZone: "UTC" }),
          temperature: point.temperature_c,
          rain: point.precipitation_mm,
        };
      }),
    [forecast],
  );

  const places = locations.length ? locations : FALLBACK_LOCATIONS;
  const title = {
    overview: "Planetary overview",
    weather: "Weather intelligence",
    global: "Global comfort scenarios",
    locations: "Geographic network",
    hazards: "Hazard watch",
  }[view];
  const subtitle = {
    overview: "A unified view of Earth's changing systems and environmental signals.",
    weather: "Hourly model output for the selected geographic point.",
    global: "A city-by-city comparison of provider forecasts and adaptation targets.",
    locations: "Coordinate-anchored monitoring points across the starter network.",
    hazards: "Capability status for flood, drought, heat and official alert intelligence.",
  }[view];
  const utcClock = clock ? clock.toISOString().slice(11, 19) : "--:--:--";
  const localDate = clock
    ? clock.toLocaleDateString([], { weekday: "short", day: "2-digit", month: "short" })
    : "Synchronizing";

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          {/* <span className="brandmark">E</span> */}
          <span className="brand-copy">
            <strong>EARTH</strong>
            <small>GLOBAL GEO-INTELLIGENCE SYSTEM</small>
          </span>
        </div>
        <div className="topbar-actions">
          <span className={health ? "status-pill online" : "status-pill offline"}>
            <span className="status-dot" />
            {health ? "API connected" : "API disconnected"}
          </span>
          <span className="utc-clock">
            <small>UTC</small>
            <strong>{utcClock}</strong>
          </span>
          <button type="button" className="button button-primary" onClick={() => void refresh()} disabled={loading} aria-label="Refresh data">
            <RefreshCw size={13} className={loading ? "spin" : ""} />
            <span>{loading ? "Syncing" : "Refresh"}</span>
          </button>
        </div>
      </header>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <button
              type="button"
              key={item.id}
              className={view === item.id ? "mobile-nav-item active" : "mobile-nav-item"}
              onClick={() => setView(item.id)}
            >
              <Icon size={15} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-group">
            <span className="nav-label">Intelligence</span>
            <nav aria-label="Primary navigation">
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={view === item.id ? "nav-item active" : "nav-item"}
                    onClick={() => setView(item.id)}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="sidebar-group">
            <span className="nav-label">Data systems</span>
            <div className="source-row">
              <span className="source-dot" />
              <span><strong>Open-Meteo</strong><small>Forecast model output</small></span>
            </div>
            <div className="source-row">
              <span className="source-dot" />
              <span><strong>SQLite store</strong><small>Provenance-aware records</small></span>
            </div>
            <div className="source-row">
              <span className="source-dot" />
              <span><strong>IANA time zones</strong><small>Civil time engine</small></span>
            </div>
          </div>

          <div className="sidebar-foot">
            <span className="mono">EARTH / CORE</span>
            <p>Geographic intelligence anchored to coordinates. Global cycles aligned to UTC.</p>
            <div className="sidebar-version">v0.2.0 · temporal engine</div>
          </div>
        </aside>

        <main className="main">
          <div className="page-head">
            <div>
              <span className="eyebrow">Earth observatory / {view}</span>
              <h1>{title}</h1>
              <p className="subtitle">{subtitle}</p>
            </div>
            <div className="clock-card">
              <span>LOCAL TIME</span>
              <strong>{clock ? clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}</strong>
              <small>{localDate}</small>
            </div>
          </div>

          {error && (
            <div className="notice notice-warning">
              <strong>API connection unavailable</strong>
              <span>
                {error}. Starter geography is shown; live readings appear after the API is running and the
                first ingestion completes.
              </span>
            </div>
          )}

          {view === "overview" && (
            <OverviewView
              overview={overview}
              places={places}
              selected={selected}
              onSelect={setSelected}
              onInspect={(value) => {
                setSelected(value);
                setView("weather");
              }}
              chart={chart}
              forecast={forecast}
              health={health}
              loading={loading}
            />
          )}
          {view === "weather" && (
            <WeatherView selected={selected} places={places} onSelect={setSelected} forecast={forecast} chart={chart} />
          )}
          {view === "global" && (
            <GlobalView
              data={globalData}
              error={globalError}
              loading={globalLoading}
              search={globalSearch}
              onSearch={setGlobalSearch}
              onRefresh={() => void loadGlobal()}
            />
          )}
          {view === "locations" && (
            <LocationsView
              places={places}
              search={search}
              onSearch={setSearch}
              onSelect={(value) => {
                setSelected(value);
                setView("weather");
              }}
            />
          )}
          {view === "hazards" && <HazardsView />}

          <footer className="footer">
            <span>EARTH INTELLIGENCE SYSTEM · WEATHER FOUNDATION</span>
            <span>UTC-ALIGNED · GEOGRAPHICALLY ANCHORED · PROVENANCE-AWARE</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
