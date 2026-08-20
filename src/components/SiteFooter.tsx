import { MapPin, Phone, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { humanHours } from '@/lib/hours';
import type { Settings } from '@/lib/types';
import { Logo } from './Logo';

/**
 * Marca do Instagram em SVG.
 * A lucide-react 1.x não distribui mais logos de marca, e o traço aqui combina
 * melhor com o resto dos ícones do que um glifo genérico.
 */
function InstagramGlyph({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SiteFooter({ settings }: { settings: Settings }) {
  const hours = humanHours(settings);
  const whatsappDigits = settings.whatsapp_number.replace(/\D/g, '');
  const year = new Date().getFullYear();

  return (
    <footer id="visite" className="relative mt-6 overflow-hidden bg-wine text-surface">
      <span
        aria-hidden="true"
        className="blob animate-blob-slow top-[-40%] left-[-5%] size-[28rem] bg-accent/40"
      />

      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-12 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            {/* Sobre o bordô, a marca inverte para branco. */}
            <span className="[&_.bg-accent]:bg-surface [&_.bg-accent]:text-wine [&_.text-accent]:text-white/70 [&_.text-ink]:text-surface">
              <Logo
                storeName={settings.store_name}
                tagline={settings.store_tagline}
                logoUrl={settings.logo_url}
                size="md"
              />
            </span>

            <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/70">
              Curadoria de vinhos, espumantes, cervejas especiais e destilados. Entrega na região e
              retirada no balcão.
            </p>

            <div className="mt-7 flex flex-col gap-3 text-sm">
              {settings.address_line ? (
                <span className="flex items-start gap-3 text-white/80">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white/12">
                    <MapPin size={15} strokeWidth={2.25} />
                  </span>
                  {settings.address_line}
                </span>
              ) : null}

              {whatsappDigits ? (
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 text-white/80 transition-colors hover:text-surface"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/12 transition-transform duration-300 ease-[var(--ease-out-back)] group-hover:scale-110">
                    <Phone size={15} strokeWidth={2.25} />
                  </span>
                  WhatsApp da loja
                </a>
              ) : null}

              {settings.instagram_handle ? (
                <a
                  href={`https://instagram.com/${settings.instagram_handle.replace('@', '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 text-white/80 transition-colors hover:text-surface"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/12 transition-transform duration-300 ease-[var(--ease-out-back)] group-hover:scale-110">
                    <InstagramGlyph size={15} />
                  </span>
                  {settings.instagram_handle}
                </a>
              ) : null}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-[0.14em] text-white/50 uppercase">
              Funcionamento
            </h3>
            <ul className="mt-5 space-y-2 text-sm">
              {hours.map((entry) => (
                <li key={entry.day} className="flex justify-between gap-3 text-white/70">
                  <span>{entry.day}</span>
                  <span className="font-semibold text-surface tabular-nums">{entry.hours}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold tracking-[0.14em] text-white/50 uppercase">
              Navegação
            </h3>
            <ul className="mt-5 space-y-3 text-sm">
              <li>
                <Link
                  href="/cardapio"
                  className="text-white/70 transition-colors hover:text-surface"
                >
                  Cardápio completo
                </Link>
              </li>
              {settings.special_orders_enabled ? (
                <li>
                  <Link
                    href="/encomendas"
                    className="text-white/70 transition-colors hover:text-surface"
                  >
                    Encomendas e atacado
                  </Link>
                </li>
              ) : null}
              <li>
                <Link
                  href="/#avaliacoes"
                  className="text-white/70 transition-colors hover:text-surface"
                >
                  Avaliações de clientes
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="text-white/45 transition-colors hover:text-surface"
                >
                  Acesso da equipe
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Consumo responsável — obrigatório e sempre visível. */}
        <div className="mt-14 flex items-start gap-4 rounded-card bg-white/10 px-5 py-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-surface">
            <ShieldAlert size={19} strokeWidth={2.25} />
          </span>
          <p className="text-sm leading-relaxed text-white/85">
            <strong className="font-bold text-surface">{settings.responsible_notice}</strong>{' '}
            <span className="text-white/65">
              A entrega é feita somente a maiores de 18 anos, mediante apresentação de documento de
              identificação com foto. Se beber, não dirija.
            </span>
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/12 pt-7 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.store_name}. Todos os direitos reservados.
          </p>
          <p>Preços e disponibilidade sujeitos a alteração sem aviso prévio.</p>
        </div>
      </div>
    </footer>
  );
}
