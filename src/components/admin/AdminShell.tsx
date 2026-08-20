'use client';

import {
  Bot,
  Boxes,
  ClipboardList,
  Grape,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Percent,
  Receipt,
  Settings,
  Star,
  Tag,
  Ticket,
  Truck,
  UserCheck,
  X,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/Logo';
import { Badge, cn } from '@/components/ui';
import { ROLE_LABELS } from '@/lib/brand';
import type { StaffRole } from '@/lib/types';
import { logout } from '@/app/admin/login/actions';

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** 'all' = qualquer nível; 'full' = dono ou gerente; 'owner' = só o dono. */
  access: 'all' | 'full' | 'owner';
};

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Operação',
    items: [
      { href: '/admin', label: 'Visão geral', icon: LayoutDashboard, access: 'full' },
      { href: '/admin/pedidos', label: 'Pedidos', icon: ClipboardList, access: 'full' },
      { href: '/admin/pdv', label: 'PDV / Balcão', icon: Receipt, access: 'full' },
      { href: '/admin/estoque', label: 'Estoque', icon: Boxes, access: 'all' },
    ],
  },
  {
    title: 'Catálogo',
    items: [
      { href: '/admin/produtos', label: 'Produtos', icon: Grape, access: 'full' },
      { href: '/admin/categorias', label: 'Categorias', icon: Tag, access: 'full' },
      { href: '/admin/promocoes', label: 'Promoções', icon: Percent, access: 'full' },
      { href: '/admin/cupons', label: 'Cupons', icon: Ticket, access: 'full' },
    ],
  },
  {
    title: 'Cadastros',
    items: [
      { href: '/admin/bairros', label: 'Bairros e taxas', icon: MapPin, access: 'full' },
      { href: '/admin/entregadores', label: 'Entregadores', icon: Truck, access: 'full' },
      { href: '/admin/encomendas', label: 'Encomendas', icon: ClipboardList, access: 'full' },
      { href: '/admin/avaliacoes', label: 'Avaliações', icon: Star, access: 'full' },
    ],
  },
  {
    title: 'Sistema',
    items: [
      { href: '/admin/assistente', label: 'Assistente de IA', icon: Bot, access: 'full' },
      { href: '/admin/equipe', label: 'Equipe', icon: UserCheck, access: 'owner' },
      { href: '/admin/configuracoes', label: 'Configurações', icon: Settings, access: 'full' },
    ],
  },
];

function canSee(item: NavItem, role: StaffRole): boolean {
  if (item.access === 'all') return true;
  if (item.access === 'full') return role === 'owner' || role === 'manager';
  return role === 'owner';
}

export function AdminShell({
  storeName,
  tagline,
  logoUrl,
  userName,
  role,
  pendingOrders,
  children,
}: {
  storeName: string;
  tagline: string;
  logoUrl: string | null;
  userName: string;
  role: StaffRole;
  pendingOrders: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canSee(item, role)),
  })).filter((group) => group.items.length > 0);

  const nav = (
    <nav className="space-y-6">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-2 px-3 text-[0.625rem] font-medium tracking-[0.18em] text-muted-soft uppercase">
            {group.title}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex items-center gap-2.5 rounded-card px-3 py-2 text-sm transition-colors',
                      active
                        ? 'bg-accent/12 text-accent'
                        : 'text-ink/70 hover:bg-ink/6 hover:text-ink',
                    )}
                  >
                    <item.icon size={15} strokeWidth={1.5} className="shrink-0" />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.href === '/admin/pedidos' && pendingOrders > 0 ? (
                      <span className="flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.625rem] font-semibold text-surface">
                        {pendingOrders}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-dvh">
      {/* --- Barra lateral (desktop) --------------------------------------- */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-hairline bg-surface/50 lg:flex">
        <div className="border-b border-hairline p-5">
          <Link href="/admin">
            <Logo storeName={storeName} tagline={tagline} logoUrl={logoUrl} size="sm" />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-3">{nav}</div>

        <div className="border-t border-hairline p-4">
          <p className="truncate text-sm text-ink/85">{userName}</p>
          <Badge tone={role === 'stock' ? 'neutral' : 'accent'} className="mt-1.5">
            {ROLE_LABELS[role] ?? role}
          </Badge>

          <div className="mt-4 flex flex-col gap-1.5">
            <Link
              href="/"
              className="text-xs text-muted transition-colors hover:text-accent"
              target="_blank"
            >
              Abrir o site
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-red-300"
              >
                <LogOut size={12} strokeWidth={1.75} />
                Sair do painel
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* --- Conteúdo ------------------------------------------------------ */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-50 flex h-14 items-center gap-3 border-b border-hairline bg-base/92 px-4 backdrop-blur-lg lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menu do painel"
            className="rounded-card border border-hairline p-2 text-ink/75"
          >
            <Menu size={17} strokeWidth={1.5} />
          </button>

          <Link href="/admin" className="min-w-0 flex-1">
            <Logo
              storeName={storeName}
              logoUrl={logoUrl}
              size="sm"
              showTagline={false}
            />
          </Link>

          {pendingOrders > 0 ? (
            <Badge tone="accent">{pendingOrders} novos</Badge>
          ) : null}
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>

      {/* --- Gaveta de navegação (mobile) --------------------------------- */}
      {menuOpen ? (
        <div className="fixed inset-0 z-90 lg:hidden">
          <div className="absolute inset-0 bg-ink/45" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-hairline bg-surface">
            <div className="flex items-center justify-between gap-3 border-b border-hairline p-4">
              <Logo storeName={storeName} logoUrl={logoUrl} size="sm" showTagline={false} />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Fechar menu"
                className="rounded-card p-2 text-ink/55"
              >
                <X size={17} strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">{nav}</div>

            <div className="border-t border-hairline p-4">
              <p className="truncate text-sm text-ink/85">{userName}</p>
              <Badge tone={role === 'stock' ? 'neutral' : 'accent'} className="mt-1.5">
                {ROLE_LABELS[role] ?? role}
              </Badge>
              <form action={logout} className="mt-3">
                <button
                  type="submit"
                  className="flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-red-300"
                >
                  <LogOut size={12} strokeWidth={1.75} />
                  Sair do painel
                </button>
              </form>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
