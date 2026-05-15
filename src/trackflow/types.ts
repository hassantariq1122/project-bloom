export type Status = "not-started" | "in-progress" | "at-risk" | "complete";

export interface Task {
  id: string;
  module_id: string;
  text: string;
  done: boolean;
  position: number;
  created_at: string;
}

export interface Module {
  id: string;
  project_id: string;
  name: string;
  status: Status;
  manual_progress: number | null;
  position: number;
  created_at: string;
  tasks: Task[];
  assignee_ids: string[];
  due_date: string | null; // YYYY-MM-DD
}

export interface Project {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: string;
  profile?: Profile;
}

export type UpdateType = "task" | "progress" | "note";

export interface LogEntry {
  id: string;
  project_id: string;
  module_id: string | null;
  user_id: string;
  type: string;
  progress: number | null;
  note: string;
  created_at: string;
  modName?: string;
  memberName?: string;
}

export type RiskKind = "risk" | "issue";
export type RiskImpact = "low" | "medium" | "high" | "critical";
export type RiskLikelihood = "low" | "medium" | "high";
export type RiskStatus = "open" | "mitigated" | "resolved" | "closed";

export interface RiskIssue {
  id: string;
  project_id: string;
  module_id: string | null;
  kind: RiskKind;
  title: string;
  description: string;
  impact: RiskImpact;
  likelihood: RiskLikelihood;
  status: RiskStatus;
  owner_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  modName?: string;
  ownerName?: string;
  creatorName?: string;
}

// ─── Time Tracker ─────────────────────────────────────────────────────────────
export interface TimeEntry {
  id: string;
  project_id: string;
  module_id: string;
  task_id: string | null;
  user_id: string;
  start_time: string;       // ISO string
  end_time: string | null;  // ISO string, null = still running
  duration_seconds: number; // 0 while running, filled on stop
  note: string;
  date: string;             // YYYY-MM-DD
  modName?: string;
  taskText?: string;
}

export interface ActiveTimer {
  entry_id: string;
  module_id: string;
  task_id: string | null;
  start_time: string;
}

// ─── Due Date helpers ─────────────────────────────────────────────────────────
export type DueStatus = "overdue" | "due-soon" | "on-track" | "none";

export function getDueStatus(due_date: string | null, status: Status): DueStatus {
  if (!due_date || status === "complete") return "none";
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const due = new Date(due_date); due.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "overdue";
  if (diffDays <= 3) return "due-soon";
  return "on-track";
}

export function getDaysLabel(due_date: string | null, status: Status): string {
  if (!due_date || status === "complete") return "";
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const due = new Date(due_date); due.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due tomorrow";
  if (diffDays === -1) return "1 day overdue";
  if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`;
  return `${diffDays} days left`;
}
