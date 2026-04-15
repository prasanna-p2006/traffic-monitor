import { useState, useEffect, useRef, useCallback } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Legend, Area, AreaChart
} from "recharts";

// ─── Constants ────────────────────────────────────────────────────────────────
const API_URL = "http://127.0.0.1:5000/stats";
const POLL_INTERVAL = 2500;
const MAX_POINTS = 20;
const CONGESTION_PACKET = 10;
const CONGESTION_BYTE = 1000;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtTime = (ts) =>
  new Date(ts * 1000).toLocaleTimeString("en-US", { hour12: false });
const fmtBytes = (b) =>
  b >= 1024 ? `${(b / 1024).toFixed(1)}K` : `${b}`;
const isCongested = (row) =>
  row.packet_rate > CONGESTION_PACKET || row.byte_rate > CONGESTION_BYTE;

// ─── Sub-components ───────────────────────────────────────────────────────────

function GlitchTitle() {
  return (
    <div className="glitch-wrap">
      <span className="glitch-text" data-text="SDN MONITOR">SDN MONITOR</span>
    </div>
  );
}

function PulsingDot({ color }) {
  return (
    <span
      style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%",
        background: color, boxShadow: `0 0 6px ${color}`, animation: "pulse 1.4s infinite" }}
    />
  );
}

function StatCard({ label, value, unit, icon, accent, congested }) {
  return (
    <div className={`stat-card ${congested ? "stat-card--danger" : ""}`}
      style={{ "--accent": accent }}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-body">
        <p className="stat-label">{label}</p>
        <p className="stat-value">
          {value}
          {unit && <span className="stat-unit"> {unit}</span>}
        </p>
      </div>
    </div>
  );
}

function CongestionBanner({ active }) {
  if (!active) return null;
  return (
    <div className="cong-banner">
      <span className="cong-icon">⚠</span>
      <span>NETWORK CONGESTION DETECTED — Packet rate or byte rate exceeds threshold</span>
      <span className="cong-blink">ALERT</span>
    </div>
  );
}

function CustomTooltip({ active, payload, label, viewMode }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <p className="tt-time">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: <b>{p.value}</b>
        </p>
      ))}
    </div>
  );
}

function TrafficChart({ data, viewMode, congested }) {
  const accent = congested ? "#ff3b3b" : "#00e5ff";
  const accentAlt = congested ? "#ff8c00" : "#7c3aed";

  const chartData = data.map((d) => ({
    t: fmtTime(d.timestamp),
    packet_rate: d.packet_rate,
    byte_rate: d.byte_rate,
    congested: isCongested(d),
  }));

  const showBoth = viewMode === "both";
  const showPacket = viewMode === "packet" || showBoth;
  const showByte = viewMode === "byte" || showBoth;

  return (
    <div className="chart-card">
      <div className="chart-header">
        <span className="chart-title">
          {showBoth ? "Traffic Overview" : showPacket ? "Packet Rate" : "Byte Rate"}
        </span>
        <span className="chart-subtitle">LIVE · last {data.length} samples</span>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={chartData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="gradP" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={accent} stopOpacity={0.25} />
              <stop offset="95%" stopColor={accent} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradB" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={accentAlt} stopOpacity={0.25} />
              <stop offset="95%" stopColor={accentAlt} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e2a38" />
          <XAxis dataKey="t" tick={{ fill: "#4a6080", fontSize: 10, fontFamily: "monospace" }}
            tickLine={false} axisLine={{ stroke: "#1e2a38" }} interval="preserveStartEnd" />
          <YAxis tick={{ fill: "#4a6080", fontSize: 10, fontFamily: "monospace" }}
            tickLine={false} axisLine={false} />
          <Tooltip content={<CustomTooltip />} />
          {congested && (
            <>
              <ReferenceLine y={CONGESTION_PACKET} stroke="#ff3b3b44" strokeDasharray="4 4"
                label={{ value: "PKT LIMIT", fill: "#ff3b3b88", fontSize: 9 }} />
              <ReferenceLine y={CONGESTION_BYTE} stroke="#ff8c0044" strokeDasharray="4 4"
                label={{ value: "BYTE LIMIT", fill: "#ff8c0088", fontSize: 9 }} />
            </>
          )}
          {showPacket && (
            <Area type="monotone" dataKey="packet_rate" name="Packet Rate"
              stroke={accent} strokeWidth={2} fill="url(#gradP)"
              dot={(p) => p.payload.congested
                ? <circle key={p.key} cx={p.cx} cy={p.cy} r={4} fill="#ff3b3b" stroke="#ff3b3b44" strokeWidth={6} />
                : <circle key={p.key} cx={p.cx} cy={p.cy} r={2} fill={accent} />}
              activeDot={{ r: 5, fill: accent }} isAnimationActive />
          )}
          {showByte && (
            <Area type="monotone" dataKey="byte_rate" name="Byte Rate"
              stroke={accentAlt} strokeWidth={2} fill="url(#gradB)"
              dot={(p) => p.payload.congested
                ? <circle key={p.key} cx={p.cx} cy={p.cy} r={4} fill="#ff8c00" stroke="#ff8c0044" strokeWidth={6} />
                : <circle key={p.key} cx={p.cx} cy={p.cy} r={2} fill={accentAlt} />}
              activeDot={{ r: 5, fill: accentAlt }} isAnimationActive />
          )}
          {showBoth && <Legend wrapperStyle={{ fontSize: 11, color: "#7090a0" }} />}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function TopTalkers({ data }) {
  const top3 = [...data]
    .sort((a, b) => b.packet_rate - a.packet_rate)
    .slice(0, 3);

  const maxRate = Math.max(...top3.map((d) => d.packet_rate), 1);

  return (
    <div className="chart-card">
      <div className="chart-header">
        <span className="chart-title">Top Talkers</span>
        <span className="chart-subtitle">by packet rate</span>
      </div>
      {top3.length === 0 ? (
        <p className="no-data">No flow data yet</p>
      ) : (
        <div className="talkers-list">
          {top3.map((d, i) => {
            const pct = (d.packet_rate / maxRate) * 100;
            const c = isCongested(d);
            return (
              <div key={i} className={`talker-row ${c ? "talker-row--hot" : ""}`}>
                <div className="talker-rank">{["①", "②", "③"][i]}</div>
                <div className="talker-info">
                  <p className="talker-flow">{d.flow || "unknown flow"}</p>
                  <div className="talker-bar-wrap">
                    <div className="talker-bar"
                      style={{ width: `${pct}%`, background: c ? "#ff3b3b" : "#00e5ff" }} />
                  </div>
                </div>
                <div className="talker-stats">
                  <span className={c ? "stat-hot" : ""}>{d.packet_rate} pkt/s</span>
                  <span className="talker-bytes">{fmtBytes(d.byte_rate)} B/s</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FlowTable({ data }) {
  return (
    <div className="chart-card flow-table-card">
      <div className="chart-header">
        <span className="chart-title">Live Flow Table</span>
        <span className="chart-subtitle">{data.length} entries</span>
      </div>
      <div className="table-wrap">
        <table className="flow-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Flow</th>
              <th>Pkt Rate</th>
              <th>Byte Rate</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {[...data].reverse().map((row, i) => {
              const hot = isCongested(row);
              return (
                <tr key={i} className={hot ? "row-hot" : ""}>
                  <td className="td-mono">{fmtTime(row.timestamp)}</td>
                  <td className="td-flow">{row.flow || "—"}</td>
                  <td className={`td-num ${hot && row.packet_rate > CONGESTION_PACKET ? "td-red" : ""}`}>
                    {row.packet_rate}
                  </td>
                  <td className={`td-num ${hot && row.byte_rate > CONGESTION_BYTE ? "td-red" : ""}`}>
                    {fmtBytes(row.byte_rate)}
                  </td>
                  <td>
                    {hot
                      ? <span className="badge badge-red">CONGESTED</span>
                      : <span className="badge badge-green">NORMAL</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function SDNDashboard() {
  const [history, setHistory] = useState([]);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [viewMode, setViewMode] = useState("both"); // "packet" | "byte" | "both"
  const intervalRef = useRef(null);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("Unexpected response format");

      setLatest(data);
      setHistory((prev) => {
        const merged = [...prev, ...data];
        // Deduplicate by timestamp
        const seen = new Set();
        const unique = merged.filter((d) => {
          if (seen.has(d.timestamp)) return false;
          seen.add(d.timestamp);
          return true;
        });
        return unique.slice(-MAX_POINTS);
      });
      setLastUpdated(new Date());
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    intervalRef.current = setInterval(fetchStats, POLL_INTERVAL);
    return () => clearInterval(intervalRef.current);
  }, [fetchStats]);

  // Computed metrics
  const totalPacket = latest.reduce((s, d) => s + d.packet_rate, 0);
  const totalByte = latest.reduce((s, d) => s + d.byte_rate, 0);
  const activeFlows = latest.length;
  const congested = latest.some(isCongested);

  return (
    <>
      <style>{CSS}</style>
      <div className={`dashboard ${congested ? "dashboard--danger" : ""}`}>
        {/* ── Header ── */}
        <header className="dash-header">
          <div className="header-left">
            <GlitchTitle />
            <span className="header-sub">Software Defined Networking · Traffic Monitoring System</span>
          </div>
          <div className="header-right">
            <div className="status-row">
              <PulsingDot color={congested ? "#ff3b3b" : "#00e5ff"} />
              <span className={`status-label ${congested ? "status-red" : "status-green"}`}>
                {congested ? "CONGESTED" : "NOMINAL"}
              </span>
            </div>
            {lastUpdated && (
              <span className="last-updated">
                Last sync: {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </div>
        </header>

        {/* ── Congestion Banner ── */}
        <CongestionBanner active={congested} />

        {/* ── Error ── */}
        {error && (
          <div className="error-bar">
            ✗ Cannot reach backend at {API_URL} — {error}
          </div>
        )}

        {/* ── Loading spinner ── */}
        {loading && (
          <div className="spinner-wrap">
            <div className="spinner" />
            <span>Connecting to controller…</span>
          </div>
        )}

        {!loading && (
          <>
            {/* ── Summary Cards ── */}
            <section className="cards-grid">
              <StatCard label="Total Packet Rate" value={totalPacket} unit="pkt/s"
                icon="📦" accent="#00e5ff" congested={totalPacket > CONGESTION_PACKET} />
              <StatCard label="Total Byte Rate" value={fmtBytes(totalByte)} unit="B/s"
                icon="💾" accent="#7c3aed" congested={totalByte > CONGESTION_BYTE} />
              <StatCard label="Active Flows" value={activeFlows} icon="🔀"
                accent="#10b981" congested={false} />
              <StatCard label="Network Status" value={congested ? "CONGESTED" : "NORMAL"} icon="🛡"
                accent={congested ? "#ff3b3b" : "#10b981"} congested={congested} />
            </section>

            {/* ── View Toggle ── */}
            <div className="toggle-bar">
              <span className="toggle-label">View:</span>
              {["both", "packet", "byte"].map((m) => (
                <button key={m} onClick={() => setViewMode(m)}
                  className={`toggle-btn ${viewMode === m ? "toggle-btn--active" : ""}`}>
                  {m === "both" ? "Both" : m === "packet" ? "Packet Rate" : "Byte Rate"}
                </button>
              ))}
            </div>

            {/* ── Charts + Top Talkers ── */}
            <section className="charts-row">
              <div className="chart-main">
                <TrafficChart data={history} viewMode={viewMode} congested={congested} />
              </div>
              <div className="chart-side">
                <TopTalkers data={latest} />
              </div>
            </section>

            {/* ── Flow Table ── */}
            <section>
              <FlowTable data={history} />
            </section>
          </>
        )}

        <footer className="dash-footer">
          SDN Monitor · POX Controller · Flask API · Mininet
          &nbsp;·&nbsp; Polling every {POLL_INTERVAL / 1000}s
          &nbsp;·&nbsp; Congestion thresholds: pkt &gt; {CONGESTION_PACKET} | byte &gt; {CONGESTION_BYTE}
        </footer>
      </div>
    </>
  );
}

// ─── Embedded CSS ─────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Exo+2:wght@300;400;600;700&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg: #050d14;
  --bg2: #090f1a;
  --bg3: #0d1626;
  --panel: #0b1520;
  --border: #112030;
  --border2: #1a3050;
  --text: #c8ddf0;
  --text-dim: #4a6080;
  --accent: #00e5ff;
  --accent2: #7c3aed;
  --green: #10b981;
  --red: #ff3b3b;
  --orange: #ff8c00;
  --font-mono: 'Share Tech Mono', monospace;
  --font-ui: 'Exo 2', sans-serif;
}

body { background: var(--bg); color: var(--text); font-family: var(--font-ui); }

.dashboard {
  min-height: 100vh;
  background:
    radial-gradient(ellipse at 20% 0%, #001a2e 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, #0a0020 0%, transparent 50%),
    var(--bg);
  padding: 0 0 40px;
  transition: background 0.5s;
}
.dashboard--danger {
  background:
    radial-gradient(ellipse at 50% 0%, #1a0000 0%, transparent 60%),
    var(--bg);
}

/* Header */
.dash-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 32px 16px;
  border-bottom: 1px solid var(--border2);
  background: linear-gradient(180deg, #060e18 0%, transparent 100%);
  position: sticky; top: 0; z-index: 50;
  backdrop-filter: blur(8px);
}
.header-left { display: flex; flex-direction: column; gap: 2px; }
.header-sub { font-size: 11px; color: var(--text-dim); letter-spacing: 1.5px; text-transform: uppercase; font-family: var(--font-mono); margin-top: 2px; }
.header-right { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.status-row { display: flex; align-items: center; gap: 8px; }
.status-label { font-family: var(--font-mono); font-size: 12px; letter-spacing: 2px; }
.status-green { color: var(--green); }
.status-red { color: var(--red); }
.last-updated { font-size: 10px; color: var(--text-dim); font-family: var(--font-mono); }

/* Glitch title */
.glitch-wrap { position: relative; }
.glitch-text {
  font-family: var(--font-mono);
  font-size: 26px;
  letter-spacing: 4px;
  color: var(--accent);
  text-shadow: 0 0 12px #00e5ff66, 0 0 30px #00e5ff22;
  position: relative;
}
.glitch-text::before, .glitch-text::after {
  content: attr(data-text);
  position: absolute; top: 0; left: 0;
  clip-path: polygon(0 30%, 100% 30%, 100% 50%, 0 50%);
}
.glitch-text::before { color: #ff3b3b; animation: glitch1 3.5s infinite; }
.glitch-text::after  { color: var(--accent2); animation: glitch2 3.5s infinite; }
@keyframes glitch1 { 0%,90%,100%{transform:none;opacity:0} 91%{transform:translate(-2px,1px);opacity:.7} 94%{transform:translate(2px,-1px);opacity:.7} 97%{transform:none;opacity:0} }
@keyframes glitch2 { 0%,85%,100%{transform:none;opacity:0} 86%{transform:translate(2px,1px);opacity:.5} 89%{transform:translate(-1px,-1px);opacity:.5} 92%{transform:none;opacity:0} }

/* Congestion banner */
.cong-banner {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 32px;
  background: linear-gradient(90deg, #1a0000, #200000, #1a0000);
  border-bottom: 1px solid #ff3b3b44;
  border-top: 1px solid #ff3b3b44;
  color: var(--red);
  font-family: var(--font-mono);
  font-size: 13px;
  letter-spacing: 1px;
  animation: bannerPulse 1s infinite;
}
@keyframes bannerPulse { 0%,100%{background:#1a0000} 50%{background:#280000} }
.cong-icon { font-size: 18px; }
.cong-blink { margin-left: auto; border: 1px solid var(--red); padding: 2px 8px; font-size: 10px; letter-spacing: 2px; animation: blink 0.8s step-end infinite; }
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }

/* Error */
.error-bar { background: #1a0800; border: 1px solid #ff8c0044; color: var(--orange); padding: 10px 32px; font-family: var(--font-mono); font-size: 12px; }

/* Spinner */
.spinner-wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 300px; gap: 16px; color: var(--text-dim); font-family: var(--font-mono); }
.spinner { width: 40px; height: 40px; border: 2px solid var(--border2); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

/* Cards */
.cards-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; padding: 24px 32px 0; }
@media (max-width: 900px) { .cards-grid { grid-template-columns: repeat(2, 1fr); } }

.stat-card {
  background: var(--panel);
  border: 1px solid var(--border);
  border-left: 3px solid var(--accent);
  border-radius: 4px;
  padding: 16px 20px;
  display: flex; align-items: center; gap: 14px;
  transition: border-color .3s, box-shadow .3s;
  position: relative; overflow: hidden;
}
.stat-card::before {
  content: ''; position: absolute; top: 0; right: 0; bottom: 0;
  width: 60px;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--accent) 5%, transparent));
  pointer-events: none;
}
.stat-card--danger { border-left-color: var(--red) !important; box-shadow: 0 0 20px #ff3b3b18; }
.stat-icon { font-size: 22px; }
.stat-body { display: flex; flex-direction: column; gap: 2px; }
.stat-label { font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; color: var(--text-dim); font-family: var(--font-mono); }
.stat-value { font-size: 22px; font-weight: 700; color: var(--text); line-height: 1.2; }
.stat-unit { font-size: 12px; font-weight: 300; color: var(--text-dim); }

/* Toggle */
.toggle-bar { display: flex; align-items: center; gap: 8px; padding: 20px 32px 0; }
.toggle-label { font-size: 11px; color: var(--text-dim); font-family: var(--font-mono); letter-spacing: 1px; }
.toggle-btn { background: transparent; border: 1px solid var(--border2); color: var(--text-dim); padding: 5px 14px; border-radius: 2px; font-family: var(--font-mono); font-size: 11px; cursor: pointer; letter-spacing: 1px; transition: .2s; }
.toggle-btn:hover { border-color: var(--accent); color: var(--accent); }
.toggle-btn--active { background: #001a22; border-color: var(--accent); color: var(--accent); box-shadow: 0 0 10px #00e5ff22; }

/* Charts layout */
.charts-row { display: grid; grid-template-columns: 1fr 380px; gap: 16px; padding: 16px 32px 0; }
@media (max-width: 1100px) { .charts-row { grid-template-columns: 1fr; } }

/* Chart card */
.chart-card {
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 20px;
  transition: border-color .3s;
}
.chart-header { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16px; }
.chart-title { font-size: 13px; font-weight: 600; letter-spacing: 1.5px; text-transform: uppercase; color: var(--text); font-family: var(--font-mono); }
.chart-subtitle { font-size: 10px; color: var(--text-dim); font-family: var(--font-mono); letter-spacing: 1px; }

/* Custom tooltip */
.custom-tooltip { background: #0b1520ee; border: 1px solid var(--border2); padding: 10px 14px; border-radius: 2px; font-family: var(--font-mono); font-size: 12px; }
.tt-time { color: var(--text-dim); font-size: 10px; margin-bottom: 4px; }

/* Top talkers */
.talkers-list { display: flex; flex-direction: column; gap: 14px; }
.talker-row { display: flex; align-items: center; gap: 12px; padding: 10px 12px; background: var(--bg3); border: 1px solid var(--border); border-radius: 3px; transition: .2s; }
.talker-row--hot { border-color: #ff3b3b44; background: #1a000088; }
.talker-rank { font-size: 20px; min-width: 28px; }
.talker-info { flex: 1; min-width: 0; }
.talker-flow { font-family: var(--font-mono); font-size: 11px; color: var(--text-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 6px; }
.talker-bar-wrap { background: var(--border); border-radius: 2px; height: 4px; overflow: hidden; }
.talker-bar { height: 100%; border-radius: 2px; transition: width .5s ease; box-shadow: 0 0 6px currentColor; }
.talker-stats { text-align: right; font-family: var(--font-mono); font-size: 11px; display: flex; flex-direction: column; gap: 2px; }
.talker-bytes { color: var(--text-dim); font-size: 10px; }
.stat-hot { color: var(--red); }
.no-data { color: var(--text-dim); font-family: var(--font-mono); font-size: 12px; padding: 20px 0; }

/* Flow table */
.flow-table-card { margin: 16px 32px 0; }
.table-wrap { overflow-x: auto; }
.flow-table { width: 100%; border-collapse: collapse; font-size: 12px; font-family: var(--font-mono); }
.flow-table th { padding: 8px 14px; text-align: left; font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--text-dim); border-bottom: 1px solid var(--border2); }
.flow-table td { padding: 9px 14px; border-bottom: 1px solid var(--border); transition: background .2s; }
.flow-table tr:hover td { background: #ffffff06; }
.row-hot td { background: #1a000044; }
.td-mono { color: var(--text-dim); }
.td-flow { color: var(--text); max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.td-num { color: var(--accent); text-align: right; }
.td-red { color: var(--red) !important; }
.badge { display: inline-block; padding: 2px 8px; border-radius: 2px; font-size: 10px; letter-spacing: 1px; }
.badge-green { background: #10b98120; color: var(--green); border: 1px solid #10b98144; }
.badge-red { background: #ff3b3b20; color: var(--red); border: 1px solid #ff3b3b44; animation: blink 1s step-end infinite; }

/* Footer */
.dash-footer { text-align: center; margin-top: 40px; color: var(--text-dim); font-family: var(--font-mono); font-size: 10px; letter-spacing: 1px; padding: 0 32px; }

/* Pulse animation */
@keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.3)} }
`;
