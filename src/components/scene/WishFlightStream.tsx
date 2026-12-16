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
    if(t>=5.45){
      finished.current=activeFlight.id;
      onFlightComplete(activeFlight);
      return;
    }
    const [x,y,z]=TREE_ORNAMENT_SLOTS[activeFlight.slotIndex].position;
    const front=TREE_CENTER[2]+Math.hypot(x,z);
    // Ceremonial 5.45s flight: starts near the right-side North Pole mailbox (+2.85, 1.35, 2.12),
    // arcs gracefully to the branch slot, pauses to hang the glowing ornament, then waves & flies off!
    const approach=ease(t,0,2.75), arc=Math.sin(approach*Math.PI);
    const exit=ease(t,3.45,5.45), lean=phrase(t,2.25,2.75,3.05,3.55);
    const scaleIn=ease(t,0,0.45);
    const scaleOut=1-ease(t,4.85,5.45);
    target.set(0,y+.278,front);
    girl.position.set(
      THREE.MathUtils.lerp(3.15, 0.427, approach) + exit*4.9,
      THREE.MathUtils.lerp(1.42, y-.187, approach)+.78*arc+.06*Math.sin(5.5*t)*(1-lean)+exit*2.45,
      THREE.MathUtils.lerp(2.45, front-.034, approach)+.68*arc+exit*.85
    );
    girl.rotation.set(-.04*arc,-.24*arc+.39*exit,.21*arc+.07*lean-.38*exit);
    girl.scale.setScalar(Math.max(0.001, scaleIn*scaleOut));
    // The mitten has already animated at frame priority -1. Work in the pop-up's local frame.
    const palm=girl.getObjectByName('hookGrip');
    if(palm && ring.parent){
      palm.getWorldPosition(ring.position);
      ring.parent.worldToLocal(ring.position);
      ring.position.lerp(target,ease(t,2.55,3.02));
    }
    // Gentle ceremonial gleam pulse on the ornament right when hung onto the branch!
    const hangPulse=1 + 0.22*Math.sin(Math.min(1, Math.max(0, (t-2.85)/0.65))*Math.PI);
    ring.scale.setScalar(hangPulse);
    const after=Math.max(0,t-2.98);
    ring.rotation.z=.19*arc*Math.sin(6*t)+.24*Math.sin(11*after)*Math.exp(-3*after)*(1-exit);
    ring.rotation.y=-.55*Math.atan2(x,z)*ease(t,2.7,3.6);
    void reduced;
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
