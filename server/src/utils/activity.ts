import { prisma } from "../lib/prisma";

export type ActivityType =
  | "TASK_CREATED"
  | "TASK_COMPLETED"
  | "TASK_REOPENED"
  | "TASK_ASSIGNED"
  | "TASK_UNASSIGNED"
  | "TASK_DUE_DATE_CHANGED"
  | "TASK_PRIORITY_CHANGED"
  | "TASK_MOVED_SECTION"
  | "TASK_MOVED_PROJECT"
  | "COMMENT_ADDED"
  | "TAG_ADDED"
  | "TAG_REMOVED"
  | "SUBTASK_ADDED"
  | "DEPENDENCY_ADDED"
  | "ATTACHMENT_ADDED"
  | "CUSTOM_FIELD_CHANGED"
  | "PROJECT_CREATED"
  | "MEMBER_ADDED";

export type NotificationType = "ASSIGNED" | "MENTIONED" | "COMMENTED" | "COMPLETED" | "DUE_SOON" | "ADDED_TO_PROJECT";

export async function logActivity(params: {
  type: ActivityType;
  actorId: string;
  taskId?: string;
  projectId?: string;
  meta?: Record<string, unknown>;
}) {
  return prisma.activity.create({
    data: {
      type: params.type,
      actorId: params.actorId,
      taskId: params.taskId,
      projectId: params.projectId,
      meta: JSON.stringify(params.meta || {}),
    },
  });
}

export async function notify(params: {
  recipientId: string;
  actorId?: string;
  type: NotificationType;
  message: string;
  link?: string;
}) {
  if (params.recipientId === params.actorId) return null;
  return prisma.notification.create({
    data: {
      recipientId: params.recipientId,
      actorId: params.actorId,
      type: params.type,
      message: params.message,
      link: params.link,
    },
  });
}
