import {createContext,useContext,useMemo,useRef} from 'react';
import {MathUtils} from 'three';

type Role='Charis'|'Santa'|'Reindeer'|'Snowman';
// A director can cue the same performance as a tap, without dispatching synthetic clicks.
export const Cues=createContext<Partial<Record<Role,number>>>({});
export const ease=MathUtils.smootherstep;
export function phrase(t:number,start:number,peak:number,hold:number,end:number){
  return ease(t,start,peak)*(1-ease(t,hold,end));
}
export function useAct(role:Role){
  const cue=useContext(Cues)[role]??-Infinity;
  const local=useRef(-Infinity);
  const reduced=useMemo(()=>window.matchMedia('(prefers-reduced-motion: reduce)'),[]);
  return {
    trigger:()=>{local.current=performance.now()},
    time:()=> (performance.now()-Math.max(cue,local.current))*.001,
    reduced
  };
}
