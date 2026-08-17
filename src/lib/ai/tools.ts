import 'server-only';
import { money } from '../format';
import { foldAccents } from '../text';
import { supabaseAdmin } from '../supabase';
import type { Product } from '../types';

/**
 * Ações que o assistente pode executar no sistema.
 *
 * Regra da arquitetura: o modelo NUNCA executa nada. Ele apenas propõe uma
 * chamada; o painel mostra a proposta em linguagem clara, a pessoa confirma, e
 * só então o executor abaixo roda. Toda execução é registrada em ai_actions.
 */
export type ToolName =
  | 'ajustar_estoque'
  | 'definir_disponibilidade'
  | 'alterar_preco'
  | 'criar_cupom'
  | 'definir_loja_aberta';

export type ToolArgs = Record<string, string | number | boolean>;

/** Declaração no formato de function calling do Gemini. */
export type ToolDeclaration = {
  name: ToolName;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<
      string,
      { type: string; description: string; enum?: string[] }
    >;
    required: string[];
  };
};

export const TOOL_DECLARATIONS: ToolDeclaration[] = [
  {
    name: 'ajustar_estoque',
    description:
      'Ajusta o estoque de um produto. Use mode="delta" para somar ou subtrair (amount pode ser negativo) e mode="set" para definir a contagem exata da prateleira.',
    parameters: {
      type: 'object',
      properties: {
        produto: { type: 'string', description: 'Nome do produto, como está no catálogo.' },
        mode: { type: 'string', description: 'delta ou set', enum: ['delta', 'set'] },
        amount: { type: 'number', description: 'Quantidade a somar/subtrair, ou total contado.' },
        motivo: {
          type: 'string',
          description: 'Motivo do movimento.',
          enum: ['reposicao', 'perda', 'ajuste'],
        },
      },
      required: ['produto', 'mode', 'amount'],
    },
  },
  {
    name: 'definir_disponibilidade',
    description:
      'Liga ou desliga a exibição de um produto no cardápio, sem alterar o estoque.',
    parameters: {
      type: 'object',
      properties: {
        produto: { type: 'string', description: 'Nome do produto.' },
        disponivel: { type: 'boolean', description: 'true para exibir, false para ocultar.' },
      },
      required: ['produto', 'disponivel'],
    },
  },
  {
    name: 'alterar_preco',
    description: 'Altera o preço de venda de um produto.',
    parameters: {
      type: 'object',
      properties: {
        produto: { type: 'string', description: 'Nome do produto.' },
        preco: { type: 'number', description: 'Novo preço de venda, em reais.' },
      },
      required: ['produto', 'preco'],
    },
  },
  {
    name: 'criar_cupom',
    description: 'Cria um cupom de desconto.',
    parameters: {
      type: 'object',
      properties: {
        codigo: { type: 'string', description: 'Código do cupom, sem espaços.' },
        tipo: {
          type: 'string',
          description: 'percent para percentual, fixed para valor fixo.',
          enum: ['percent', 'fixed'],
        },
        valor: { type: 'number', description: 'Percentual (ex.: 10) ou valor em reais.' },
        pedido_minimo: { type: 'number', description: 'Subtotal mínimo para o cupom valer.' },
      },
      required: ['codigo', 'tipo', 'valor'],
    },
  },
  {
    name: 'definir_loja_aberta',
    description:
      'Abre ou fecha a loja manualmente. Isso muda o horário para o modo manual.',
    parameters: {
      type: 'object',
      properties: {
        aberta: { type: 'boolean', description: 'true para abrir, false para fechar.' },
      },
      required: ['aberta'],
    },
  },
];

/** Resumo em português da ação proposta, mostrado na confirmação. */
export function describeTool(name: ToolName, args: ToolArgs): string {
  switch (name) {
    case 'ajustar_estoque': {
      const amount = Number(args.amount ?? 0);
      if (args.mode === 'set') {
        return `Definir o estoque de "${args.produto}" como ${amount} unidade(s).`;
      }
      return amount >= 0
        ? `Adicionar ${amount} unidade(s) ao estoque de "${args.produto}".`
        : `Dar baixa de ${Math.abs(amount)} unidade(s) no estoque de "${args.produto}".`;
    }
    case 'definir_disponibilidade':
      return args.disponivel
        ? `Voltar a exibir "${args.produto}" no cardápio.`
        : `Ocultar "${args.produto}" do cardápio.`;
    case 'alterar_preco':
      return `Alterar o preço de "${args.produto}" para ${money(Number(args.preco ?? 0))}.`;
    case 'criar_cupom':
      return `Criar o cupom ${String(args.codigo ?? '').toUpperCase()} com ${
        args.tipo === 'percent'
          ? `${args.valor}% de desconto`
          : `${money(Number(args.valor ?? 0))} de desconto`
      }${args.pedido_minimo ? `, válido a partir de ${money(Number(args.pedido_minimo))}` : ''}.`;
    case 'definir_loja_aberta':
      return args.aberta
        ? 'Abrir a loja agora (horário passa para o modo manual).'
        : 'Fechar a loja agora (horário passa para o modo manual).';
    default:
      return 'Ação desconhecida.';
  }
}

/** Encontra o produto por nome aproximado — o modelo não conhece os ids. */
async function findProduct(name: string): Promise<Product | null> {
  const client = supabaseAdmin();
  if (!client) return null;

  const { data } = await client.from('products').select('*');
  const products = (data ?? []) as Product[];
  if (products.length === 0) return null;

  const target = foldAccents(name.trim());

  const exact = products.find((product) => foldAccents(product.name) === target);
  if (exact) return exact;

  const partial = products.filter((product) => foldAccents(product.name).includes(target));
  // Ambíguo: melhor falhar e pedir precisão do que mexer no produto errado.
  return partial.length === 1 ? partial[0] : null;
}

export type ToolExecution = { ok: true; message: string } | { ok: false; error: string };

/**
 * Executa a ação já confirmada por uma pessoa.
 * Cada executor revalida os dados no banco — a proposta do modelo é tratada
 * como entrada não confiável, igual a qualquer formulário.
 */
export async function executeTool(
  name: ToolName,
  args: ToolArgs,
  staffName: string,
): Promise<ToolExecution> {
  const client = supabaseAdmin();
  if (!client) return { ok: false, error: 'Banco de dados não configurado.' };

  switch (name) {
    case 'ajustar_estoque': {
      const product = await findProduct(String(args.produto ?? ''));
      if (!product) {
        return { ok: false, error: `Produto "${args.produto}" não encontrado ou ambíguo.` };
      }

      const amount = Math.trunc(Number(args.amount ?? 0));
      if (!Number.isFinite(amount)) return { ok: false, error: 'Quantidade inválida.' };

      const current = Number(product.stock);
      const next = args.mode === 'set' ? amount : current + amount;
      if (next < 0) return { ok: false, error: 'O estoque não pode ficar negativo.' };

      const delta = next - current;
      if (delta === 0) return { ok: false, error: 'Nenhuma alteração a fazer.' };

      await client
        .from('products')
        .update({
          stock: next,
          ...(current <= 0 && next > 0 ? { is_available: true } : {}),
        })
        .eq('id', product.id);

      await client.from('stock_movements').insert({
        product_id: product.id,
        delta,
        reason: ['reposicao', 'perda', 'ajuste'].includes(String(args.motivo))
          ? String(args.motivo)
          : 'ajuste',
        note: 'Assistente de IA',
        staff_name: staffName,
      });

      return {
        ok: true,
        message: `Estoque de ${product.name}: ${current} para ${next}.`,
      };
    }

    case 'definir_disponibilidade': {
      const product = await findProduct(String(args.produto ?? ''));
      if (!product) {
        return { ok: false, error: `Produto "${args.produto}" não encontrado ou ambíguo.` };
      }

      const available = Boolean(args.disponivel);
      await client.from('products').update({ is_available: available }).eq('id', product.id);

      return {
        ok: true,
        message: `${product.name} agora está ${available ? 'visível' : 'oculto'} no cardápio.`,
      };
    }

    case 'alterar_preco': {
      const product = await findProduct(String(args.produto ?? ''));
      if (!product) {
        return { ok: false, error: `Produto "${args.produto}" não encontrado ou ambíguo.` };
      }

      const price = Math.round(Number(args.preco ?? 0) * 100) / 100;
      if (!Number.isFinite(price) || price <= 0) {
        return { ok: false, error: 'Preço inválido.' };
      }

      await client.from('products').update({ price }).eq('id', product.id);

      return {
        ok: true,
        message: `Preço de ${product.name}: ${money(Number(product.price))} para ${money(price)}.`,
      };
    }

    case 'criar_cupom': {
      const code = String(args.codigo ?? '')
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '');

      if (!/^[A-Z0-9-]{3,24}$/.test(code)) {
        return { ok: false, error: 'Código inválido: use de 3 a 24 letras, números ou hífen.' };
      }

      const kind = args.tipo === 'fixed' ? 'fixed' : 'percent';
      const value = Number(args.valor ?? 0);

      if (!Number.isFinite(value) || value <= 0) {
        return { ok: false, error: 'Valor do desconto inválido.' };
      }
      if (kind === 'percent' && value > 100) {
        return { ok: false, error: 'Desconto percentual não pode passar de 100%.' };
      }

      const { error } = await client.from('coupons').insert({
        code,
        kind,
        value,
        min_order: Math.max(0, Number(args.pedido_minimo ?? 0)),
        is_active: true,
      });

      if (error) {
        return {
          ok: false,
          error: error.message.includes('duplicate')
            ? `Já existe um cupom com o código ${code}.`
            : 'Não foi possível criar o cupom.',
        };
      }

      return { ok: true, message: `Cupom ${code} criado e ativo.` };
    }

    case 'definir_loja_aberta': {
      const open = Boolean(args.aberta);
      await client
        .from('settings')
        .update({ hours_mode: 'manual', is_open_manual: open })
        .eq('id', 1);

      return {
        ok: true,
        message: `Loja ${open ? 'aberta' : 'fechada'} manualmente.`,
      };
    }

    default:
      return { ok: false, error: 'Ação desconhecida.' };
  }
}

/** Registro de auditoria de tudo que o assistente executou. */
export async function logAiAction(entry: {
  actor: string;
  tool: string;
  args: ToolArgs;
  succeeded: boolean;
  message: string;
}): Promise<void> {
  const client = supabaseAdmin();
  if (!client) return;

  await client.from('ai_actions').insert({
    actor: entry.actor,
    tool: entry.tool,
    arguments: entry.args,
    result: { message: entry.message },
    confirmed: true,
    succeeded: entry.succeeded,
    error: entry.succeeded ? null : entry.message,
  });
}
