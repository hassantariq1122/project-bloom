# Project Bloom — TrackFlow

A project management app built with React + TypeScript + Vite + Supabase.

## Features

- ✅ **Create & Delete Projects** — create new projects from the sidebar, delete with confirmation
- ✅ **Team Management** — add members by email, remove members from a project
- ✅ **Module Assignees** — assign one or multiple users to a module; only assigned members can edit that module
- ✅ **My Tasks Page** — each user sees only their assigned modules and tasks on login
- ✅ **Dashboard** — overall progress, KPIs, module cards
- ✅ **Daily Update / Activity Log** — log daily progress notes
- ✅ **Risks & Issues** — track risks with impact/likelihood
- ✅ **CSV Export** — export project data

## Setup

### 1. Clone the repo

```bash
git clone https://github.com/hassantariq1122/project-bloom.git
cd project-bloom
npm install
```

### 2. Add your Supabase credentials

Create a `.env` file in the root of the project:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
```

You can find these in your Supabase dashboard under **Project Settings → API**.

### 3. Run the database migrations

In your Supabase dashboard, go to **SQL Editor** and run the migration files in order from the `supabase/migrations/` folder:
1. `20260506092048_...sql`
2. `20260508142710_...sql`

### 4. Start the dev server

```bash
npm run dev
```

App runs at `http://localhost:5173`

## How Module Permissions Work

- **Admin / Project Owner** → can edit all modules, manage members, create/delete projects
- **Assigned Member** → can only edit modules they are assigned to
- **Other Members** → can view all modules but cannot edit

To assign a member to a module:
1. Go to the **Team** page
2. Click **"Modules ▾"** on any member
3. Toggle the modules you want them to have edit access to

## Tech Stack

- React 18 + TypeScript
- Vite
- Supabase (Auth + PostgreSQL + RLS)
- shadcn/ui + Tailwind CSS
- React Query
- Sonner (toasts)
