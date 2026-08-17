'use client';

import { Printer } from 'lucide-react';
import { Button } from '@/components/ui';

/** Abre a caixa de impressão do navegador. O recorte é feito pelo @media print. */
export function PrintButton({ label = 'Imprimir comprovante' }: { label?: string }) {
  return (
    <Button type="button" variant="outline" onClick={() => window.print()} className="no-print">
      <Printer size={15} strokeWidth={1.5} />
      {label}
    </Button>
  );
}
