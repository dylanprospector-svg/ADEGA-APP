'use client';

import { Grape, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { deleteProduct, saveProduct, setProductAvailability } from '@/app/admin/(painel)/actions';
import { ActionButton } from '@/components/admin/ActionButton';
import { DataTable, Td } from '@/components/admin/DataTable';
import { EntityFormModal, type FieldSpec } from '@/components/admin/EntityFormModal';
import { Badge, Button, EmptyState, Input, PageHeading } from '@/components/ui';
import { money } from '@/lib/format';
import { foldAccents } from '@/lib/text';
import type { Category, Product } from '@/lib/types';

function fieldsFor(categories: Category[], editing: boolean): FieldSpec[] {
  return [
    { name: 'name', label: 'Nome do produto', type: 'text', required: true, full: true },
    {
      name: 'category_id',
      label: 'Categoria',
      type: 'select',
      options: [
        { value: '', label: 'Sem categoria' },
        ...categories.map((category) => ({ value: category.id, label: category.name })),
      ],
    },
    {
      name: 'slug',
      label: 'Identificador (slug)',
      type: 'text',
      hint: 'Deixe em branco para gerar a partir do nome.',
    },
    {
      name: 'description',
      label: 'Descrição',
      type: 'textarea',
      hint: 'Notas de degustação, corpo, passagem por madeira.',
    },
    { name: 'origin', label: 'Origem', type: 'text', placeholder: 'Mendoza, Argentina' },
    { name: 'grape', label: 'Uva ou tipo', type: 'text', placeholder: 'Malbec, IPA, Single Malt' },
    { name: 'abv', label: 'Teor alcoólico (%)', type: 'money', placeholder: '13,5' },
    { name: 'volume_ml', label: 'Volume (ml)', type: 'number', placeholder: '750' },
    {
      name: 'pairing',
      label: 'Harmonização',
      type: 'textarea',
      hint: 'Aparece em destaque na ficha do produto.',
    },
    { name: 'price', label: 'Preço de venda', type: 'money', required: true },
    {
      name: 'compare_at_price',
      label: 'Preço "de" (riscado)',
      type: 'money',
      hint: 'Deve ser maior que o preço de venda. Em branco, não mostra oferta.',
    },
    {
      name: 'cost',
      label: 'Custo',
      type: 'money',
      hint: 'Uso interno. Nunca aparece no site.',
    },
    {
      name: 'image_url',
      label: 'Foto do produto',
      type: 'image',
      full: true,
      hint: 'JPG, PNG ou WEBP até 6 MB. Sem foto, o site desenha uma garrafa ilustrada.',
    },
    {
      name: 'stock',
      label: editing ? 'Estoque atual' : 'Estoque inicial',
      type: 'number',
      hint: editing
        ? 'Somente leitura aqui: use a tela de Estoque, que registra o histórico.'
        : 'Entra no histórico como reposição inicial.',
    },
    {
      name: 'min_stock',
      label: 'Estoque mínimo',
      type: 'number',
      hint: 'Abaixo disso o produto entra no alerta do painel.',
      fallback: 3,
    },
    { name: 'sort_order', label: 'Ordem na lista', type: 'number', fallback: 0 },
    {
      name: 'is_available',
      label: 'Disponível para venda',
      type: 'checkbox',
      fallback: true,
      hint: 'Desligado, o produto aparece como esgotado no cardápio.',
    },
    {
      name: 'track_stock',
      label: 'Controlar estoque',
      type: 'checkbox',
      fallback: true,
      hint: 'Desligado, o produto nunca esgota automaticamente.',
    },
    {
      name: 'is_featured',
      label: 'Destacar na página inicial',
      type: 'checkbox',
      fallback: false,
    },
  ];
}

export function ProductsManager({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const [editing, setEditing] = useState<Product | null | 'new'>(null);
  const [query, setQuery] = useState('');

  const categoryName = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const filtered = useMemo(() => {
    const term = foldAccents(query.trim());
    if (!term) return products;
    return products.filter((product) =>
      foldAccents(
        [product.name, product.origin, product.grape, categoryName.get(product.category_id ?? '')]
          .filter(Boolean)
          .join(' '),
      ).includes(term),
    );
  }, [products, query, categoryName]);

  return (
    <>
      <PageHeading
        title="Produtos"
        description={`${products.length} ${products.length === 1 ? 'item' : 'itens'} no catálogo.`}
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus size={15} strokeWidth={2} />
            Novo produto
          </Button>
        }
      />

      <div className="relative mb-5 max-w-sm">
        <Search
          size={15}
          strokeWidth={1.5}
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-accent/60"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar por nome, uva, origem ou categoria"
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Grape size={28} strokeWidth={1.25} />}
          title={query ? 'Nenhum produto encontrado' : 'Catálogo vazio'}
          description={
            query
              ? 'Ajuste os termos da busca.'
              : 'Cadastre o primeiro rótulo para o cardápio começar a funcionar.'
          }
          action={
            !query ? (
              <Button onClick={() => setEditing('new')} className="mt-1">
                <Plus size={15} strokeWidth={2} />
                Novo produto
              </Button>
            ) : null
          }
        />
      ) : (
        <DataTable
          headers={[
            'Produto',
            'Categoria',
            { label: 'Preço', align: 'right' },
            { label: 'Margem', align: 'right' },
            { label: 'Estoque', align: 'right' },
            'Vitrine',
            { label: 'Ações', align: 'right' },
          ]}
        >
          {filtered.map((product) => {
            const margin =
              product.cost && product.cost > 0
                ? ((product.price - product.cost) / product.price) * 100
                : null;

            const outOfStock = product.track_stock && product.stock <= 0;
            const lowStock =
              product.track_stock && product.stock > 0 && product.stock <= product.min_stock;

            return (
              <tr key={product.id} className="transition-colors hover:bg-ink/4">
                <Td>
                  <span className="block max-w-56 truncate text-ink/90">{product.name}</span>
                  <span className="block truncate text-xs text-muted-soft">
                    {[product.origin, product.grape].filter(Boolean).join(' · ') || '—'}
                  </span>
                </Td>

                <Td className="text-xs text-muted">
                  {categoryName.get(product.category_id ?? '') ?? 'Sem categoria'}
                </Td>

                <Td align="right" className="tabular-nums">
                  {money(product.price)}
                  {product.compare_at_price ? (
                    <span className="block text-xs text-muted-soft line-through">
                      {money(product.compare_at_price)}
                    </span>
                  ) : null}
                </Td>

                <Td align="right" className="text-xs text-muted tabular-nums">
                  {margin == null ? '—' : `${margin.toFixed(0)}%`}
                </Td>

                <Td align="right">
                  {product.track_stock ? (
                    <span
                      className={
                        outOfStock
                          ? 'text-red-300 tabular-nums'
                          : lowStock
                            ? 'text-amber-300 tabular-nums'
                            : 'tabular-nums'
                      }
                    >
                      {product.stock}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-soft">Livre</span>
                  )}
                </Td>

                <Td>
                  {product.is_available && !outOfStock ? (
                    <Badge tone="positive">À venda</Badge>
                  ) : outOfStock ? (
                    <Badge tone="danger">Esgotado</Badge>
                  ) : (
                    <Badge tone="neutral">Oculto</Badge>
                  )}
                </Td>

                <Td align="right">
                  <div className="flex items-center justify-end gap-1.5">
                    <ActionButton
                      action={() => setProductAvailability(product.id, !product.is_available)}
                      variant="ghost"
                      title={
                        product.is_available
                          ? 'Ocultar do cardápio'
                          : 'Voltar a exibir no cardápio'
                      }
                    >
                      {product.is_available ? 'Ocultar' : 'Exibir'}
                    </ActionButton>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing(product)}
                      title="Editar produto"
                    >
                      <Pencil size={13} strokeWidth={1.75} />
                    </Button>

                    <ActionButton
                      action={() => deleteProduct(product.id)}
                      variant="danger"
                      confirm={`Excluir "${product.name}"? Se ele já tem vendas registradas, prefira ocultar.`}
                      title="Excluir produto"
                    >
                      <Trash2 size={13} strokeWidth={1.75} />
                    </ActionButton>
                  </div>
                </Td>
              </tr>
            );
          })}
        </DataTable>
      )}

      <EntityFormModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Novo produto' : 'Editar produto'}
        description="Origem, uva e teor alcoólico aparecem na ficha do produto no cardápio."
        fields={fieldsFor(categories, editing !== 'new')}
        record={editing === 'new' || editing === null ? null : editing}
        action={saveProduct}
      />
    </>
  );
}
