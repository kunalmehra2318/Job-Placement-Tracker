import { useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";
import "./Dashboard.css";

const STATUSES = ["Applied", "Shortlisted", "Interview", "Offered", "Rejected"];
const COLORS = { Applied: "#3b82f6", Shortlisted: "#8b5cf6", Interview: "#f59e0b", Offered: "#22c55e", Rejected: "#ef4444" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// createdAt if present, else the time stored inside a MongoDB _id
const dateOf = (a) => {
  if (a.createdAt) return new Date(a.createdAt);
  const id = String(a._id || a.id || "");
  return /^[a-f0-9]{24}$/i.test(id) ? new Date(parseInt(id.slice(0, 8), 16) * 1000) : new Date();
};
const count = (list, s) => list.filter((a) => a.status === s).length;
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

const rate = (list) => pct(count(list, "Interview") + count(list, "Offered"), list.length);

function group(list, key) {
  const map = new Map();
  list.forEach((a) => {
    const name = (a[key] || "").trim();
    const k = name.toLowerCase();
    const row = map.get(k) || { name, Applications: 0, Interviews: 0, Offers: 0 };
    row.Applications++;
    if (a.status === "Interview") row.Interviews++;
    if (a.status === "Offered") row.Offers++;
    map.set(k, row);
  });
  return [...map.values()].sort((a, b) => b.Applications - a.Applications);
}

function Stat({ label, value, now, before, year, icon, tone, unit = "" }) {
  const diff = before ? Math.round(((now - before) / before) * 100) : null;
  return (
    <div className={`card stat ${tone}`}>
      <div className="row"><span>{label}</span><span className="muted">{icon}</span></div>
      <strong>{value}</strong>
      <small className="muted">
        {diff === null ? `no ${year - 1} data` : <>vs {before}{unit} ({year - 1}) <b className={diff < 0 ? "down" : "up"}>{diff > 0 ? "+" : ""}{diff}%</b></>}
      </small>
    </div>
  );
}

function Chart({ title, sub, height = 180, children }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      <p className="muted">{sub}</p>
      <ResponsiveContainer width="100%" height={height}>{children}</ResponsiveContainer>
    </div>
  );
}

export default function Dashboard({ applications = [], onAdd, onStatusChange, onDelete, onLogout }) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(true);

  const years = [...new Set([thisYear, ...applications.map((a) => dateOf(a).getFullYear())])].sort((a, b) => b - a);
  const data = applications.filter((a) => dateOf(a).getFullYear() === year);
  const prev = applications.filter((a) => dateOf(a).getFullYear() === year - 1);

  const monthly = MONTHS.map((month, i) => {
    const m = data.filter((a) => dateOf(a).getMonth() === i);
    return { month, ...Object.fromEntries(STATUSES.map((s) => [s, count(m, s)])) };
  });
  const statusData = STATUSES.map((s) => ({ name: s, value: count(data, s) }));
  const roles = group(data, "role").slice(0, 8);
  const companies = group(data, "company");

  const shown = data.filter((a) =>
    (filter === "All" || a.status === filter) &&
    `${a.company} ${a.role}`.toLowerCase().includes(search.toLowerCase()));

  const submit = (e) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    onAdd?.({ company: company.trim(), role: role.trim() });
    setCompany(""); setRole(""); setYear(thisYear);
  };
  const axis = { tick: { fontSize: 11, fill: "#8a8f98" }, tickLine: false };
  const tip = <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, color: "#111" }} />;

  return (
    <div className={`app ${dark ? "dark" : ""} ${open ? "" : "closed"}`}>
      <aside>
        <div className="brand"><span>💼</span><div><b>PlaceMate</b><small>Job Placement Tracker</small></div></div>
        <p className="group">Navigation</p>
        <a href="#top">⌂ Home</a>
        <a href="#top">▦ Dashboard</a>
        <p className="group">Applications</p>
        {["All", ...STATUSES].map((s) => (
          <button key={s} className={filter === s ? "active" : ""}
            onClick={() => { setFilter(s); document.getElementById("list")?.scrollIntoView({ behavior: "smooth" }); }}>
            <span>{s === "All" ? "All applications" : s}</span>
            <span>{s === "All" ? data.length : count(data, s)}</span>
          </button>
        ))}
        <button className="logout" onClick={onLogout}>Log out</button>
      </aside>

      <main id="top">
        <header>
          <button onClick={() => setOpen(!open)} aria-label="Toggle sidebar">◫</button>
          <span className="muted">Home ›</span> Dashboard
          <button className="theme" onClick={() => setDark(!dark)} aria-label="Toggle theme">☀</button>
        </header>

        <div className="content">
          <div className="row">
            <h1>Placement Statistics for {year}{year === thisYear && " (Ongoing)"}</h1>
            <select value={year} onChange={(e) => setYear(+e.target.value)}>
              {years.map((y) => <option key={y}>{y}</option>)}
            </select>
          </div>

          <input className="search" placeholder="Search company or role" value={search} onChange={(e) => setSearch(e.target.value)} />

          <section className="banner">
            <h2>Turn applications into <em>offers.</em></h2>
            <p>Add each company you apply to and update its status as you move ahead.</p>
            <form onSubmit={submit}>
              <input placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} />
              <input placeholder="Role" value={role} onChange={(e) => setRole(e.target.value)} />
              <button className="primary">Add application</button>
            </form>
          </section>

          <div className="grid four">
            <Stat tone="blue" label="Total Applications" icon="📄" year={year} value={data.length} now={data.length} before={prev.length} />
            <Stat tone="amber" label="Interview Rate" icon="%" unit="%" year={year} value={`${rate(data)}%`} now={rate(data)} before={rate(prev)} />
            <Stat tone="green" label="Offers Received" icon="★" year={year} value={count(data, "Offered")} now={count(data, "Offered")} before={count(prev, "Offered")} />
            <Stat tone="purple" label="Companies Applied" icon="🏢" year={year} value={companies.length} now={companies.length} before={group(prev, "company").length} />
          </div>

          <div className="grid three">
            <Chart title="Monthly Applications" sub="Status-wise application trends">
              <BarChart data={monthly} margin={{ left: -30 }}>
                <XAxis dataKey="month" {...axis} /><YAxis allowDecimals={false} {...axis} />{tip}
                {STATUSES.map((s) => <Bar key={s} dataKey={s} stackId="a" fill={COLORS[s]} />)}
              </BarChart>
            </Chart>
            <Chart title="Status Distribution" sub="Applications at each stage">
              <BarChart data={statusData} margin={{ left: -30 }}>
                <XAxis dataKey="name" interval={0} {...axis} tick={{ fontSize: 9, fill: "#8a8f98" }} />
                <YAxis allowDecimals={false} {...axis} />{tip}
                <Bar dataKey="value" name="Applications" radius={[6, 6, 0, 0]}>
                  {statusData.map((d) => <Cell key={d.name} fill={COLORS[d.name]} />)}
                </Bar>
              </BarChart>
            </Chart>
            <Chart title="Application Categories" sub="Share by current status">
              <PieChart>
                <Pie data={statusData.filter((d) => d.value)} dataKey="value" innerRadius={55} outerRadius={75}>
                  {statusData.filter((d) => d.value).map((d) => <Cell key={d.name} fill={COLORS[d.name]} />)}
                </Pie>
                {tip}
                <text x="50%" y="48%" textAnchor="middle" className="total">{data.length}</text>
                <text x="50%" y="59%" textAnchor="middle" className="total-label">Total</text>
              </PieChart>
            </Chart>
          </div>

          <div className="grid two">
            <Chart title="Role Comparison" sub="Applications, interviews and offers by role" height={260}>
              <BarChart data={roles}>
                <XAxis dataKey="name" {...axis} tickFormatter={(v) => (v.length > 12 ? v.slice(0, 11) + "…" : v)} />
                <YAxis allowDecimals={false} width={30} {...axis} />{tip}<Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Applications" fill="#6d4df6" /><Bar dataKey="Interviews" fill="#f59e0b" /><Bar dataKey="Offers" fill="#22c55e" />
              </BarChart>
            </Chart>
            <Chart title="Top Companies" sub="Companies by applications and interviews" height={260}>
              <BarChart data={companies.slice(0, 8)} layout="vertical">
                <XAxis type="number" allowDecimals={false} {...axis} />
                <YAxis type="category" dataKey="name" width={90} {...axis} />{tip}<Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Applications" fill="#6d4df6" /><Bar dataKey="Interviews" fill="#f59e0b" />
              </BarChart>
            </Chart>
          </div>

          <div className="card" id="list">
            <h3>{filter === "All" ? "All applications" : filter}</h3>
            {shown.map((a) => {
              const id = a._id || a.id;
              return (
                <div className="item" key={id}>
                  <i className="avatar">{(a.company || "?")[0].toUpperCase()}</i>
                  <div><b>{a.company}</b><br /><small className="muted">{a.role}</small></div>
                  <select className={`status ${a.status}`} value={a.status} onChange={(e) => onStatusChange?.(id, e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <button className="delete" onClick={() => onDelete?.(id)}>Delete</button>
                </div>
              );
            })}
            {!shown.length && <p className="muted">No applications found.</p>}
          </div>
        </div>
      </main>
    </div>
  );
}