import { cn } from "@/lib/utils";
import { GRADE_COPY, type Grade } from "@/lib/grading";

export function GradeSeal({
  grade,
  size = 88,
  className,
}: {
  grade: Grade;
  size?: number;
  className?: string;
}) {
  const color = GRADE_COPY[grade].color;
  return (
    <div
      className={cn("relative shrink-0 select-none", className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" width={size} height={size} className="absolute inset-0">
        <circle cx="50" cy="50" r="47" fill="none" stroke={color} strokeWidth="2.5" />
        <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 3" />
      </svg>
      <div
        className="absolute inset-0 flex items-center justify-center font-display font-bold"
        style={{ color, fontSize: size * 0.38 }}
      >
        {grade === "Scrap" ? "S" : grade}
      </div>
    </div>
  );
}
