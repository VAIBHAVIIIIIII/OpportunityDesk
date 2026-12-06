export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        OpportunityDesk v2
      </h1>
      <p className="text-slate-300">
        Phase 1 foundation is ready: Supabase schema, resume parser API
        (<code>/api/resumes/parse</code>), and role-tailored proposal generator
        (<code>/api/proposals/generate</code>).
      </p>
    </main>
  );
}
