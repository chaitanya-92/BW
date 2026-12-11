"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CircleAlert,
  LoaderCircle,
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

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggle,
  autoComplete,
  invalid,
  describedBy,
  disabled,
}) {
  return (
    <div className="bc-auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="bc-password-field">
        <input
          id={id}
          name={id === "bc-password" ? "password" : "confirmPassword"}
          className="input w-full"
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          required
          maxLength={128}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          placeholder={
            label === "Confirm password" ? "Re-enter your password" : "Enter your password"
          }
        />
        <button
          type="button"
          className="btn btn-ghost btn-square btn-sm"
          aria-label={
            (show ? "Hide " : "Show ") +
            (label === "Password" ? "password" : "confirmation password")
          }
          aria-pressed={show}
          onClick={onToggle}
        >
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

export default function AccountForm({ register }) {
  const router = useRouter();
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false),
    [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false),
    [googleBusy, setGoogleBusy] = useState(false),
    [google, setGoogle] = useState(null),
    [error, setError] = useState(""),
    [fields, setFields] = useState({});
  const form = useRef(null),
    locked = useRef(false);
  const blocked = busy || googleBusy;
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
    if (Object.hasOwn(messages, key)) setError(messages[key]);
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    setPassword("");
    setConfirm("");
    setShow(false);
    setShowConfirm(false);
    setFields({});
    setError(
      Object.hasOwn(messages, new URLSearchParams(window.location.search).get("google"))
        ? messages[new URLSearchParams(window.location.search).get("google")]
        : "",
    );
  }, [register]);
  function update(key, set, value) {
    set(value);
    setFields((old) => ({ ...old, [key]: undefined }));
    setError("");
  }
  function validate() {
    const next = {};
    if (register && !name.trim()) next.name = "Enter your full name.";
    if (!email.trim() || !form.current.elements.email.validity.valid)
      next.email = "Enter a valid email address.";
    if (!password) next.password = "Enter your password.";
    else if (register && password.length < 8) next.password = "Use at least 8 characters.";
    else if (register && /^\d+$/.test(password))
      next.password = "Use a password that is not entirely numeric.";
    if (register && confirm !== password) next.confirm = "Passwords do not match.";
    else if (register && !confirm) next.confirm = "Confirm your password.";
    setFields(next);
    const key = Object.keys(next)[0];
    if (key) {
      form.current.querySelector("#bc-" + key)?.focus();
      return false;
    }
    return true;
  }
  async function submit(event) {
    event.preventDefault();
    if (locked.current) return;
    setError("");
    if (!validate()) return;
    locked.current = true;
    setBusy(true);
    try {
      await api(register ? "register" : "login", {
        method: "POST",
        data: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          ...(register ? { confirmPassword: confirm } : {}),
        },
      });
      notify(register ? "Account created successfully." : "Signed in successfully.");
      clearGuestResult();
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      setError(e.message);
      notify(e.message, "error");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function googleSignIn() {
    if (locked.current || google !== true) return;
    locked.current = true;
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
      locked.current = false;
      setGoogleBusy(false);
    }
  }
  const match = confirm.length > 0 && confirm === password;
  return (
    <div className="bc-auth bc-auth-modern" data-testid="auth-page">
      <aside className="bc-auth-story" aria-label="About Borrower's Copilot">
        <div className="bc-auth-story-top">
          <span className="bc-auth-emblem">
            <WalletCards size={23} />
          </span>
          <span>Borrower's Copilot</span>
        </div>
        <div className="bc-auth-story-body">
          <span className="bc-auth-kicker">BORROW WITH CLARITY</span>
          <h2>Make informed borrowing decisions.</h2>
          <p>
            Explore your borrowing capacity, compare loan terms and understand the costs before you
            commit.
          </p>
          <div className="bc-auth-story-card">
            <ChartNoAxesCombined size={21} />
            <div>
              <strong>Financial insights</strong>
              <span>Understand affordability and repayment.</span>
            </div>
          </div>
          <div className="bc-auth-story-card">
            <ShieldCheck size={21} />
            <div>
              <strong>Your own workspace</strong>
              <span>Revisit saved assessments and reports.</span>
            </div>
          </div>
        </div>
        <span className="bc-auth-story-foot">Educational decision support · Not a lender</span>
      </aside>
      <section className="bc-auth-form" aria-labelledby="bc-auth-heading">
        <div className="bc-auth-form-inner">
          <nav className="bc-auth-tabs" aria-label="Account access">
            <Link href="/login" aria-current={!register ? "page" : undefined}>
              Log in
            </Link>
            <Link href="/register" aria-current={register ? "page" : undefined}>
              Sign up
            </Link>
          </nav>
          <div className="bc-auth-heading">
            <h1 id="bc-auth-heading">{register ? "Create your account" : "Welcome back"}</h1>
            <p>
              {register
                ? "Start your personal borrowing workspace."
                : "Sign in to your borrowing workspace."}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline bc-google-button w-full"
            disabled={google !== true || blocked}
            onClick={googleSignIn}
          >
            {googleBusy ? <LoaderCircle size={17} className="bc-auth-spinner" /> : <GoogleMark />}
            {googleBusy ? "Connecting to Google…" : "Continue with Google"}
          </button>
          {google === false && (
            <p className="bc-auth-note">
              Google sign-in is not configured. You can use email instead.
            </p>
          )}
          <div className="bc-auth-divider">
            <span>or continue with email</span>
          </div>
          <form
            className="bc-auth-fields"
            ref={form}
            onSubmit={submit}
            noValidate
            aria-busy={blocked}
          >
            {register && (
              <div className="bc-auth-field">
                <label htmlFor="bc-name">Full name</label>
                <input
                  id="bc-name"
                  name="name"
                  className="input w-full"
                  autoComplete="name"
                  required
                  maxLength={150}
                  placeholder="Your full name"
                  value={name}
                  disabled={blocked}
                  aria-invalid={!!fields.name || undefined}
                  aria-describedby={fields.name ? "bc-name-error" : undefined}
                  onChange={(e) => update("name", setName, e.target.value)}
                />
                {fields.name && (
                  <p className="bc-auth-field-error" id="bc-name-error">
                    {fields.name}
                  </p>
                )}
              </div>
            )}
            <div className="bc-auth-field">
              <label htmlFor="bc-email">Email</label>
              <input
                id="bc-email"
                name="email"
                className="input w-full"
                type="email"
                autoComplete="email"
                required
                maxLength={150}
                placeholder="you@example.com"
                value={email}
                disabled={blocked}
                aria-invalid={!!fields.email || undefined}
                aria-describedby={fields.email ? "bc-email-error" : undefined}
                onChange={(e) => update("email", setEmail, e.target.value)}
              />
              {fields.email && (
                <p className="bc-auth-field-error" id="bc-email-error">
                  {fields.email}
                </p>
              )}
            </div>
            <PasswordField
              id="bc-password"
              label="Password"
              value={password}
              onChange={(e) => update("password", setPassword, e.target.value)}
              show={show}
              onToggle={() => setShow((v) => !v)}
              autoComplete={register ? "new-password" : "current-password"}
              invalid={!!fields.password}
              describedBy={
                fields.password ? "bc-password-error" : register ? "bc-password-help" : undefined
              }
              disabled={blocked}
            />
            {fields.password && (
              <p className="bc-auth-field-error" id="bc-password-error">
                {fields.password}
              </p>
            )}
            {register && (
              <p id="bc-password-help" className="bc-auth-note bc-auth-password-hint">
                {password.length >= 8 && !/^\d+$/.test(password) ? (
                  <Check size={13} />
                ) : (
                  <LockKeyhole size={12} />
                )}{" "}
                At least 8 characters; avoid common or easily guessed passwords.
              </p>
            )}
            {register && (
              <>
                <PasswordField
                  id="bc-confirm"
                  label="Confirm password"
                  value={confirm}
                  onChange={(e) => update("confirm", setConfirm, e.target.value)}
                  show={showConfirm}
                  onToggle={() => setShowConfirm((v) => !v)}
                  autoComplete="new-password"
                  invalid={!!fields.confirm}
                  describedBy={
                    fields.confirm ? "bc-confirm-error" : match ? "bc-confirm-match" : undefined
                  }
                  disabled={blocked}
                />
                {fields.confirm ? (
                  <p id="bc-confirm-error" className="bc-auth-field-error">
                    {fields.confirm}
                  </p>
                ) : match ? (
                  <p id="bc-confirm-match" className="bc-auth-match">
                    <Check size={12} /> Passwords match
                  </p>
                ) : null}
              </>
            )}
            {error && (
              <div className="bc-auth-error" role="alert">
                <CircleAlert size={16} />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              className="btn btn-primary w-full bc-auth-submit"
              disabled={blocked}
            >
              {busy ? <LoaderCircle size={17} className="bc-auth-spinner" /> : null}
              {busy
                ? register
                  ? "Creating account…"
                  : "Signing in…"
                : register
                  ? "Register"
                  : "Sign in"}
              {!busy && <ArrowRight size={16} />}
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
        </div>
      </section>
    </div>
  );
}
