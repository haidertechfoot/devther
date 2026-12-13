import { cn } from "@/shared/lib/utils";

export function BrandLogo({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 shrink-0", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="8"
          className="fill-foreground"
        />
        <path
          d="M9 9.5H16.5C20.6421 9.5 24 12.8579 24 17C24 21.1421 20.6421 24.5 16.5 24.5H9V9.5Z"
          stroke="currentColor"
          strokeWidth="2.5"
          className="text-background"
        />
        <circle cx="15.5" cy="17" r="3" className="fill-primary" />
      </svg>
      <span className="display text-[1.05em]">
        DEV<span className="text-primary">THER</span>
      </span>
    </span>
  );
}
