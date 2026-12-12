"use client";
import { usePathname } from "next/navigation";
import { Shell } from "./shell";
export default function PersistentShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return path === "/" ? <>{children}</> : <Shell>{children}</Shell>;
}
