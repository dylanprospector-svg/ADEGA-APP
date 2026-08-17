import 'server-only';
import { supabaseAdmin, supabasePublic } from './supabase';
import type { Review } from './types';

export type ReviewSummary = {
  reviews: Review[];
  average: number;
  total: number;
};

/** Avaliações aprovadas, para exibição pública. */
export async function getApprovedReviews(limit = 9): Promise<ReviewSummary> {
  const client = supabaseAdmin() ?? supabasePublic();
  if (!client) return { reviews: [], average: 0, total: 0 };

  const { data, error } = await client
    .from('reviews')
    .select('*')
    .eq('is_approved', true)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) return { reviews: [], average: 0, total: 0 };

  const reviews = data as Review[];
  const total = reviews.length;
  const average =
    total === 0 ? 0 : reviews.reduce((sum, review) => sum + review.rating, 0) / total;

  return { reviews, average: Math.round(average * 10) / 10, total };
}
