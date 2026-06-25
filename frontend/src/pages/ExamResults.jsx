import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api";

export default function ExamResults() {
  const { id } = useParams();
  const [results, setResults] = useState([]);
  const [exam, setExam] = useState(null);

  useEffect(() => {
    api.get(`/exams/${id}`).then((r) => setExam(r.data));
    api.get(`/exams/${id}/results`).then((r) => setResults(r.data));
  }, [id]);

  const avg =
    results.length > 0
      ? Math.round(
          results.reduce((sum, r) => sum + (r.max_score ? (r.score / r.max_score) * 100 : 0), 0) /
            results.length
        )
      : 0;

  return (
    <div className="page">
      <Link to="/teacher" className="back-link">← Imtihonlarga qaytish</Link>
      <div className="page-head">
        <div>
          <h1>Natijalar</h1>
          <p className="muted">{exam?.title}</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card accent-violet">
          <div className="stat-value">{results.length}</div>
          <div className="stat-label">Topshirganlar</div>
        </div>
        <div className="stat-card accent-green">
          <div className="stat-value">{avg}%</div>
          <div className="stat-label">O'rtacha natija</div>
        </div>
      </div>

      <div className="card">
        {results.length === 0 ? (
          <div className="empty">Hali hech kim topshirmagan</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Talaba</th>
                  <th>Email</th>
                  <th>Ball</th>
                  <th>Foiz</th>
                  <th>Sana</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => {
                  const pct = r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
                  return (
                    <tr key={r.id}>
                      <td>{r.student_name}</td>
                      <td className="muted">{r.student_email}</td>
                      <td>
                        {r.score} / {r.max_score}
                      </td>
                      <td>
                        <span className={`pill ${pct >= 60 ? "pill-green" : "pill-red"}`}>
                          {pct}%
                        </span>
                      </td>
                      <td className="muted">
                        {new Date(r.submitted_at).toLocaleString("uz-UZ")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
