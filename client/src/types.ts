export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type CustomFieldType = "TEXT" | "NUMBER" | "SINGLE_SELECT" | "MULTI_SELECT" | "DATE";
export type ViewType = "list" | "board" | "calendar";

export interface UserSummary {
  id: string;
  name: string;
  email?: string;
  avatarColor: string;
  jobTitle?: string;
}

export interface Workspace {
  id: string;
  name: string;
}

export interface Team {
  id: string;
  name: string;
  description?: string;
  color: string;
  members: { user: UserSummary }[];
  _count?: { projects: number };
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface CustomField {
  id: string;
  name: string;
  type: CustomFieldType;
  options: string[];
}

export interface ProjectCustomField {
  id: string;
  order: number;
  customField: CustomField;
}

export interface Section {
  id: string;
  name: string;
  order: number;
  projectId: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  color: string;
  icon: string;
  isArchived: boolean;
  defaultView: ViewType;
  dueDate?: string | null;
  teamId?: string | null;
  team?: Team | null;
  members: { user: UserSummary }[];
  sections?: Section[];
  customFields?: ProjectCustomField[];
  _count?: { tasks: number };
}

export interface CustomFieldValue {
  id: string;
  value: string;
  customField: CustomField;
}

export interface TaskSummary {
  id: string;
  name: string;
  completed: boolean;
}

export interface Comment {
  id: string;
  body: string;
  author: UserSummary;
  createdAt: string;
}

export interface Attachment {
  id: string;
  fileName: string;
  url: string;
  createdAt: string;
}

export interface Activity {
  id: string;
  type: string;
  meta: Record<string, unknown>;
  actor: UserSummary;
  createdAt: string;
}

export interface Task {
  id: string;
  name: string;
  notes: string;
  completed: boolean;
  completedAt?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
  priority?: Priority | null;
  order: number;
  projectId?: string | null;
  project?: { id: string; name: string; color: string };
  sectionId?: string | null;
  section?: { id: string; name: string };
  parentTaskId?: string | null;
  assignee?: UserSummary | null;
  assigneeId?: string | null;
  creator: UserSummary;
  createdAt: string;
  tags: Tag[];
  subtasks: TaskSummary[];
  dependsOn: TaskSummary[];
  customFieldValues: CustomFieldValue[];
  followers: { userId: string }[];
  likes: { userId: string }[];
  _count: { subtasks: number; comments: number; attachments: number };
  comments?: Comment[];
  attachments?: Attachment[];
  activities?: Activity[];
}

export interface Notification {
  id: string;
  type: string;
  message: string;
  read: boolean;
  link?: string | null;
  actor?: UserSummary | null;
  createdAt: string;
}
