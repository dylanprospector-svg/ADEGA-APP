'use client';

import { Clock, Menu, ShoppingBag, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { useCart } from './CartProvider';
import { cn } from './ui';

const NAV = [
  { href: '/cardapio', label: 'Cardápio' },
  { href: '/encomendas', label: 'Encomendas' },
  { href: '/#avaliacoes', label: 'Avaliações' },
  { href: '/#visite', label: 'Visite' },
] as const;

export function SiteHeader({
  storeName,
  tagline,
  logoUrl,
  statusLabel,
  isOpen,
}: {
  storeName: string;
  tagline: string;
  logoUrl: string | null;
  statusLabel: string;
  isOpen: boolean;
}) {
  const { count, openCart } = useCart();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Cabeçalho ganha fundo sólido depois do hero.
  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-colors duration-300',
        scrolled || menuOpen
          ? 'border-b border-hairline bg-base/92 backdrop-blur-lg'
          : 'border-b border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:h-20 sm:px-6">
        <Link href="/" className="shrink-0" aria-label={`${storeName} — início`}>
          <Logo storeName={storeName} tagline={tagline} logoUrl={logoUrl} size="sm" />
        </Link>

        <nav className="ml-auto hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'rounded-card px-3 py-2 text-sm tracking-wide transition-colors',
                pathname === item.href
                  ? 'text-accent'
                  : 'text-ink/70 hover:bg-ink/6 hover:text-ink',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <span
          className={cn(
            'ml-auto hidden items-center gap-1.5 text-xs tracking-wide md:ml-4 md:inline-flex',
            isOpen ? 'text-emerald-300' : 'text-ink/45',
          )}
          title={statusLabel}
        >
          <Clock size={13} strokeWidth={1.5} />
          {statusLabel}
        </span>

        <button
          type="button"
          onClick={openCart}
          className="relative ml-auto inline-flex size-10 shrink-0 items-center justify-center rounded-card border border-accent/35 text-accent transition-colors hover:bg-accent/10 md:ml-2"
          aria-label={`Abrir carrinho${count > 0 ? ` (${count} itens)` : ''}`}
        >
          <ShoppingBag size={17} strokeWidth={1.5} />
          {count > 0 ? (
            <span className="absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.625rem] font-semibold text-base">
              {count > 99 ? '99+' : count}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-card border border-hairline text-ink/75 transition-colors hover:text-ink md:hidden"
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
        </button>
      </div>

      {menuOpen ? (
        <nav className="border-t border-hairline bg-base/97 px-4 pb-4 backdrop-blur-lg md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block border-b border-hairline py-3.5 text-sm tracking-wide text-ink/85 last:border-0"
            >
              {item.label}
            </Link>
          ))}
          <p
            className={cn(
              'flex items-center gap-1.5 pt-3.5 text-xs tracking-wide',
              isOpen ? 'text-emerald-300' : 'text-ink/45',
            )}
          >
            <Clock size={13} strokeWidth={1.5} />
            {statusLabel}
          </p>
        </nav>
      ) : null}
    </header>
  );
}
