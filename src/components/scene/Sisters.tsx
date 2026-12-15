import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import type {Group} from 'three';

type Vec = [number,number,number];
type Toast = (name:string)=>void;
const ink='#191922', hair='#100f19', cream='#fffaf0', skin='#ffceaa', gold='#e8ad4e';
const sides=[-1,1];
function Felt({p,r,c,tilt=0}:{p:Vec;r:Vec;c:string;tilt?:number}){
  return <mesh position={p} scale={r} rotation-z={tilt} castShadow>
    <sphereGeometry args={[1,22,16]}/>
    <meshPhysicalMaterial color={c} roughness={0.91} sheen={0.64} sheenColor={c} />
  </mesh>
}

function Face({sun=false}:{sun?:boolean}){
  const yarn=sun?'#352127':hair;
  return <group>
    <Felt p={[0,.03,-.07]} r={[.41,.406,.36]} c={yarn}/>
    <Felt p={[0,-.035,.04]} r={[.37,.34,.33]} c={skin}/>
    {sides.map(d=><group key={d}>
      <mesh position={[d*.135,-.05,.348]}>
        <sphereGeometry args={[.026,14,10]}/><meshStandardMaterial color="#0d0711" roughness={.17}/>
      </mesh>
      <Felt p={[d*.22,-.11,.296]} r={[.053,.025,.018]} c="#f69789"/>
      <Felt p={[d*.17,.221,.239]} r={[.193,.111,.084]} tilt={-d*.5} c={yarn}/>
      <group position={[d*.32,-.30,-.142]}>
        <Felt p={[0,0,0]} r={[sun?.147:.112,.574,.213]} tilt={d*.07} c={yarn}/>
        {sun ? Array.from({length:5},(_,i)=><Felt key={i}
          p={[d*(.058+.044*Math.sin(i*2)),.21-i*.152,.089]} r={[.086,.155,.113]}
          c={i%2?'#432920':'#352127'} tilt={.36*d*Math.cos(i*2)}/>) :
          <Felt p={[-d*.024,-.324,.182]} r={[.041,.257,.039]} c="#c5935e" tilt={d*.077}/>}
      </group>
    </group>)}
    <mesh position={[0,-.112,.361]} rotation-z={Math.PI*1.18}>
      <torusGeometry args={[.046,.008,6,16,Math.PI*.64]}/><meshStandardMaterial color="#70362e"/>
    </mesh>
  </group>
}

function Charis({toast}:{toast:Toast}){
  const reduced=useMemo(()=>window.matchMedia("(prefers-reduced-motion: reduce)"),[]);
  const head=useRef<Group>(null), hand=useRef<Group>(null);
  useFrame(({clock})=>{
    if(!head.current || !hand.current || reduced.matches) return;
    const t=clock.elapsedTime;
    head.current.rotation.x=.32+.053*Math.sin(t*8.5);
    head.current.rotation.z=.065*Math.cos(t*4.25);
    hand.current.position.y=.86+.09*Math.sin(Math.min(t%2.6,.48)*Math.PI/.48);
  });
  return <group position={[-3.08,.025,-.03]} rotation-y={.52} scale={.94}
    onClick={e=>{e.stopPropagation(); toast('CHARIS')}}>
    <RoundedBox args={[.78,.12,.69]} radius={.05} position={[0,.52,0]} castShadow>
      <meshStandardMaterial color="#a04a29"/>
    </RoundedBox>
    {sides.map(d=><group key={d}>
      {sides.map(z=><Felt key={z} p={[d*.30,.265,z*.26]} r={[.052,.32,.052]} c="#793820"/>)}
      <Felt p={[d*.3,.88,-.29]} r={[.05,.44,.05]} c="#a04a29"/>
      <Felt p={[d*.15,.625,.26]} r={[.124,.125,.34]} c={hair}/>
      <Felt p={[d*.156,.374,.49]} r={[.109,.29,.115]} c={ink}/>
      <Felt p={[d*.156,.132,.556]} r={[.14,.118,.208]} c={hair}/>
      <Felt p={[d*.30,.918,.091]} r={[.121,.292,.14]} c={ink} tilt={d*.21}/>
      <Felt p={[d*.23,.807,.265]} r={[.107,.12,.196]} c={ink}/>
    </group>)}
    <Felt p={[0,1.18,-.29]} r={[.36,.112,.063]} c="#a04a29"/>
    <Felt p={[0,.926,.02]} r={[.334,.452,.273]} c={ink}/>
    <Felt p={[0,1.23,-.055]} r={[.393,.18,.29]} c="#292936"/>
    <group ref={head} position={[0,1.562,.045]} rotation-x={.32}>
      <Face/>
      <mesh position={[0,.045,0]}>
        <torusGeometry args={[.445,.037,10,36,Math.PI]}/><meshStandardMaterial color="#b5bfce" metalness={.62}/>
      </mesh>
      {sides.map(d=><group key={d} position={[d*.425,-.037,0]}>
        <Felt p={[0,0,0]} r={[.09,.211,.182]} c="#34313e"/>
        <RoundedBox position={[d*.061,0,0]} args={[.117,.35,.285]} radius={.057}>
          <meshStandardMaterial color="#c4ccdb" metalness={.52} roughness={.35}/>
        </RoundedBox>
      </group>)}
    </group>
    <group position={[0,.944,.451]} rotation-x={-.43}>
      <RoundedBox args={[.235,.386,.047]} radius={.021}><meshStandardMaterial color="#464654"/></RoundedBox>
      <Felt p={[.069,.137,.024]} r={[.029,.029,.012]} c={hair}/>
      <pointLight position={[0,.15,-.096]} distance={.85} color="#bccaff" intensity={.078}/>
    </group>
    <Felt p={[-.139,.857,.424]} r={[.082,.098,.077]} c={skin}/>
    <group ref={hand} position={[.132,.86,.39]}>
      <Felt p={[0,0,0]} r={[.078,.09,.073]} c={skin}/>
      <Felt p={[-.055,.062,-.015]} r={[.036,.078,.034]} tilt={.42} c={skin}/>
    </group>
  </group>
}

export function Elisa({toast,flying=false}:{toast:Toast;flying?:boolean}){
  const root=useRef<Group>(null), legs=useRef<Group[]>([]), arms=useRef<Group[]>([]);
  const age=useRef(0);
  const direction=useMemo(()=>Math.random()<.5?-1:1,[]);
  useFrame((_,dt)=>{
    if(!root.current) return;
    const t=age.current+=dt;
    const u=Math.min(t/4.25,1), beat=Math.sin(t*15);
    if(!flying){
      const x=direction*(2*u-1)*1.39;
      root.current.position.set(x,.314+.075*Math.abs(beat),2.87-.049*x*x);
      root.current.rotation.y=direction*1.05+.3*x;
      root.current.rotation.z=-direction*.14;
      root.current.scale.setScalar(.71*Math.min(1,u*10,(1-u)*10));
    }
    sides.forEach((d,i)=>{
      legs.current[i].rotation.x=flying?.59+d*.21*Math.cos(t*5):d*beat*.89;
      arms.current[i].rotation.z=flying?d*(d<0?Math.PI/2:1.1+.18*Math.cos(t*6)):d*.46;
      arms.current[i].rotation.x=flying?0:-d*.72*beat;
    });
  });
  return <group ref={root} scale={flying?.78:0} onClick={e=>{e.stopPropagation();toast('ELISA')}}>
    {sides.map((d,i)=><group key={d}>
      <group position={[d*.115,.15,0]} ref={el=>{if(el)legs.current[i]=el}}>
        <Felt p={[0,-.168,0]} r={[.081,.212,.08]} c={cream}/>
        <Felt p={[0,-.333,.04]} r={[.099,.087,.139]} c={gold}/>
      </group>
      <group position={[d*.191,.596,0]} ref={el=>{if(el)arms.current[i]=el}}>
        <Felt p={[0,-.157,0]} r={[.09,.227,.09]} c={cream}/>
        <Felt p={[0,-.357,0]} r={[.081,.09,.08]} c={skin}/>
      </group>
    </group>)}
    <Felt p={[0,.49,0]} r={[.246,.315,.196]} c={cream}/>
    <mesh position={[0,.292,0]} castShadow>
      <cylinderGeometry args={[.195,.4,.406,32]}/><meshPhysicalMaterial color={cream} sheen={.9} sheenColor="#cfefff"/>
    </mesh>
    {Array.from({length:12},(_,i)=><Felt key={i} p={[.34*Math.cos(i*Math.PI/6),.114,.34*Math.sin(i*Math.PI/6)]} r={[.105,.075,.105]} c={cream}/>)}
    <Felt p={[0,.577,.199]} r={[.048,.046,.024]} c={gold}/>
    {Array.from({length:10},(_,i)=><Felt key={'ruffle'+i}
      p={[.32*Math.cos(i*.628),.18,.32*Math.sin(i*.628)]} r={[.119,.091,.094]} c="#f2f8ff" tilt={i}/>)}
    {Array.from({length:16},(_,i)=><Felt key={'glint'+i}
      p={[.29*Math.cos(i*2.4),.25+.11*(i%3)/3,.29*Math.sin(i*2.4)]} r={[.013,.023,.013]} c="#efd5a3"/>)}
    <group position={[0,1,0]}><Face sun/></group>
  </group>
}

export function Sisters({elisa,toast}:{elisa:boolean;toast:Toast}){
  return <><Charis toast={toast}/>{elisa && <Elisa toast={toast}/>}</>
}
