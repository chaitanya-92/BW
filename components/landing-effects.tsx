"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import GradientText from "./reactbits/GradientText";
import Magnet from "./reactbits/Magnet";
import CountUp from "./reactbits/CountUp";

export function HeroHeadline() {
  return (
    <h1>
      Borrow with clarity.
      <span>
        <GradientText
          colors={["#2D705A", "#36755E", "#245A49"]}
          animationSpeed={8}
        >
          Live with confidence.
        </GradientText>
      </span>
    </h1>
  );
}

export function HeroAction() {
  return (
    <Magnet padding={92} magnetStrength={7} maxOffset={12}
      wrapperClassName="bc-hero-magnet">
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
    <CountUp to={value} from={0} decimals={1} prefix="₹" suffix="L"
      duration={0.8} mode="count" />
  );
}
