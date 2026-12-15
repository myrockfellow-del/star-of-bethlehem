import type {WishItem} from '../../types/wish';

export function WishText({wish}:{wish:WishItem}){
  return <div aria-live="polite" aria-atomic="true">
    <div key={wish.id} className="ink">
      <h3 className="field">FROM</h3><p dir="auto">{wish.author}</p>
      <h3 className="field">MY WISH</h3><p dir="auto">{wish.message}</p>
    </div>
  </div>
}
