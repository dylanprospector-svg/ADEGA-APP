'use client';

import { Palette, Save, Store } from 'lucide-react';
import { useState, useTransition } from 'react';
import { saveSettings } from '@/app/admin/(painel)/actions';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { Logo } from '@/components/Logo';
import {
  Button,
  Card,
  Field,
  Input,
  Notice,
  Select,
  Textarea,
  Toggle,
  cn,
} from '@/components/ui';
import { WEEKDAY_NAMES } from '@/lib/brand';
import type { Settings } from '@/lib/types';

/**
 * Paletas prontas. Trocar o fundo sozinho quebra o contraste: o destaque
 * precisa clarear sobre fundo escuro e escurecer sobre fundo claro. Cada
 * conjunto aqui já foi conferido contra a WCAG AA.
 */
const PRESETS = [
  {
    name: 'Grafite quente',
    hint: 'Escuro e sóbrio',
    colors: {
      color_base: '#141216',
      color_surface: '#1E1B21',
      color_accent: '#FF4D6D',
      color_wine: '#7A1E33',
      color_text: '#F2EEF2',
    },
  },
  {
    name: 'Vinho profundo',
    hint: 'Escuro e encorpado',
    colors: {
      color_base: '#1A1013',
      color_surface: '#241619',
      color_accent: '#FF4D6D',
      color_wine: '#7A1E33',
      color_text: '#F7EDEA',
    },
  },
  {
    name: 'Expresso suave',
    hint: 'Escuro e acolhedor',
    colors: {
      color_base: '#251C1E',
      color_surface: '#302426',
      color_accent: '#FF5C7A',
      color_wine: '#8C2740',
      color_text: '#F7EFEC',
    },
  },
  {
    name: 'Creme claro',
    hint: 'Claro e caloroso',
    colors: {
      color_base: '#FDF7F3',
      color_surface: '#FFFFFF',
      color_accent: '#D6103F',
      color_wine: '#5B2333',
      color_text: '#241318',
    },
  },
] as const;

const COLOR_FIELDS = [
  { name: 'color_base', label: 'Fundo', hint: 'Base de todo o site. Define se o tema é claro ou escuro.' },
  { name: 'color_surface', label: 'Superfície', hint: 'Cartões, painéis e menus.' },
  { name: 'color_accent', label: 'Destaque', hint: 'Cor da marca: botões, preços e ícones.' },
  { name: 'color_wine', label: 'Apoio', hint: 'Bordô do rodapé e dos blocos de destaque.' },
  { name: 'color_text', label: 'Texto', hint: 'Cor principal da tipografia.' },
] as const;

function SectionCard({
  title,
  description,
  children,
  icon: Icon,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  icon?: typeof Store;
}) {
  return (
    <Card className="p-6">
      <header className="mb-5">
        <h2 className="flex items-center gap-2 font-display text-xl">
          {Icon ? <Icon size={17} strokeWidth={1.5} className="text-accent" /> : null}
          {title}
        </h2>
        {description ? <p className="mt-1.5 text-sm text-muted">{description}</p> : null}
      </header>
      {children}
    </Card>
  );
}

export function SettingsForm({ settings }: { settings: Settings }) {
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  // Pré-visualização ao vivo da marca enquanto os campos são editados.
  const [preview, setPreview] = useState({
    store_name: settings.store_name,
    store_tagline: settings.store_tagline,
    logo_url: settings.logo_url ?? '',
    color_base: settings.color_base,
    color_surface: settings.color_surface,
    color_accent: settings.color_accent,
    color_wine: settings.color_wine,
    color_text: settings.color_text,
  });

  const [hoursMode, setHoursMode] = useState(settings.hours_mode);

  function patch(key: keyof typeof preview, value: string) {
    setPreview((current) => ({ ...current, [key]: value }));
  }

  /** Aplica as cinco cores de uma vez. Ainda precisa salvar para valer. */
  function applyPreset(colors: (typeof PRESETS)[number]['colors']) {
    setPreview((current) => ({ ...current, ...colors }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await saveSettings(formData);
      setFeedback(
        result.ok
          ? { ok: true, message: result.message ?? 'Configurações salvas.' }
          : { ok: false, message: result.error },
      );
      if (result.ok) window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {feedback ? (
        <Notice tone={feedback.ok ? 'positive' : 'danger'}>{feedback.message}</Notice>
      ) : null}

      {/* --- Identidade --------------------------------------------------- */}
      <SectionCard
        icon={Store}
        title="Identidade da loja"
        description='Este é o único lugar para trocar o nome. Substitua "SEM NOME" aqui e o site inteiro acompanha: título, cabeçalho, rodapé, metadados, comprovantes e mensagens do WhatsApp.'
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome da loja" required>
            <Input
              name="store_name"
              required
              maxLength={90}
              value={preview.store_name}
              onChange={(event) => patch('store_name', event.target.value)}
            />
          </Field>

          <Field label="Assinatura" hint="Linha curta exibida abaixo do nome.">
            <Input
              name="store_tagline"
              maxLength={120}
              value={preview.store_tagline}
              onChange={(event) => patch('store_tagline', event.target.value)}
            />
          </Field>

          <div className="sm:col-span-2">
            <ImageUpload
              name="logo_url"
              folder="marca"
              aspect="logo"
              label="Logo da loja"
              defaultValue={settings.logo_url}
              hint="Quadrada fica melhor. Em branco, o site desenha um monograma com a inicial do nome."
            />
          </div>

          <div className="sm:col-span-2">
            <ImageUpload
              name="hero_media_url"
              folder="marca"
              aspect="wide"
              label="Imagem de capa (banner)"
              defaultValue={settings.hero_media_url}
              hint="Aparece no topo da página inicial e do cardápio. Deitada, a partir de 1200px de largura. Em branco, o site usa as garrafas ilustradas."
            />
          </div>
        </div>
      </SectionCard>

      {/* --- Cores -------------------------------------------------------- */}
      <SectionCard
        icon={Palette}
        title="Cores da marca"
        description="Aplicadas em todo o site como variáveis de CSS. Nenhuma alteração de código é necessária."
      >
        <div className="mb-7">
          <p className="mb-3 text-xs font-bold tracking-wide text-ink/75 uppercase">
            Paletas prontas
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {PRESETS.map((preset) => {
              const active = preset.colors.color_base.toLowerCase() === preview.color_base.toLowerCase();
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => applyPreset(preset.colors)}
                  className={cn(
                    'rounded-card border-2 p-3 text-left transition-all duration-300 ease-[var(--ease-out-back)] hover:scale-[1.03]',
                    active ? 'border-accent' : 'border-hairline hover:border-accent/45',
                  )}
                >
                  <span className="flex gap-1">
                    {[
                      preset.colors.color_base,
                      preset.colors.color_surface,
                      preset.colors.color_accent,
                      preset.colors.color_wine,
                      preset.colors.color_text,
                    ].map((hex) => (
                      <span
                        key={hex}
                        className="size-6 rounded-md border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  <span className="mt-2.5 block text-sm font-bold text-ink">{preset.name}</span>
                  <span className="block text-xs text-muted-soft">{preset.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COLOR_FIELDS.map((field) => (
            <Field key={field.name} label={field.label} hint={field.hint} required>
              <div className="flex gap-2">
                <Input
                  name={field.name}
                  type="color"
                  required
                  value={preview[field.name]}
                  onChange={(event) => patch(field.name, event.target.value)}
                  className="h-10 w-14 cursor-pointer p-1"
                />
                <Input
                  value={preview[field.name]}
                  onChange={(event) => patch(field.name, event.target.value)}
                  pattern="#[0-9a-fA-F]{6}"
                  className="font-mono uppercase"
                  aria-label={`${field.label} em hexadecimal`}
                />
              </div>
            </Field>
          ))}
        </div>

        {/* Amostra da marca com as cores escolhidas. */}
        <div
          className="mt-6 rounded-card border p-6"
          style={{
            backgroundColor: preview.color_base,
            borderColor: `${preview.color_accent}44`,
            color: preview.color_text,
          }}
        >
          <p className="mb-4 text-[0.625rem] tracking-[0.18em] uppercase" style={{ color: preview.color_accent }}>
            Pré-visualização
          </p>

          <div style={{ color: preview.color_text }}>
            <Logo
              storeName={preview.store_name || 'SEM NOME'}
              tagline={preview.store_tagline}
              logoUrl={preview.logo_url || null}
              size="lg"
            />
          </div>

          <div
            className="mt-5 rounded-card border p-4"
            style={{
              backgroundColor: preview.color_surface,
              borderColor: `${preview.color_text}1f`,
            }}
          >
            <p className="font-display text-lg">Malbec Reserva</p>
            <p className="mt-1 text-xs" style={{ color: `${preview.color_text}99` }}>
              Mendoza, Argentina · 14% vol.
            </p>
            <div className="mt-4 flex items-center justify-between gap-4">
              <span className="font-display text-2xl" style={{ color: preview.color_accent }}>
                R$ 129,90
              </span>
              <span
                className="rounded-card px-3 py-1.5 text-xs font-medium"
                style={{ backgroundColor: preview.color_accent, color: preview.color_base }}
              >
                Adicionar
              </span>
            </div>
            <span
              className="mt-3 inline-block rounded-full px-2.5 py-0.5 text-[0.625rem] tracking-wide uppercase"
              style={{ backgroundColor: `${preview.color_wine}55`, color: preview.color_text }}
            >
              Aprecie com moderação
            </span>
          </div>
        </div>
      </SectionCard>

      {/* --- Contato ------------------------------------------------------ */}
      <SectionCard
        title="Contato e pagamento"
        description="O WhatsApp é o destino das mensagens de pedido. Use código do país e DDD."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="WhatsApp da loja" required hint="Somente números. Ex.: 5511999998888.">
            <Input
              name="whatsapp_number"
              required
              defaultValue={settings.whatsapp_number}
              inputMode="tel"
              placeholder="5511999998888"
            />
          </Field>

          <Field label="Instagram" hint="Com ou sem arroba.">
            <Input
              name="instagram_handle"
              defaultValue={settings.instagram_handle ?? ''}
              maxLength={60}
              placeholder="@sualoja"
            />
          </Field>

          <Field label="Endereço" className="sm:col-span-2" hint="Exibido no rodapé e na retirada.">
            <Input
              name="address_line"
              defaultValue={settings.address_line ?? ''}
              maxLength={240}
              placeholder="Rua Exemplo, 123 — Centro"
            />
          </Field>

          <Field label="Chave Pix" hint="Enviada ao cliente que escolhe Pix.">
            <Input name="pix_key" defaultValue={settings.pix_key ?? ''} maxLength={200} />
          </Field>

          <Field label="Favorecido do Pix">
            <Input name="pix_holder" defaultValue={settings.pix_holder ?? ''} maxLength={120} />
          </Field>
        </div>
      </SectionCard>

      {/* --- Operação ----------------------------------------------------- */}
      <SectionCard
        title="Entrega e retirada"
        description="A taxa padrão vale quando o cliente não seleciona um bairro cadastrado."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Taxa de entrega padrão" required>
            <Input
              name="default_delivery_fee"
              required
              inputMode="decimal"
              defaultValue={settings.default_delivery_fee.toFixed(2).replace('.', ',')}
            />
          </Field>

          <Field label="Pedido mínimo para entrega" required hint="A retirada nunca tem mínimo.">
            <Input
              name="min_order_value"
              required
              inputMode="decimal"
              defaultValue={settings.min_order_value.toFixed(2).replace('.', ',')}
            />
          </Field>
        </div>

        <div className="mt-4 grid gap-1 sm:grid-cols-2">
          <Toggle
            name="delivery_enabled"
            label="Aceitar pedidos para entrega"
            defaultChecked={settings.delivery_enabled}
          />
          <Toggle
            name="pickup_enabled"
            label="Aceitar retirada no balcão"
            defaultChecked={settings.pickup_enabled}
          />
        </div>
      </SectionCard>

      {/* --- Horário ------------------------------------------------------ */}
      <SectionCard
        title="Horário de funcionamento"
        description="No modo automático, o site abre e fecha pela tabela. No manual, vale o interruptor."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Modo">
            <Select
              name="hours_mode"
              value={hoursMode}
              onChange={(event) => setHoursMode(event.target.value as 'auto' | 'manual')}
            >
              <option value="auto">Automático pela tabela de horários</option>
              <option value="manual">Manual (eu abro e fecho)</option>
            </Select>
          </Field>

          <div className={cn('self-end', hoursMode !== 'manual' && 'opacity-50')}>
            <Toggle
              name="is_open_manual"
              label="Loja aberta agora"
              hint="Usado apenas no modo manual."
              defaultChecked={settings.is_open_manual}
            />
          </div>
        </div>

        <div className="mt-5 space-y-2">
          {WEEKDAY_NAMES.map((day, weekday) => {
            const rule = settings.opening_hours.find((hour) => hour.weekday === weekday);
            return (
              <div
                key={day}
                className="grid items-center gap-3 rounded-card border border-hairline px-4 py-3 sm:grid-cols-[10rem_1fr_1fr_auto]"
              >
                <span className="text-sm text-ink/85">{day}</span>

                <label className="flex items-center gap-2 text-xs text-muted">
                  Abre
                  <Input
                    name={`hours_${weekday}_open`}
                    type="time"
                    defaultValue={rule?.open ?? '18:00'}
                    className="max-w-32"
                  />
                </label>

                <label className="flex items-center gap-2 text-xs text-muted">
                  Fecha
                  <Input
                    name={`hours_${weekday}_close`}
                    type="time"
                    defaultValue={rule?.close ?? '23:00'}
                    className="max-w-32"
                  />
                </label>

                <Toggle
                  name={`hours_${weekday}_closed`}
                  label="Fechado"
                  defaultChecked={rule?.closed ?? false}
                />
              </div>
            );
          })}
          <p className="text-xs text-muted-soft">
            Para turnos que passam da meia-noite, informe o horário de fechamento menor que o de
            abertura (ex.: abre 18:00, fecha 02:00).
          </p>
        </div>

        <Field
          label="Aviso exibido quando está fechado"
          className="mt-5"
          hint="Aparece no topo do cardápio."
        >
          <Textarea
            name="closed_message"
            defaultValue={settings.closed_message}
            maxLength={300}
            className="min-h-16"
          />
        </Field>
      </SectionCard>

      {/* --- Recursos ----------------------------------------------------- */}
      <SectionCard
        title="Recursos do site"
        description="Ligue e desligue partes do site sem mexer em código."
      >
        <div className="grid gap-1 sm:grid-cols-2">
          <Toggle
            name="coupons_enabled"
            label="Campo de cupom no checkout"
            defaultChecked={settings.coupons_enabled}
          />
          <Toggle
            name="reviews_enabled"
            label="Seção de avaliações"
            defaultChecked={settings.reviews_enabled}
          />
          <Toggle
            name="special_orders_enabled"
            label="Página de encomendas especiais"
            defaultChecked={settings.special_orders_enabled}
          />
          <Toggle
            name="age_gate_enabled"
            label="Verificação de idade (18+)"
            hint="Obrigatória por lei para venda de bebida alcoólica. Desligue apenas se houver outra barreira equivalente."
            defaultChecked={settings.age_gate_enabled}
          />
        </div>
      </SectionCard>

      {/* --- Banner ------------------------------------------------------- */}
      <SectionCard
        title="Faixa promocional"
        description="Aparece no topo de todas as páginas do site."
      >
        <Toggle
          name="banner_enabled"
          label="Exibir a faixa"
          defaultChecked={settings.banner_enabled}
        />

        <div className="mt-4 grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Field label="Texto da faixa">
            <Input
              name="banner_text"
              defaultValue={settings.banner_text ?? ''}
              maxLength={200}
              placeholder="Frete fixo no Centro em pedidos acima de R$ 150"
            />
          </Field>

          <Field label="Cupom exibido" hint="Opcional. O cliente copia com um clique.">
            <Input
              name="banner_coupon"
              defaultValue={settings.banner_coupon ?? ''}
              maxLength={24}
              className="font-mono tracking-widest uppercase"
            />
          </Field>
        </div>
      </SectionCard>

      {/* --- Legal -------------------------------------------------------- */}
      <SectionCard
        title="Aviso legal"
        description="Exibido no rodapé, na verificação de idade, no checkout e nos comprovantes."
      >
        <Field label="Texto de venda responsável" required>
          <Textarea
            name="responsible_notice"
            required
            defaultValue={settings.responsible_notice}
            maxLength={300}
            className="min-h-16"
          />
        </Field>
      </SectionCard>

      <div className="sticky bottom-4 z-40">
        <Card className="flex flex-wrap items-center justify-between gap-3 border-accent/30 p-4">
          <p className="text-xs text-muted">
            As alterações valem para o site inteiro assim que você salvar.
          </p>
          <Button type="submit" size="lg" disabled={pending}>
            <Save size={16} strokeWidth={1.75} />
            {pending ? 'Salvando...' : 'Salvar configurações'}
          </Button>
        </Card>
      </div>
    </form>
  );
}
