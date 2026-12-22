import {useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {FlightEvent} from '../../types/wish';
import {TREE_ORNAMENT_SLOTS} from '../../constants/palette';
import {soundFX} from '../../utils/soundEffects';

// One point cloud. The wish rises from the released loop, the finale falls from the star.
export function Starlight({
  flight,
  flightElapsedRef,
  encore,
}:{
  flight:FlightEvent|null;
  flightElapsedRef:MutableRefObject<number>;
  encore:number;
}){
  const points=useRef<T.Points>(null),heard=useRef('');
  const {seeds,u,reduce}=useMemo(()=>{
    const seeds=new Float32Array(216*3);
    for(let i=0;i<seeds.length;i++)seeds[i]=Math.random();
    return {seeds,u:{age:{value:0},big:{value:0},ratio:{value:1},origin:{value:new T.Vector3()}},
      reduce:matchMedia("(prefers-reduced-motion: reduce)")};
  },[]);
  useFrame(({gl})=>{
    if(!points.current)return;
    const now=performance.now();
    const age=flight?(flightElapsedRef.current-2.92):(now-encore)/1000;
    points.current.visible=!!(flight||encore)&&age>=0&&age<(flight?2.1:3.5);
    void reduce;
    if(!points.current.visible)return;
    if(flight){
      const [x,y,z]=TREE_ORNAMENT_SLOTS[flight.slotIndex].position;
      u.origin.value.set(0,y+.26,Math.hypot(x,z)+.1);
      if(heard.current!==flight.id){heard.current=flight.id;soundFX.playChime(5)}
    }
    u.ratio.value=gl.getPixelRatio();
    u.age.value=age;
    u.big.value=flight?0:1;
  });
  return <points ref={points} visible={false} raycast={()=>null} frustumCulled={false} renderOrder={10}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[seeds,3]}/></bufferGeometry>
    <shaderMaterial transparent depthWrite={false} blending={T.AdditiveBlending} uniforms={u}
      vertexShader={`
        uniform float age,big,ratio;
        uniform vec3 origin;
        varying float opacity;
        void main(){
          float t=clamp((age-position.z*mix(.64,.88,big))/mix(1.18,2.6,big),0.,1.);
          float a=position.x*6.2831853;
          float r=position.y;
          vec3 star=vec3(0.,4.32,.04);
          vec3 p=mix(origin,star,smoothstep(0.,1.,t));
          p+=vec3(cos(a),.35*sin(a*2.),sin(a))*sin(t*3.14159)*(.24+r*.84);
          if(big>.5){
            float spread=(1.-pow(1.-t,3.))*(.6+r*3.5);
            p=star+vec3(cos(a)*spread,3.*t*(.4+r)-8.1*t*t,sin(a)*spread);
          }
          opacity=smoothstep(0.,.1,t)*(1.-smoothstep(.52,1.,t))*(.71+.29*sin(28.*t+9.*a));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize=ratio*(4.+10.*r);
        }`}
      fragmentShader={`
        varying float opacity;
        void main(){
          vec2 d=abs(gl_PointCoord*2.-1.);
          float shine=1.-smoothstep(.04,1.,length(d)+d.x*d.y*13.);
          gl_FragColor=vec4(2.,1.22,.39,shine*opacity);
        }`}/>
  </points>;
}
