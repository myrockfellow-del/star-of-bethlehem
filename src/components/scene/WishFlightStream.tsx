import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_CENTER, TREE_ORNAMENT_SLOTS } from '../../constants/palette';
import type { FlightEvent } from '../../types/wish';
import { Elisa } from './Sisters';
import { OrnamentBody } from './TreeWishOrnaments';

interface Props {
  activeFlight: FlightEvent | null;
  onFlightComplete: (flight: FlightEvent) => void;
}

export function WishFlightStream({activeFlight,onFlightComplete}:Props) {
  const courier=useRef<THREE.Group>(null);
  const gift=useRef<THREE.Group>(null);
  const finished=useRef('');
  const reduced=useMemo(()=>window.matchMedia('(prefers-reduced-motion: reduce)'),[]);
  useFrame(()=>{
    if(!activeFlight || !courier.current || !gift.current || finished.current===activeFlight.id) return;
    const seconds=(performance.now()-activeFlight.startedAt)/1000;
    const [x,y,z]=TREE_ORNAMENT_SLOTS[activeFlight.slotIndex].position;
    // Tree turns the destination to the front. The cord meets her left mitten.
    const front=TREE_CENTER[2]+Math.hypot(x,z);
    const approach=THREE.MathUtils.smootherstep(seconds,0,2.45);
    const lift=Math.sin(approach*Math.PI);
    const exit=THREE.MathUtils.smootherstep(seconds,2.97,4.35);
    const anchor=gift.current.position;
    anchor.set(5.8*(1-approach),THREE.MathUtils.lerp(2.66,y,approach)+.87*lift,
      front+(2.55-front)*(1-approach)+.58*lift);
    gift.current.rotation.z=lift*.18*Math.sin(seconds*6);
    courier.current.position.set(anchor.x+.43+exit*4.9,anchor.y-.26+exit*2.75,
      anchor.z+.04+exit*.92);
    courier.current.rotation.z=.21*lift-.53*exit;
    courier.current.scale.setScalar(1-exit);
    courier.current.visible=!reduced.matches;
    gift.current.visible=!reduced.matches;
    if(seconds>=4.35 || reduced.matches){
      finished.current=activeFlight.id;
      onFlightComplete(activeFlight);
    }
  });
  if(!activeFlight) return null;
  return <>
    <group ref={courier}><Elisa flying toast={()=>{}}/></group>
    <group ref={gift}>
      <OrnamentBody type={activeFlight.wish.ornamentType}/>
      <mesh position={[0,.19,0]}>
        <cylinderGeometry args={[.009,.009,.14,8]}/>
        <meshStandardMaterial color="#f8c853"/>
      </mesh>
      <pointLight color="#ffcf72" intensity={.36} distance={1.25}/>
    </group>
  </>;
}
