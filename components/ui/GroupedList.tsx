"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Editorial settings group: a numbered kicker ("02 — PRIVACY ———"),
 * a hairline card, and a quiet footnote.
 */
export function Group({
  header,
  index,
  footer,
  children,
  className,
}: {
  header?: string;
  index?: string;
  footer?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("mb-9", className)}>
      {header && (
        <h2 className="mb-3 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.26em] text-label2">
          {index && <span className="display text-[13px] tracking-normal text-accent">{index}</span>}
          <span>{header}</span>
          <span className="h-px flex-1 bg-separator" />
        </h2>
      )}
      <div className="card overflow-hidden [&>*+*]:shadow-[inset_0_0.5px_0_var(--separator)]">{children}</div>
      {footer && <p className="mt-2.5 px-1 text-[12px] leading-relaxed text-label3">{footer}</p>}
    </section>
  );
}

interface RowProps {
  icon?: LucideIcon;
  /** Accent colour for the icon ring (colour carries meaning). */
  iconBg?: string;
  label: string;
  sublabel?: string;
  value?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  right?: React.ReactNode;
}

export function Row({ icon: Icon, iconBg, label, sublabel, value, href, onClick, chevron, destructive, right }: RowProps) {
  const tint = destructive ? "#C4372B" : (iconBg ?? "var(--label2)");
  const body = (
    <>
      {Icon && (
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          style={{ color: tint, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${tint} 45%, transparent)`, background: `color-mix(in srgb, ${tint} 9%, transparent)` }}
        >
          <Icon className="h-[17px] w-[17px]" strokeWidth={1.6} />
        </span>
      )}
      <span className="min-w-0 flex-1 text-left">
        <span className={cn("block truncate text-[16px]", destructive && "text-[#C4372B]")}>{label}</span>
        {sublabel && <span className="mt-0.5 block truncate text-[12px] text-label2">{sublabel}</span>}
      </span>
      {value !== undefined && <span className="display max-w-[45%] truncate text-[15px] text-label2">{value}</span>}
      {right}
      {(chevron ?? !!(href || onClick)) && !right && <ArrowUpRight className="h-4 w-4 shrink-0 text-label3" strokeWidth={1.75} />}
    </>
  );
  const cls = "flex min-h-[60px] w-full items-center gap-3.5 px-4 py-3 transition-colors active:bg-fill";
  if (href) {
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
}

/** Slim switch: hairline track, washi knob, matcha when on. */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-[28px] w-[48px] shrink-0 touch-manipulation rounded-full transition-colors duration-300 disabled:opacity-40",
        checked ? "bg-matcha" : "bg-transparent shadow-[inset_0_0_0_1px_var(--hairline)]",
      )}
    >
      <motion.span
        className={cn("absolute top-[3px] h-[22px] w-[22px] rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.2)]", checked ? "bg-[#FBF8F2]" : "bg-label/70")}
        animate={{ left: checked ? 23 : 3 }}
        transition={spring}
      />
    </button>
  );
}
