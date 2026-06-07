import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(__dirname, "data", "content.json");
const distDir = path.join(__dirname, "dist");
const port = Number(process.env.PORT || 4174);
const adminPassword = process.env.ADMIN_PASSWORD || "dap-admin-2026";
const sessionLifetimeMs = 8 * 60 * 60 * 1000;
const sessions = new Map();
let writeQueue = Promise.resolve();

const app = express();
app.use(express.json({ limit: "256kb" }));

const digest = (value) => crypto.createHash("sha256").update(value).digest();

const passwordsMatch = (candidate) => {
  const expected = digest(adminPassword);
  const actual = digest(String(candidate || ""));
  return crypto.timingSafeEqual(expected, actual);
};

const readContent = async () => {
  const raw = await fs.readFile(dataFile, "utf8");
  return JSON.parse(raw);
};

const writeContent = (content) => {
  writeQueue = writeQueue.then(async () => {
    const temporaryFile = `${dataFile}.tmp`;
    await fs.writeFile(temporaryFile, `${JSON.stringify(content, null, 2)}\n`, "utf8");
    await fs.rename(temporaryFile, dataFile);
  });
  return writeQueue;
};

const getToken = (request) => {
  const authorization = request.get("authorization") || "";
  return authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
};

const requireAdmin = (request, response, next) => {
  const token = getToken(request);
  const session = sessions.get(token);
  if (!session || session.role !== "admin" || session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return response.status(401).json({ error: "Требуется доступ администратора" });
  }
  request.adminSession = session;
  return next();
};

const normalizeActivity = (payload) => {
  const required = ["title", "project", "date", "type"];
  for (const key of required) {
    if (!String(payload[key] || "").trim()) {
      throw new Error(`Поле «${key}» обязательно`);
    }
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.date)) {
    throw new Error("Дата должна быть в формате YYYY-MM-DD");
  }

  const number = (key) => Math.max(0, Number(payload[key]) || 0);

  return {
    id: crypto.randomUUID(),
    title: String(payload.title).trim(),
    summary: String(payload.summary || "").trim(),
    project: String(payload.project).trim(),
    date: payload.date,
    city: String(payload.city || "Онлайн").trim(),
    university: String(payload.university || "").trim(),
    type: String(payload.type).trim(),
    participants: number("participants"),
    reach: number("reach"),
    publications: number("publications"),
    universitiesCount: number("universitiesCount"),
    externalPlacements: number("externalPlacements"),
    internalPlacements: number("internalPlacements"),
    managementMaterials: number("managementMaterials"),
    evidenceUrl: String(payload.evidenceUrl || "").trim(),
    createdAt: new Date().toISOString()
  };
};

app.get("/api/content", async (_request, response) => {
  try {
    const content = await readContent();
    response.json(content);
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
});

app.post("/api/admin/login", (request, response) => {
  if (!passwordsMatch(request.body?.password)) {
    return response.status(401).json({ error: "Неверный пароль" });
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + sessionLifetimeMs;
  sessions.set(token, { role: "admin", expiresAt });
  return response.json({ token, role: "admin", expiresAt });
});

app.get("/api/admin/session", requireAdmin, (request, response) => {
  response.json({
    authenticated: true,
    role: request.adminSession.role,
    expiresAt: request.adminSession.expiresAt
  });
});

app.post("/api/admin/logout", requireAdmin, (request, response) => {
  sessions.delete(getToken(request));
  response.status(204).end();
});

app.post("/api/admin/activities", requireAdmin, async (request, response) => {
  try {
    const activity = normalizeActivity(request.body || {});
    const content = await readContent();
    content.activities.push(activity);
    content.updatedAt = new Date().toISOString();
    await writeContent(content);
    response.status(201).json({ activity, updatedAt: content.updatedAt });
  } catch (error) {
    response.status(400).json({ error: error.message });
  }
});

app.delete("/api/admin/activities/:id", requireAdmin, async (request, response) => {
  try {
    const content = await readContent();
    const nextActivities = content.activities.filter((item) => item.id !== request.params.id);
    if (nextActivities.length === content.activities.length) {
      return response.status(404).json({ error: "Материал не найден" });
    }
    content.activities = nextActivities;
    content.updatedAt = new Date().toISOString();
    await writeContent(content);
    return response.status(204).end();
  } catch (error) {
    return response.status(500).json({ error: error.message });
  }
});

app.use(express.static(distDir));
app.use((_request, response) => {
  response.sendFile(path.join(distDir, "index.html"));
});

app.listen(port, () => {
  if (!process.env.ADMIN_PASSWORD) {
    console.warn("ADMIN_PASSWORD не задан. Используется демонстрационный пароль dap-admin-2026.");
  }
  console.log(`ДАП Pulse API: http://127.0.0.1:${port}`);
});
