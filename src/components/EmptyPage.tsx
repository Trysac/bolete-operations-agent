export function EmptyPage({ title, description }: { title: string; description: string }) {
  return (
    <section className="mx-auto max-w-4xl px-10 py-14">
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">{description}</p>
      <div className="mt-10 rounded-xl border border-hairline bg-surface p-12 text-center text-sm text-muted-foreground">
        Esta sección se está preparando.
      </div>
    </section>
  );
}
