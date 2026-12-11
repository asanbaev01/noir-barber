import type { Query, QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { z } from 'zod';
import type { Paginated } from '@noir/shared';

export const pageQuery = (defaultLimit: number, maxLimit: number) =>
  z.object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(maxLimit).default(defaultLimit),
  });

/** Offset pagination with an exact total (aggregation count). Fine at a barbershop's data volume. */
export async function paginate<T>(
  query: Query,
  { page, limit }: { page: number; limit: number },
  map: (doc: QueryDocumentSnapshot) => T,
): Promise<Paginated<T>> {
  const [countSnap, pageSnap] = await Promise.all([
    query.count().get(),
    query
      .offset((page - 1) * limit)
      .limit(limit)
      .get(),
  ]);
  const total = countSnap.data().count;
  return { data: pageSnap.docs.map(map), meta: { page, limit, total, pages: Math.ceil(total / limit) } };
}
