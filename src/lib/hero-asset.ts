import 'server-only';
import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * Mídia do hero da landing page.
 *
 * A loja pode trocar a arte de capa apenas colocando um arquivo em /public:
 *   public/hero.mp4  -> vídeo de fundo (tem prioridade)
 *   public/hero.jpg  -> imagem de fundo (ou .png / .webp)
 * Sem nenhum dos dois, o hero usa a composição em SVG desenhada no código.
 */
export type HeroAsset =
  | { kind: 'video'; src: string }
  | { kind: 'image'; src: string }
  | { kind: 'illustration' };

const CANDIDATES: { kind: 'video' | 'image'; file: string }[] = [
  { kind: 'video', file: 'hero.mp4' },
  { kind: 'video', file: 'hero.webm' },
  { kind: 'image', file: 'hero.jpg' },
  { kind: 'image', file: 'hero.jpeg' },
  { kind: 'image', file: 'hero.png' },
  { kind: 'image', file: 'hero.webp' },
];

export function getHeroAsset(): HeroAsset {
  const publicDir = path.join(process.cwd(), 'public');

  for (const candidate of CANDIDATES) {
    if (existsSync(path.join(publicDir, candidate.file))) {
      return { kind: candidate.kind, src: `/${candidate.file}` } as HeroAsset;
    }
  }

  return { kind: 'illustration' };
}

/**
 * Converte a URL enviada pelo painel em mídia de capa.
 * Vercel serve /public somente leitura, então em produção a capa precisa vir
 * do Storage — este é o caminho principal; o arquivo em /public é fallback
 * para desenvolvimento.
 */
export function heroAssetFromUrl(url: string): HeroAsset {
  return /\.(mp4|webm)(\?|#|$)/i.test(url) ? { kind: 'video', src: url } : { kind: 'image', src: url };
}
