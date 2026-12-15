import {ease,phrase} from './Performance';

// Shared lap clock. Loosen the spacing near the back so at least one walker
// is always coming round a side. Each actor eases in and out over one second.
export function treeWalk(time:number,side:-1|0|1){
  const cycle=time%26;
  const start=2.6+side*.48;
  const t=Math.max(0,Math.min(20,cycle-start));
  const distance=t<1?t*t/2:t>19?19-(20-t)**2/2:t-.5;
  const phase=distance*2*Math.PI/19;
  const travel=phase-side*.88*(1-Math.cos(phase));
  const angle=side*.96-travel;
  const moving=phrase(t,0,.85,19.15,20);
  const turn=phrase(cycle,start-.68,start+.32,start+19.7,start+20.75);
  const radius=side===0?2.06:2.24;
  const homeYaw=-side*.42;
  const tangent=angle-Math.PI/2+.49*Math.cos(angle);
  const finish=homeYaw-2*Math.PI*ease(t,7,13);
  const yaw=tangent*turn+finish*(1-turn);
  return {x:radius*Math.sin(angle),z:radius*Math.cos(angle)+.06,
    yaw,moving,stride:travel*20,stand:phrase(cycle,start-1.35,start-.55,start+20.6,start+21.4)};
}
