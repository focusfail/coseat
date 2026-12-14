import { useEffect, useState } from "react";
import "./home.css";

type FlightEntry = {
  id: number;
  startDate: string;
  endDate: string;
  airplane: string;
  kind: string;
};

function backendDateToJS(b: string) {
  return new Date(b.slice(0, 10) + "T" + b.slice(11) + "Z");
}

function computeStats(flights: FlightEntry[]) {
  let totalMs = 0;
  const perAirplane = new Map<string, { count: number; ms: number }>();
  for (const f of flights) {
    const ms = Math.abs(backendDateToJS(f.endDate).getTime() - backendDateToJS(f.startDate).getTime());
    totalMs += isNaN(ms) ? 0 : ms;
    const name = f.airplane?.trim() || "Unbekannt";
    const entry = perAirplane.get(name) ?? { count: 0, ms: 0 };
    entry.count++;
    entry.ms += isNaN(ms) ? 0 : ms;
    perAirplane.set(name, entry);
  }
  let top: { name: string; count: number; ms: number } | null = null;
  for (const [name, e] of perAirplane) {
    if (!top || e.count > top.count || (e.count === top.count && e.ms > top.ms)) top = { name, ...e };
  }
  const totalMinutes = Math.floor(totalMs / 60000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
    total: flights.length,
    top,
  };
}

export default function Index() {
  const [flights, setFlights] = useState<FlightEntry[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/flightList")
      .then((r) => r.json())
      .then(setFlights)
      .catch((e) => {
        console.log(e);
        setError(true);
      });
  }, []);

  if (error) return <div className="home"><p className="homeHint">Konnte Flugdaten nicht laden.</p></div>;
  if (!flights) return <div className="home"><p className="homeHint">Lade …</p></div>;

  const s = computeStats(flights);

  return (
    <div className="home animate-page-fade">
      <div className="homeGrid">
        <section className="statCard">
          <span className="statLabel">Gesamte Flugzeit</span>
          <span className="statValue">
            {s.hours}<span className="statUnit">Std.</span> {s.minutes}<span className="statUnit">Min.</span>
          </span>
        </section>

        <section className="statCard">
          <span className="statLabel">Flüge</span>
          <span className="statValue">{s.total}</span>
        </section>

        <section className="statCard">
          <span className="statLabel">Meistgeflogenes Flugzeug</span>
          <span className="statValue statValueText">{s.top ? s.top.name : "–"}</span>
        </section>
      </div>
    </div>
  );
}
