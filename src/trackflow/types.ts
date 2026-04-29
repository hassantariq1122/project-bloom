export type Status = "not-started" | "in-progress" | "at-risk" | "complete";

export interface Task {
  id: number;
  text: string;
  done: boolean;
}

export interface Module {
  id: number;
  name: string;
  assignee: string;
  status: Status;
  tasks: Task[];
  _manualProgress?: number;
}

export interface Member {
  id: number;
  name: string;
  role: string;
}

export type UpdateType = "task" | "progress" | "note";

export interface LogEntry {
  id: number;
  date: string;
  modName: string;
  member: string;
  type: UpdateType | string;
  progress: number | null;
  note: string;
}

export interface State {
  projectName: string;
  members: Member[];
  modules: Module[];
  log: LogEntry[];
  nextModId: number;
  nextMemId: number;
  nextTaskId: number;
  nextLogId: number;
}
