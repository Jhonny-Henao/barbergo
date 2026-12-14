import { LoaderCircle } from 'lucide-react';

export function Cargando() {
  return (
    <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-suave">
      <LoaderCircle size={36} className="animate-spin text-acento" aria-hidden="true" />
      <p className="text-sm">Cargando…</p>
    </div>
  );
}
