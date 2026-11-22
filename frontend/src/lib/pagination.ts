import type { Page } from '@/types/api';

/** Fetch every API page, including empty and legacy array responses. */
export async function fetchAllPages<T extends { id: string }>(load: (page: number) => Promise<Page<T> | T[]>): Promise<T[]> {
  const first = await load(1);
  if (Array.isArray(first)) return first;
  const remaining = await Promise.all(Array.from({ length: Math.max(0, first.pages - 1) }, (_, index) => load(index + 2)));
  const items = [first.items, ...remaining.map(page => Array.isArray(page) ? page : page.items)].flat();
  return [...new Map(items.map(item => [item.id, item])).values()];
}
