import { principles } from "@/data/organization";

export function PrinciplesFooter() {
  return (
    <footer className="border-t border-hairline bg-surface px-4 py-5 sm:px-6 md:px-10">
      <ul className="flex flex-wrap items-center justify-center gap-x-10 gap-y-2 text-sm text-muted-foreground">
        {principles.map((p) => (
          <li key={p} className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden />
            {p}
          </li>
        ))}
      </ul>
    </footer>
  );
}
