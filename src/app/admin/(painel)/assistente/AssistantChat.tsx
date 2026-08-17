'use client';

import { AlertTriangle, Bot, Check, Send, ShieldCheck, X } from 'lucide-react';
import { useRef, useState, useTransition } from 'react';
import { Badge, Button, Card, Input, Notice, cn } from '@/components/ui';
import type { AssistantTurn } from '@/lib/ai/gemini';
import type { ToolArgs, ToolName } from '@/lib/ai/tools';
import { confirmAssistantAction, describeAssistantAction, sendToAssistant } from './actions';

type Bubble =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'assistant'; text: string }
  | { id: number; role: 'system'; text: string; tone: 'positive' | 'danger' }
  | {
      id: number;
      role: 'proposal';
      text: string;
      tool: ToolName;
      args: ToolArgs;
      description: string;
      /** null = aguardando decisão. */
      resolved: 'done' | 'cancelled' | null;
    };

/**
 * Omit sobre união precisa distribuir, senão o TypeScript reduz o tipo às
 * chaves comuns e recusa `tone`, `tool` e `args`.
 */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type NewBubble = DistributiveOmit<Bubble, 'id'>;

const SUGGESTIONS = [
  'Repor 12 unidades do Prosecco Extra Dry',
  'Ocultar o Stout Imperial do cardápio',
  'Criar o cupom NATAL15 com 15% acima de 200 reais',
  'Fechar a loja agora',
] as const;

export function AssistantChat({ enabled, staffName }: { enabled: boolean; staffName: string }) {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, startTransition] = useTransition();
  const nextId = useRef(1);

  function push(bubble: NewBubble) {
    const id = nextId.current++;
    setBubbles((current) => [...current, { ...bubble, id } as Bubble]);
  }

  function historyFor(nextUserText: string): AssistantTurn[] {
    const turns: AssistantTurn[] = [];
    for (const bubble of bubbles) {
      if (bubble.role === 'user') turns.push({ role: 'user', text: bubble.text });
      else if (bubble.role === 'assistant') turns.push({ role: 'model', text: bubble.text });
      else if (bubble.role === 'proposal') turns.push({ role: 'model', text: bubble.description });
    }
    turns.push({ role: 'user', text: nextUserText });
    return turns;
  }

  function send(text: string) {
    const message = text.trim();
    if (!message || pending) return;

    const history = historyFor(message);
    push({ role: 'user', text: message });
    setDraft('');

    startTransition(async () => {
      const reply = await sendToAssistant(history);

      if (reply.kind === 'text') {
        push({ role: 'assistant', text: reply.text });
        return;
      }

      if (reply.kind === 'error') {
        push({ role: 'system', text: reply.error, tone: 'danger' });
        return;
      }

      const description = await describeAssistantAction(reply.tool, reply.args);
      push({
        role: 'proposal',
        text: reply.text,
        tool: reply.tool,
        args: reply.args,
        description,
        resolved: null,
      });
    });
  }

  function resolve(id: number, resolved: 'done' | 'cancelled') {
    setBubbles((current) =>
      current.map((bubble) =>
        bubble.id === id && bubble.role === 'proposal' ? { ...bubble, resolved } : bubble,
      ),
    );
  }

  function confirm(bubble: Extract<Bubble, { role: 'proposal' }>) {
    startTransition(async () => {
      const result = await confirmAssistantAction(bubble.tool, bubble.args);
      resolve(bubble.id, result.ok ? 'done' : 'cancelled');
      push({
        role: 'system',
        text: result.message,
        tone: result.ok ? 'positive' : 'danger',
      });
    });
  }

  return (
    <>
      {!enabled ? (
        <Notice tone="warning" icon={<AlertTriangle size={17} strokeWidth={1.5} />} className="mb-6">
          <strong className="font-medium">Assistente desativado.</strong> A arquitetura está pronta
          — ações, confirmação e auditoria. Para ligar o chat, defina{' '}
          <code>GEMINI_API_KEY</code> em <code>.env.local</code> e reinicie o servidor.
        </Notice>
      ) : null}

      <Card className="flex h-[34rem] flex-col overflow-hidden">
        {/* --- Histórico -------------------------------------------------- */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {bubbles.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex size-12 items-center justify-center rounded-full border border-accent/35 text-accent">
                <Bot size={22} strokeWidth={1.25} />
              </span>
              <p className="mt-5 font-display text-xl">Assistente operacional</p>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                Peça alterações em linguagem natural. Toda mudança no sistema é apresentada para
                sua confirmação antes de ser executada — o assistente nunca age sozinho.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={!enabled || pending}
                    onClick={() => send(suggestion)}
                    className="rounded-full border border-hairline px-3 py-1.5 text-xs text-ink/70 transition-colors hover:border-accent/40 hover:text-accent disabled:opacity-40"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            bubbles.map((bubble) => {
              if (bubble.role === 'user') {
                return (
                  <div key={bubble.id} className="flex justify-end">
                    <p className="max-w-[85%] rounded-card bg-accent/12 px-3.5 py-2.5 text-sm text-ink">
                      {bubble.text}
                    </p>
                  </div>
                );
              }

              if (bubble.role === 'assistant') {
                return (
                  <div key={bubble.id} className="flex gap-2.5">
                    <Bot size={15} strokeWidth={1.5} className="mt-1 shrink-0 text-accent/70" />
                    <p className="max-w-[85%] text-sm leading-relaxed whitespace-pre-line text-ink/85">
                      {bubble.text}
                    </p>
                  </div>
                );
              }

              if (bubble.role === 'system') {
                return (
                  <Notice
                    key={bubble.id}
                    tone={bubble.tone}
                    icon={
                      bubble.tone === 'positive' ? (
                        <Check size={15} strokeWidth={2} />
                      ) : (
                        <AlertTriangle size={15} strokeWidth={1.5} />
                      )
                    }
                  >
                    {bubble.text}
                  </Notice>
                );
              }

              return (
                <div key={bubble.id} className="flex gap-2.5">
                  <ShieldCheck
                    size={15}
                    strokeWidth={1.5}
                    className="mt-1 shrink-0 text-accent"
                  />
                  <div className="min-w-0 flex-1">
                    {bubble.text ? (
                      <p className="mb-3 text-sm leading-relaxed text-ink/85">{bubble.text}</p>
                    ) : null}

                    <div
                      className={cn(
                        'rounded-card border p-4',
                        bubble.resolved === null
                          ? 'border-accent/45 bg-accent/8'
                          : 'border-hairline opacity-70',
                      )}
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <Badge tone="accent">Confirmação necessária</Badge>
                        {bubble.resolved === 'done' ? <Badge tone="positive">Executada</Badge> : null}
                        {bubble.resolved === 'cancelled' ? (
                          <Badge tone="neutral">Não executada</Badge>
                        ) : null}
                      </div>

                      <p className="text-sm leading-relaxed text-ink">{bubble.description}</p>

                      {bubble.resolved === null ? (
                        <div className="mt-4 flex gap-2">
                          <Button size="sm" onClick={() => confirm(bubble)} disabled={pending}>
                            <Check size={13} strokeWidth={2} />
                            Confirmar e executar
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => resolve(bubble.id, 'cancelled')}
                            disabled={pending}
                          >
                            <X size={13} strokeWidth={1.75} />
                            Descartar
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {pending ? (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Bot size={13} strokeWidth={1.5} className="text-accent/60" />
              Processando...
            </p>
          ) : null}
        </div>

        {/* --- Entrada ---------------------------------------------------- */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            send(draft);
          }}
          className="flex gap-2 border-t border-hairline p-4"
        >
          <Input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={
              enabled
                ? `O que você precisa, ${staffName.split(' ')[0]}?`
                : 'Configure GEMINI_API_KEY para conversar'
            }
            disabled={!enabled || pending}
            maxLength={600}
          />
          <Button type="submit" disabled={!enabled || pending || draft.trim().length === 0}>
            <Send size={15} strokeWidth={1.75} />
          </Button>
        </form>
      </Card>
    </>
  );
}
