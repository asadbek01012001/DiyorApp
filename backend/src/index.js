import "dotenv/config";
import express from "express";
import cors from "cors";
import { initDb } from "./initDb.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import examRoutes from "./routes/exams.js";
import attemptRoutes from "./routes/attempts.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/attempts", attemptRoutes);

app.use((req, res) => res.status(404).json({ error: "Topilmadi" }));

const PORT = process.env.PORT || 4000;

initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to initialize database:", err);
    process.exit(1);
  });
