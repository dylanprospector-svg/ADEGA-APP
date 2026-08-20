'use client';

import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { useRef, useState, useTransition } from 'react';
import { uploadImage } from '@/app/admin/(painel)/actions';
import { Input, Notice, cn } from '@/components/ui';

/**
 * Envio de imagem do computador.
 *
 * O arquivo sobe assim que é escolhido e o campo oculto passa a carregar a URL
 * devolvida — então o formulário que envolve este componente continua sendo um
 * form comum, com um input de texto por baixo.
 *
 * Também aceita colar uma URL externa: quem já tem a foto hospedada em outro
 * lugar não precisa subir de novo.
 */
export function ImageUpload({
  name,
  defaultValue,
  folder = 'produtos',
  label = 'Enviar imagem',
  hint,
  aspect = 'square',
}: {
  name: string;
  defaultValue?: string | null;
  folder?: 'produtos' | 'marca';
  label?: string;
  hint?: string;
  aspect?: 'square' | 'wide' | 'logo';
}) {
  const [url, setUrl] = useState(defaultValue ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);

    const formData = new FormData();
    formData.set('file', file);
    formData.set('folder', folder);

    startTransition(async () => {
      const result = await uploadImage(formData);
      if (result.ok) setUrl(result.url);
      else setError(result.error);
      // Permite reenviar o mesmo arquivo depois de um erro.
      if (inputRef.current) inputRef.current.value = '';
    });
  }

  const frame = {
    square: 'aspect-square w-28',
    wide: 'aspect-[16/7] w-full max-w-md',
    logo: 'size-24',
  }[aspect];

  return (
    <div>
      <span className="mb-2 block text-xs font-bold tracking-wide text-ink/75 uppercase">
        {label}
      </span>

      {/* O valor que o formulário realmente envia. */}
      <input type="hidden" name={name} value={url} readOnly />

      <div className="flex flex-wrap items-start gap-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={pending}
          aria-label={url ? 'Trocar imagem' : 'Escolher imagem do computador'}
          className={cn(
            'relative shrink-0 overflow-hidden rounded-card border-2 border-dashed border-hairline bg-field transition-colors',
            'hover:border-accent/60 disabled:cursor-wait',
            frame,
          )}
        >
          {url ? (
            // Preview cru: a imagem pode estar em qualquer host, e aqui não vale
            // a pena passar pelo otimizador.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="size-full object-cover" />
          ) : (
            <span className="flex size-full flex-col items-center justify-center gap-1.5 text-muted-soft">
              <ImagePlus size={22} strokeWidth={2} />
              <span className="text-[0.625rem] font-bold uppercase">Escolher</span>
            </span>
          )}

          {pending ? (
            <span className="absolute inset-0 flex items-center justify-center bg-surface/80">
              <Loader2 size={20} className="animate-spin text-accent" />
            </span>
          ) : null}
        </button>

        <div className="min-w-52 flex-1">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-pill bg-accent/12 px-4 py-2 text-xs font-bold text-accent transition-colors hover:bg-accent/20 disabled:opacity-50"
            >
              <Upload size={13} strokeWidth={2.5} />
              {pending ? 'Enviando...' : url ? 'Trocar' : 'Escolher do computador'}
            </button>

            {url && !pending ? (
              <button
                type="button"
                onClick={() => setUrl('')}
                className="inline-flex items-center gap-2 rounded-pill px-3 py-2 text-xs font-bold text-muted transition-colors hover:bg-ink/6 hover:text-red-600"
              >
                <Trash2 size={13} strokeWidth={2.5} />
                Remover
              </button>
            ) : null}
          </div>

          <Input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="ou cole o link de uma imagem"
            className="mt-2.5 text-xs"
            aria-label="Link da imagem"
          />

          {hint ? <p className="mt-1.5 text-xs text-muted-soft">{hint}</p> : null}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />

      {error ? (
        <Notice tone="danger" className="mt-3">
          {error}
        </Notice>
      ) : null}
    </div>
  );
}
