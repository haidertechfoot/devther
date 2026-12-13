import { Suspense } from "react";
import { AuthView } from "./auth-view";

export const metadata = {
  title: "Sign in or create a free account",
  description:
    "Create your DEVTHER account or log in with email or Google. Browse communities, Q&A, and opportunities anytime.",
};

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-sm text-muted-foreground mono">Loading…</div>
        </div>
      }
    >
      <AuthView />
    </Suspense>
  );
}
