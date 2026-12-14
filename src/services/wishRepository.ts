import type { CreateWishInput, CreateWishResult, WishItem } from '../types/wish';

export const MAX_STORED_WISHES = 50;
export const MAX_TREE_ORNAMENTS = 10;

const STORAGE_KEY = 'star_of_bethlehem_wishes_v1';

const BASE_TIME = Date.now() - 1000 * 60 * 60 * 24;

const SEED_WISHES: WishItem[] = [
  {
    id: 'wish_seed_01',
    slotIndex: 0,
    isOnTree: true,
    author: 'Charis',
    message: '希望聖誕老公公送我一隻會唱歌的小企鵝，也祝大家平安喜樂！',
    ornamentType: 'gingerbread',
    createdAt: BASE_TIME + 1000 * 60 * 10,
  },
  {
    id: 'wish_seed_02',
    slotIndex: 1,
    isOnTree: true,
    author: '小星',
    message: '願新的一年像伯利恆之星一樣，溫柔照亮每個正在努力的人。',
    ornamentType: 'star',
    createdAt: BASE_TIME + 1000 * 60 * 20,
  },
  {
    id: 'wish_seed_03',
    slotIndex: 2,
    isOnTree: true,
    author: 'Momo',
    message: '今年冬天想要喝好多杯肉桂熱可可，和家人一起平安過節！',
    ornamentType: 'stocking',
    createdAt: BASE_TIME + 1000 * 60 * 30,
  },
  {
    id: 'wish_seed_04',
    slotIndex: 3,
    isOnTree: true,
    author: 'Lucas',
    message: '希望每天都能像溜冰場上的胖雪人一樣無憂無慮地轉圈圈。',
    ornamentType: 'candy_cane',
    createdAt: BASE_TIME + 1000 * 60 * 40,
  },
  {
    id: 'wish_seed_05',
    slotIndex: 4,
    isOnTree: true,
    author: '阿毛',
    message: '祝遠方的朋友們身體健康、睡得好、吃得飽，聖誕快樂！',
    ornamentType: 'gift_box',
    createdAt: BASE_TIME + 1000 * 60 * 50,
  },
  {
    id: 'wish_seed_06',
    slotIndex: 5,
    isOnTree: true,
    author: 'Yuna',
    message: '願所有等待的禱告，都在最美的時刻開花結果。',
    ornamentType: 'star',
    createdAt: BASE_TIME + 1000 * 60 * 60,
  },
  {
    id: 'wish_seed_07',
    slotIndex: 6,
    isOnTree: true,
    author: '豆豆',
    message: '希望明年能去紐約洛克菲勒中心親眼看看那棵五彩大聖誕樹！',
    ornamentType: 'gingerbread',
    createdAt: BASE_TIME + 1000 * 60 * 70,
  },
  {
    id: 'wish_seed_08',
    slotIndex: 7,
    isOnTree: true,
    author: 'Hannah',
    message: '謝謝今年遇見的每一位貴人，願溫暖的恩典常伴左右。',
    ornamentType: 'stocking',
    createdAt: BASE_TIME + 1000 * 60 * 80,
  },
  {
    id: 'wish_seed_09',
    slotIndex: 8,
    isOnTree: true,
    author: '小鹿班比',
    message: '許願所有毛小孩都有暖呼呼的被窩與吃不完的小零食！',
    ornamentType: 'gift_box',
    createdAt: BASE_TIME + 1000 * 60 * 90,
  },
  {
    id: 'wish_seed_10',
    slotIndex: 9,
    isOnTree: true,
    author: 'Noah',
    message: 'Merry Christmas! 願平安與喜樂充滿這座冬日小鎮。',
    ornamentType: 'candy_cane',
    createdAt: BASE_TIME + 1000 * 60 * 100,
  },
  // 2 additional archived wishes (total 12 initially) so 50-wish reader & shuffle shine immediately
  {
    id: 'wish_seed_11',
    slotIndex: null,
    isOnTree: false,
    author: '肉桂捲',
    message: '希望冬天的每一場雪都像棉花糖一樣軟綿綿！',
    ornamentType: 'gingerbread',
    createdAt: BASE_TIME + 1000 * 60 * 5,
  },
  {
    id: 'wish_seed_12',
    slotIndex: null,
    isOnTree: false,
    author: 'Grace',
    message: '願這張立體賀卡把最暖的星光送到每個打開網址的人心裡。',
    ornamentType: 'star',
    createdAt: BASE_TIME + 1000 * 60 * 2,
  },
];

/**
 * Abstract repository interface — swap to FirebaseWishRepository or SupabaseWishRepository
 * later without modifying any UI or 3D scene components.
 */
export interface WishRepository {
  getAllWishes(): WishItem[];
  addWish(input: CreateWishInput): CreateWishResult;
  shuffleTreeWishes(): WishItem[];
  resetDemoWishes(): WishItem[];
}

function generateWishId(): string {
  const rand = Math.random().toString(16).slice(2, 8);
  return `wish_${rand}`;
}

function loadRawWishes(): WishItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...SEED_WISHES];
    const parsed = JSON.parse(raw) as WishItem[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...SEED_WISHES];
    }
    return parsed;
  } catch {
    return [...SEED_WISHES];
  }
}

function saveRawWishes(wishes: WishItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export const wishRepository: WishRepository = {
  getAllWishes(): WishItem[] {
    const wishes = loadRawWishes();
    return [...wishes].sort((a, b) => b.createdAt - a.createdAt);
  },

  addWish(input: CreateWishInput): CreateWishResult {
    const current = loadRawWishes();
    const onTree = current.filter((w) => w.isOnTree && w.slotIndex !== null);

    let assignedSlot: number;
    let replacedWish: WishItem | null = null;

    if (onTree.length < MAX_TREE_ORNAMENTS) {
      const usedSlots = new Set(onTree.map((w) => w.slotIndex));
      assignedSlot = 0;
      for (let i = 0; i < MAX_TREE_ORNAMENTS; i++) {
        if (!usedSlots.has(i)) {
          assignedSlot = i;
          break;
        }
      }
    } else {
      // FIFO: find the oldest wish currently hanging on the tree
      const oldestOnTree = [...onTree].sort((a, b) => a.createdAt - b.createdAt)[0];
      assignedSlot = oldestOnTree.slotIndex ?? 0;
      replacedWish = { ...oldestOnTree };
    }

    const updated = current.map((w) => {
      if (replacedWish && w.id === replacedWish.id) {
        return { ...w, isOnTree: false, slotIndex: null };
      }
      return w;
    });

    const newWish: WishItem = {
      id: generateWishId(),
      slotIndex: assignedSlot,
      isOnTree: true,
      author: input.author.trim() || '匿名旅人',
      message: input.message.trim(),
      ornamentType: input.ornamentType,
      createdAt: Date.now(),
    };

    updated.push(newWish);

    // Enforce 50-wish backend cap: drop oldest createdAt records (preferring off-tree)
    updated.sort((a, b) => b.createdAt - a.createdAt);
    while (updated.length > MAX_STORED_WISHES) {
      const offTreeIdx = [...updated].reverse().findIndex((w) => !w.isOnTree);
      if (offTreeIdx !== -1) {
        updated.splice(updated.length - 1 - offTreeIdx, 1);
      } else {
        updated.pop();
      }
    }

    saveRawWishes(updated);
    return {
      newWish,
      replacedWish,
      allWishes: updated,
    };
  },

  shuffleTreeWishes(): WishItem[] {
    const current = loadRawWishes();
    const indices = current.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const chosenSet = new Map<number, number>();
    const count = Math.min(MAX_TREE_ORNAMENTS, indices.length);
    for (let s = 0; s < count; s++) {
      chosenSet.set(indices[s], s);
    }

    const updated = current.map((w, idx) => {
      const slot = chosenSet.get(idx);
      if (slot !== undefined) {
        return { ...w, isOnTree: true, slotIndex: slot };
      }
      return { ...w, isOnTree: false, slotIndex: null };
    });

    updated.sort((a, b) => b.createdAt - a.createdAt);
    saveRawWishes(updated);
    return updated;
  },

  resetDemoWishes(): WishItem[] {
    const fresh = [...SEED_WISHES];
    saveRawWishes(fresh);
    return fresh.sort((a, b) => b.createdAt - a.createdAt);
  },
};
