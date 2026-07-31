import { format, isPast, isToday, isTomorrow } from "date-fns";

export default function DueDateBadge({ dueDate, completed }: { dueDate?: string | null; completed?: boolean }) {
  if (!dueDate) return null;
  const d = new Date(dueDate);
  const overdue = !completed && isPast(d) && !isToday(d);
  let label = format(d, "MMM d");
  if (isToday(d)) label = "Today";
  else if (isTomorrow(d)) label = "Tomorrow";

  return (
    <span
      className={`text-xs font-medium px-1.5 py-0.5 rounded whitespace-nowrap ${
        overdue ? "bg-red-100 text-red-700" : completed ? "bg-gray-100 text-gray-500" : "bg-gray-100 text-gray-600"
      }`}
    >
      {label}
    </span>
  );
}
