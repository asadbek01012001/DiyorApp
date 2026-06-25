import pg from "pg";

const { Pool } = pg;

export const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgres://exam:exam_secret@localhost:5432/exam_db",
});

export const query = (text, params) => pool.query(text, params);
