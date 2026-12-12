"use client";
import { useEffect, useState } from "react";
export default function RequestProgress() {
  const [count, setCount] = useState(0),
    [visible, setVisible] = useState(false);
  useEffect(() => {
    const onRequest = (e) => setCount((n) => Math.max(0, n + e.detail));
    window.addEventListener("bc:request", onRequest);
    return () => window.removeEventListener("bc:request", onRequest);
  }, []);
  useEffect(() => {
    if (!count) {
      setVisible(false);
      return;
    }
    const t = setTimeout(() => setVisible(true), 180);
    return () => clearTimeout(t);
  }, [count > 0]);
  return visible ? (
    <div className="bc-request-progress" role="progressbar" aria-label="Processing request">
      <span />
    </div>
  ) : null;
}
