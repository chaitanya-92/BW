"use client";
import { usePathname } from "next/navigation";
import { PageLoader } from "./Feedback";
function Line({ width = "100%", height = 12 }) {
  return <span className="bc-skeleton-line" style={{ width, height }} />;
}
export function ContentSkeleton({ label = "Loading content…", kind = "cards", heading = false }) {
  return (
    <div
      className="bc-content-skeleton"
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="content-skeleton"
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="bc-skeleton-layout">
        {heading && (
          <div className="bc-skeleton-heading">
            <Line width="min(42%,260px)" height={26} />
            <Line width="min(65%,390px)" />
          </div>
        )}
        {kind === "table" ? (
          <div className="bc-panel bc-skeleton-panel">
            <Line width="25%" height={18} />
            {Array.from({ length: 5 }, (_, i) => (
              <div className="bc-skeleton-table-row" key={i}>
                {[32, 16, 18, 15].map((w, j) => (
                  <Line key={j} width={w + "%"} />
                ))}
              </div>
            ))}
          </div>
        ) : kind === "form" ? (
          <div className="bc-panel bc-skeleton-panel">
            <Line width="30%" height={18} />
            <Line width="64%" />
            <div className="bc-skeleton-grid">
              {Array.from({ length: 6 }, (_, i) => (
                <div className="bc-skeleton-field" key={i}>
                  <Line width="42%" />
                  <Line height={38} />
                </div>
              ))}
            </div>
            <Line width="110px" height={36} />
          </div>
        ) : kind === "list" ? (
          <div className="bc-panel bc-skeleton-panel">
            <Line width="32%" height={18} />
            {Array.from({ length: 5 }, (_, i) => (
              <Line key={i} width={85 - i * 6 + "%"} height={17} />
            ))}
          </div>
        ) : (
          <>
            <div className="bc-skeleton-grid bc-skeleton-metrics">
              {Array.from({ length: 3 }, (_, i) => (
                <div className="bc-panel bc-skeleton-panel" key={i}>
                  <Line width="58%" />
                  <Line width="45%" height={24} />
                  <Line width="75%" />
                </div>
              ))}
            </div>
            <div className="bc-panel bc-skeleton-panel">
              <Line width="28%" height={18} />
              <Line height={120} />
              <Line width="70%" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
export default function RouteLoading() {
  const path = usePathname();
  if (path === "/" || path === "/login" || path === "/register")
    return (
      <div className="bc-session-screen">
        <PageLoader branded label="Loading page…" />
      </div>
    );
  const kind = ["/history", "/reports", "/saved-offers", "/admin/reports"].includes(path)
    ? "table"
    : [
          "/assessment",
          "/offers",
          "/multi-offers",
          "/calculator",
          "/documents",
          "/settings",
          "/simulator",
          "/stress",
        ].includes(path)
      ? "form"
      : ["/negotiation", "/roadmap", "/glossary"].includes(path)
        ? "list"
        : "cards";
  return <ContentSkeleton heading kind={kind} />;
}
