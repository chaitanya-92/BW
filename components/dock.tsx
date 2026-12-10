"use client";

import { useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { LayoutDashboard, ClipboardList, Calculator, Scale, History } from "lucide-react";

// Adapted from Munnicato's React Bits DockNavigation pointer-proximity interaction.
const items = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/assessment", label: "Assessment", icon: ClipboardList },
  { href: "/calculator", label: "Calculator", icon: Calculator },
  { href: "/offers", label: "Offers", icon: Scale },
  { href: "/history", label: "History", icon: History },
];

function DockItem({
  item,
  pointer,
  current,
}: {
  item: (typeof items)[number];
  pointer: ReturnType<typeof useMotionValue<number>>;
  current: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const reduced = useReducedMotion();
  const target = useTransform(pointer, (x) => {
    if (reduced || !Number.isFinite(x) || !ref.current) return 1;
    const bounds = ref.current.getBoundingClientRect();
    const distance = Math.abs(x - (bounds.left + bounds.width / 2));
    return 1 + Math.max(0, 1 - distance / 110) * 0.45 * 0.7;
  });
  const scale = useSpring(target, { stiffness: 300, damping: 24, mass: 0.22 });
  return (
    <motion.button
      ref={ref}
      type="button"
      className={"btn btn-ghost btn-square btn-sm" + (current ? " is-current" : "")}
      style={{ scale }}
      aria-label={item.label}
      aria-current={current ? "page" : undefined}
      title={item.label}
      onClick={() => router.push(item.href)}
    >
      <item.icon size={19} aria-hidden="true" />
    </motion.button>
  );
}

export function WorkspaceDock() {
  const path = usePathname();
  const pointer = useMotionValue(Number.POSITIVE_INFINITY);
  return (
    <nav
      className="bc-dock"
      aria-label="Quick workspace navigation"
      onPointerMove={(event) => {
        if (event.pointerType !== "touch") pointer.set(event.clientX);
      }}
      onPointerLeave={() => pointer.set(Number.POSITIVE_INFINITY)}
    >
      {items.map((item) => (
        <DockItem key={item.href} item={item} pointer={pointer} current={path === item.href} />
      ))}
    </nav>
  );
}
