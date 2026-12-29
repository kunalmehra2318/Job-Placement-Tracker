import Dashboard from './Dashboard';
import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const STATUSES = ['Applied', 'Shortlisted', 'Interview', 'Offered', 'Rejected'];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isNew, setIsNew] = useState(false);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');

  async function request(path, method = 'GET', body) {
    setError('');
    try {
      const res = await fetch(API + path, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body && JSON.stringify(body),
      });
      const data = await res.json();
      if (res.ok) return data;
      if (res.status === 401 && token) logout();
      setError(data.message);
    } catch {
      setError('Cannot reach the server');
    }
  }

  function logout() {
    localStorage.removeItem('token');
    setToken(null);
    setItems([]);
  }

  async function load() {
    const data = await request('/applications');
    if (data) setItems(data);
  }

  useEffect(() => {
    if (token) load();
  }, [token]);

  async function handleAuth(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    const data = await request(isNew ? '/auth/register' : '/auth/login', 'POST', form);
    if (data) {
      localStorage.setItem('token', data.token);
      setToken(data.token);
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    const formEl = e.target;
    const data = await request('/applications', 'POST', Object.fromEntries(new FormData(formEl)));
    if (data) {
      formEl.reset();
      setFilter('All');
      setQuery('');
      load();
    }
  }

  async function changeStatus(id, status) {
    if (await request(`/applications/${id}`, 'PUT', { status })) load();
  }

  async function remove(id) {
    if (await request(`/applications/${id}`, 'DELETE')) load();
  }

    if (token) {
    return (
      <>
        {error && <p style={{ position: 'fixed', top: 10, right: 70, zIndex: 10, color: '#dc2626' }}>{error}</p>}
        <Dashboard
          applications={items}
          onAdd={async (form) => {
            if (await request('/applications', 'POST', form)) load();
          }}
          onStatusChange={changeStatus}
          onDelete={remove}
          onLogout={logout}
        />
      </>
    );
  }

  const brand = (
    <div className="brand"><span>💼</span><div><b>PlaceMate</b><small>Job Placement Tracker</small></div></div>
  );

  if (!token) {
    return (
      <div className="auth">
        <section className="pitch">
          {brand}
          <h2>Every application, from applied to offered.</h2>
          <p>Keep track of companies, roles and interview progress in one place.</p>
        </section>
        <section className="panel">
          <h1>{isNew ? 'Create your account' : 'Welcome back'}</h1>
          <form onSubmit={handleAuth}>
            {isNew && <input name="name" placeholder="Name" required />}
            <input name="email" type="email" placeholder="Email" required />
            <input name="password" type="password" placeholder="Password" minLength={6} required />
            <button>{isNew ? 'Register' : 'Log in'}</button>
          </form>
          <p className="error" role="alert">{error}</p>
          <button className="link" onClick={() => setIsNew(!isNew)}>
            {isNew ? 'I have an account' : 'Create an account'}
          </button>
        </section>
      </div>
    );
  }

  const count = (status) => items.filter((a) => a.status === status).length;
  const shown = items.filter(
    (a) => (filter === 'All' || a.status === filter) &&
      `${a.company} ${a.role}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="shell">
      <aside>
        {brand}
        <nav>
          {['All', ...STATUSES].map((s) => (
            <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>
              {s === 'All' ? 'All applications' : s}
              <span>{s === 'All' ? items.length : count(s)}</span>
            </button>
          ))}
        </nav>
        <button className="logout" onClick={logout}>Log out</button>
      </aside>
      <main>
        <input className="search" aria-label="Search applications" placeholder="Search company or role" value={query} onChange={(e) => setQuery(e.target.value)} />
        <header className="hero">
          <h1>Turn applications into <em>offers.</em></h1>
          <p>Add each company you apply to and update its status as you move ahead.</p>
          <form onSubmit={handleAdd}>
            <input name="company" placeholder="Company" required />
            <input name="role" placeholder="Role" required />
            <button>Add application</button>
          </form>
        </header>
        <p className="error" role="alert">{error}</p>
        <div className="stats">
          {STATUSES.map((s) => (
            <div key={s} className={s}><b>{count(s)}</b>{s}</div>
          ))}
        </div>
        <ul>
          {shown.map((a) => (
            <li key={a._id}>
              <span className="avatar">{a.company[0].toUpperCase()}</span>
              <span className="info"><b>{a.company}</b><small>{a.role}</small></span>
              <select aria-label="Status" className={a.status} value={a.status} onChange={(e) => changeStatus(a._id, e.target.value)}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <button className="delete" onClick={() => remove(a._id)}>Delete</button>
            </li>
          ))}
        </ul>
        {!shown.length && (
          <div className="empty">{items.length ? 'No applications match.' : 'Add your first application above.'}</div>
        )}
      </main>
    </div>
  );
}
