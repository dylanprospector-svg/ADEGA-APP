'use client';

import { Eye, EyeOff, KeyRound, UserPlus, Users } from 'lucide-react';
import { useActionState, useState } from 'react';
import { Button, Field, Input, Notice, cn } from '@/components/ui';
import { loginOwner, loginStaff, requestStaffAccount } from './actions';

type Tab = 'owner' | 'staff' | 'signup';

const TABS: { id: Tab; label: string; icon: typeof KeyRound }[] = [
  { id: 'owner', label: 'Dono', icon: KeyRound },
  { id: 'staff', label: 'Funcionário', icon: Users },
  { id: 'signup', label: 'Criar conta', icon: UserPlus },
];

function PasswordInput({
  name,
  placeholder,
  autoComplete,
}: {
  name: string;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        name={name}
        type={visible ? 'text' : 'password'}
        required
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-card p-1.5 text-ink/45 transition-colors hover:text-ink"
      >
        {visible ? <EyeOff size={15} strokeWidth={1.5} /> : <Eye size={15} strokeWidth={1.5} />}
      </button>
    </div>
  );
}

export function LoginForm({ next }: { next: string | null }) {
  const [tab, setTab] = useState<Tab>('owner');

  const [ownerState, ownerAction, ownerPending] = useActionState(loginOwner, { error: null });
  const [staffState, staffAction, staffPending] = useActionState(loginStaff, { error: null });
  const [signupState, signupAction, signupPending] = useActionState(requestStaffAccount, {
    error: null,
    success: null,
  });

  return (
    <div>
      <div className="mb-6 grid grid-cols-3 gap-1 rounded-card border border-hairline p-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-[3px] px-2 py-2 text-xs font-medium tracking-wide transition-colors',
              tab === item.id ? 'bg-accent/15 text-accent' : 'text-ink/60 hover:text-ink',
            )}
          >
            <item.icon size={13} strokeWidth={1.75} />
            {item.label}
          </button>
        ))}
      </div>

      {/* --- Dono: senha mestre ------------------------------------------- */}
      {tab === 'owner' ? (
        <form action={ownerAction}>
          <input type="hidden" name="proximo" value={next ?? ''} />

          <Field label="Senha mestre" required>
            <PasswordInput
              name="password"
              placeholder="Senha do dono da loja"
              autoComplete="current-password"
            />
          </Field>

          {ownerState.error ? (
            <Notice tone="danger" className="mt-4">
              {ownerState.error}
            </Notice>
          ) : null}

          <Button type="submit" size="lg" className="mt-5 w-full" disabled={ownerPending}>
            {ownerPending ? 'Entrando...' : 'Entrar como dono'}
          </Button>

          <p className="mt-4 text-xs leading-relaxed text-muted-soft">
            Acesso completo: pedidos, produtos, estoque, cupons, configurações e gestão da equipe.
          </p>
        </form>
      ) : null}

      {/* --- Funcionário -------------------------------------------------- */}
      {tab === 'staff' ? (
        <form action={staffAction}>
          <input type="hidden" name="proximo" value={next ?? ''} />

          <div className="grid gap-4">
            <Field label="Usuário" required>
              <Input
                name="username"
                required
                autoComplete="username"
                placeholder="seu.usuario"
                className="lowercase"
              />
            </Field>

            <Field label="Senha" required>
              <PasswordInput name="password" autoComplete="current-password" />
            </Field>
          </div>

          {staffState.error ? (
            <Notice tone="danger" className="mt-4">
              {staffState.error}
            </Notice>
          ) : null}

          <Button type="submit" size="lg" className="mt-5 w-full" disabled={staffPending}>
            {staffPending ? 'Entrando...' : 'Entrar'}
          </Button>

          <p className="mt-4 text-xs leading-relaxed text-muted-soft">
            O nível de acesso é definido pelo dono. Contas de reposição visualizam e alteram
            somente o estoque.
          </p>
        </form>
      ) : null}

      {/* --- Criar conta -------------------------------------------------- */}
      {tab === 'signup' ? (
        <form action={signupAction}>
          {signupState.success ? (
            <Notice tone="positive">{signupState.success}</Notice>
          ) : (
            <>
              <div className="grid gap-4">
                <Field label="Nome completo" required>
                  <Input name="name" required minLength={2} maxLength={90} autoComplete="name" />
                </Field>

                <Field
                  label="Usuário"
                  required
                  hint="Letras minúsculas, números, ponto, hífen ou sublinhado."
                >
                  <Input
                    name="username"
                    required
                    pattern="[a-z0-9._\-]{3,32}"
                    autoComplete="username"
                    placeholder="seu.usuario"
                    className="lowercase"
                  />
                </Field>

                <Field label="Senha" required hint="Mínimo de 8 caracteres.">
                  <PasswordInput name="password" autoComplete="new-password" />
                </Field>

                <Field label="Confirmar senha" required>
                  <PasswordInput name="password_confirm" autoComplete="new-password" />
                </Field>
              </div>

              {signupState.error ? (
                <Notice tone="danger" className="mt-4">
                  {signupState.error}
                </Notice>
              ) : null}

              <Button type="submit" size="lg" className="mt-5 w-full" disabled={signupPending}>
                {signupPending ? 'Enviando...' : 'Solicitar acesso'}
              </Button>

              <p className="mt-4 text-xs leading-relaxed text-muted-soft">
                A conta fica pendente até o dono aprovar e definir o nível de acesso.
              </p>
            </>
          )}
        </form>
      ) : null}
    </div>
  );
}
