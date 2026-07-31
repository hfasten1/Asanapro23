import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { Project, Section, Tag, Task, CustomField, Team, UserSummary, Notification, Workspace } from "../types";

// Workspaces
export function useWorkspaces() {
  return useQuery({
    queryKey: ["workspaces"],
    queryFn: async () => (await api.get<Workspace[]>("/workspaces")).data,
  });
}

// Users
export function useWorkspaceUsers(workspaceId?: string) {
  return useQuery({
    queryKey: ["users", workspaceId],
    queryFn: async () => (await api.get<UserSummary[]>("/users", { params: { workspaceId } })).data,
    enabled: !!workspaceId,
  });
}

// Teams
export function useTeams(workspaceId?: string) {
  return useQuery({
    queryKey: ["teams", workspaceId],
    queryFn: async () => (await api.get<Team[]>("/teams", { params: { workspaceId } })).data,
    enabled: !!workspaceId,
  });
}

// Tags
export function useTags(workspaceId?: string) {
  return useQuery({
    queryKey: ["tags", workspaceId],
    queryFn: async () => (await api.get<Tag[]>(`/workspaces/${workspaceId}/tags`)).data,
    enabled: !!workspaceId,
  });
}

export function useCreateTag(workspaceId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; color?: string }) =>
      (await api.post(`/workspaces/${workspaceId}/tags`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tags", workspaceId] }),
  });
}

// Custom Fields
export function useCustomFields(workspaceId?: string) {
  return useQuery({
    queryKey: ["customFields", workspaceId],
    queryFn: async () => (await api.get<CustomField[]>(`/workspaces/${workspaceId}/custom-fields`)).data,
    enabled: !!workspaceId,
  });
}

// Projects
export function useProjects(workspaceId?: string) {
  return useQuery({
    queryKey: ["projects", workspaceId],
    queryFn: async () => (await api.get<Project[]>("/projects", { params: { workspaceId } })).data,
    enabled: !!workspaceId,
  });
}

export function useProject(id?: string) {
  return useQuery({
    queryKey: ["project", id],
    queryFn: async () => (await api.get<Project>(`/projects/${id}`)).data,
    enabled: !!id,
  });
}

export function useCreateProject(workspaceId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Project> & { name: string }) =>
      (await api.post("/projects", { ...data, workspaceId })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects", workspaceId] }),
  });
}

export function useUpdateProject(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Project>) => (await api.patch(`/projects/${projectId}`, data)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project", projectId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useAddProjectMember(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => (await api.post(`/projects/${projectId}/members`, { userId })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project", projectId] }),
  });
}

export function useCreateSection(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => (await api.post(`/projects/${projectId}/sections`, { name })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project", projectId] }),
  });
}

// Tasks
export function useTasks(params: { projectId?: string; assigneeId?: string; completed?: boolean; parentTaskId?: string | null; workspaceId?: string }) {
  return useQuery({
    queryKey: ["tasks", params],
    queryFn: async () =>
      (
        await api.get<Task[]>("/tasks", {
          params: {
            ...params,
            parentTaskId: params.parentTaskId === undefined ? undefined : params.parentTaskId === null ? "null" : params.parentTaskId,
          },
        })
      ).data,
    enabled: !!(params.projectId || params.assigneeId || params.workspaceId || params.parentTaskId !== undefined),
  });
}

export function useTask(id?: string) {
  return useQuery({
    queryKey: ["task", id],
    queryFn: async () => (await api.get<Task>(`/tasks/${id}`)).data,
    enabled: !!id,
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Task> & { name: string }) => (await api.post("/tasks", data)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["project"] });
    },
  });
}

export function useUpdateTask(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => (await api.patch(`/tasks/${taskId}`, data)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: ["task", taskId] });
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (taskId: string) => (await api.delete(`/tasks/${taskId}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useMoveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, sectionId, order }: { id: string; sectionId?: string | null; order: number }) =>
      (await api.post(`/tasks/${id}/move`, { sectionId, order })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });
}

export function useTaskTags(taskId: string) {
  const qc = useQueryClient();
  const add = useMutation({
    mutationFn: async (tagId: string) => (await api.post(`/tasks/${taskId}/tags`, { tagId })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task", taskId] }),
  });
  const remove = useMutation({
    mutationFn: async (tagId: string) => (await api.delete(`/tasks/${taskId}/tags/${tagId}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task", taskId] }),
  });
  return { add, remove };
}

export function useTaskDependencies(taskId: string) {
  const qc = useQueryClient();
  const add = useMutation({
    mutationFn: async (dependsOnTaskId: string) => (await api.post(`/tasks/${taskId}/dependencies`, { dependsOnTaskId })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task", taskId] }),
  });
  const remove = useMutation({
    mutationFn: async (depId: string) => (await api.delete(`/tasks/${taskId}/dependencies/${depId}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task", taskId] }),
  });
  return { add, remove };
}

export function useToggleFollow(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (follow: boolean) =>
      follow ? (await api.post(`/tasks/${taskId}/follow`)).data : (await api.delete(`/tasks/${taskId}/follow`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task", taskId] }),
  });
}

export function useToggleLike(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (like: boolean) =>
      like ? (await api.post(`/tasks/${taskId}/like`)).data : (await api.delete(`/tasks/${taskId}/like`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["task", taskId] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function useSetCustomFieldValue(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ fieldId, value }: { fieldId: string; value: string }) =>
      (await api.put(`/tasks/${taskId}/custom-fields/${fieldId}`, { value })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task", taskId] }),
  });
}

export function useAddComment(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => (await api.post(`/tasks/${taskId}/comments`, { body })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["task", taskId] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function useAddAttachment(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { fileName: string; url: string }) => (await api.post(`/tasks/${taskId}/attachments`, data)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task", taskId] }),
  });
}

// Notifications
export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await api.get<Notification[]>("/notifications")).data,
    refetchInterval: 15000,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await api.post(`/notifications/${id}/read`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => (await api.post(`/notifications/read-all`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

// Search
export function useSearch(query: string, workspaceId?: string) {
  return useQuery({
    queryKey: ["search", query, workspaceId],
    queryFn: async () => (await api.get("/search", { params: { q: query, workspaceId } })).data,
    enabled: query.length > 1 && !!workspaceId,
  });
}
