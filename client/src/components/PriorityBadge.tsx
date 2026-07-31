import { Priority } from "../types";

const STYLES: Record<Priority, string> = {
  LOW: "bg-gray-100 text-gray-600",
  MEDIUM: "bg-blue-100 text-blue-700",
  HIGH: "bg-amber-100 text-amber-700",
  URGENT: "bg-red-100 text-red-700",
};

const LABELS: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export default function PriorityBadge({ priority }: { priority?: Priority | null }) {
  if (!priority) return null;
  return <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${STYLES[priority]}`}>{LABELS[priority]}</span>;
}
