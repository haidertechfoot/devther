export const metadata = {
  title: "About DEVTHER",
};

export default function AboutPage() {
  return (
    <div className="max-w-3xl space-y-6 py-4">
      <div className="text-xs mono text-primary font-semibold uppercase tracking-wider">
        From Campus to Industry
      </div>
      <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
        Development in the Space of Unlimited Possibilities.
      </h1>
      <div className="rounded-2xl border border-border bg-card p-6 space-y-4 text-sm text-muted-foreground leading-relaxed">
        <p className="text-foreground font-medium">
          DEVTHER is a global student-to-industry professional development and
          collaboration network.
        </p>
        <p>
          Our mission is to close the gap between academic study and real
          engineering teams by unifying topic and university communities,
          searchable technical Q&amp;A, verified internships and graduate roles,
          structured learning roadmaps, 1:1 mentorship, collaborative projects,
          and live events.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Community value before monetization or advertising.</li>
          <li>Useful, searchable knowledge over vanity engagement metrics.</li>
          <li>Verified opportunities and transparent organization identity.</li>
          <li>Privacy, accessibility, safety, and user control by default.</li>
        </ul>
      </div>
    </div>
  );
}
