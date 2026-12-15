import {useEffect,useRef,type ReactNode} from 'react';
import {X} from 'lucide-react';

// A tiny two-ink winter landscape printed at the top of each letter.
function Woodcut(){
  return <svg aria-hidden="true" viewBox="0 0 240 74" className="woodcut">
    <circle cx="120" cy="39" r="30" fill="#e8bd70" opacity=".47"/>
    <path d="M120 0l2.2 15 8-5-5 8 13 2-13 2 5 8-8-5-2.2 15-2-15-8 5 5-8-13-2 13-2-5-8 8 5Z" fill="#ac7222"/>
    <path fill="#fff9ec" d="M63 56Q99 31 136 52T189 53L166 61H74Z"/>
    <g stroke="#b18240" fill="none" strokeWidth=".9"><path d="M3 59H66Q90 38 132 51T196 59H237M91 64q40-20 85-15M82 67q42-5 74 0"/></g>
    {[[53,58,.58],[68,60,.96],[83,58,.66],[96,55,.37],[149,55,.48],[166,59,1],[183,60,.68],[196,58,.38]].map(([x,y,s])=>
      <path key={x} transform={`translate(${x},${y}) scale(${s})`} fill="#18493f" d="M0-48L-7-30L-3-32L-11-19L-5-21L-15-6L-9-8L-17-1L-1-3V2H1V-3L16-1L9-9L14-6L5-21L10-19L3-32L7-30Z"/>)}
    <path d="M107 57V46l9-8 10 8V54Z" fill="#912037"/><path d="M104 47l12-11 12 11" stroke="#83253a" strokeWidth="2" fill="none"/>
    <path fill="#ffdf88" d="M111 47h4v5h-4zm7 0h4v5h-4z"/>
    {[32,50,87,147,183,211].map((x,i)=><path key={x} fill="#bb893d" transform={`translate(${x} ${[40,24,16,11,21,37][i]})`} d="M0-5L1-1L4 0L1 1L0 5L-1 1L-4 0L-1-1Z"/>)}
  </svg>
}

export function Letter({title,children,close,busy=false}:{title:string;children:ReactNode;close:()=>void;busy?:boolean}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog ref={ref} className="letter" aria-label={title} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <div className="folio">
      <button type="button" className="dismiss" disabled={busy} onClick={close} aria-label="Close"><X size={19}/></button>
      <Woodcut/>
      {children}
    </div>
  </dialog>
}
