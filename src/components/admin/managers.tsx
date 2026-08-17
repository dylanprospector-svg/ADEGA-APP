'use client';

import { MapPin, Percent, Tag, Ticket, Truck } from 'lucide-react';
import {
  deleteCategory,
  deleteCoupon,
  deleteCourier,
  deleteNeighborhood,
  deletePromotion,
  saveCategory,
  saveCoupon,
  saveCourier,
  saveNeighborhood,
  savePromotion,
} from '@/app/admin/(painel)/actions';
import { Badge } from '@/components/ui';
import { formatDate, formatPhone, money } from '@/lib/format';
import type {
  Category,
  Coupon,
  Courier,
  Neighborhood,
  Product,
  Promotion,
} from '@/lib/types';
import { CrudManager } from './CrudManager';
import { Td } from './DataTable';
import type { FieldSpec } from './EntityFormModal';

/** Ícones que o cardápio sabe desenhar ao lado do nome da categoria. */
const ICON_OPTIONS = [
  { value: '', label: 'Sem ícone' },
  { value: 'Wine', label: 'Taça de vinho' },
  { value: 'Beer', label: 'Cerveja' },
  { value: 'Martini', label: 'Destilado / coquetel' },
  { value: 'GlassWater', label: 'Espumante' },
  { value: 'Grape', label: 'Uva' },
  { value: 'Gift', label: 'Presente / kit' },
  { value: 'Package', label: 'Caixa' },
];

/* ========================================================================= */
/* CATEGORIAS                                                                 */
/* ========================================================================= */

const CATEGORY_FIELDS: FieldSpec[] = [
  { name: 'name', label: 'Nome', type: 'text', required: true },
  {
    name: 'slug',
    label: 'Identificador (slug)',
    type: 'text',
    hint: 'Usado na âncora do cardápio. Em branco, gera pelo nome.',
  },
  {
    name: 'description',
    label: 'Descrição',
    type: 'textarea',
    hint: 'Texto curto exibido abaixo do nome da categoria no cardápio.',
  },
  { name: 'icon', label: 'Ícone', type: 'select', options: ICON_OPTIONS },
  { name: 'sort_order', label: 'Ordem', type: 'number', fallback: 0 },
  { name: 'is_active', label: 'Ativa no cardápio', type: 'checkbox', fallback: true },
];

export function CategoriesManager({
  categories,
  productCounts,
}: {
  categories: Category[];
  productCounts: Record<string, number>;
}) {
  return (
    <CrudManager<Category>
      title="Categorias"
      description="Definem as seções e a navegação por âncora do cardápio."
      entityLabel="Categoria"
      formDescription="Categorias sem produtos não aparecem no cardápio."
      fields={CATEGORY_FIELDS}
      records={categories}
      headers={[
        'Categoria',
        'Identificador',
        { label: 'Produtos', align: 'right' },
        { label: 'Ordem', align: 'right' },
        'Situação',
        { label: 'Ações', align: 'right' },
      ]}
      saveAction={saveCategory}
      deleteAction={deleteCategory}
      deleteConfirm={(record) =>
        `Excluir a categoria "${record.name}"? Os produtos dela ficam sem categoria, mas não são apagados.`
      }
      emptyIcon={<Tag size={28} strokeWidth={1.25} />}
      emptyTitle="Nenhuma categoria cadastrada"
      emptyDescription="Crie as seções do cardápio, como Vinhos Tintos, Espumantes ou Destilados."
      renderRow={(record, controls) => (
        <tr key={record.id} className="transition-colors hover:bg-ink/4">
          <Td>
            <span className="block text-ink/90">{record.name}</span>
            {record.description ? (
              <span className="block max-w-72 truncate text-xs text-muted-soft">
                {record.description}
              </span>
            ) : null}
          </Td>
          <Td className="font-mono text-xs text-muted">{record.slug}</Td>
          <Td align="right" className="tabular-nums">
            {productCounts[record.id] ?? 0}
          </Td>
          <Td align="right" className="text-xs text-muted tabular-nums">
            {record.sort_order}
          </Td>
          <Td>
            {record.is_active ? (
              <Badge tone="positive">Ativa</Badge>
            ) : (
              <Badge tone="neutral">Oculta</Badge>
            )}
          </Td>
          <Td align="right">{controls}</Td>
        </tr>
      )}
    />
  );
}

/* ========================================================================= */
/* CUPONS                                                                     */
/* ========================================================================= */

const COUPON_FIELDS: FieldSpec[] = [
  {
    name: 'code',
    label: 'Código',
    type: 'text',
    required: true,
    hint: 'Letras, números e hífen. Salvo sempre em maiúsculas.',
    placeholder: 'PRIMEIRATACA',
  },
  {
    name: 'kind',
    label: 'Tipo de desconto',
    type: 'select',
    required: true,
    options: [
      { value: 'percent', label: 'Percentual (%)' },
      { value: 'fixed', label: 'Valor fixo (R$)' },
    ],
  },
  {
    name: 'value',
    label: 'Valor do desconto',
    type: 'money',
    required: true,
    hint: 'Em percentual, informe apenas o número (ex.: 10).',
  },
  {
    name: 'min_order',
    label: 'Pedido mínimo',
    type: 'money',
    hint: 'O desconto só vale acima deste subtotal.',
  },
  {
    name: 'max_uses',
    label: 'Limite de usos',
    type: 'number',
    hint: 'Deixe 0 ou em branco para uso ilimitado.',
  },
  { name: 'expires_at', label: 'Válido até', type: 'date' },
  { name: 'is_active', label: 'Cupom ativo', type: 'checkbox', fallback: true },
];

export function CouponsManager({ coupons }: { coupons: Coupon[] }) {
  const now = new Date();

  return (
    <CrudManager<Coupon>
      title="Cupons de desconto"
      description="O desconto incide sobre o subtotal, nunca sobre a taxa de entrega."
      entityLabel="Cupom"
      fields={COUPON_FIELDS}
      records={coupons}
      headers={[
        'Código',
        'Desconto',
        { label: 'Pedido mínimo', align: 'right' },
        { label: 'Usos', align: 'right' },
        'Validade',
        'Situação',
        { label: 'Ações', align: 'right' },
      ]}
      saveAction={saveCoupon}
      deleteAction={deleteCoupon}
      deleteConfirm={(record) => `Excluir o cupom "${record.code}"?`}
      emptyIcon={<Ticket size={28} strokeWidth={1.25} />}
      emptyTitle="Nenhum cupom cadastrado"
      emptyDescription="Crie um código de desconto para usar no checkout e na faixa promocional."
      renderRow={(record, controls) => {
        const expired = record.expires_at != null && new Date(record.expires_at) < now;
        const exhausted = record.max_uses != null && record.uses >= record.max_uses;

        return (
          <tr key={record.id} className="transition-colors hover:bg-ink/4">
            <Td>
              <span className="font-mono tracking-widest text-accent">{record.code}</span>
            </Td>
            <Td>
              {record.kind === 'percent'
                ? `${String(record.value).replace('.', ',')}%`
                : money(record.value)}
            </Td>
            <Td align="right" className="tabular-nums">
              {record.min_order > 0 ? money(record.min_order) : '—'}
            </Td>
            <Td align="right" className="tabular-nums">
              {record.uses}
              {record.max_uses ? ` / ${record.max_uses}` : ''}
            </Td>
            <Td className="text-xs text-muted">
              {record.expires_at ? formatDate(record.expires_at) : 'Sem prazo'}
            </Td>
            <Td>
              {!record.is_active ? (
                <Badge tone="neutral">Inativo</Badge>
              ) : expired ? (
                <Badge tone="danger">Expirado</Badge>
              ) : exhausted ? (
                <Badge tone="warning">Esgotado</Badge>
              ) : (
                <Badge tone="positive">Valendo</Badge>
              )}
            </Td>
            <Td align="right">{controls}</Td>
          </tr>
        );
      }}
    />
  );
}

/* ========================================================================= */
/* BAIRROS                                                                    */
/* ========================================================================= */

const NEIGHBORHOOD_FIELDS: FieldSpec[] = [
  { name: 'name', label: 'Bairro', type: 'text', required: true },
  { name: 'delivery_fee', label: 'Taxa de entrega', type: 'money', required: true },
  {
    name: 'min_order',
    label: 'Pedido mínimo',
    type: 'money',
    hint: 'Vale o maior valor entre este e o mínimo global das configurações.',
  },
  { name: 'eta_minutes', label: 'Previsão (minutos)', type: 'number', fallback: 45 },
  { name: 'sort_order', label: 'Ordem na lista', type: 'number', fallback: 0 },
  { name: 'is_active', label: 'Atendemos este bairro', type: 'checkbox', fallback: true },
];

export function NeighborhoodsManager({
  neighborhoods,
  defaultFee,
}: {
  neighborhoods: Neighborhood[];
  defaultFee: number;
}) {
  return (
    <CrudManager<Neighborhood>
      title="Bairros e taxas de entrega"
      description={`Bairros inativos não aparecem no checkout. Sem bairro selecionado, vale a taxa padrão de ${money(defaultFee)}.`}
      entityLabel="Bairro"
      fields={NEIGHBORHOOD_FIELDS}
      records={neighborhoods}
      headers={[
        'Bairro',
        { label: 'Taxa', align: 'right' },
        { label: 'Pedido mínimo', align: 'right' },
        { label: 'Previsão', align: 'right' },
        'Situação',
        { label: 'Ações', align: 'right' },
      ]}
      saveAction={saveNeighborhood}
      deleteAction={deleteNeighborhood}
      deleteConfirm={(record) =>
        `Excluir o bairro "${record.name}"? Pedidos antigos mantêm o nome registrado.`
      }
      emptyIcon={<MapPin size={28} strokeWidth={1.25} />}
      emptyTitle="Nenhum bairro cadastrado"
      emptyDescription="Sem bairros, o checkout aplica a taxa de entrega padrão para todo mundo."
      renderRow={(record, controls) => (
        <tr key={record.id} className="transition-colors hover:bg-ink/4">
          <Td className="text-ink/90">{record.name}</Td>
          <Td align="right" className="tabular-nums">
            {money(record.delivery_fee)}
          </Td>
          <Td align="right" className="tabular-nums">
            {record.min_order > 0 ? money(record.min_order) : '—'}
          </Td>
          <Td align="right" className="text-xs text-muted tabular-nums">
            {record.eta_minutes} min
          </Td>
          <Td>
            {record.is_active ? (
              <Badge tone="positive">Atendido</Badge>
            ) : (
              <Badge tone="neutral">Fora da área</Badge>
            )}
          </Td>
          <Td align="right">{controls}</Td>
        </tr>
      )}
    />
  );
}

/* ========================================================================= */
/* ENTREGADORES                                                               */
/* ========================================================================= */

const COURIER_FIELDS: FieldSpec[] = [
  { name: 'name', label: 'Nome', type: 'text', required: true },
  { name: 'phone', label: 'Telefone', type: 'text', placeholder: '(00) 00000-0000' },
  { name: 'vehicle', label: 'Veículo', type: 'text', placeholder: 'Moto, carro, bicicleta' },
  { name: 'is_active', label: 'Disponível para rotas', type: 'checkbox', fallback: true },
];

export function CouriersManager({ couriers }: { couriers: Courier[] }) {
  return (
    <CrudManager<Courier>
      title="Entregadores"
      description="Quem está disponível aparece na tela do pedido para receber a rota."
      entityLabel="Entregador"
      fields={COURIER_FIELDS}
      records={couriers}
      headers={['Nome', 'Telefone', 'Veículo', 'Situação', { label: 'Ações', align: 'right' }]}
      saveAction={saveCourier}
      deleteAction={deleteCourier}
      deleteConfirm={(record) => `Excluir o entregador "${record.name}"?`}
      emptyIcon={<Truck size={28} strokeWidth={1.25} />}
      emptyTitle="Nenhum entregador cadastrado"
      emptyDescription="Cadastre quem faz as entregas para poder atribuir rotas aos pedidos."
      renderRow={(record, controls) => (
        <tr key={record.id} className="transition-colors hover:bg-ink/4">
          <Td className="text-ink/90">{record.name}</Td>
          <Td className="text-xs text-muted">
            {record.phone ? formatPhone(record.phone) : '—'}
          </Td>
          <Td className="text-xs text-muted">{record.vehicle ?? '—'}</Td>
          <Td>
            {record.is_active ? (
              <Badge tone="positive">Disponível</Badge>
            ) : (
              <Badge tone="neutral">Inativo</Badge>
            )}
          </Td>
          <Td align="right">{controls}</Td>
        </tr>
      )}
    />
  );
}

/* ========================================================================= */
/* PROMOÇÕES                                                                  */
/* ========================================================================= */

export function PromotionsManager({
  promotions,
  products,
}: {
  promotions: Promotion[];
  products: Product[];
}) {
  const productById = new Map(products.map((product) => [product.id, product]));
  const now = new Date();

  const fields: FieldSpec[] = [
    {
      name: 'product_id',
      label: 'Produto',
      type: 'select',
      required: true,
      full: true,
      options: products.map((product) => ({
        value: product.id,
        label: `${product.name} — ${money(product.price)}`,
      })),
    },
    {
      name: 'promo_price',
      label: 'Preço promocional',
      type: 'money',
      required: true,
      hint: 'Precisa ser menor que o preço atual do produto.',
    },
    {
      name: 'label',
      label: 'Selo exibido',
      type: 'text',
      placeholder: 'Oferta da semana',
      hint: 'Em branco, o cardápio mostra "Promoção".',
    },
    { name: 'starts_at', label: 'Começa em', type: 'datetime' },
    {
      name: 'ends_at',
      label: 'Termina em',
      type: 'datetime',
      hint: 'Em branco, a promoção vale até ser desativada.',
    },
    { name: 'is_active', label: 'Promoção ativa', type: 'checkbox', fallback: true },
  ];

  return (
    <CrudManager<Promotion>
      title="Promoções"
      description='Aplicam preço "de/por" no cardápio. A melhor oferta ativa é a que vale.'
      entityLabel="Promoção"
      fields={fields}
      records={promotions}
      headers={[
        'Produto',
        { label: 'Preço normal', align: 'right' },
        { label: 'Preço promocional', align: 'right' },
        'Período',
        'Situação',
        { label: 'Ações', align: 'right' },
      ]}
      saveAction={savePromotion}
      deleteAction={deletePromotion}
      deleteConfirm={() => 'Excluir esta promoção? O preço volta ao normal no cardápio.'}
      emptyIcon={<Percent size={28} strokeWidth={1.25} />}
      emptyTitle="Nenhuma promoção cadastrada"
      emptyDescription={
        products.length === 0
          ? 'Cadastre produtos primeiro para poder colocá-los em promoção.'
          : 'Coloque um rótulo em oferta com preço e prazo definidos.'
      }
      renderRow={(record, controls) => {
        const product = productById.get(record.product_id);
        const started = new Date(record.starts_at) <= now;
        const ended = record.ends_at != null && new Date(record.ends_at) < now;
        const running = record.is_active && started && !ended;

        return (
          <tr key={record.id} className="transition-colors hover:bg-ink/4">
            <Td>
              <span className="block max-w-56 truncate text-ink/90">
                {product?.name ?? 'Produto removido'}
              </span>
              {record.label ? (
                <span className="block text-xs text-accent/70">{record.label}</span>
              ) : null}
            </Td>
            <Td align="right" className="text-muted tabular-nums">
              {product ? money(product.price) : '—'}
            </Td>
            <Td align="right" className="text-accent tabular-nums">
              {money(record.promo_price)}
            </Td>
            <Td className="text-xs text-muted">
              {formatDate(record.starts_at)}
              {record.ends_at ? ` até ${formatDate(record.ends_at)}` : ' sem prazo'}
            </Td>
            <Td>
              {!record.is_active ? (
                <Badge tone="neutral">Inativa</Badge>
              ) : ended ? (
                <Badge tone="danger">Encerrada</Badge>
              ) : !started ? (
                <Badge tone="warning">Agendada</Badge>
              ) : running ? (
                <Badge tone="positive">No ar</Badge>
              ) : (
                <Badge tone="neutral">—</Badge>
              )}
            </Td>
            <Td align="right">{controls}</Td>
          </tr>
        );
      }}
    />
  );
}
