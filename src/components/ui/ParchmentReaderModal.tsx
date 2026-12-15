import type { WishItem } from '../../types/wish';

export function WishText({wish}:{wish:WishItem}) {
  return <div className="break-words text-left font-serif text-xl text-[#233b32]">
    <h3 className="font-sans text-xs tracking-widest text-[#672030]">FROM</h3>
    <p className="mb-6 border-b border-[#b19667] py-2">{wish.author}</p>
    <h3 className="font-sans text-xs tracking-widest text-[#672030]">MY WISH</h3>
    <p className="whitespace-pre-wrap py-2">{wish.message}</p>
  </div>
}
