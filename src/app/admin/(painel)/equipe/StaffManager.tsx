'use client';

import { Check, KeyRound, ShieldX, Trash2, UserCheck, Users } from 'lucide-react';
import { useState, useTransition } from 'react';
import {
  approveStaff,
  deleteStaff,
  resetStaffPassword,
  setStaffRole,
  setStaffStatus,
} from '@/app/admin/(painel)/actions';
import { ActionButton } from '@/components/admin/ActionButton';
import { DataTable, Td } from '@/components/admin/DataTable';
import { Modal } from '@/components/Modal';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Notice,
  PageHeading,
  Select,
} from '@/components/ui';
import { ROLE_LABELS } from '@/lib/brand';
import { formatDateTime } from '@/lib/format';
import type { Staff } from '@/lib/types';

const ROLE_OPTIONS = [
  { value: 'stock', label: 'Estoque (acesso restrito)' },
  { value: 'manager', label: 'Gerente (acesso completo)' },
  { value: 'owner', label: 'Dono (acesso completo + equipe)' },
];

/** Seletor de nível que salva na hora. */
function RoleSelect({ staff }: { staff: Staff }) {
  const [value, setValue] = useState<string>(staff.role);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(next: string) {
    const previous = value;
    setValue(next);
    setError(null);
    startTransition(async () => {
      const result = await setStaffRole(staff.id, next);
      if (!result.ok) {
        setError(result.error);
        setValue(previous);
      }
    });
  }

  return (
    <>
      <Select
        value={value}
        onChange={(event) => change(event.target.value)}
        disabled={pending}
        aria-label={`Nível de acesso de ${staff.name}`}
        className="min-w-52 text-xs"
      >
        {ROLE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      {error ? (
        <Notice tone="danger" className="mt-2">
          {error}
        </Notice>
      ) : null}
    </>
  );
}

/** Aprovação da conta pendente, já definindo o nível de acesso. */
function ApproveRow({ staff }: { staff: Staff }) {
  const [role, setRole] = useState('stock');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={role}
        onChange={(event) => setRole(event.target.value)}
        aria-label={`Nível de acesso para ${staff.name}`}
        className="min-w-52 text-xs"
      >
        {ROLE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      <ActionButton action={() => approveStaff(staff.id, role)} variant="primary" size="sm">
        <Check size={13} strokeWidth={2} />
        Aprovar
      </ActionButton>

      <ActionButton
        action={() => deleteStaff(staff.id)}
        variant="danger"
        size="sm"
        confirm={`Recusar e excluir a solicitação de "${staff.name}"?`}
      >
        Recusar
      </ActionButton>
    </div>
  );
}

function PasswordModal({ staff, onClose }: { staff: Staff | null; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!staff) return null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await resetStaffPassword(formData);
      if (result.ok) setDone(result.message ?? 'Senha redefinida.');
      else setError(result.error);
    });
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`Redefinir senha · ${staff.name}`}
      description="A senha antiga deixa de funcionar imediatamente."
      size="sm"
    >
      {done ? (
        <>
          <Notice tone="positive">{done}</Notice>
          <Button className="mt-5 w-full" onClick={onClose}>
            Fechar
          </Button>
        </>
      ) : (
        <form onSubmit={handleSubmit}>
          <input type="hidden" name="id" value={staff.id} />

          <Field label="Nova senha" required hint="Mínimo de 8 caracteres.">
            <Input name="password" type="text" required minLength={8} autoFocus />
          </Field>

          {error ? (
            <Notice tone="danger" className="mt-4">
              {error}
            </Notice>
          ) : null}

          <div className="mt-5 flex gap-2">
            <Button type="submit" className="flex-1" disabled={pending}>
              {pending ? 'Salvando...' : 'Redefinir senha'}
            </Button>
            <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export function StaffManager({ staff }: { staff: Staff[] }) {
  const [resetting, setResetting] = useState<Staff | null>(null);

  const pending = staff.filter((member) => member.status === 'pending');
  const active = staff.filter((member) => member.status !== 'pending');

  return (
    <>
      <PageHeading
        title="Equipe"
        description="Aprovação de contas novas e definição do nível de acesso de cada funcionário."
      />

      <Card className="mb-8 border-accent/25 p-5">
        <h2 className="font-display text-lg">Como funcionam os níveis</h2>
        <ul className="mt-3 space-y-2 text-sm text-muted">
          <li>
            <strong className="font-medium text-ink/85">Estoque</strong> — vê e altera apenas
            estoque e disponibilidade de produtos. Não acessa pedidos, preços, custos, cupons nem
            configurações.
          </li>
          <li>
            <strong className="font-medium text-ink/85">Gerente</strong> — acesso completo à
            operação: pedidos, PDV, catálogo, promoções, cupons, cadastros e configurações.
          </li>
          <li>
            <strong className="font-medium text-ink/85">Dono</strong> — tudo do gerente, mais a
            gestão desta página. O login por senha mestre sempre entra neste nível.
          </li>
        </ul>
      </Card>

      <section className="mb-10">
        <h2 className="mb-4 flex items-center gap-2 font-display text-xl">
          Aguardando aprovação
          {pending.length > 0 ? <Badge tone="accent">{pending.length}</Badge> : null}
        </h2>

        {pending.length === 0 ? (
          <Card className="p-6 text-sm text-muted">
            Nenhuma solicitação pendente. Contas novas são criadas pela aba &ldquo;Criar
            conta&rdquo; na tela de login e aparecem aqui.
          </Card>
        ) : (
          <div className="space-y-3">
            {pending.map((member) => (
              <Card key={member.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-sm text-ink/90">{member.name}</p>
                  <p className="font-mono text-xs text-muted">{member.username}</p>
                  <p className="mt-1 text-xs text-muted-soft">
                    Solicitado em {formatDateTime(member.created_at)}
                  </p>
                </div>
                <ApproveRow staff={member} />
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 font-display text-xl">Contas da equipe</h2>

        {active.length === 0 ? (
          <EmptyState
            icon={<Users size={28} strokeWidth={1.25} />}
            title="Nenhuma conta cadastrada"
            description="Enquanto não houver contas de funcionário, o acesso é feito apenas pela senha mestre do dono."
          />
        ) : (
          <DataTable
            headers={[
              'Funcionário',
              'Nível de acesso',
              'Situação',
              'Último acesso',
              { label: 'Ações', align: 'right' },
            ]}
          >
            {active.map((member) => (
              <tr key={member.id} className="transition-colors hover:bg-ink/4">
                <Td>
                  <span className="block text-ink/90">{member.name}</span>
                  <span className="block font-mono text-xs text-muted">{member.username}</span>
                </Td>

                <Td>
                  <RoleSelect staff={member} />
                </Td>

                <Td>
                  {member.status === 'active' ? (
                    <Badge tone="positive">
                      <UserCheck size={11} strokeWidth={2} />
                      Ativa
                    </Badge>
                  ) : (
                    <Badge tone="danger">
                      <ShieldX size={11} strokeWidth={2} />
                      Desativada
                    </Badge>
                  )}
                  <span className="mt-1 block text-xs text-muted-soft">
                    {ROLE_LABELS[member.role] ?? member.role}
                  </span>
                </Td>

                <Td className="text-xs whitespace-nowrap text-muted">
                  {member.last_login_at ? formatDateTime(member.last_login_at) : 'Nunca entrou'}
                </Td>

                <Td align="right">
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setResetting(member)}
                      title="Redefinir senha"
                    >
                      <KeyRound size={13} strokeWidth={1.75} />
                    </Button>

                    <ActionButton
                      action={() =>
                        setStaffStatus(member.id, member.status === 'active' ? 'disabled' : 'active')
                      }
                      variant={member.status === 'active' ? 'danger' : 'outline'}
                      confirm={
                        member.status === 'active'
                          ? `Desativar o acesso de "${member.name}"? A conta é mantida, mas o login deixa de funcionar.`
                          : undefined
                      }
                    >
                      {member.status === 'active' ? 'Desativar' : 'Ativar'}
                    </ActionButton>

                    <ActionButton
                      action={() => deleteStaff(member.id)}
                      variant="danger"
                      confirm={`Excluir definitivamente a conta de "${member.name}"?`}
                      title="Excluir conta"
                    >
                      <Trash2 size={13} strokeWidth={1.75} />
                    </ActionButton>
                  </div>
                </Td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>

      <PasswordModal staff={resetting} onClose={() => setResetting(null)} />
    </>
  );
}
