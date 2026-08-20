'use client';

import { ArrowRight, Minus, NotebookPen, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { money } from '@/lib/format';
import { useCart } from './CartProvider';
import { Button, EmptyState, Textarea, cn } from './ui';

export function CartDrawer({ minOrderValue }: { minOrderValue: number }) {
  const { items, subtotal, count, isOpen, closeCart, setQuantity, remove, setNotes } = useCart();
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeCart();
    }
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const belowMinimum = subtotal > 0 && subtotal < minOrderValue;

  function goToCheckout() {
    closeCart();
    router.push('/checkout');
  }

  return (
    <div className="fixed inset-0 z-90" role="dialog" aria-modal="true" aria-label="Carrinho">
      <div className="absolute inset-0 bg-ink/45 backdrop-blur-sm" onClick={closeCart} />

      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-surface shadow-lift sm:rounded-l-[1.75rem]">
        <header className="flex items-center justify-between gap-4 border-b border-hairline px-6 py-5">
          <div>
            <h2 className="font-display text-2xl leading-none">Seu pedido</h2>
            <p className="mt-1.5 text-xs font-semibold text-muted">
              {count === 0
                ? 'Nenhum item'
                : `${count} ${count === 1 ? 'item' : 'itens'} selecionados`}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Fechar carrinho"
            className="rounded-pill p-2.5 text-ink/50 transition-all duration-300 hover:bg-ink/8 hover:text-ink active:scale-90"
          >
            <X size={19} strokeWidth={2.25} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {items.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag size={30} strokeWidth={1.25} />}
              title="Carrinho vazio"
              description="Escolha um rótulo no cardápio para começar seu pedido."
              action={
                <Link href="/cardapio" onClick={closeCart} className="mt-1">
                  <Button variant="outline">Ver cardápio</Button>
                </Link>
              }
            />
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.key} className="border-b border-hairline pb-4 last:border-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-snug font-medium text-ink">{item.name}</p>

                      {item.options.length > 0 ? (
                        <ul className="mt-1.5 space-y-0.5">
                          {item.options.map((option, index) => (
                            <li key={`${option.option}-${index}`} className="text-xs text-muted">
                              {option.option}: {option.item}
                              {option.price_delta > 0 ? ` (+${money(option.price_delta)})` : ''}
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      {item.notes ? (
                        <p className="mt-1.5 text-xs leading-relaxed text-accent/75 italic">
                          {item.notes}
                        </p>
                      ) : null}
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm text-accent tabular-nums">
                        {money(item.unit_price * item.quantity)}
                      </p>
                      {item.quantity > 1 ? (
                        <p className="mt-0.5 text-xs text-muted-soft tabular-nums">
                          {money(item.unit_price)} cada
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex items-center rounded-card border border-hairline">
                      <button
                        type="button"
                        onClick={() => setQuantity(item.key, item.quantity - 1)}
                        className="flex size-8 items-center justify-center text-ink/70 transition-colors hover:text-accent"
                        aria-label={`Diminuir ${item.name}`}
                      >
                        <Minus size={13} strokeWidth={1.75} />
                      </button>
                      <span className="w-8 text-center text-xs tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity(item.key, item.quantity + 1)}
                        className="flex size-8 items-center justify-center text-ink/70 transition-colors hover:text-accent"
                        aria-label={`Aumentar ${item.name}`}
                      >
                        <Plus size={13} strokeWidth={1.75} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setEditingNotes((current) => (current === item.key ? null : item.key))
                      }
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-card border border-hairline px-2.5 py-1.5 text-xs transition-colors hover:text-accent',
                        editingNotes === item.key ? 'text-accent' : 'text-ink/60',
                      )}
                    >
                      <NotebookPen size={12} strokeWidth={1.75} />
                      Observação
                    </button>

                    <button
                      type="button"
                      onClick={() => remove(item.key)}
                      className="ml-auto rounded-card p-1.5 text-ink/45 transition-colors hover:text-red-300"
                      aria-label={`Remover ${item.name}`}
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                    </button>
                  </div>

                  {editingNotes === item.key ? (
                    <Textarea
                      autoFocus
                      defaultValue={item.notes ?? ''}
                      maxLength={280}
                      placeholder="Ex.: embalar para presente, mensagem no cartão."
                      onBlur={(event) => {
                        setNotes(item.key, event.target.value.trim());
                        setEditingNotes(null);
                      }}
                      className="mt-2.5 min-h-16 text-xs"
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 ? (
          <footer className="border-t border-hairline px-5 py-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted">Subtotal</span>
              <span className="font-display text-2xl leading-none text-accent tabular-nums">
                {money(subtotal)}
              </span>
            </div>

            <p className="mt-1.5 text-xs text-muted-soft">
              Taxa de entrega e desconto são calculados no checkout.
            </p>

            {belowMinimum ? (
              <p className="mt-3 rounded-card border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-300">
                Pedido mínimo para entrega: {money(minOrderValue)}. Faltam{' '}
                {money(minOrderValue - subtotal)}. Você ainda pode optar por retirada no balcão.
              </p>
            ) : null}

            <Button size="lg" className="mt-4 w-full" onClick={goToCheckout}>
              Finalizar pedido
              <ArrowRight size={16} strokeWidth={1.75} />
            </Button>

            <Link
              href="/cardapio"
              onClick={closeCart}
              className="mt-2.5 block text-center text-xs tracking-wide text-muted transition-colors hover:text-accent"
            >
              Continuar escolhendo
            </Link>
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
