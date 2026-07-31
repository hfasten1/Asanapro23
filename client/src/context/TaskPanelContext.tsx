import { createContext, ReactNode, useContext, useState } from "react";

interface TaskPanelState {
  openTaskId: string | null;
  openTask: (id: string) => void;
  closeTask: () => void;
}

const TaskPanelContext = createContext<TaskPanelState | null>(null);

export function TaskPanelProvider({ children }: { children: ReactNode }) {
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  return (
    <TaskPanelContext.Provider value={{ openTaskId, openTask: setOpenTaskId, closeTask: () => setOpenTaskId(null) }}>
      {children}
    </TaskPanelContext.Provider>
  );
}

export function useTaskPanel() {
  const ctx = useContext(TaskPanelContext);
  if (!ctx) throw new Error("useTaskPanel must be used within TaskPanelProvider");
  return ctx;
}
