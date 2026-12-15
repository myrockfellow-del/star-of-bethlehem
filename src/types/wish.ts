export type OrnamentType =
  | 'gingerbread'
  | 'stocking'
  | 'candy_cane'
  | 'star'
  | 'gift_box';

export interface WishItem {
  id: string;
  slotIndex: number | null;
  isOnTree: boolean;
  author: string;
  message: string;
  ornamentType: OrnamentType;
  createdAt: number;
}

export interface CreateWishInput {
  author: string;
  message: string;
  isPublic: true;
}

export interface CreateWishResult {
  newWish: WishItem;
  replacedWish: WishItem | null;
  allWishes: WishItem[];
}


export interface FlightEvent {
  id: string;
  wish: WishItem;
  replacedWish: WishItem | null;
  slotIndex: number;
  startedAt: number;
}
