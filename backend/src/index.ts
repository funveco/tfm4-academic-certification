import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

dotenv.config({ path: path.join(__dirname, "../.env") });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const dataDir = path.join(__dirname, "../data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

app.get("/api/health", (_req, res) => res.json({ status: "ok", timestamp: Date.now() }));

app.listen(PORT, () => {
  console.log(`TFM4 Backend running on http://localhost:${PORT}`);
});
