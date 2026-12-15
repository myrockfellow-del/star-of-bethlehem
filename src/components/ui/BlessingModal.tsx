import {saveBlessing} from "../../utils/blessingCard";
import {useEffect,useState} from 'react';
import {Copy,Check} from 'lucide-react';
import type {BlessingVerse} from '../../constants/blessings';
import {Letter} from './Letter';

export function BlessingModal({open,author,verse,onClose}:{
  open:boolean;author:string;verse:BlessingVerse|null;onClose:()=>void;
}){
  const [status,setStatus]=useState('');
  useEffect(()=>{setStatus('')},[open]);
  if(!open||!verse)return null;
  async function copy(){
    if(!verse)return;
    try{
      await navigator.clipboard.writeText(`Merry Christmas, ${author}!\n${verse.text} — ${verse.ref}`);
      setStatus('Copied');
    }catch{setStatus('Select the blessing to copy it.')}
  }
  return <Letter title="Your wish is on the tree" close={onClose}>
    <div className="blessing">
      <p className="field">Your wish is on the tree</p>
      <h2>Merry Christmas,<br/><bdi>{author}</bdi>!</h2>
      <blockquote>{verse.text}<cite>{verse.ref}</cite></blockquote>
      <button className="seal" onClick={onClose}>Back to the tree</button>
      <button className="copy" style={{marginRight:20}} onClick={()=>{try{saveBlessing(author,verse)}catch{setStatus("Use Copy blessing instead.")}}}>Save card</button>
      <button className="copy" onClick={copy} aria-live="polite">{status==='Copied'?<Check size={15}/>:<Copy size={15}/>}{status||'Copy blessing'}</button>
    </div>
  </Letter>
}
