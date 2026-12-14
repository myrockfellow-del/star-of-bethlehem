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
  ornamentType: OrnamentType;
}

export interface CreateWishResult {
  newWish: WishItem;
  replacedWish: WishItem | null;
  allWishes: WishItem[];
}

export interface OrnamentMeta {
  type: OrnamentType;
  label: string;
  subtitle: string;
  accentColor: string;
}

export const ORNAMENT_OPTIONS: OrnamentMeta[] = [
  {
    type: 'gingerbread',
    label: '微笑薑餅人',
    subtitle: '焦糖羊毛氈＋糖霜滾邊',
    accentColor: '#B57445',
  },
  {
    type: 'stocking',
    label: '紅白條紋聖誕襪',
    subtitle: '針織毛線＋白絨毛襪口',
    accentColor: '#D93848',
  },
  {
    type: 'candy_cane',
    label: '胖嘟嘟拐杖糖',
    subtitle: '紅白長毛絨＋深綠蝴蝶結',
    accentColor: '#E63946',
  },
  {
    type: 'star',
    label: '閃亮絨毛小星星',
    subtitle: '蜂蜜金短絨毛＋暖黃微光',
    accentColor: '#FFBE0B',
  },
  {
    type: 'gift_box',
    label: '蝴蝶結小禮物盒',
    subtitle: '羊毛氈方盒＋金緞帶短腿',
    accentColor: '#2EC4B6',
  },
];

export interface FlightEvent {
  id: string;
  wish: WishItem;
  replacedWish: WishItem | null;
  slotIndex: number;
  startedAt: number;
}
