import { useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { Task } from "../types";
import { useTaskPanel } from "../context/TaskPanelContext";
import Avatar from "./Avatar";

export default function CalendarView({ tasks }: { tasks: Task[] }) {
  const [month, setMonth] = useState(new Date());
  const { openTask } = useTaskPanel();

  const start = startOfWeek(startOfMonth(month));
  const end = endOfWeek(endOfMonth(month));
  const days: Date[] = [];
  let cursor = start;
  while (cursor <= end) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }

  const withDue = tasks.filter((t) => t.dueDate && !t.parentTaskId);

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold">{format(month, "MMMM yyyy")}</h2>
        <div className="flex gap-2">
          <button onClick={() => setMonth((m) => subMonths(m, 1))} className="px-2 py-1 text-sm border rounded hover:bg-gray-50">
            ‹
          </button>
          <button onClick={() => setMonth(new Date())} className="px-2 py-1 text-sm border rounded hover:bg-gray-50">
            Today
          </button>
          <button onClick={() => setMonth((m) => addMonths(m, 1))} className="px-2 py-1 text-sm border rounded hover:bg-gray-50">
            ›
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 border-t border-l">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="text-xs font-semibold text-gray-500 px-2 py-1 border-r border-b bg-gray-50">
            {d}
          </div>
        ))}
        {days.map((day) => {
          const dayTasks = withDue.filter((t) => isSameDay(new Date(t.dueDate!), day));
          return (
            <div
              key={day.toISOString()}
              className={`min-h-[100px] border-r border-b p-1 align-top ${!isSameMonth(day, month) ? "bg-gray-50/50 text-gray-300" : ""}`}
            >
              <span className={`text-xs ${isToday(day) ? "bg-brand-purple text-white rounded-full px-1.5 py-0.5" : "text-gray-500"}`}>
                {format(day, "d")}
              </span>
              <div className="mt-1 space-y-1">
                {dayTasks.slice(0, 3).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => openTask(t.id)}
                    className={`w-full flex items-center gap-1 text-[11px] text-left px-1 py-0.5 rounded bg-white border truncate hover:border-brand-purple ${
                      t.completed ? "line-through text-gray-400" : ""
                    }`}
                  >
                    <Avatar user={t.assignee} size={14} />
                    <span className="truncate">{t.name}</span>
                  </button>
                ))}
                {dayTasks.length > 3 && <p className="text-[10px] text-gray-400 px-1">+{dayTasks.length - 3} more</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
