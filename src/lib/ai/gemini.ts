import 'server-only';
import { TOOL_DECLARATIONS, type ToolArgs, type ToolName } from './tools';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

export type AssistantTurn = {
  role: 'user' | 'model';
  text: string;
};

export type AssistantReply =
  | { kind: 'text'; text: string }
  | { kind: 'proposal'; tool: ToolName; args: ToolArgs; text: string }
  | { kind: 'error'; error: string };

export function isAssistantEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

const SYSTEM_INSTRUCTION = `Você é o assistente operacional de uma adega (loja de vinhos, cervejas especiais e destilados). Fala com o dono ou com a gerência, em português do Brasil.

Regras:
- Tom profissional e direto. Sem emojis, sem exclamações desnecessárias, sem linguagem informal.
- Quando a pessoa pedir uma alteração no sistema (estoque, disponibilidade, preço, cupom, abrir/fechar a loja), chame a função correspondente. Você propõe; a pessoa confirma antes de qualquer execução.
- Uma função por vez. Se o pedido envolver várias alterações, faça a primeira e explique que as demais vêm em seguida.
- Se o pedido for ambíguo (nome de produto incompleto, quantidade não informada), pergunte antes de propor a ação.
- Para dúvidas que não exijam alteração, responda em texto, de forma curta.
- Nunca invente dados de vendas, estoque ou preços que você não recebeu. Se não souber, diga que a informação está no painel.`;

type GeminiPart = {
  text?: string;
  functionCall?: { name: string; args?: Record<string, unknown> };
};

/**
 * Envia a conversa para o Gemini com as ações declaradas como funções.
 *
 * Importante: esta função só devolve a intenção do modelo. A execução acontece
 * em outro lugar, depois da confirmação humana.
 */
export async function askAssistant(history: AssistantTurn[]): Promise<AssistantReply> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      kind: 'error',
      error:
        'Assistente desativado: defina GEMINI_API_KEY em .env.local para habilitar o chat com IA.',
    };
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  try {
    const response = await fetch(`${ENDPOINT}/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: history.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
        // Deixa o modelo escolher entre responder em texto ou propor uma ação.
        toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
        generationConfig: { temperature: 0.2, maxOutputTokens: 800 },
      }),
      cache: 'no-store',
    });

    if (!response.ok) {
      const detail = await response.text();
      return {
        kind: 'error',
        error: `O serviço de IA respondeu ${response.status}. ${detail.slice(0, 200)}`,
      };
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: GeminiPart[] } }[];
    };

    const parts = payload.candidates?.[0]?.content?.parts ?? [];
    const call = parts.find((part) => part.functionCall)?.functionCall;
    const text = parts
      .map((part) => part.text ?? '')
      .join('')
      .trim();

    if (call) {
      const known = TOOL_DECLARATIONS.some((tool) => tool.name === call.name);
      if (!known) {
        return { kind: 'error', error: `O assistente propôs uma ação desconhecida: ${call.name}.` };
      }

      return {
        kind: 'proposal',
        tool: call.name as ToolName,
        args: (call.args ?? {}) as ToolArgs,
        text: text || 'Confirme a ação abaixo para eu executar.',
      };
    }

    if (!text) {
      return { kind: 'error', error: 'O assistente não retornou resposta. Tente reformular.' };
    }

    return { kind: 'text', text };
  } catch {
    return {
      kind: 'error',
      error: 'Não foi possível falar com o serviço de IA. Verifique a conexão e a chave.',
    };
  }
}
