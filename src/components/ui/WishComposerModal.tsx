import { WishText } from './ParchmentReaderModal';
import { useEffect, useRef, useState } from 'react';
import type { CreateWishInput, WishItem } from '../../types/wish';

export function WishCard({wish,onClose,onSubmit,step}:{
  wish: WishItem | null;
  onClose: () => void;
  onSubmit: (input:CreateWishInput) => Promise<void>;
  step: (direction:number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  useEffect(()=>{
    const el = dialog.current!;
    el.showModal();
    return ()=> el.close();
  },[]);
  const action = 'cursor-pointer rounded-full bg-[#841832] px-5 py-3 text-sm font-bold text-[#fff2ce] disabled:opacity-50';
  const line = 'block w-full border-b border-[#b19667] py-2 font-serif text-xl text-[#233b32] outline-offset-4';
  return <dialog ref={dialog} onCancel={e=>{e.preventDefault(); if(!busy) onClose()}}
    className="fixed inset-0 m-auto max-h-[92dvh] w-[min(92vw,26rem)] rounded-xl bg-[#fff7e6] p-3 text-[#672030] shadow-2xl backdrop:bg-[#070e23]/75">
    <form onSubmit={async e=>{
      e.preventDefault();
      if(wish || busy) return;
      const data = new FormData(e.currentTarget);
      const author = String(data.get('author')).trim();
      const message = String(data.get('message')).trim();
      if(!author || !message || !data.has('publish')) return setError('Please enter a name and a wish, then confirm sharing.');
      setBusy(true);
      try {await onSubmit({author,message,isPublic:true})}
      catch {setError('We could not confirm delivery. Check the tree before trying again.');setBusy(false)}
    }}>
      <section className="relative rounded border border-[#be9957] p-6">
        <button type="button" className="absolute right-1 top-1 size-10 cursor-pointer text-xl" aria-label="Close" disabled={busy} onClick={onClose}>×</button>
        <div aria-hidden className="text-center text-3xl text-[#ae802f]">✦</div>
        <h2 className="mb-7 text-center font-serif text-3xl tracking-[.14em]">TO SANTA</h2>
        {wish ? <WishText wish={wish}/> : <>
        <label className="block text-xs font-bold tracking-widest">FROM
          <input required name="author" placeholder="Your nickname" className={line} maxLength={24} />
        </label>
        <label className="mt-6 block text-xs font-bold tracking-widest">MY WISH
          <textarea required name="message" rows={4} placeholder="This Christmas, I wish…" className={line} maxLength={240}/>
        </label>
        </>}
      </section>
      {wish ? <div className="flex justify-between p-3">
        <button className={action} type="button" onClick={()=>step(-1)}>← Previous</button>
        <button className={action} type="button" onClick={()=>step(1)}>Next →</button>
      </div> : <div className="grid gap-4 p-4">
        <label className="flex items-start gap-3 text-sm leading-5">
          <input required type="checkbox" name="publish" className="mt-1 size-4 shrink-0 accent-[#841832]"/>
          I understand that my name and wish will be public for everyone to read. I won’t include private details.
        </label>
        {error && <p role="alert">{error}</p>}
        <button className={action} disabled={busy}>{busy?'Sending…':'Hang my wish'}</button>
      </div>}
    </form>
  </dialog>
}
