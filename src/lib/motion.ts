/**
 * Atraso escalonado do scroll reveal, com teto para listas longas não ficarem
 * lentas. Vive fora do componente client porque também é calculado no servidor,
 * ao montar as grades de produto.
 */
export function stagger(index: number, step = 55, max = 420): number {
  return Math.min(index * step, max);
}
