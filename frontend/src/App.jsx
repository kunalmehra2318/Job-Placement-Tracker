import { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const STATUSES = ['Applied', 'Shortlisted', 'Interview', 'Offered', 'Rejected'];

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isNew, setIsNew] = useState(false);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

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
      load();
    }
  }

  async function changeStatus(id, status) {
    if (await request(`/applications/${id}`, 'PUT', { status })) load();
  }

  async function remove(id) {
    if (await request(`/applications/${id}`, 'DELETE')) load();
  }

  if (!token) {
    return (
      <div>
        <h1>{isNew ? 'Register' : 'Login'}</h1>
        <form onSubmit={handleAuth}>
          {isNew && <input name="name" placeholder="Name" required />}
          <input name="email" type="email" placeholder="Email" required />
          <input name="password" type="password" placeholder="Password" minLength={6} required />
          <button>{isNew ? 'Register' : 'Login'}</button>
        </form>
        <p>{error}</p>
        <button onClick={() => setIsNew(!isNew)}>
          {isNew ? 'I have an account' : 'Create an account'}
        </button>
      </div>
    );
  }

    return (
    <div>
      <h1>Job Placement Tracker</h1>
      <div className="stats">
        {STATUSES.map((s) => (
          <div key={s} className={s}>
            <b>{items.filter((a) => a.status === s).length}</b>
            {s}
          </div>
        ))}
      </div>
      <form onSubmit={handleAdd}>
        <input name="company" placeholder="Company" required />
        <input name="role" placeholder="Role" required />
        <button>Add</button>
      </form>
      <p>{error}</p>
      <ul>
        {items.map((a) => (
          <li key={a._id}>
            <span className="info">
              <b>{a.company}</b>
              <small>{a.role}</small>
            </span>
            <select className={a.status} value={a.status} onChange={(e) => changeStatus(a._id, e.target.value)}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button className="delete" onClick={() => remove(a._id)}>Delete</button>
          </li>
        ))}
      </ul>
      <button onClick={logout}>Logout</button>
    </div>
  );
}