import {ease,phrase} from './Performance';

// Shared lap clock. Brisk, smooth 18s lap around the tree with natural easing.
export function treeWalk(time:number,side:-1|0|1){
  const cycle=time%18;
  const start=1.4+side*.42;
  const lapLen=14.6;
  const t=Math.max(0,Math.min(lapLen,cycle-start));
  const ramp=0.8;
  const denom=lapLen-ramp;
  const distance=t<ramp?(t*t)/(2*ramp):t>lapLen-ramp?denom-((lapLen-t)**2)/(2*ramp):t-ramp/2;
  const phase=(distance/denom)*2*Math.PI;
  const travel=phase-side*.62*(1-Math.cos(phase));
  const angle=side*.96-travel;
  const moving=phrase(t,0,.55,lapLen-.55,lapLen);
  const turn=phrase(cycle,start-.45,start+.25,start+lapLen-.25,start+lapLen+.45);
  const radius=side===0?2.06:2.24;
  const homeYaw=-side*.42;
  const tangent=angle-Math.PI/2+.42*Math.cos(angle);
  const finish=homeYaw-2*Math.PI*ease(t,5,9.5);
  const yaw=tangent*turn+finish*(1-turn);
  return {x:radius*Math.sin(angle),z:radius*Math.cos(angle)+.06,
    yaw,moving,stride:travel*28,stand:phrase(cycle,start-.75,start-.2,start+lapLen+.25,start+lapLen+.8)};
}
