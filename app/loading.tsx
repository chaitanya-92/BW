import { PageLoader } from "../components/ui/Feedback";
export default function Loading() {
  return (
    <div className="bc-session-screen">
      <PageLoader branded label="Loading page…" />
    </div>
  );
}
