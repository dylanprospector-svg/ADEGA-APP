'use client';

import { useState, useTransition } from 'react';
import { assignCourier } from '@/app/admin/(painel)/actions';
import { Notice, Select } from '@/components/ui';
import type { Courier } from '@/lib/types';

/** Define quem leva o pedido. Salva na hora, sem botão. */
export function CourierSelect({
  orderId,
  couriers,
  current,
}: {
  orderId: string;
  couriers: Courier[];
  current: string | null;
}) {
  const [value, setValue] = useState(current ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(next: string) {
    const previous = value;
    setValue(next);
    setError(null);

    startTransition(async () => {
      const result = await assignCourier(orderId, next);
      if (!result.ok) {
        setError(result.error);
        setValue(previous);
      }
    });
  }

  if (couriers.length === 0) {
    return (
      <p className="text-xs text-muted-soft">
        Nenhum entregador cadastrado. Cadastre em Cadastros › Entregadores.
      </p>
    );
  }

  return (
    <>
      <Select
        value={value}
        onChange={(event) => change(event.target.value)}
        disabled={pending}
        aria-label="Entregador responsável"
      >
        <option value="">Sem entregador definido</option>
        {couriers.map((courier) => (
          <option key={courier.id} value={courier.id}>
            {courier.name}
            {courier.vehicle ? ` — ${courier.vehicle}` : ''}
          </option>
        ))}
      </Select>

      {error ? (
        <Notice tone="danger" className="mt-2">
          {error}
        </Notice>
      ) : null}
    </>
  );
}
