"use client";

import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import GradientTextSource from "./reactbits/GradientText";
import MagnetSource from "./reactbits/Magnet";
import CountUpSource from "./reactbits/CountUp";

// Typed adapters keep the original JavaScript React Bits sources intact.
const GradientText = GradientTextSource as unknown as ComponentType<{
  children: ReactNode;
  colors: string[];
  animationSpeed?: number;
}>;
const Magnet = MagnetSource as unknown as ComponentType<{
  children: ReactNode;
  padding?: number;
  magnetStrength?: number;
  maxOffset?: number;
  wrapperClassName?: string;
}>;
const CountUp = CountUpSource as unknown as ComponentType<{
  to: number;
  from?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  mode?: string;
}>;

export function HeroHeadline() {
  return (
    <h1>
      Borrow with clarity.
      <span>
        <GradientText colors={["#2D705A", "#36755E", "#245A49"]} animationSpeed={8}>
          Live with confidence.
        </GradientText>
      </span>
    </h1>
  );
}

export function HeroAction() {
  return (
    <Magnet padding={92} magnetStrength={7} maxOffset={12} wrapperClassName="bc-hero-magnet">
      <Link className="btn btn-primary" href="/assessment">
        <ClipboardList size={17} />
        Start your assessment
        <ArrowRight size={17} />
      </Link>
    </Magnet>
  );
}

export function AnimatedMetric({ value }: { value: number }) {
  return (
    <CountUp to={value} from={0} decimals={1} prefix="₹" suffix="L" duration={0.8} mode="count" />
  );
}
