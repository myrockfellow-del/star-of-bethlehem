import { useMemo,useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_CENTER, TREE_ORNAMENT_SLOTS } from '../../constants/palette';
import type { FlightEvent } from '../../types/wish';
import { Elisa } from './Sisters';
import { OrnamentBody } from './TreeWishOrnaments';
import {ease,phrase} from './Performance';

interface Props {
  activeFlight: FlightEvent | null;
  onFlightComplete: (flight: FlightEvent) => void;
}

export function WishFlightStream({activeFlight,onFlightComplete}:Props) {
  const courier=useRef<THREE.Group>(null), hook=useRef<THREE.Group>(null);
  const finished=useRef('');
  const target=useMemo(()=>new THREE.Vector3(),[]);
  const reduced=useMemo(()=>window.matchMedia('(prefers-reduced-motion: reduce)'),[]);
  useFrame(()=>{
    const girl=courier.current, ring=hook.current;
    if(!activeFlight || !girl || !ring || finished.current===activeFlight.id) return;
    const t=(performance.now()-activeFlight.startedAt)/1000;
    if(t>=4.35 || reduced.matches){
      finished.current=activeFlight.id;
      onFlightComplete(activeFlight);
      return;
    }
    const [x,y,z]=TREE_ORNAMENT_SLOTS[activeFlight.slotIndex].position;
    const front=TREE_CENTER[2]+Math.hypot(x,z);
    const approach=ease(t,0,2.45), arc=Math.sin(approach*Math.PI);
    const exit=ease(t,2.97,4.35), lean=phrase(t,2,2.43,2.59,3.05);
    target.set(0,y+.278,front);
    girl.position.set(.427+5.75*(1-approach)+exit*5.35,
      THREE.MathUtils.lerp(2.48,y-.187,approach)+.69*arc+.06*Math.sin(6*t)*(1-lean)+exit*2.32,
      front-.034+(2.67-front)*(1-approach)+.62*arc+exit*.85);
    girl.rotation.set(-.04*arc,-.22*arc+.39*exit,.23*arc+.07*lean-.4*exit);
    // The mitten has already animated at frame priority -1. Work in the pop-up's local frame.
    const palm=girl.getObjectByName('hookGrip');
    if(palm && ring.parent){
      palm.getWorldPosition(ring.position);
      ring.parent.worldToLocal(ring.position);
      ring.position.lerp(target,ease(t,2.22,2.51));
    }
    const after=Math.max(0,t-2.51);
    ring.rotation.z=.19*arc*Math.sin(6*t)+.24*Math.sin(11*after)*Math.exp(-3*after)*(1-exit);
    ring.rotation.y=-.55*Math.atan2(x,z)*ease(t,2.4,3.3);
  });
  if(!activeFlight) return null;
  return <>
    <group ref={courier}><Elisa flying startedAt={activeFlight.startedAt} toast={()=>{}}/></group>
    <group ref={hook}>
      <group position={[0,-.278,0]}><OrnamentBody type={activeFlight.wish.ornamentType}/></group>
      <pointLight color="#ffcf72" intensity={.36} distance={1.25}/>
    </group>
  </>;
}
