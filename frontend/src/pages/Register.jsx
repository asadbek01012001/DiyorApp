import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form.full_name, form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Ro'yxatdan o'tishda xatolik");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark">✦</span> ExamPro
        </div>
        <h1>Ro'yxatdan o'tish</h1>
        <p className="muted">Talaba sifatida hisob yarating</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={submit} className="form">
          <label>
            To'liq ism
            <input name="full_name" value={form.full_name} onChange={change} required />
          </label>
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={change} required />
          </label>
          <label>
            Parol
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={change}
              placeholder="Kamida 6 ta belgi"
              required
            />
          </label>
          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Yaratilmoqda…" : "Ro'yxatdan o'tish"}
          </button>
        </form>

        <p className="auth-foot">
          Hisobingiz bormi? <Link to="/login">Kirish</Link>
        </p>
      </div>
    </div>
  );
}
