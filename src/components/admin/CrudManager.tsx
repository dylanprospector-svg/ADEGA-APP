'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ActionResult } from '@/app/admin/(painel)/actions';
import { Button, EmptyState, PageHeading } from '@/components/ui';
import { ActionButton } from './ActionButton';
import { DataTable } from './DataTable';
import { EntityFormModal, type FieldSpec } from './EntityFormModal';

/**
 * Cadastro simples do painel.
 *
 * Categorias, cupons, bairros, entregadores e promoções têm a mesma estrutura:
 * lista, botão "novo", formulário em modal e exclusão com confirmação. Só o
 * desenho de cada linha muda, e é isso que `renderRow` recebe para decidir.
 */
export function CrudManager<T extends { id: string }>({
  title,
  description,
  entityLabel,
  formDescription,
  fields,
  records,
  headers,
  renderRow,
  saveAction,
  deleteAction,
  deleteConfirm,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  footer,
}: {
  title: string;
  description?: string;
  /** Nome no singular, usado nos botões e no título do formulário. */
  entityLabel: string;
  formDescription?: string;
  fields: FieldSpec[];
  records: T[];
  headers: (string | { label: string; align?: 'left' | 'right' | 'center' })[];
  /** `controls` já vem montado com editar e excluir. */
  renderRow: (record: T, controls: ReactNode) => ReactNode;
  saveAction: (formData: FormData) => Promise<ActionResult>;
  deleteAction: (id: string) => Promise<ActionResult>;
  deleteConfirm: (record: T) => string;
  emptyIcon?: ReactNode;
  emptyTitle: string;
  emptyDescription?: string;
  footer?: ReactNode;
}) {
  const [editing, setEditing] = useState<T | 'new' | null>(null);

  return (
    <>
      <PageHeading
        title={title}
        description={description}
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus size={15} strokeWidth={2} />
            Novo {entityLabel.toLowerCase()}
          </Button>
        }
      />

      {records.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          action={
            <Button onClick={() => setEditing('new')} className="mt-1">
              <Plus size={15} strokeWidth={2} />
              Novo {entityLabel.toLowerCase()}
            </Button>
          }
        />
      ) : (
        <DataTable headers={headers}>
          {records.map((record) =>
            renderRow(
              record,
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing(record)}
                  title={`Editar ${entityLabel.toLowerCase()}`}
                >
                  <Pencil size={13} strokeWidth={1.75} />
                </Button>
                <ActionButton
                  action={() => deleteAction(record.id)}
                  variant="danger"
                  confirm={deleteConfirm(record)}
                  title={`Excluir ${entityLabel.toLowerCase()}`}
                >
                  <Trash2 size={13} strokeWidth={1.75} />
                </ActionButton>
              </div>,
            ),
          )}
        </DataTable>
      )}

      {footer}

      <EntityFormModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? `Novo ${entityLabel.toLowerCase()}` : `Editar ${entityLabel.toLowerCase()}`}
        description={formDescription}
        fields={fields}
        record={editing === 'new' || editing === null ? null : (editing as Record<string, unknown>)}
        action={saveAction}
      />
    </>
  );
}
