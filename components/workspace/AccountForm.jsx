"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChartNoAxesCombined,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { notify } from "../ui/toast";
import { api, clearGuestResult } from "./api";

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
      <path
        fill="#4285F4"
        d="M43.61 24.46c0-1.36-.12-2.66-.35-3.92H24v7.43h11a9.4 9.4 0 0 1-4.08 6.17v5.13h6.61c3.87-3.56 6.08-8.8 6.08-14.81z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.51 0 10.13-1.83 13.53-4.73l-6.61-5.13c-1.83 1.23-4.17 1.96-6.92 1.96-5.32 0-9.84-3.59-11.45-8.41H5.72v5.29C9.1 39.72 16.02 44 24 44z"
      />
      <path
        fill="#FBBC05"
        d="M12.55 27.69A12 12 0 0 1 12 24c0-1.28.2-2.52.55-3.69v-5.29H5.72A20 20 0 0 0 4 24c0 3.23.78 6.29 2.16 8.98l6.39-5.29z"
      />
      <path
        fill="#EA4335"
        d="M24 11.9c3 0 5.69 1.03 7.81 3.05l5.86-5.86C34.11 5.76 29.5 4 24 4 16.02 4 9.1 8.28 5.72 15.02l6.83 5.29C14.16 15.49 18.68 11.9 24 11.9z"
      />
    </svg>
  );
}
const messages = {
  invalid: "Google sign-in could not be verified. Please try again.",
  cancelled: "Google sign-in was cancelled.",
  existing: "An existing or restricted account uses this email. Sign in with your original method.",
  unavailable: "Google sign-in is not configured.",
};

export default function AccountForm({ register }) {
  const router = useRouter();
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false),
    [googleBusy, setGoogleBusy] = useState(false),
    [google, setGoogle] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api("auth/google/config")
      .then((data) => {
        if (active) setGoogle(Boolean(data.googleEnabled));
      })
      .catch(() => {
        if (active) setGoogle(false);
      });
    const key = new URLSearchParams(window.location.search).get("google");
    if (messages[key]) setError(messages[key]);
    return () => {
      active = false;
    };
  }, []);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(register ? "register" : "login", {
        method: "POST",
        data: { name, email, password },
      });
      notify(register ? "Account created successfully." : "Signed in successfully.");
      clearGuestResult();
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      notify(e.message, "error");
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function googleSignIn() {
    setGoogleBusy(true);
    setError("");
    try {
      const data = await api("auth/google/start", { method: "POST", data: {} });
      const url = new URL(data.url);
      if (url.origin !== "https://accounts.google.com")
        throw Error("Invalid Google sign-in destination.");
      window.location.assign(url.href);
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
      setGoogleBusy(false);
    }
  }
  return (
    <div className="bc-auth bc-auth-modern">
      <aside className="bc-auth-story">
        <div className="bc-auth-story-top">
          <span className="bc-auth-emblem">
            <WalletCards size={25} />
          </span>
          <span>Borrower's Copilot</span>
        </div>
        <div className="bc-auth-story-body">
          <span className="bc-auth-kicker">YOUR FINANCIAL WORKSPACE</span>
          <h1>Know before you borrow.</h1>
          <p>
            Understand repayment, explore financial scenarios and make informed borrowing decisions.
          </p>
          <div className="bc-auth-feature">
            <ChartNoAxesCombined size={20} />
            <span>Personalized borrowing insights</span>
          </div>
          <div className="bc-auth-feature">
            <ShieldCheck size={20} />
            <span>Private assessment history and reports</span>
          </div>
        </div>
        <span className="bc-auth-story-foot">Educational decision support · Not a lender</span>
      </aside>
      <section className="bc-auth-form">
        <div className="bc-auth-form-inner">
          <span className="bc-auth-kicker">{register ? "GET STARTED" : "YOUR ACCOUNT"}</span>
          <h2>{register ? "Create an account" : "Welcome back"}</h2>
          <p className="bc-muted">
            {register
              ? "Create your workspace to save your assessments."
              : "Sign in to pick up where you left off."}
          </p>
          <button
            type="button"
            className="btn btn-outline bc-google-button w-full"
            disabled={google !== true || busy || googleBusy}
            onClick={googleSignIn}
          >
            <GoogleMark />
            {googleBusy ? "Connecting to Google…" : "Continue with Google"}
          </button>
          {google === false && (
            <p className="bc-auth-note">Google sign-in is not configured in this environment.</p>
          )}
          <div className="bc-auth-divider">
            <span>or continue with email</span>
          </div>
          <form className="bc-auth-fields" onSubmit={submit}>
            {register && (
              <label className="bc-field">
                Full name
                <input
                  className="input w-full"
                  autoComplete="name"
                  required
                  maxLength={150}
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            <label className="bc-field">
              Email
              <input
                className="input w-full"
                type="email"
                autoComplete="email"
                required
                maxLength={150}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="bc-field" htmlFor="bc-password">
              Password
            </label>
            <div className="bc-password-field">
              <input
                id="bc-password"
                className="input w-full"
                type={show ? "text" : "password"}
                autoComplete={register ? "new-password" : "current-password"}
                required
                minLength={register ? 8 : 1}
                maxLength={128}
                placeholder={register ? "At least 8 characters" : "Enter your password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-ghost btn-square btn-sm"
                aria-label={show ? "Hide password" : "Show password"}
                aria-pressed={show}
                onClick={() => setShow((v) => !v)}
              >
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {register && (
              <p className="bc-auth-note">
                Choose a strong, unique password of at least 8 characters.
              </p>
            )}
            {error && (
              <div className="bc-notice" role="alert">
                {error}
              </div>
            )}
            <button className="btn btn-primary w-full" disabled={busy || googleBusy}>
              {busy ? "Submitting…" : register ? "Register" : "Sign in"}
              <ArrowRight size={16} />
            </button>
          </form>
          <p className="bc-auth-switch">
            {register ? "Already have an account?" : "New to Borrower's Copilot?"}{" "}
            <Link className="link link-primary" href={register ? "/login" : "/register"}>
              {register ? "Sign in" : "Create an account"}
            </Link>
          </p>
          <div className="bc-auth-guest">
            <Link className="btn btn-ghost btn-sm w-full" href="/dashboard">
              Continue as guest <ArrowRight size={14} />
            </Link>
            <p className="bc-auth-note">Guest assessments are temporary.</p>
          </div>
          <p className="bc-auth-security">
            <LockKeyhole size={13} /> Your financial records remain in your account.
          </p>
        </div>
      </section>
    </div>
  );
}
