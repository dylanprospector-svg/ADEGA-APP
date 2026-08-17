import { MapPin, Phone, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { humanHours } from '@/lib/hours';
import type { Settings } from '@/lib/types';
import { Logo } from './Logo';

/**
 * Marca do Instagram em SVG.
 * A lucide-react 1.x não distribui mais logos de marca, e o traço fino aqui
 * combina melhor com o resto dos ícones do que um glifo genérico.
 */
function InstagramGlyph({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.25" />
      <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SiteFooter({ settings }: { settings: Settings }) {
  const hours = humanHours(settings);
  const whatsappDigits = settings.whatsapp_number.replace(/\D/g, '');
  const year = new Date().getFullYear();

  return (
    <footer id="visite" className="mt-24 border-t border-hairline bg-surface/45">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <Logo
              storeName={settings.store_name}
              tagline={settings.store_tagline}
              logoUrl={settings.logo_url}
              size="md"
            />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
              Curadoria de vinhos, espumantes, cervejas especiais e destilados. Entrega na
              região e retirada no balcão.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 text-sm">
              {settings.address_line ? (
                <span className="flex items-start gap-2.5 text-muted">
                  <MapPin size={15} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent/70" />
                  {settings.address_line}
                </span>
              ) : null}

              {whatsappDigits ? (
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 text-muted transition-colors hover:text-accent"
                >
                  <Phone size={15} strokeWidth={1.5} className="shrink-0 text-accent/70" />
                  WhatsApp da loja
                </a>
              ) : null}

              {settings.instagram_handle ? (
                <a
                  href={`https://instagram.com/${settings.instagram_handle.replace('@', '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 text-muted transition-colors hover:text-accent"
                >
                  <span className="shrink-0 text-accent/70">
                    <InstagramGlyph />
                  </span>
                  {settings.instagram_handle}
                </a>
              ) : null}
            </div>
          </div>

          <div>
            <h3 className="eyebrow mb-4">Funcionamento</h3>
            <ul className="space-y-1.5 text-sm">
              {hours.map((entry) => (
                <li key={entry.day} className="flex justify-between gap-3 text-muted">
                  <span>{entry.day}</span>
                  <span className="text-ink/75 tabular-nums">{entry.hours}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="eyebrow mb-4">Navegação</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/cardapio" className="text-muted transition-colors hover:text-accent">
                  Cardápio completo
                </Link>
              </li>
              {settings.special_orders_enabled ? (
                <li>
                  <Link
                    href="/encomendas"
                    className="text-muted transition-colors hover:text-accent"
                  >
                    Encomendas e atacado
                  </Link>
                </li>
              ) : null}
              <li>
                <Link href="/#avaliacoes" className="text-muted transition-colors hover:text-accent">
                  Avaliações de clientes
                </Link>
              </li>
              <li>
                <Link
                  href="/admin/login"
                  className="text-muted-soft transition-colors hover:text-accent"
                >
                  Acesso da equipe
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Consumo responsável — obrigatório e sempre visível. */}
        <div className="mt-12 flex items-start gap-3 rounded-card border border-wine/45 bg-wine/12 px-4 py-4 sm:items-center">
          <ShieldAlert size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-accent sm:mt-0" />
          <p className="text-sm leading-relaxed text-ink/85">
            <strong className="font-medium">{settings.responsible_notice}</strong>{' '}
            <span className="text-muted">
              A entrega é feita somente a maiores de 18 anos, mediante apresentação de documento
              de identificação com foto. Se beber, não dirija.
            </span>
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-hairline pt-6 text-xs text-muted-soft sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.store_name}. Todos os direitos reservados.
          </p>
          <p>Preços e disponibilidade sujeitos a alteração sem aviso prévio.</p>
        </div>
      </div>
    </footer>
  );
}
