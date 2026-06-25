import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

export default function TeacherDashboard() {
  const [exams, setExams] = useState([]);
  const [form, setForm] = useState({ title: "", description: "", duration_minutes: 30 });
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    const res = await api.get("/exams");
    setExams(res.data);
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/exams", form);
      setForm({ title: "", description: "", duration_minutes: 30 });
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Xatolik");
    }
  };

  const togglePublish = async (exam) => {
    await api.patch(`/exams/${exam.id}`, { is_published: !exam.is_published });
    load();
  };

  const remove = async (id) => {
    if (!confirm("Imtihonni o'chirishni tasdiqlaysizmi?")) return;
    await api.delete(`/exams/${id}`);
    load();
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Mening imtihonlarim</h1>
          <p className="muted">Imtihon yarating, savollar qo'shing va natijalarni kuzating</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          + Yangi imtihon
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h3>Yangi imtihon</h3>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={create} className="form">
            <label>
              Sarlavha
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </label>
            <label>
              Tavsif
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
              />
            </label>
            <label>
              Davomiyligi (daqiqa)
              <input
                type="number"
                min={1}
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
              />
            </label>
            <button className="btn btn-primary">Yaratish</button>
          </form>
        </div>
      )}

      {exams.length === 0 ? (
        <div className="empty">Hozircha imtihonlar yo'q. Birinchisini yarating!</div>
      ) : (
        <div className="exam-grid">
          {exams.map((exam) => (
            <div className="exam-card" key={exam.id}>
              <div className="exam-card-top">
                <span className={`pill ${exam.is_published ? "pill-green" : "pill-gray"}`}>
                  {exam.is_published ? "Nashr qilingan" : "Qoralama"}
                </span>
                <span className="muted small">{exam.question_count} savol</span>
              </div>
              <h3>{exam.title}</h3>
              <p className="muted small">{exam.description || "Tavsif yo'q"}</p>
              <div className="exam-meta">⏱ {exam.duration_minutes} daqiqa</div>
              <div className="exam-actions">
                <Link className="btn btn-secondary btn-sm" to={`/teacher/exam/${exam.id}`}>
                  Tahrirlash
                </Link>
                <Link className="btn btn-ghost btn-sm" to={`/teacher/exam/${exam.id}/results`}>
                  Natijalar
                </Link>
                <button className="btn btn-ghost btn-sm" onClick={() => togglePublish(exam)}>
                  {exam.is_published ? "Yashirish" : "Nashr qilish"}
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => remove(exam.id)}>
                  O'chirish
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
