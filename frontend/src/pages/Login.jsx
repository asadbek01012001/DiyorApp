import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.error || "Kirishda xatolik");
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
        <h1>Tizimga kirish</h1>
        <p className="muted">Onlayn imtihon platformasiga xush kelibsiz</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={submit} className="form">
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
              required
            />
          </label>
          <label>
            Parol
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </label>
          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? "Kirilmoqda…" : "Kirish"}
          </button>
        </form>

        <p className="auth-foot">
          Hisobingiz yo'qmi? <Link to="/register">Ro'yxatdan o'ting</Link>
        </p>
        <div className="demo-hint">
          <strong>Demo:</strong> admin@exam.uz / admin123 · teacher@exam.uz / demo123 ·
          student@exam.uz / demo123
        </div>
      </div>
    </div>
  );
}
