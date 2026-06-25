import { Router } from "express";
import { pool, query } from "../db.js";
import { authRequired, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(authRequired, requireRole("student"));

// Start (or resume) an attempt: returns questions WITHOUT correct answers
router.post("/exams/:examId/start", async (req, res) => {
  const examId = Number(req.params.examId);
  const examRes = await query(
    "SELECT * FROM exams WHERE id = $1 AND is_published = true",
    [examId]
  );
  const exam = examRes.rows[0];
  if (!exam) return res.status(404).json({ error: "Imtihon mavjud emas" });

  const done = await query(
    "SELECT id FROM attempts WHERE exam_id = $1 AND student_id = $2 AND submitted_at IS NOT NULL",
    [examId, req.user.id]
  );
  if (done.rows.length) {
    return res.status(409).json({ error: "Siz bu imtihonni allaqachon topshirgansiz" });
  }

  let attempt = await query(
    "SELECT * FROM attempts WHERE exam_id = $1 AND student_id = $2 AND submitted_at IS NULL",
    [examId, req.user.id]
  );
  if (!attempt.rows.length) {
    attempt = await query(
      "INSERT INTO attempts (exam_id, student_id) VALUES ($1,$2) RETURNING *",
      [examId, req.user.id]
    );
  }

  const questions = await query(
    "SELECT id, text, points, position FROM questions WHERE exam_id = $1 ORDER BY position, id",
    [examId]
  );
  const options = await query(
    `SELECT o.id, o.question_id, o.text FROM options o
     JOIN questions q ON q.id = o.question_id
     WHERE q.exam_id = $1 ORDER BY o.id`,
    [examId]
  );
  const withOptions = questions.rows.map((q) => ({
    ...q,
    options: options.rows.filter((o) => o.question_id === q.id),
  }));

  res.json({
    attempt_id: attempt.rows[0].id,
    exam: {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      duration_minutes: exam.duration_minutes,
    },
    questions: withOptions,
  });
});

// Submit answers and auto-grade
router.post("/:attemptId/submit", async (req, res) => {
  const attemptId = Number(req.params.attemptId);
  const { answers } = req.body; // [{ question_id, selected_option_id }]

  const attRes = await query(
    "SELECT * FROM attempts WHERE id = $1 AND student_id = $2",
    [attemptId, req.user.id]
  );
  const attempt = attRes.rows[0];
  if (!attempt) return res.status(404).json({ error: "Urinish topilmadi" });
  if (attempt.submitted_at) {
    return res.status(409).json({ error: "Allaqachon topshirilgan" });
  }

  const qRes = await query(
    "SELECT id, points FROM questions WHERE exam_id = $1",
    [attempt.exam_id]
  );
  const correctRes = await query(
    `SELECT o.id, o.question_id FROM options o
     JOIN questions q ON q.id = o.question_id
     WHERE q.exam_id = $1 AND o.is_correct = true`,
    [attempt.exam_id]
  );
  const correctByQuestion = {};
  correctRes.rows.forEach((o) => (correctByQuestion[o.question_id] = o.id));
  const pointsByQuestion = {};
  let maxScore = 0;
  qRes.rows.forEach((q) => {
    pointsByQuestion[q.id] = q.points;
    maxScore += q.points;
  });

  const selectedMap = {};
  (answers || []).forEach((a) => {
    selectedMap[a.question_id] = a.selected_option_id;
  });

  let score = 0;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM answers WHERE attempt_id = $1", [attemptId]);
    for (const q of qRes.rows) {
      const selected = selectedMap[q.id] ?? null;
      await client.query(
        "INSERT INTO answers (attempt_id, question_id, selected_option_id) VALUES ($1,$2,$3)",
        [attemptId, q.id, selected]
      );
      if (selected && correctByQuestion[q.id] === Number(selected)) {
        score += pointsByQuestion[q.id];
      }
    }
    await client.query(
      "UPDATE attempts SET submitted_at = now(), score = $1, max_score = $2 WHERE id = $3",
      [score, maxScore, attemptId]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(500).json({ error: "Server xatosi" });
  } finally {
    client.release();
  }

  res.json({ score, max_score: maxScore, percentage: maxScore ? Math.round((score / maxScore) * 100) : 0 });
});

// Student's own results
router.get("/my-results", async (req, res) => {
  const result = await query(
    `SELECT a.id, a.score, a.max_score, a.submitted_at,
            e.title AS exam_title
     FROM attempts a JOIN exams e ON e.id = a.exam_id
     WHERE a.student_id = $1 AND a.submitted_at IS NOT NULL
     ORDER BY a.submitted_at DESC`,
    [req.user.id]
  );
  res.json(result.rows);
});

export default router;
