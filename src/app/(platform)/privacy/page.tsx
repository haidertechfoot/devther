export const metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl space-y-6 py-4">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
      <div className="rounded-2xl border border-border bg-card p-6 space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>
          DEVTHER protects user data by default through field-level profile
          visibility, private direct messages, private job applications, and
          server-side authorization checks.
        </p>
        <p>
          You control whether your profile is Public, Members-only, or Private
          in Settings, and you can export a complete JSON copy of your account
          data at any time.
        </p>
      </div>
    </div>
  );
}
