import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api";

const blankQuestion = () => ({
  text: "",
  points: 1,
  options: [
    { text: "", is_correct: true },
    { text: "", is_correct: false },
  ],
});

export default function ExamEditor() {
  const { id } = useParams();
  const [exam, setExam] = useState(null);
  const [draft, setDraft] = useState(blankQuestion());
  const [error, setError] = useState("");

  const load = async () => {
    const res = await api.get(`/exams/${id}`);
    setExam(res.data);
  };

  useEffect(() => {
    load();
  }, [id]);

  const setCorrect = (index) =>
    setDraft({
      ...draft,
      options: draft.options.map((o, i) => ({ ...o, is_correct: i === index })),
    });

  const setOptionText = (index, text) =>
    setDraft({
      ...draft,
      options: draft.options.map((o, i) => (i === index ? { ...o, text } : o)),
    });

  const addOption = () =>
    setDraft({ ...draft, options: [...draft.options, { text: "", is_correct: false }] });

  const removeOption = (index) =>
    setDraft({ ...draft, options: draft.options.filter((_, i) => i !== index) });

  const addQuestion = async (e) => {
    e.preventDefault();
    setError("");
    const cleaned = draft.options.filter((o) => o.text.trim());
    if (!draft.text.trim() || cleaned.length < 2) {
      setError("Savol matni va kamida 2 ta variant kerak");
      return;
    }
    if (!cleaned.some((o) => o.is_correct)) {
      setError("To'g'ri javobni belgilang");
      return;
    }
    try {
      await api.post(`/exams/${id}/questions`, {
        text: draft.text,
        points: draft.points,
        options: cleaned,
      });
      setDraft(blankQuestion());
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Xatolik");
    }
  };

  const removeQuestion = async (qid) => {
    if (!confirm("Savolni o'chirishni tasdiqlaysizmi?")) return;
    await api.delete(`/exams/${id}/questions/${qid}`);
    load();
  };

  if (!exam) return <div className="page">Yuklanmoqda…</div>;

  return (
    <div className="page">
      <Link to="/teacher" className="back-link">← Imtihonlarga qaytish</Link>
      <div className="page-head">
        <div>
          <h1>{exam.title}</h1>
          <p className="muted">{exam.description || "Tavsif yo'q"} · ⏱ {exam.duration_minutes} daqiqa</p>
        </div>
        <span className={`pill ${exam.is_published ? "pill-green" : "pill-gray"}`}>
          {exam.is_published ? "Nashr qilingan" : "Qoralama"}
        </span>
      </div>

      <div className="editor-grid">
        <div className="card">
          <h3>Savollar ({exam.questions.length})</h3>
          {exam.questions.length === 0 && <div className="empty">Hali savol yo'q</div>}
          <ol className="question-list">
            {exam.questions.map((q) => (
              <li key={q.id} className="question-item">
                <div className="question-head">
                  <span className="question-text">{q.text}</span>
                  <button className="btn btn-danger btn-sm" onClick={() => removeQuestion(q.id)}>
                    O'chirish
                  </button>
                </div>
                <ul className="option-readonly">
                  {q.options.map((o) => (
                    <li key={o.id} className={o.is_correct ? "correct" : ""}>
                      {o.is_correct ? "✔ " : "• "}
                      {o.text}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>

        <div className="card">
          <h3>Yangi savol qo'shish</h3>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={addQuestion} className="form">
            <label>
              Savol matni
              <textarea
                value={draft.text}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                rows={2}
                required
              />
            </label>
            <label>
              Ball
              <input
                type="number"
                min={1}
                value={draft.points}
                onChange={(e) => setDraft({ ...draft, points: Number(e.target.value) })}
              />
            </label>

            <div className="options-edit">
              <span className="label">Variantlar (to'g'risini belgilang)</span>
              {draft.options.map((o, i) => (
                <div className="option-edit-row" key={i}>
                  <input
                    type="radio"
                    name="correct"
                    checked={o.is_correct}
                    onChange={() => setCorrect(i)}
                  />
                  <input
                    placeholder={`Variant ${i + 1}`}
                    value={o.text}
                    onChange={(e) => setOptionText(i, e.target.value)}
                  />
                  {draft.options.length > 2 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeOption(i)}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              <button type="button" className="btn btn-ghost btn-sm" onClick={addOption}>
                + Variant qo'shish
              </button>
            </div>

            <button className="btn btn-primary">Savolni qo'shish</button>
          </form>
        </div>
      </div>
    </div>
  );
}
