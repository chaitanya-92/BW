"use client";
import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Calculator,
  WalletCards,
  Scale,
  ClipboardList,
  BookOpen,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import { Footer } from "../shell";
import { HeroAction, AnimatedMetric } from "../landing-effects";
import GradientText from "../reactbits/GradientText";
import Strands from "../reactbits/Strands";
import CircularCarousel from "../reactbits/CircularCarousel/CircularCarousel";
import VocabularyInfiniteMenu from "../reactbits/VocabularyInfiniteMenu";
import ElasticSlider from "../reactbits/ElasticSlider";
import LandingHeader from "./LandingHeader";
import MagicBentoGrid from "./MagicBentoGrid";
import BorrowingParallaxPills from "./BorrowingParallaxPills";
import ProductWalkthrough from "./ProductWalkthrough";
import { LandingMotion, Reveal, MaskedText, ScaleReveal, ReversibleReveal } from "./LandingMotion";
import { SplitText, AnimatedContent } from "./LandingMotionBits";
import { features, glossary } from "./landing-data";

const personas = [
  {
    title: "Salaried engineer",
    subtitle: "Stable monthly income",
    initial: "SE",
    color: "#2D705A",
  },
  {
    title: "Self-employed trader",
    subtitle: "Documented business income",
    initial: "ST",
    color: "#697D4C",
  },
  { title: "Gig worker", subtitle: "Variable income sources", initial: "GW", color: "#36755E" },
  {
    title: "Education borrower",
    subtitle: "Planning study costs",
    initial: "ED",
    color: "#52665C",
  },
  {
    title: "Household borrower",
    subtitle: "Existing financial obligations",
    initial: "HH",
    color: "#34483C",
  },
];
const personaCards = personas.map((p) => ({
  ...p,
  alt: p.title,
  src:
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" rx="20" fill="#EAF0E8"/><circle cx="200" cy="117" r="65" fill="' +
        p.color +
        '"/><text x="200" y="133" text-anchor="middle" font-family="sans-serif" font-size="46" fill="white">' +
        p.initial +
        '</text><path d="M100 216h200M130 234h140" stroke="' +
        p.color +
        '" stroke-width="5" stroke-linecap="round" opacity=".4"/></svg>',
    ),
}));
const faqs = [
  [
    "Does this approve my loan?",
    "No. It is a transparent educational self-assessment, not a lender decision or commitment.",
  ],
  [
    "Do I need my credit score?",
    "No. The questionnaire offers an unknown option. The planned decision engine will treat uncertainty separately from a low score.",
  ],
  [
    "What is the difference between eligibility and affordability?",
    "Eligibility is an indicative lender-side estimate; affordability is a conservative household repayment measure.",
  ],
  [
    "Which income types are supported?",
    "The assessment interface includes salaried, self-employed and gig/informal income branches.",
  ],
  [
    "Can I compare offers?",
    "The local offer calculator estimates repayment and cost. Full rule-based benchmark comparison is pending.",
  ],
  [
    "Can I save my results?",
    "The history and account screens are present as previews; persistent storage and authentication require Django integration.",
  ],
  [
    "Are live bank rates included?",
    "No. The planned rule bands are configurable project heuristics, not live lender quotations.",
  ],
  [
    "Is my information stored?",
    "This frontend preview does not collect credentials or persist completed assessment records on a server.",
  ],
];
function Intro({ kicker, title, description }) {
  return (
    <div className="bc-intro">
      <Reveal className="bc-eyebrow">{kicker}</Reveal>
      <MaskedText as="h2" delay={0.08}>
        {title}
      </MaskedText>
      <Reveal as="p" delay={0.16} className="bc-muted">
        {description}
      </Reveal>
    </div>
  );
}
function Hero({ onTour }) {
  const reduced = useReducedMotion();
  return (
    <section className="bc-hero" data-testid="landing-hero">
      <div className="bc-hero-copy">
        <Reveal className="bc-eyebrow">YOUR BORROWING SELF-ASSESSMENT PLATFORM</Reveal>
        <h1>
          <SplitText text="Borrow with clarity." />
          <span>
            <GradientText colors={["#2D705A", "#36755E", "#245A49"]}>
              Live with confidence.
            </GradientText>
          </span>
        </h1>
        <Reveal as="p" delay={0.16}>
          Understand your financial position before taking a loan. Discover what you can safely
          afford, what a lender may sanction, and what repayment terms to discuss.
        </Reveal>
        <div className="bc-hero-actions">
          <HeroAction />
          <button className="btn btn-outline" onClick={onTour}>
            See how it works <ArrowRight size={16} />
          </button>
        </div>
        <div className="bc-trust">
          <span>
            <ShieldCheck size={15} /> No credit bureau pull
          </span>
          <span>
            <CheckCircle2 size={15} /> Transparent rules
          </span>
        </div>
      </div>
      <div className="bc-panel bc-hero-panel">
        <div className="flex justify-between items-center gap-2 mb-4">
          <span className="bc-mini-label">BORROWING OVERVIEW</span>
          <span className="badge badge-outline text-xs">Illustration</span>
        </div>
        <div className="bc-strands-hero" aria-hidden="true">
          {!reduced && (
            <Strands
              colors={["#2D705A", "#91C6A9", "#697D4C", "#EAF0E8"]}
              lightMode
              glass={false}
              speed={0.45}
              count={3}
              maxDevicePixelRatio={1.25}
              interactive={false}
              opacity={0.8}
            />
          )}
          <span>Know before you borrow.</span>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="bc-panel !p-3 !shadow-none">
            <p className="text-xs">Safe amount</p>
            <div className="bc-metric text-primary">
              <AnimatedMetric value={3.2} />
            </div>
          </div>
          <div className="bc-panel !p-3 !shadow-none">
            <p className="text-xs">Lender estimate</p>
            <div className="bc-metric">
              <AnimatedMetric value={4.8} />
            </div>
          </div>
        </div>
        <div className="space-y-3 mt-4">
          {[
            ["Borrower-safe capacity", 67],
            ["Indicative lender capacity", 100],
          ].map(([label, value]) => (
            <div key={label}>
              <div className="text-xs mb-1">{label}</div>
              <progress
                className="progress progress-primary w-full"
                value={value}
                max={100}
                aria-label={label}
              />
            </div>
          ))}
        </div>
        <div className="bc-notice mt-3">Illustrative only · Approved does not mean affordable.</div>
        <div className="grid grid-cols-3 gap-2 mt-4 text-xs text-center">
          <span>01 · Assess</span>
          <span>02 · Understand</span>
          <span>03 · Negotiate</span>
        </div>
      </div>
    </section>
  );
}
function AffordabilityPreview() {
  const [rate, setRate] = useState(12);
  const [term, setTerm] = useState(36);
  const p = 300000,
    r = rate / 1200,
    emi = r === 0 ? p / term : (p * r) / (1 - Math.pow(1 + r, -term));
  const money = (n) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(n);
  return (
    <div className="bc-panel bc-rate-preview">
      <span className="bc-mini-label">INTERACTIVE EMI EXAMPLE · ₹3,00,000</span>
      <div className="bc-metric text-primary mt-3">
        {money(emi)}
        <span className="text-xs bc-muted"> / month</span>
      </div>
      <div className="mt-4">
        <ElasticSlider
          value={rate}
          onChange={setRate}
          min={6}
          max={24}
          step={0.5}
          label="Annual interest rate"
          unit="%"
          id="loan-rate"
        />
      </div>
      <label className="bc-field mt-4">
        Tenure (months)
        <select className="select" value={term} onChange={(e) => setTerm(Number(e.target.value))}>
          {[12, 24, 36, 48, 60].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <div className="flex justify-between border-t border-base-300 pt-3 mt-4">
        <span>Total interest</span>
        <strong>{money(emi * term - p)}</strong>
      </div>
      <p className="text-xs mt-3">Local illustrative calculation; excludes fees.</p>
    </div>
  );
}
function Showcase({ kicker, title, description, children, reverse = false }) {
  return (
    <section className={"bc-section bc-showcase" + (reverse ? " is-reverse" : "")}>
      <Reveal className="bc-showcase-copy">
        <div className="bc-eyebrow">{kicker}</div>
        <h2>{title}</h2>
        <p className="bc-muted">{description}</p>
        <Link className="btn btn-outline btn-sm mt-5" href="/assessment">
          Explore assessment <ArrowRight size={15} />
        </Link>
      </Reveal>
      <ReversibleReveal className="bc-showcase-visual">{children}</ReversibleReveal>
    </section>
  );
}
export default function LandingExperience() {
  const router = useRouter(),
    [tourOpen, setTourOpen] = useState(false),
    [glossaryOpen, setGlossaryOpen] = useState(true);
  const reduced = useReducedMotion();
  const scrollTo = useCallback(
    (id) =>
      document
        .getElementById(id)
        ?.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block: "start" }),
    [reduced],
  );
  return (
    <LandingMotion>
      <div className="ml-page bc-landing">
        <LandingHeader scrollTo={scrollTo} />
        <main>
          <Hero onTour={() => setTourOpen(true)} />
          <div className="bc-journey-strip">
            <span>THE BORROWER JOURNEY</span>
            {[
              { icon: ClipboardList, t: "Assess" },
              { icon: WalletCards, t: "Understand" },
              { icon: Calculator, t: "Compare" },
              { icon: Scale, t: "Negotiate" },
            ].map((x) => (
              <span key={x.t}>
                <x.icon size={17} />
                {x.t}
              </span>
            ))}
          </div>
          <section id="features" className="bc-section">
            <Intro
              kicker="THE PLATFORM"
              title="A complete toolkit for informed borrowing."
              description="From adaptive questions and repayment tools to transparent explanations and offer comparison."
            />
            <ScaleReveal>
              <MagicBentoGrid items={features} onOpenDestination={(path) => router.push(path)} />
            </ScaleReveal>
          </section>
          <section id="workflow" className="bc-section">
            <Intro
              kicker="YOUR BORROWING JOURNEY"
              title="From questions to clarity."
              description="Understand the complete system flow, one step at a time."
            />
            <div className="bc-cards">
              {[
                "Loan details",
                "Borrower profile",
                "Income and obligations",
                "Review and results",
              ].map((s, i) => (
                <AnimatedContent key={s} delay={i * 0.05}>
                  <article className="bc-panel h-full">
                    <span className="font-mono text-primary">0{i + 1}</span>
                    <h3 className="mt-3">{s}</h3>
                  </article>
                </AnimatedContent>
              ))}
            </div>
            <button className="btn btn-primary mt-5" onClick={() => setTourOpen(true)}>
              Take the full product tour <ArrowRight size={16} />
            </button>
          </section>
          <Showcase
            kicker="01 / AFFORDABILITY"
            title="Understand the payment, not just the loan."
            description="Experiment with interest rates and repayment duration using the local EMI calculator. The loan amount is illustrative."
          >
            <AffordabilityPreview />
          </Showcase>
          <Showcase
            reverse
            kicker="02 / FINANCIAL CLARITY"
            title="Six concepts that make borrowing clearer."
            description="Explore important financial terms and their role in the planned assessment. Each interactive pill reveals a plain-language explanation."
          >
            <BorrowingParallaxPills />
          </Showcase>
          <section id="demo" className="bc-section">
            <Intro
              kicker="BORROWER SCENARIOS"
              title="Different borrowers. Different circumstances."
              description="Rotate the carousel to explore illustrative borrower profiles. These are not real customers or testimonials."
            />
            <div className="bc-panel bc-carousel-wrap">
              <CircularCarousel
                items={personaCards}
                preset="orbit"
                cardWidth={175}
                aspectRatio={1.3}
                gap={18}
                autoplay={false}
                captions
                innerShade={0.08}
                depthFade={0.2}
                fadeColor="#1B2F28"
                onItemClick={() => router.push("/personas")}
              />
            </div>
            <Link href="/personas" className="btn btn-outline btn-sm mt-4">
              Explore persona screens <ArrowRight size={15} />
            </Link>
          </section>
          <section className="bc-section">
            <Intro
              kicker="BORROWING GLOSSARY"
              title="Make financial language less complicated."
              description="Use the circular term selector to explore seven everyday loan terms."
            />
            {glossaryOpen ? (
              <VocabularyInfiniteMenu
                words={glossary}
                onChoose={() => router.push("/calculator")}
                onClose={() => setGlossaryOpen(false)}
              />
            ) : (
              <button className="btn btn-outline" onClick={() => setGlossaryOpen(true)}>
                <BookOpen size={16} /> Open glossary
              </button>
            )}
          </section>
          <section id="faq" className="bc-section">
            <Intro
              kicker="GOOD TO KNOW"
              title="Questions before you begin?"
              description="Understand what the project does, its assumptions and current implementation limits."
            />
            <div className="bc-faq-grid">
              {faqs.map(([q, a], i) => (
                <Reveal
                  as="details"
                  key={q}
                  delay={Math.min(i, 4) * 0.04}
                  className="collapse collapse-arrow bc-panel !p-0"
                >
                  <summary className="collapse-title font-medium">{q}</summary>
                  <div className="collapse-content text-sm bc-muted">{a}</div>
                </Reveal>
              ))}
            </div>
          </section>
          <section className="bc-section bc-final-call">
            <Intro
              kicker="THE NEXT DECISION IS YOURS"
              title="Know before you borrow."
              description="Start with your borrower profile and explore the workspace. This is an educational UI preview, not a loan approval."
            />
            <Link className="btn btn-primary" href="/assessment">
              Start your assessment <ArrowRight size={16} />
            </Link>
          </section>
        </main>
        <Footer />
        <ProductWalkthrough open={tourOpen} onClose={() => setTourOpen(false)} />
      </div>
    </LandingMotion>
  );
}
