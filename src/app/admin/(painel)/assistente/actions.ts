'use server';

import { revalidatePath } from 'next/cache';
import { askAssistant, type AssistantReply, type AssistantTurn } from '@/lib/ai/gemini';
import {
  describeTool,
  executeTool,
  logAiAction,
  type ToolArgs,
  type ToolName,
} from '@/lib/ai/tools';
import { requireFullAccess } from '@/lib/session';

/** Conversa com o assistente. Nunca executa nada: só devolve texto ou proposta. */
export async function sendToAssistant(history: AssistantTurn[]): Promise<AssistantReply> {
  await requireFullAccess();

  // Mantém a janela curta: o assistente é operacional, não precisa de memória longa.
  const trimmed = history.slice(-14);
  return askAssistant(trimmed);
}

export type ConfirmResult = { ok: boolean; message: string };

/**
 * Executa uma ação proposta pelo assistente, depois da confirmação humana.
 * O registro em ai_actions acontece em qualquer desfecho, sucesso ou falha.
 */
export async function confirmAssistantAction(
  tool: ToolName,
  args: ToolArgs,
): Promise<ConfirmResult> {
  const session = await requireFullAccess();

  const result = await executeTool(tool, args, session.name);
  const message = result.ok ? result.message : result.error;

  await logAiAction({
    actor: session.name,
    tool,
    args,
    succeeded: result.ok,
    message,
  });

  if (result.ok) {
    revalidatePath('/', 'layout');
    revalidatePath('/admin/estoque');
    revalidatePath('/admin/produtos');
    revalidatePath('/admin/cupons');
  }

  return { ok: result.ok, message };
}

/** Texto da confirmação, gerado no servidor para não divergir do executor. */
export async function describeAssistantAction(
  tool: ToolName,
  args: ToolArgs,
): Promise<string> {
  await requireFullAccess();
  return describeTool(tool, args);
}
