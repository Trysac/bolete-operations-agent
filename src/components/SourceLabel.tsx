export function SourceLabel({ sample }: { sample: boolean }) {
  return sample ? (
    <span className="rounded-full border border-primary px-3 py-1 text-xs font-medium text-primary">
      Datos de ejemplo
    </span>
  ) : (
    <span className="text-xs text-muted-foreground">Fuente: tus archivos</span>
  );
}
