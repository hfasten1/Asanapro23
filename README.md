# AsanaPro

A full-stack work management system inspired by [Asana](https://asana.com), built with a
Node/Express/Prisma API and a React/Vite frontend.

## Features

Modeled on Asana's core workflow model — **Workspaces → Teams → Projects → Sections → Tasks**:

- **Auth** — email/password signup & login (JWT), each new user gets a personal workspace
- **Workspaces & Teams** — multi-tenant workspaces, teams to group projects, invite members by email
- **Projects** — color-coded projects with description, owning team, archiving, and a
  configurable default view
- **Sections** — custom columns/groups within a project (e.g. Backlog / In Progress / Done)
- **Tasks** — name, rich notes, assignee, start/due dates, priority (Low/Medium/High/Urgent),
  subtasks, tags, dependencies ("blocked by"), followers, likes, comments, attachments (URL-based),
  and a full activity/audit log
- **Custom fields** — per-workspace fields (text, number, single/multi-select, date) attached to
  projects and set per task
- **Three views per project** — **List** (grouped by section, collapsible, inline quick-add),
  **Board** (drag-and-drop Kanban across sections via `@dnd-kit`), and **Calendar** (month grid by
  due date)
- **My Tasks** — cross-project personal task list grouped into Overdue / Today / Upcoming / No
  date / Completed, just like Asana's My Tasks
- **Inbox** — in-app notifications for assignments, comments, completions, and project invites
- **Global search** — quick search across tasks and projects in the active workspace
- **Home dashboard** — greeting, task summary, and project grid

### Not implemented (roadmap)

Asana's deeper enterprise surface was intentionally left out of this build to keep scope
reasonable: Portfolios, Goals, Timeline/Gantt with critical path, Workload, Forms, the visual
Rules/automation builder, native time tracking, proofing, real file storage (attachments are
URL-based), and real-time multi-user sync (the client polls/refetches on demand instead of
WebSockets).

## Tech stack

- **Server**: Node.js, Express, TypeScript, Prisma ORM, SQLite, JWT auth, Zod validation
- **Client**: React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, `@dnd-kit`

## Getting started

### 1. Backend

```bash
cd server
npm install
cp .env.example .env         # already done in this repo
npx prisma migrate dev       # creates dev.db and applies the schema
npm run seed                 # optional: loads demo workspace/projects/tasks
npm run dev                  # starts the API on http://localhost:4000
```

### 2. Frontend

```bash
cd client
npm install
npm run dev                  # starts Vite on http://localhost:5173 (proxies /api to :4000)
```

Open http://localhost:5173. If you ran the seed script, log in with:

```
demo@asanapro.dev / password123
```

## Project structure

```
server/
  prisma/schema.prisma   # data model (Workspace, Team, Project, Section, Task, ...)
  prisma/seed.ts         # demo data
  src/routes/*.ts        # REST API (auth, workspaces, teams, projects, tasks, ...)
  src/middleware/auth.ts # JWT auth middleware
client/
  src/pages/*.tsx        # Home, My Tasks, Inbox, Teams, Project view, Login/Register
  src/components/*.tsx   # Sidebar, TopBar, List/Board/Calendar views, Task detail panel
  src/api/queries.ts     # TanStack Query hooks wrapping the REST API
```
