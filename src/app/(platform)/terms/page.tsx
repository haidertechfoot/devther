export const metadata = {
  title: "Terms & Community Guidelines",
};

export default function TermsPage() {
  return (
    <div className="max-w-3xl space-y-6 py-4">
      <h1 className="text-3xl font-semibold tracking-tight">
        Terms &amp; Community Guidelines
      </h1>
      <div className="rounded-2xl border border-border bg-card p-6 space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p>
          DEVTHER is built for constructive engineering collaboration across
          students, educators, mentors, and verified organizations.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Be respectful, constructive, and honest about your work.</li>
          <li>Do not post fraudulent jobs, spam, or unauthorized private data.</li>
          <li>Respect community rules, visibility boundaries, and attribution.</li>
        </ul>
      </div>
    </div>
  );
}
