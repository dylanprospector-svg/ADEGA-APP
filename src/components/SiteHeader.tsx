'use client';

import { Menu, ShoppingBag, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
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
  const [bumping, setBumping] = useState(false);
  const previousCount = useRef(count);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 20);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  // Solavanco do carrinho quando um item entra.
  useEffect(() => {
    if (count > previousCount.current) {
      setBumping(true);
      const timer = window.setTimeout(() => setBumping(false), 580);
      previousCount.current = count;
      return () => window.clearTimeout(timer);
    }
    previousCount.current = count;
  }, [count]);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-all duration-400 ease-[var(--ease-out-expo)]',
        scrolled || menuOpen ? 'bg-base/85 shadow-soft backdrop-blur-xl' : 'bg-transparent',
      )}
    >
      <div
        className={cn(
          'mx-auto flex max-w-6xl items-center gap-4 px-4 transition-all duration-400 ease-[var(--ease-out-expo)] sm:px-6',
          scrolled ? 'h-16' : 'h-20',
        )}
      >
        <Link
          href="/"
          className="shrink-0 transition-transform duration-400 ease-[var(--ease-out-back)] hover:scale-[1.04]"
          aria-label={`${storeName} — início`}
        >
          <Logo storeName={storeName} tagline={tagline} logoUrl={logoUrl} size="sm" />
        </Link>

        <nav className="ml-auto hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              data-active={pathname === item.href}
              className={cn(
                'link-underline rounded-pill px-3.5 py-2 text-sm font-semibold transition-colors duration-300',
                pathname === item.href ? 'text-accent' : 'text-ink/70 hover:text-accent',
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <span
          className={cn(
            'ml-auto hidden items-center gap-2 rounded-pill px-3.5 py-2 text-xs font-bold md:ml-3 md:inline-flex',
            isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-ink/8 text-ink/55',
          )}
          title={statusLabel}
        >
          <span
            className={cn(
              'size-2 rounded-full',
              isOpen ? 'animate-pulse-ring bg-emerald-500' : 'bg-ink/30',
            )}
          />
          {statusLabel}
        </span>

        <button
          type="button"
          onClick={openCart}
          className={cn(
            'relative ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-pill bg-accent text-surface shadow-glow transition-transform duration-300 ease-[var(--ease-out-back)] hover:scale-110 active:scale-95 md:ml-1',
            bumping && 'animate-cart-bump',
          )}
          aria-label={`Abrir carrinho${count > 0 ? ` (${count} itens)` : ''}`}
        >
          <ShoppingBag size={18} strokeWidth={2.25} />
          {count > 0 ? (
            <span className="animate-pop-in absolute -top-1 -right-1 flex min-w-5.5 items-center justify-center rounded-pill bg-wine px-1.5 text-[0.625rem] font-bold text-surface">
              {count > 99 ? '99+' : count}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-pill bg-surface text-ink/70 shadow-soft transition-colors hover:text-accent md:hidden"
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={19} strokeWidth={2.25} /> : <Menu size={19} strokeWidth={2.25} />}
        </button>
      </div>

      {menuOpen ? (
        <nav className="mx-4 mb-3 rounded-card bg-surface p-3 shadow-lift md:hidden">
          {NAV.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-soft px-4 py-3.5 text-sm font-semibold text-ink/85 transition-colors hover:bg-accent/8 hover:text-accent"
              style={{ animation: `line-rise 460ms var(--ease-out-expo) ${index * 50}ms both` }}
            >
              {item.label}
            </Link>
          ))}
          <p
            className={cn(
              'mx-4 mt-2 inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-bold',
              isOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-ink/8 text-ink/55',
            )}
          >
            {statusLabel}
          </p>
        </nav>
      ) : null}
    </header>
  );
}
