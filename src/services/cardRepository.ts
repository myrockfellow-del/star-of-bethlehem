import type { FriendCharacterId } from '../components/ui/PostcardArtwork';

export type FriendCardTheme = 'vellum' | 'velvet';

export interface FriendCard {
  id: string;
  toName: string;
  fromName: string;
  message: string;
  verseIndex: number;
  characterId: FriendCharacterId;
  theme: FriendCardTheme;
  createdAt: number;
}

export interface CreateFriendCardInput {
  toName: string;
  fromName: string;
  message: string;
  verseIndex: number;
  characterId: FriendCharacterId;
  theme: FriendCardTheme;
}

export const cardRepository = {
  async createCard(input: CreateFriendCardInput): Promise<FriendCard> {
    const res = await fetch('/api/cards', {
      method: 'POST',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      throw new Error(res.status === 429 ? 'Too many cards right now. Try again shortly.' : 'Unable to send card');
    }
    return res.json();
  },

  async getCard(id: string): Promise<FriendCard | null> {
    const res = await fetch(`/api/cards/${encodeURIComponent(id)}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Card unavailable');
    return res.json();
  },
};

/** Builds a clean shareable link that automatically launches external Safari/Chrome from LINE */
export function buildFriendShareUrl(cardId: string): string {
  const url = new URL(window.location.origin + '/');
  url.searchParams.set('card', cardId);
  url.searchParams.set('openExternalBrowser', '1');
  return url.toString();
}

/** Builds a LINE one-tap share URL with warm invitation text + friend card link */
export function buildLineShareUrl(card: FriendCard): string {
  const shareUrl = buildFriendShareUrl(card.id);
  const text = `✨ Merry Christmas, ${card.toName}! ${card.fromName} sent you a 3D Christmas postcard:\n${shareUrl}`;
  return `https://line.me/R/share?text=${encodeURIComponent(text)}`;
}
