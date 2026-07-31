import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth";
import workspaceRoutes from "./routes/workspaces";
import teamRoutes from "./routes/teams";
import projectRoutes from "./routes/projects";
import sectionRoutes from "./routes/sections";
import taskRoutes from "./routes/tasks";
import notificationRoutes from "./routes/notifications";
import userRoutes from "./routes/users";
import searchRoutes from "./routes/search";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/sections", sectionRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userRoutes);
app.use("/api/search", searchRoutes);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`API server listening on port ${PORT}`);
});
