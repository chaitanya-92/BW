"use client";
import { ConfirmDialog } from "../ui/Feedback";
import { ContentSkeleton } from "../ui/ContentSkeleton";

import Link from "next/link";
import { useEffect, useState } from "react";
import { notify } from "../ui/toast";
import { api, currency } from "./api";

function useRows(path) {
  const [rows, setRows] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api(path)
      .then((v) => {
        if (active) setRows(v);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [path]);
  return { rows, setRows, error };
}
export function ReportLibrary() {
  const { rows, error } = useRows("assessments");
  const [busy, setBusy] = useState(null);
  async function download(row) {
    setBusy(row.id);
    try {
      const csrf = await fetch("/api/csrf", { cache: "no-store" });
      if (!csrf.ok) throw Error("Backend unavailable.");
      const token = (await csrf.json()).csrfToken;
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRFToken": token },
        body: JSON.stringify({ assessmentId: row.id }),
      });
      if (!response.ok) throw Error("Unable to generate report.");
      const url = URL.createObjectURL(await response.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = "borrower-assessment-" + row.id + ".pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify("Assessment report ready.");
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setBusy(null);
    }
  }
  return (
    <section className="bc-panel bi-panel">
      <h2>My assessment reports</h2>
      <p className="text-xs bc-muted">Regenerate a PDF using the stored assessment snapshot.</p>
      {error && (
        <p role="alert" className="bc-notice">
          {error}
        </p>
      )}
      {!rows && !error && <ContentSkeleton kind="table" label="Loading records…" />}
      {rows?.length === 0 && <p>No saved reports. Complete an assessment while signed in.</p>}
      {rows?.length > 0 && (
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Assessment</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Verdict</th>
                <th>Report</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link className="link" href={"/results?id=" + row.id}>
                      #{row.id}
                    </Link>
                  </td>
                  <td>{new Date(row.createdAt).toLocaleDateString("en-IN")}</td>
                  <td>{currency(row.answers.amount)}</td>
                  <td>{row.result.verdict}</td>
                  <td>
                    <button
                      className="btn btn-outline btn-sm"
                      disabled={busy !== null}
                      onClick={() => download(row)}
                    >
                      {busy === row.id ? "Generating…" : "Download PDF"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Link href="/assessment" className="btn btn-primary btn-sm w-fit">
        New assessment
      </Link>
    </section>
  );
}
const example = {
  purpose: "Personal",
  product: "Personal loan",
  amount: 300000,
  tenure: 36,
  age: 28,
  employment: "Salaried",
  credit: "Unknown",
  income: 55000,
  emi: 6000,
  expenses: 22000,
  savings: 4,
  employmentYears: 3,
};
export function PersonaManager() {
  const { rows, setRows, error } = useRows("admin/personas");
  const [draft, setDraft] = useState(null),
    [busy, setBusy] = useState(false),
    [formError, setFormError] = useState("");
  function edit(row) {
    setDraft({ ...row, answersText: JSON.stringify(row.answers, null, 2) });
    setFormError("");
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const answers = JSON.parse(draft.answersText);
      setRows(
        await api("admin/personas", {
          method: "POST",
          data: {
            id: draft.id,
            name: draft.name,
            description: draft.description,
            active: draft.active,
            answers,
          },
        }),
      );
      setDraft(null);
      notify("Demo profile saved.");
    } catch (e) {
      setFormError(e.message);
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="bi-stack">
      <section className="bc-panel bi-panel">
        <div className="flex justify-between gap-3">
          <h2>Demo persona management</h2>
          <button
            className="btn btn-primary btn-sm"
            disabled={!rows}
            onClick={() => edit({ name: "", description: "", active: true, answers: example })}
          >
            Create profile
          </button>
        </div>
        <p className="text-xs bc-muted">
          Use fictional inputs only. Deactivate rather than delete profiles. The backend validates
          every profile using the assessment schema.
        </p>
        {error && (
          <p role="alert" className="bc-notice">
            {error}
          </p>
        )}
        {rows?.map((row) => (
          <div className="bc-notice flex justify-between gap-3 items-center" key={row.id}>
            <div>
              <strong>{row.name}</strong>
              <p className="text-xs">
                {row.description} · {row.active ? "Active" : "Inactive"}
              </p>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => edit(row)}>
              Edit
            </button>
          </div>
        ))}
      </section>
      {draft && (
        <form className="bc-panel bi-panel" onSubmit={save}>
          <h2>{draft.id ? "Edit" : "New"} fictional profile</h2>
          <label className="bc-field">
            Name
            <input
              className="input w-full"
              value={draft.name}
              required
              maxLength={100}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </label>
          <label className="bc-field">
            Description
            <input
              className="input w-full"
              value={draft.description}
              maxLength={300}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </label>
          <label className="bc-field">
            Assessment inputs (JSON)
            <textarea
              className="textarea w-full min-h-64 font-mono"
              value={draft.answersText}
              onChange={(e) => setDraft({ ...draft, answersText: e.target.value })}
            />
          </label>
          <label className="flex gap-2">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              checked={draft.active}
              onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
            />{" "}
            Active
          </label>
          {formError && (
            <p role="alert" className="bc-notice">
              {formError}
            </p>
          )}
          <div className="flex gap-2">
            <button className="btn btn-primary btn-sm" disabled={busy}>
              Save profile
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
