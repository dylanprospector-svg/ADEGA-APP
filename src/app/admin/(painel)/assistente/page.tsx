import { ShieldCheck } from 'lucide-react';
import { Card, PageHeading } from '@/components/ui';
import { isAssistantEnabled } from '@/lib/ai/gemini';
import { TOOL_DECLARATIONS } from '@/lib/ai/tools';
import { requireFullAccess } from '@/lib/session';
import { AssistantChat } from './AssistantChat';

export const dynamic = 'force-dynamic';

export default async function AssistantPage() {
  const session = await requireFullAccess();

  return (
    <>
      <PageHeading
        title="Assistente de IA"
        description="Converse em linguagem natural para consultar e alterar o sistema. Nenhuma alteração é aplicada sem sua confirmação."
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr] xl:items-start">
        <AssistantChat enabled={isAssistantEnabled()} staffName={session.name} />

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-lg">
              <ShieldCheck size={16} strokeWidth={1.5} className="text-accent" />
              Como a segurança funciona
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted">
              <li>
                O modelo <strong className="font-medium text-ink/85">propõe</strong>; ele nunca
                executa. A ação só roda depois de você clicar em confirmar.
              </li>
              <li>
                Cada executor revalida os dados no banco. A proposta da IA é tratada como entrada
                não confiável, igual a qualquer formulário do painel.
              </li>
              <li>
                Nome de produto ambíguo faz a ação falhar em vez de adivinhar qual rótulo alterar.
              </li>
              <li>
                Toda execução, com sucesso ou falha, fica registrada na tabela{' '}
                <code>ai_actions</code>, com quem confirmou e quando.
              </li>
              <li>
                O assistente só está disponível para acesso completo. O nível de estoque não o
                enxerga.
              </li>
            </ul>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-lg">Ações disponíveis</h2>
            <ul className="mt-4 space-y-3">
              {TOOL_DECLARATIONS.map((tool) => (
                <li key={tool.name}>
                  <p className="font-mono text-xs text-accent">{tool.name}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{tool.description}</p>
                </li>
              ))}
            </ul>
            <p className="mt-5 border-t border-hairline pt-4 text-xs leading-relaxed text-muted-soft">
              Para adicionar uma ação nova, declare-a em <code>src/lib/ai/tools.ts</code> e
              implemente o executor no mesmo arquivo. O fluxo de confirmação e a auditoria já
              cobrem qualquer ação registrada ali.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
