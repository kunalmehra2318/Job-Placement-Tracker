import { useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend } from "recharts";
import { Briefcase, House, LayoutDashboard, ListChecks, Send, Star, CalendarCheck, Trophy, CircleX, LogOut, PanelLeft, Sun, Moon,
  FileText, IndianRupee, TrendingUp, Building2, Search, Plus, Trash2, ChartColumn, ChartPie, ChartBar, UserRound } from "lucide-react";
import "./Dashboard.css";

const STATUS_ICONS = { All: ListChecks, Applied: Send, Shortlisted: Star, Interview: CalendarCheck, Offered: Trophy, Rejected: CircleX };

// official website of each company; add more here as you apply
const DOMAINS = {
  infosys: "infosys.com", wipro: "wipro.com", tcs: "tcs.com", tataconsultancyservices: "tcs.com", accenture: "accenture.com",
  capgemini: "capgemini.com", cognizant: "cognizant.com", hcl: "hcltech.com", hcltech: "hcltech.com", techmahindra: "techmahindra.com",
  ibm: "ibm.com", deloitte: "deloitte.com", google: "google.com", microsoft: "microsoft.com", amazon: "amazon.com",
  oracle: "oracle.com", sap: "sap.com", ltimindtree: "ltimindtree.com", mphasis: "mphasis.com", zoho: "zoho.com",
  adobe: "adobe.com", flipkart: "flipkart.com",
};

function Logo({ name = "" }) {
  const [failed, setFailed] = useState(false);
  const key = name.toLowerCase().replace(/\b(technologies|solutions|limited|ltd|pvt|private|india)\b/g, "").replace(/[^a-z0-9]/g, "");
  const domain = DOMAINS[key];
  return (
    <i className="avatar">
      {domain && !failed
        ? <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=128`} alt="" onError={() => setFailed(true)} />
        : (name || "?")[0].toUpperCase()}
    </i>
  );
}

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

const packages = (list) => list.map((a) => parseFloat(a.ctc)).filter((n) => n > 0);
const average = (n) => (n.length ? +(n.reduce((x, y) => x + y, 0) / n.length).toFixed(2) : 0);
const highest = (n) => (n.length ? Math.max(...n) : 0);
const RANGES = [["0-10 LPA", 0, 10], ["10-20 LPA", 10, 20], ["20-30 LPA", 20, 30], ["30+ LPA", 30, Infinity]];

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
        {diff === null ? null : <>vs {before}{unit} ({year - 1}) <b className={diff < 0 ? "down" : "up"}>{diff > 0 ? "+" : ""}{diff}%</b></>}
      </small>
    </div>
  );
}

function Chart({ title, sub, icon: Icon, height = 180, children }) {
  return (
    <div className="card">
      <h3><Icon size={16} />{title}</h3>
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
  const [ctc, setCtc] = useState("");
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
  const pay = packages(data);
  const prevPay = packages(prev);
  const payData = RANGES.map(([name, min, max]) => ({ name, value: pay.filter((n) => n >= min && n < max).length }));

  const shown = data.filter((a) =>
    (filter === "All" || a.status === filter) &&
    `${a.company} ${a.role}`.toLowerCase().includes(search.toLowerCase()));

  const submit = (e) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    onAdd?.({ company: company.trim(), role: role.trim(), ctc: ctc.trim() });
    setCompany(""); setRole(""); setCtc(""); setYear(thisYear);
  };
  const axis = { tick: { fontSize: 11, fill: "#8a8f98" }, tickLine: false };
  const tip = <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, color: "#111" }} />;

  return (
    <div className={`app ${dark ? "dark" : ""} ${open ? "" : "closed"}`}>
      <aside>
        <div className="brand"><span><Briefcase size={22} /></span><div><b>PlaceMate</b><small>Job Placement Tracker</small></div></div>
        <p className="group">Navigation</p>
        <a href="#top"><span><House size={16} />Home</span></a>
        <a href="#top"><span><LayoutDashboard size={16} />Dashboard</span></a>
        <p className="group">Applications</p>
        {["All", ...STATUSES].map((s) => {
          const Icon = STATUS_ICONS[s];
          return (
            <button key={s} className={filter === s ? "active" : ""}
              onClick={() => { setFilter(s); document.getElementById("list")?.scrollIntoView({ behavior: "smooth" }); }}>
              <span><Icon size={16} />{s === "All" ? "All applications" : s}</span>
              <span>{s === "All" ? data.length : count(data, s)}</span>
            </button>
          );
        })}
        <button className="logout" onClick={onLogout}><LogOut size={16} />Log out</button>
        <p style={{ textAlign: "center", color: "#aeb6d0", fontSize: 16, fontWeight: 700, margin: "10px 0 0" }}>Made by Kunal Mehra</p>
      </aside>

      <main id="top">
        <header>
          <button onClick={() => setOpen(!open)} aria-label="Toggle sidebar"><PanelLeft size={16} /></button>
          <span className="muted">Home ›</span> Dashboard
          <button className="theme" onClick={() => setDark(!dark)} aria-label="Toggle theme">{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
        </header>

        <div className="content">
          <div className="row">
            <h1>My Job Application Dashboard · {year}</h1>
            <select value={year} onChange={(e) => setYear(+e.target.value)}>
              {years.map((y) => <option key={y}>{y}</option>)}
            </select>
          </div>

          <label className="searchbox"><Search size={16} />
            <input className="search" placeholder="Search company or role" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>

          <section className="banner">
            <h2>Turn applications into <em>offers.</em></h2>
            <p>Add each company you apply to and update its status as you move ahead.</p>
            <form onSubmit={submit}>
              <input placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} />
              <input placeholder="Role" value={role} onChange={(e) => setRole(e.target.value)} />
              <input type="number" min="0" step="0.01" placeholder="Package in LPA (optional)" value={ctc} onChange={(e) => setCtc(e.target.value)} />
              <button className="primary"><Plus size={16} />Add application</button>
            </form>
          </section>

          <div className="grid four">
            <Stat tone="blue" label="Total Applications" icon={<FileText size={18} />} year={year} value={data.length} now={data.length} before={prev.length} />
            <Stat tone="amber" label="Average CTC" icon={<IndianRupee size={18} />} unit=" LPA" year={year} value={pay.length ? `${average(pay)} LPA` : "—"} now={average(pay)} before={pay.length ? average(prevPay) : 0} />
            <Stat tone="green" label="Highest CTC" icon={<TrendingUp size={18} />} unit=" LPA" year={year} value={pay.length ? `${highest(pay)} LPA` : "—"} now={highest(pay)} before={pay.length ? highest(prevPay) : 0} />
            <Stat tone="purple" label="Companies Applied" icon={<Building2 size={18} />} year={year} value={companies.length} now={companies.length} before={group(prev, "company").length} />
          </div>

          <div className="grid three">
            <Chart icon={ChartColumn} title="Monthly Applications" sub="Status-wise application trends">
              <BarChart data={monthly} margin={{ left: -30 }}>
                <XAxis dataKey="month" {...axis} /><YAxis allowDecimals={false} {...axis} />{tip}
                {STATUSES.map((s) => <Bar key={s} dataKey={s} stackId="a" fill={COLORS[s]} />)}
              </BarChart>
            </Chart>
            <Chart icon={IndianRupee} title="CTC Distribution" sub="Package ranges of your applications">
              <BarChart data={payData} margin={{ left: -30 }}>
                <XAxis dataKey="name" interval={0} {...axis} tick={{ fontSize: 9, fill: "#8a8f98" }} />
                <YAxis allowDecimals={false} {...axis} />{tip}
                <Bar dataKey="value" name="Applications" fill="#6d4df6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </Chart>
            <Chart icon={ChartPie} title="Application Categories" sub="Share by current status">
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
            <Chart icon={UserRound} title="Role Comparison" sub="Applications, interviews and offers by role" height={260}>
              <BarChart data={roles}>
                <XAxis dataKey="name" {...axis} tickFormatter={(v) => (v.length > 12 ? v.slice(0, 11) + "…" : v)} />
                <YAxis allowDecimals={false} width={30} {...axis} />{tip}<Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Applications" fill="#6d4df6" /><Bar dataKey="Interviews" fill="#f59e0b" /><Bar dataKey="Offers" fill="#22c55e" />
              </BarChart>
            </Chart>
            <Chart icon={Building2} title="Top Companies" sub="Companies by applications and interviews" height={260}>
              <BarChart data={companies.slice(0, 8)} layout="vertical">
                <XAxis type="number" allowDecimals={false} {...axis} />
                <YAxis type="category" dataKey="name" width={90} {...axis} />{tip}<Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Applications" fill="#6d4df6" /><Bar dataKey="Interviews" fill="#f59e0b" />
              </BarChart>
            </Chart>
          </div>

          <div className="card" id="list">
            <h3><ListChecks size={16} />{filter === "All" ? "All applications" : filter}</h3>
            {shown.map((a) => {
              const id = a._id || a.id;
              return (
                <div className="item" key={id}>
                  <Logo key={a.company} name={a.company} />
                  <div><b>{a.company}</b><br /><small className="muted">{a.role}{parseFloat(a.ctc) > 0 && ` · ${parseFloat(a.ctc)} LPA`}</small></div>
                  <select className={`status ${a.status}`} value={a.status} onChange={(e) => onStatusChange?.(id, e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <button className="delete" onClick={() => onDelete?.(id)}><Trash2 size={14} />Delete</button>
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