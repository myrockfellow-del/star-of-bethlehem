import type { CreateWishInput, CreateWishResult, WishItem } from '../types/wish';

export const MAX_STORED_WISHES = 10;
async function request<T>(input?: CreateWishInput): Promise<T> {
  const response = await fetch('/api/wishes', {
    cache: 'no-store', signal: AbortSignal.timeout(10000),
    method: input ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: input ? JSON.stringify(input) : undefined,
  });
  if (!response.ok) throw new Error('Tree unavailable');
  return response.json();
}
export const wishRepository = {
  getAllWishes: () => request<WishItem[]>(),
  addWish: (input: CreateWishInput) => request<CreateWishResult>(input),
};
