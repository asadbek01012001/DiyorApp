import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";

export default function TakeExam() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    api
      .post(`/attempts/exams/${id}/start`)
      .then((res) => {
        setData(res.data);
        setTimeLeft(res.data.exam.duration_minutes * 60);
      })
      .catch((err) => setError(err.response?.data?.error || "Imtihonni boshlab bo'lmadi"));
  }, [id]);

  useEffect(() => {
    if (timeLeft === null || result) return;
    if (timeLeft <= 0) {
      submit();
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, result]);

  const select = (questionId, optionId) =>
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));

  const submit = async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const payload = {
        answers: Object.entries(answers).map(([question_id, selected_option_id]) => ({
          question_id: Number(question_id),
          selected_option_id,
        })),
      };
      const res = await api.post(`/attempts/${data.attempt_id}/submit`, payload);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Yuborishda xatolik");
      submittedRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  if (error)
    return (
      <div className="page">
        <div className="alert alert-error">{error}</div>
        <button className="btn btn-secondary" onClick={() => navigate("/student")}>
          Orqaga
        </button>
      </div>
    );

  if (!data) return <div className="page">Yuklanmoqda…</div>;

  if (result) {
    const pct = result.percentage;
    return (
      <div className="page">
        <div className="result-card">
          <div className={`result-circle ${pct >= 60 ? "pass" : "fail"}`}>{pct}%</div>
          <h1>{pct >= 60 ? "Tabriklaymiz!" : "Imtihon yakunlandi"}</h1>
          <p className="muted">
            Siz {result.max_score} balldan {result.score} ball to'pladingiz
          </p>
          <button className="btn btn-primary" onClick={() => navigate("/student")}>
            Bosh sahifaga qaytish
          </button>
        </div>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const mins = Math.floor(timeLeft / 60);
  const secs = String(timeLeft % 60).padStart(2, "0");

  return (
    <div className="page">
      <div className="exam-take-head">
        <div>
          <h1>{data.exam.title}</h1>
          <p className="muted">
            {answeredCount} / {data.questions.length} javob berildi
          </p>
        </div>
        <div className={`timer ${timeLeft < 60 ? "timer-danger" : ""}`}>
          ⏱ {mins}:{secs}
        </div>
      </div>

      <div className="question-take-list">
        {data.questions.map((q, i) => (
          <div className="card question-take" key={q.id}>
            <div className="question-num">Savol {i + 1}</div>
            <h3>{q.text}</h3>
            <div className="options-take">
              {q.options.map((o) => (
                <label
                  key={o.id}
                  className={`option-take ${answers[q.id] === o.id ? "selected" : ""}`}
                >
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    checked={answers[q.id] === o.id}
                    onChange={() => select(q.id, o.id)}
                  />
                  <span>{o.text}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="submit-bar">
        <button className="btn btn-primary btn-lg" onClick={submit} disabled={submitting}>
          {submitting ? "Yuborilmoqda…" : "Imtihonni yakunlash"}
        </button>
      </div>
    </div>
  );
}
