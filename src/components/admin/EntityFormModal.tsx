'use client';

import { useState, useTransition } from 'react';
import { Modal } from '@/components/Modal';
import { ImageUpload } from './ImageUpload';
import { Button, Field, Input, Notice, Select, Textarea, Toggle, cn } from '@/components/ui';
import type { ActionResult } from '@/app/admin/(painel)/actions';

export type FieldSpec = {
  name: string;
  label: string;
  type:
    | 'text'
    | 'textarea'
    | 'money'
    | 'number'
    | 'checkbox'
    | 'select'
    | 'date'
    | 'datetime'
    | 'color'
    | 'url'
    | 'image';
  required?: boolean;
  hint?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  /** Valor usado quando o registro é novo. */
  fallback?: string | number | boolean;
  /** Ocupa a linha inteira do grid. */
  full?: boolean;
};

/** Converte o valor do banco para o formato aceito pelo input. */
function inputValue(spec: FieldSpec, raw: unknown): string {
  if (raw == null) {
    if (spec.fallback == null || typeof spec.fallback === 'boolean') return '';
    return String(spec.fallback);
  }

  if (spec.type === 'date') return String(raw).slice(0, 10);
  if (spec.type === 'datetime') {
    // "2026-03-14T18:30:00Z" -> "2026-03-14T18:30" (formato do input local)
    const date = new Date(String(raw));
    if (Number.isNaN(date.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours(),
    )}:${pad(date.getMinutes())}`;
  }
  if (spec.type === 'money') {
    const n = Number(raw);
    return Number.isFinite(n) ? n.toFixed(2).replace('.', ',') : '';
  }

  return String(raw);
}

/**
 * Formulário genérico de cadastro do painel.
 *
 * Categorias, cupons, bairros, entregadores e promoções compartilham a mesma
 * mecânica: campos simples, um id oculto para edição e uma server action que
 * devolve ActionResult. Só o cadastro de produto, bem maior, tem tela própria.
 */
export function EntityFormModal({
  open,
  onClose,
  title,
  description,
  fields,
  record,
  action,
  submitLabel = 'Salvar',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  fields: FieldSpec[];
  record: Record<string, unknown> | null;
  action: (formData: FormData) => Promise<ActionResult>;
  submitLabel?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await action(formData);
      if (result.ok) onClose();
      else setError(result.error);
    });
  }

  if (!open) return null;

  const recordId = record?.id ? String(record.id) : '';

  return (
    <Modal open onClose={onClose} title={title} description={description}>
      <form onSubmit={handleSubmit}>
        {recordId ? <input type="hidden" name="id" value={recordId} /> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((spec) => {
            const raw = record ? record[spec.name] : undefined;
            const wrapper = spec.full || spec.type === 'textarea' ? 'sm:col-span-2' : undefined;

            if (spec.type === 'checkbox') {
              const checked =
                raw == null ? Boolean(spec.fallback) : Boolean(raw);
              return (
                <div key={spec.name} className={cn(wrapper)}>
                  <Toggle
                    name={spec.name}
                    label={spec.label}
                    hint={spec.hint}
                    defaultChecked={checked}
                  />
                </div>
              );
            }

            const value = inputValue(spec, raw);

            if (spec.type === 'image') {
              return (
                <div key={spec.name} className={cn(wrapper)}>
                  <ImageUpload
                    name={spec.name}
                    defaultValue={value}
                    label={spec.label}
                    hint={spec.hint}
                  />
                </div>
              );
            }

            return (
              <Field
                key={spec.name}
                label={spec.label}
                hint={spec.hint}
                required={spec.required}
                className={wrapper}
              >
                {spec.type === 'textarea' ? (
                  <Textarea
                    name={spec.name}
                    defaultValue={value}
                    required={spec.required}
                    placeholder={spec.placeholder}
                    maxLength={1200}
                  />
                ) : spec.type === 'select' ? (
                  <Select name={spec.name} defaultValue={value} required={spec.required}>
                    {(spec.options ?? []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    name={spec.name}
                    defaultValue={value}
                    required={spec.required}
                    placeholder={spec.placeholder}
                    type={
                      spec.type === 'number'
                        ? 'number'
                        : spec.type === 'date'
                          ? 'date'
                          : spec.type === 'datetime'
                            ? 'datetime-local'
                            : spec.type === 'color'
                              ? 'color'
                              : spec.type === 'url'
                                ? 'url'
                                : 'text'
                    }
                    inputMode={spec.type === 'money' ? 'decimal' : undefined}
                    className={spec.type === 'color' ? 'h-10 cursor-pointer p-1' : undefined}
                  />
                )}
              </Field>
            );
          })}
        </div>

        {error ? (
          <Notice tone="danger" className="mt-5">
            {error}
          </Notice>
        ) : null}

        <div className="mt-6 flex gap-2">
          <Button type="submit" className="flex-1" disabled={pending}>
            {pending ? 'Salvando...' : submitLabel}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
