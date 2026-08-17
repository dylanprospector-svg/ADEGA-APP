'use client';

import { Store, StoreIcon } from 'lucide-react';
import { toggleStoreOpen } from '@/app/admin/(painel)/actions';
import { ActionButton } from './ActionButton';

/**
 * Abre e fecha a loja em um clique.
 * Ao usar, o horário passa para o modo manual — o aviso está no texto da
 * confirmação para ninguém achar que o horário automático continua valendo.
 */
export function StoreToggle({ isOpen }: { isOpen: boolean }) {
  return (
    <ActionButton
      action={() => toggleStoreOpen(!isOpen)}
      variant={isOpen ? 'danger' : 'outline'}
      size="md"
      confirm={
        isOpen
          ? 'Fechar a loja agora? O cardápio continua visível, mas o site avisa que está fechado, e o horário passa para o modo manual.'
          : 'Abrir a loja agora? O horário passa para o modo manual até você voltar ao automático nas configurações.'
      }
    >
      {isOpen ? (
        <>
          <StoreIcon size={15} strokeWidth={1.5} />
          Fechar loja
        </>
      ) : (
        <>
          <Store size={15} strokeWidth={1.5} />
          Abrir loja
        </>
      )}
    </ActionButton>
  );
}
