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
  assignee_ids: string[]; // user ids assigned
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
  // joined display fields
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
  // joined
  modName?: string;
  ownerName?: string;
  creatorName?: string;
}