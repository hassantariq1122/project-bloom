import { avatarColor, initials } from "../store";

export function Avatar({ name, size = 22 }: { name: string; size?: number }) {
  const color = avatarColor(name);
  return (
    <div
      className="rounded-full text-white flex items-center justify-center font-semibold shrink-0"
      style={{ background: color, width: size, height: size, fontSize: Math.max(8, size * 0.4) }}
    >
      {initials(name)}
    </div>
  );
}
