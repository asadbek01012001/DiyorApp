import { useEffect, useState } from "react";
import api from "../api";

const roleLabels = { admin: "Administrator", teacher: "O'qituvchi", student: "Talaba" };
const emptyForm = { full_name: "", email: "", password: "", role: "teacher" };

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    const [s, u] = await Promise.all([
      api.get("/users/stats/overview"),
      api.get("/users"),
    ]);
    setStats(s.data);
    setUsers(u.data);
  };

  useEffect(() => {
    load();
  }, []);

  const createUser = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/users", form);
      setForm(emptyForm);
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Xatolik");
    }
  };

  const changeRole = async (id, role) => {
    await api.patch(`/users/${id}`, { role });
    load();
  };

  const removeUser = async (id) => {
    if (!confirm("Foydalanuvchini o'chirishni tasdiqlaysizmi?")) return;
    await api.delete(`/users/${id}`);
    load();
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Boshqaruv paneli</h1>
          <p className="muted">Platformani boshqaring va foydalanuvchilarni nazorat qiling</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          + Foydalanuvchi qo'shish
        </button>
      </div>

      {stats && (
        <div className="stat-grid">
          <StatCard label="Jami foydalanuvchilar" value={stats.totalUsers} accent="violet" />
          <StatCard label="O'qituvchilar" value={stats.users.teacher} accent="blue" />
          <StatCard label="Talabalar" value={stats.users.student} accent="green" />
          <StatCard label="Imtihonlar" value={stats.exams} accent="amber" />
          <StatCard label="Topshirilgan testlar" value={stats.completedAttempts} accent="pink" />
        </div>
      )}

      {showForm && (
        <div className="card">
          <h3>Yangi foydalanuvchi</h3>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={createUser} className="form-row">
            <input
              placeholder="To'liq ism"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
            />
            <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Parol"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="admin">Administrator</option>
              <option value="teacher">O'qituvchi</option>
              <option value="student">Talaba</option>
            </select>
            <button className="btn btn-primary">Saqlash</button>
          </form>
        </div>
      )}

      <div className="card">
        <h3>Foydalanuvchilar ({users.length})</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Ism</th>
                <th>Email</th>
                <th>Rol</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.full_name}</td>
                  <td className="muted">{u.email}</td>
                  <td>
                    <select
                      className="inline-select"
                      value={u.role}
                      onChange={(e) => changeRole(u.id, e.target.value)}
                    >
                      <option value="admin">Administrator</option>
                      <option value="teacher">O'qituvchi</option>
                      <option value="student">Talaba</option>
                    </select>
                  </td>
                  <td className="text-right">
                    <button className="btn btn-danger btn-sm" onClick={() => removeUser(u.id)}>
                      O'chirish
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className={`stat-card accent-${accent}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
