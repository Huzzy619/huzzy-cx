import Link from "next/link";

import { cn } from "@/lib/utils";

export function Brand({
  light = false,
  className,
}: {
  light?: boolean;
  className?: string;
}) {
  return (
    <Link
      className={cn(
        "inline-flex shrink-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-90",
        light && "text-white",
        className,
      )}
      href="/"
      data-cy="brand-home"
    >
      <span
        className="bg-brand text-on-brand grid size-8 place-items-center rounded-[11px]"
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" fill="none" className="size-[23px]">
          <path
            d="M8 6v20m1-10L25 6M14 14l12 12"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="font-display text-xl font-extrabold tracking-[-1.1px] leading-none">
        kora
        <span className="sr-only"> </span>
        <span className="ml-0.5 text-sm font-semibold tracking-[-0.2px] text-[#819091]">
          cx
        </span>
      </span>
      <span className="sr-only"> home</span>
    </Link>
  );
}
