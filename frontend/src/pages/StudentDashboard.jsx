import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

export default function StudentDashboard() {
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);

  const load = async () => {
    const [e, r] = await Promise.all([
      api.get("/exams"),
      api.get("/attempts/my-results"),
    ]);
    setExams(e.data);
    setResults(r.data);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Imtihonlar</h1>
          <p className="muted">Mavjud imtihonlardan birini tanlab topshiring</p>
        </div>
      </div>

      {exams.length === 0 ? (
        <div className="empty">Hozircha mavjud imtihonlar yo'q</div>
      ) : (
        <div className="exam-grid">
          {exams.map((exam) => (
            <div className="exam-card" key={exam.id}>
              <div className="exam-card-top">
                <span className="muted small">{exam.question_count} savol</span>
                {exam.attempt_id && <span className="pill pill-green">Topshirilgan</span>}
              </div>
              <h3>{exam.title}</h3>
              <p className="muted small">{exam.description || "Tavsif yo'q"}</p>
              <div className="exam-meta">
                ⏱ {exam.duration_minutes} daqiqa · {exam.teacher_name}
              </div>
              <div className="exam-actions">
                {exam.attempt_id ? (
                  <button className="btn btn-secondary btn-sm" disabled>
                    Topshirilgan
                  </button>
                ) : exam.question_count > 0 ? (
                  <Link className="btn btn-primary btn-sm" to={`/student/exam/${exam.id}`}>
                    Imtihonni boshlash
                  </Link>
                ) : (
                  <button className="btn btn-secondary btn-sm" disabled>
                    Savollar yo'q
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h3>Mening natijalarim</h3>
        {results.length === 0 ? (
          <div className="empty">Hali topshirilgan imtihonlar yo'q</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Imtihon</th>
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
                      <td>{r.exam_title}</td>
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
