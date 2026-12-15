import {createContext,useState} from 'react';
import {Star,X} from 'lucide-react';

const quests=[
  {target:'reindeer',hint:'Find Santa’s spare headlight.',reply:'One red nose. No batteries required.'},
  {target:'snowman',hint:'Who can skate without feet?',reply:'Two spins. Zero toes.'},
  {target:'charis',hint:'Can you get her to look up from her phone?',reply:'CHARIS looked up. A Christmas miracle!'},
] as const;
type Target=typeof quests[number]['target'];
export const QuestTap=createContext<(target:Target)=>void>(()=>{});

export function useQuests(){
  const [playing,setPlaying]=useState(false);
  const [found,setFound]=useState<Target[]>([]);
  const [reply,setReply]=useState('');
  const next=quests.find(q=>!found.includes(q.target));
  function tap(target:Target){
    if(!playing||!next)return;
    const hit=quests.find(q=>q.target===target);
    if(!hit||found.includes(target))return;
    setFound(previous=>previous.includes(target)?previous:[...previous,target]);
    setReply(hit.reply);
  }
  const panel=playing?<section className="quest-note" aria-label="Little quests">
    <div aria-live="polite">
      <div className="stars" aria-label={found.length+' of 3 completed'}>
        {quests.map((q,i)=><Star aria-hidden key={q.target} size={15} fill={i<found.length?'currentColor':'none'}/>)}
        {next?'Little quests':'All three found!'}
      </div>
      {reply&&<p>{reply}</p>}
      {next?<strong>{next.hint}</strong>:<button onClick={()=>{setFound([]);setReply('')}}>Play again</button>}
    </div>
    <button aria-label="Hide quests" onClick={()=>{setPlaying(false);setReply('')}}><X size={16}/></button>
  </section>:<button className="quest-start" onClick={()=>setPlaying(true)}>
    <Star size={14} fill="currentColor"/>Little quests · {found.length}/3
  </button>;
  return {playing,tap,panel,complete:!next};
}
