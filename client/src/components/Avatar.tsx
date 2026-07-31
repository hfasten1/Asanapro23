import { UserSummary } from "../types";

export default function Avatar({ user, size = 24 }: { user?: UserSummary | null; size?: number }) {
  if (!user) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-full bg-gray-200 border border-dashed border-gray-400 flex-shrink-0"
        title="Unassigned"
      />
    );
  }
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div
      style={{ width: size, height: size, backgroundColor: user.avatarColor, fontSize: size * 0.4 }}
      className="rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0"
      title={user.name}
    >
      {initials}
    </div>
  );
}
