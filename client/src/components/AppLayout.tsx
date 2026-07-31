import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import TaskDetailPanel from "./TaskDetailPanel";
import { useTaskPanel } from "../context/TaskPanelContext";

export default function AppLayout() {
  const { openTaskId, closeTask } = useTaskPanel();

  return (
    <div className="h-screen flex flex-col">
      <div className="flex flex-1 min-h-0">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar />
          <main className="flex-1 overflow-y-auto scrollbar-thin bg-white">
            <Outlet />
          </main>
        </div>
      </div>
      {openTaskId && <TaskDetailPanel taskId={openTaskId} onClose={closeTask} />}
    </div>
  );
}
