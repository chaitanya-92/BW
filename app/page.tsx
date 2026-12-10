import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  WalletCards,
  ShieldCheck,
  Calculator,
  Scale,
  ChartNoAxesCombined,
  CheckCircle2,
} from "lucide-react";
import { Brand, Footer } from "../components/shell";
import { HeroHeadline, HeroAction, AnimatedMetric } from "../components/landing-effects";

const features = [
  {
    icon: WalletCards,
    title: "Know your safe limit",
    text: "Distinguish lender capacity from what your household can comfortably repay.",
  },
  {
    icon: Calculator,
    title: "Understand your EMI",
    text: "Explore repayment tenures and indicative borrowing costs.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Prepare for uncertainty",
    text: "Understand how income and rate changes affect your repayment burden.",
  },
  {
    icon: Scale,
    title: "Negotiate with clarity",
    text: "Prepare the right questions before accepting a lender's offer.",
  },
];

const steps = [
  "Enter your loan details",
  "Describe income and obligations",
  "Review borrowing estimates",
  "Compare terms and prepare questions",
];

const faqs = [
  {
    question: "Does this approve my loan?",
    answer:
      "No. Borrower's Copilot is an educational decision-support tool, not a lender decision.",
  },
  {
    question: "Do I need my credit score?",
    answer: "Unknown credit score is supported; it is not treated as a zero score.",
  },
  {
    question: "Is the backend connected?",
    answer: "Not yet. This release is a frontend UI preview.",
  },
];

function LandingHeader() {
  return (
    <header className="bc-public-header">
      <div className="bc-header-inner">
        <Brand />
        <nav className="bc-public-nav" aria-label="Landing navigation">
          <a href="#features">Features</a>
          <a href="#workflow">How it works</a>
          <a href="#demo">Demo</a>
          <a href="#faq">FAQs</a>
        </nav>
        <Link className="btn btn-primary btn-sm" href="/dashboard">
          Open workspace <ArrowUpRight size={14} />
        </Link>
      </div>
    </header>
  );
}

function HeroPreview() {
  return (
    <div className="bc-panel bc-hero-panel">
      <div className="flex items-center justify-between gap-2 mb-5">
        <div className="bc-eyebrow">Borrowing overview</div>
        <span className="badge badge-outline text-xs">Illustration</span>
      </div>
      <h2>A loan that fits your life.</h2>
      <p className="!text-xs mb-5">Illustrative values, not actual loan estimates.</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="bc-panel !shadow-none !p-3">
          <p className="!text-xs">Safe loan amount</p>
          <div className="bc-metric text-primary">
            <AnimatedMetric value={3.2} />
          </div>
        </div>
        <div className="bc-panel !shadow-none !p-3">
          <p className="!text-xs">Lender estimate</p>
          <div className="bc-metric">
            <AnimatedMetric value={4.8} />
          </div>
        </div>
      </div>
      <div className="mt-5 space-y-4">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>Borrower-safe capacity</span>
            <span>₹3.2L</span>
          </div>
          <progress
            className="progress progress-primary w-full"
            value={67}
            max={100}
            aria-label="Safe capacity"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span>Indicative lender capacity</span>
            <span>₹4.8L</span>
          </div>
          <progress
            className="progress progress-accent w-full"
            value={100}
            max={100}
            aria-label="Lender capacity"
          />
        </div>
      </div>
      <div className="bc-notice mt-5">Approved does not mean affordable.</div>
      <div className="grid grid-cols-3 gap-2 mt-5 text-xs text-center">
        <span>01 · Assess</span>
        <span>02 · Understand</span>
        <span>03 · Negotiate</span>
      </div>
    </div>
  );
}

function LandingHero() {
  return (
    <section className="bc-hero" data-testid="landing-hero">
      <div className="bc-hero-copy">
        <div className="bc-eyebrow">Your borrowing self-assessment platform</div>
        <HeroHeadline />
        <p>
          Understand your financial position before taking a loan. Discover what you can safely
          afford, what a lender may sanction, and what repayment terms to discuss.
        </p>
        <div className="bc-hero-actions">
          <HeroAction />
          <a className="btn btn-outline" href="#workflow">
            See how it works
          </a>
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
      <HeroPreview />
    </section>
  );
}

function FeaturesSection() {
  return (
    <section id="features" className="bc-section">
      <div className="bc-eyebrow">Before you borrow</div>
      <h2>Four decisions that put you in control.</h2>
      <div className="bc-cards">
        {features.map((feature) => (
          <article className="bc-panel" key={feature.title}>
            <div className="bc-icon-tile">
              <feature.icon size={19} />
            </div>
            <h3>{feature.title}</h3>
            <p className="mt-2 text-sm">{feature.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function WorkflowSection() {
  return (
    <section id="workflow" className="bc-section">
      <div className="bc-eyebrow">Your borrowing journey</div>
      <h2>From questions to clarity.</h2>
      <div className="bc-cards">
        {steps.map((step, index) => (
          <div className="bc-panel" key={step}>
            <span className="font-mono text-primary">0{index + 1}</span>
            <h3 className="mt-3">{step}</h3>
          </div>
        ))}
      </div>
    </section>
  );
}

function DemoSection() {
  return (
    <section id="demo" className="bc-section">
      <div className="bc-eyebrow">Explore the product</div>
      <h2>See the borrower workspace.</h2>
      <div className="bc-panel flex flex-wrap items-center justify-between gap-4">
        <p>
          Explore the assessment screens with sample information. Backend assessment is pending.
        </p>
        <Link href="/personas" className="btn btn-primary">
          Explore demo personas <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}

function FAQSection() {
  return (
    <section id="faq" className="bc-section">
      <div className="bc-eyebrow">Frequently asked questions</div>
      <h2>Good to know before you start.</h2>
      {faqs.map(({ question, answer }) => (
        <details key={question} className="collapse collapse-arrow bc-panel !p-0 mb-2">
          <summary className="collapse-title font-medium">{question}</summary>
          <div className="collapse-content text-sm bc-muted">{answer}</div>
        </details>
      ))}
      <Link className="btn btn-primary mt-5" href="/assessment">
        Start assessment <ArrowRight size={16} />
      </Link>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <LandingHeader />
      <main>
        <LandingHero />
        <FeaturesSection />
        <WorkflowSection />
        <DemoSection />
        <FAQSection />
      </main>
      <Footer />
    </>
  );
}
