import { Fabric, Pile, textile } from './Textiles';
import { SafetyBeadEye } from './JellycatCharacterDrafts';
import {memo,useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import {CatmullRomCurve3, Vector3, SphereGeometry, CylinderGeometry, DoubleSide, type Group} from 'three';

type Vec = [number,number,number];
type Toast = (name:string)=>void;
const ink='#191922', hair='#100f19', cream='#fffaf0', skin='#ffceaa', gold='#e8ad4e';
const sides=[-1,1];
const Felt=memo(function Felt({p,r,c,tilt=0,finish='nap'}:{
  p:Vec;r:Vec;c:string;tilt?:number;finish?:'nap'|'rib'|'yarn'
}){
  const [x,y,z]=r;
  const radius=Math.max(x,y,z);
  const geometry=useMemo(()=>new SphereGeometry(1,radius>.25?48:22,radius>.25?32:16).scale(x,y,z),[x,y,z,radius]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  const wood=c==='#793820'||c==='#a04a29';
  const glossy=c==='#151421'||c==='#07525c'||c==='#482124'||(c===hair && radius<.04);
  const area=x*y+y*z+z*x;
  return <mesh position={p} geometry={geometry} rotation-z={tilt} castShadow receiveShadow>
    {glossy ? <meshPhysicalMaterial color={c} roughness={.13} clearcoat={1}/> :
      <Fabric color={c} finish={wood?'wood':finish} size={Math.min(1,radius*4)}/>}
    {!wood && area>.024 && <Pile surface={geometry} color={c}
      length={c===skin?.0045:finish==='yarn'?.011:.014}
      count={Math.min(11000,Math.ceil(area*31000))} comb={finish==='yarn'}/>}
  </mesh>
},(a,b)=>a.c===b.c && a.tilt===b.tilt && a.finish===b.finish &&
  a.p.every((v,i)=>v===b.p[i]) && a.r.every((v,i)=>v===b.r[i]));

function Cord({points,r,c}:{points:Vec[];r:number;c:string}){
  const curve=useMemo(()=>new CatmullRomCurve3(points.map(p=>new Vector3(...p))),[points]);
  return <mesh castShadow>
    <tubeGeometry args={[curve,Math.max(16,points.length*2),r,9,false]}/>
    <Fabric color={c} finish={r>.018?"yarn":"weave"} size={.26}/>
  </mesh>
}

// Curved panel for a straight fringe, with a soft rolled edge at brow height.
function Fringe() {
  const cap=useMemo(()=>{
    const g=new SphereGeometry(1,72,28,-Math.PI*.012,Math.PI*1.024,0,Math.PI/2);
    const a=g.attributes.position;
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      const edge=.087-.05*x*x+.004*Math.sin(14*x+.3);
      a.setXYZ(i,.402*x,edge+(.445-edge)*y,.383*z-.021+.005*Math.sin(28*x)*z*(1-y));
    }
    a.needsUpdate=true;
    g.computeVertexNormals();
    return g;
  },[]);
  useEffect(()=>()=>cap.dispose(),[cap]);
  return <group>
    <mesh geometry={cap} castShadow receiveShadow>
      <Fabric color={hair} finish="yarn"/>
      <Pile surface={cap} color={hair} length={.012} count={9500} comb/>
    </mesh>
    {<Cord c={hair} r={.013} points={Array.from({length:41},(_,i)=>{
      const a=i*Math.PI/40,x=Math.cos(a);
      return [.397*x,.093-.05*x*x+.004*Math.sin(14*x+.3),.371*Math.sin(a)-.019] as Vec;
    })}/>}
  </group>
}

// Sculpt each lock around a smooth centre line, with soft tapered ends.
const Lock=memo(function Lock({path,width,depth,color}:{path:Vec[];width:number;depth:number;color:string}){
  const shape=useMemo(()=>{
    const line=new CatmullRomCurve3(path.map(p=>new Vector3(...p)));
    const g=new SphereGeometry(1,22,38);
    const a=g.attributes.position;
    for(let i=0;i<a.count;i++){
      const t=(1-a.getY(i))/2;
      const center=line.getPoint(t);
      const taper=1.15-.43*t;
      a.setXYZ(i,center.x+a.getX(i)*width*taper,center.y,center.z+a.getZ(i)*depth*taper);
    }
    g.computeVertexNormals();
    return g;
  },[path,width,depth]);
  useEffect(()=>()=>shape.dispose(),[shape]);
  return <mesh geometry={shape} castShadow receiveShadow>
    <Fabric color={color} finish="yarn" size={.72}/>
    <Pile surface={shape} color={color} length={.009} count={Math.ceil(width*24500)} comb/>
  </mesh>
},(a,b)=>a.color===b.color && a.depth===b.depth && a.width===b.width &&
  a.path.length===b.path.length && a.path.every((p,i)=>p.every((v,j)=>v===b.path[i][j])));

const cocoa='#281c21';
function SoftHair(){
  return <group>
    <Felt p={[0,.084,-.06]} r={[.429,.374,.36]} c={cocoa} finish="yarn"/>
    <Felt p={[0,-.245,-.201]} r={[.423,.567,.196]} c={cocoa} finish="yarn"/>
    {sides.map(d=><group key={d} scale-x={d}>
      <Lock color={cocoa} width={.137} depth={.229}
        path={[[.125,.404,-.055],[.301,.265,-.052],[.351,-.078,-.058],[.356,-.38,-.098],[.413,-.64,-.142],[.329,-.846,-.133]]}/>
      <Lock color="#312126" width={.089} depth={.106}
        path={[[.15,.369,.097],[.331,.164,.115],[.36,-.147,.122],[.328,-.395,.105],[.388,-.63,.129],[.275,-.78+.038*d,.164]]}/>
      <Lock color="#38262a" width={.047} depth={.048}
        path={[[.32,.21,.121],[.353,.01,.192],[.32,-.19,.184],[.295,-.355,.198],[.34,-.516,.233],[.246,-.684+.033*d,.217]]}/>
    </group>)}
    {/* A heavier sweep to the left, two fine wisps and a soft return at the right temple. */}
    <Lock color={cocoa} width={.16} depth={.085}
      path={[[.092,.431,.037],[.008,.34,.186],[-.088,.209,.289],[-.164,.098,.312],[-.307,.055,.202]]}/>
    <Lock color="#302027" width={.087} depth={.052}
      path={[[.097,.378,.172],[.028,.261,.298],[-.053,.132,.356],[-.142,.061,.369],[-.233,.039,.307]]}/>
    <Lock color="#2e2024" width={.113} depth={.08}
      path={[[.079,.419,.035],[.182,.295,.192],[.248,.159,.257],[.279,.036,.252],[.334,-.06,.154]]}/>
    <Lock color="#38252a" width={.026} depth={.025}
      path={[[.07,.322,.218],[.055,.209,.328],[.077,.109,.356],[.062,.034,.382]]}/>
    <Lock color="#38252a" width={.021} depth={.021}
      path={[[.121,.317,.219],[.177,.187,.308],[.19,.091,.323],[.169,.022,.345]]}/>
  </group>
}

function CatBag({mint=false}:{mint?:boolean}){
  const fur=mint?'#99b19e':'#fffdfa', blush='#f19ca3', red='#cb0b2a';
  return <group>
    {mint ? <Felt p={[0,0,0]} r={[.159,.142,.084]} c={fur}/> :
      <RoundedBox args={[.334,.221,.131]} radius={.063} smoothness={5} castShadow>
        <Fabric color={fur} size={.75}/>
      </RoundedBox>}
    {sides.map(d=><group key={d}>
      <mesh position={[d*.117,.112,0]} rotation-z={-d*.455}>
        <coneGeometry args={[.067,.123,16]}/><Fabric color={fur} size={.32}/>
      </mesh>
      {mint && <>
        <Felt p={[d*.121,.119,.036]} r={[.033,.046,.011]} c={blush} tilt={-d*.45}/>
        <Felt p={[d*.057,.012,.062]} r={[.074,.073,.032]} c={cream}/>
        <Felt p={[d*.027,-.043,.084]} r={[.043,.034,.018]} c={cream}/>
      </>}
      <Felt p={[d*(mint?.058:.085),-.012,mint?.094:.067]} r={[mint?.021:.012,.018,.008]} c={mint?'#07525c':'#482124'}/>
      {mint && <Felt p={[d*.058,-.012,.101]} r={[.013,.014,.006]} c="#151421"/>}
      {[-1,0,1].map(k=><Cord key={k} c={mint?'#ddd3bf':'#57242b'} r={mint?.0019:.0028}
        points={[[d*.121,-.023+.027*k,.067],[d*.155,-.024+.032*k,.064],[d*(mint?.193:.166),-.024+.035*k,.056]]}/>)}
    </group>)}
    <Felt p={[0,-.038,mint?.102:.07]} r={[.016,.012,.009]} c={mint?blush:'#edbd37'}/>
    {mint ? <group rotation-z={.09} position={[0,.131,0]}>
      <Felt p={[0,0,0]} r={[.089,.032,.069]} c="#007789"/>
      <Felt p={[0,.033,0]} r={[.008,.014,.009]} c="#006274"/>
    </group> : <group position={[.101,.099,.068]} rotation-z={-.46}>
      {sides.map(d=><Felt key={d} p={[d*.045,0,0]} r={[.046,.053,.031]} c={red}/>)}
      <Felt p={[0,0,.021]} r={[.036,.036,.03]} c="#ec1036"/>
    </group>}
  </group>
}

function Tulle({layer}:{layer:number}){
  const panel=useMemo(()=>{
    const g=new CylinderGeometry(1,1,1,120,20,true);
    const a=g.attributes.position;
    for(let i=0;i<a.count;i++){
      const t=.5-a.getY(i),theta=Math.atan2(a.getX(i),a.getZ(i));
      const fold=Math.cos(14*theta+layer*.8+t*.65);
      const radius=.195+(.212+.044*layer)*Math.pow(t,1.32)+.036*t*fold;
      a.setXYZ(i,Math.sin(theta)*radius,.492-(.405+.066*layer)*t+.021*t*t*fold,Math.cos(theta)*radius);
    }
    a.needsUpdate=true;g.computeVertexNormals();
    return g;
  },[layer]);
  useEffect(()=>()=>panel.dispose(),[panel]);
  const hem=useMemo(()=>Array.from({length:121},(_,i)=>{
    const a=i*Math.PI/60,fold=Math.cos(14*a+layer*.8+.65);
    const radius=.407+.044*layer+.036*fold;
    return [Math.sin(a)*radius,.087-.066*layer+.021*fold,Math.cos(a)*radius] as Vec;
  }),[layer]);
  return <group>
    <mesh geometry={panel} renderOrder={layer+5}>
    <meshPhysicalMaterial color={layer?'#f2fbff':'#fffdf8'} alphaMap={textile('mesh')} transparent opacity={layer?.56:.71}
      roughness={.57} sheen={.87} sheenColor="#e6f8ff" side={DoubleSide} depthWrite={false}/>
    </mesh>
    <Cord points={hem} r={.0032} c="#faf8f4"/>
  </group>
}

function Face({sun=false}:{sun?:boolean}){

  return <group>
    {sun ? <SoftHair/> : <Felt p={[0,.03,-.07]} r={[.41,.406,.36]} c={hair} finish="yarn"/>}
    <Felt p={[0,-.035,.04]} r={[.37,.34,.33]} c={skin}/>
    {sides.map(d=><group key={d}>
      <SafetyBeadEye position={[d*.135,-.05,.348]} radius={.026}/>
      <Felt p={[d*.22,-.11,.296]} r={[.053,.025,.018]} c="#f69789"/>
      {!sun && <Felt p={[d*.32,-.30,-.142]} r={[.112,.574,.213]} tilt={d*.07} c={hair}/>}
    </group>)}
    {!sun && <Fringe/>}
    {!sun && <group>
      <Cord r={.046} c={hair} points={[[.32,.125,.18],[.354,-.12,.15],[.34,-.34,.215],[.329,-.59,.31],[.283,-.76,.348]]}/>
      <Cord r={.024} c="#e3ac52" points={[[.337,.092,.191],[.34,-.111,.186],[.335,-.338,.258],[.316,-.568,.35],[.275,-.757,.376]]}/>
    </group>}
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
      <Fabric color="#a04a29" finish="wood"/>
    </RoundedBox>
    {sides.map(d=><group key={d}>
      {sides.map(z=><Felt key={z} p={[d*.30,.265,z*.26]} r={[.052,.32,.052]} c="#793820"/>)}
      <Felt p={[d*.3,.88,-.29]} r={[.05,.44,.05]} c="#a04a29"/>
      <Felt p={[d*.15,.625,.26]} r={[.124,.125,.34]} c={hair}/>
      <Felt p={[d*.156,.374,.49]} r={[.109,.29,.115]} c={ink} finish="rib"/>
      <Felt p={[d*.156,.132,.556]} r={[.14,.118,.208]} c={hair} finish="rib"/>
      <Felt p={[d*.30,.918,.091]} r={[.121,.292,.14]} c={ink} finish="rib" tilt={d*.21}/>
      <Felt p={[d*.23,.807,.265]} r={[.107,.12,.196]} c={ink} finish="rib"/>
    </group>)}
    <Felt p={[0,1.18,-.29]} r={[.36,.112,.063]} c="#a04a29"/>
    <Felt p={[0,.926,.02]} r={[.334,.452,.273]} c={ink} finish="rib"/>
    <Felt p={[0,1.23,-.055]} r={[.393,.18,.29]} c="#292936" finish="rib"/>
    <Cord c="#af1025" r={.009} points={[[-.331,.528,.379],[-.36,.774,.34],[-.326,1.139,.216],[-.29,1.238,.04],[-.36,1.112,-.073],[-.441,.767,.063],[-.486,.537,.304]]}/>
    <group position={[-.42,.464,.35]} rotation={[0,-.15,.07]} scale={1.04}><CatBag/></group>
    <group ref={head} position={[0,1.562,.045]} rotation-x={.32}>
      <Face/>
      <mesh position={[0,.045,0]}>
        <torusGeometry args={[.445,.037,10,36,Math.PI]}/><meshStandardMaterial color="#b5bfce" metalness={.62}/>
      </mesh>
      {sides.map(d=><group key={d} position={[d*.425,-.037,0]}>
        <Felt p={[0,0,0]} r={[.09,.211,.182]} c="#34313e"/>
        <RoundedBox position={[d*.061,0,0]} args={[.117,.35,.285]} radius={.057}>
          <meshStandardMaterial color="#d5dae3" metalness={.68} roughness={.29}/>
        </RoundedBox>
      </group>)}
    </group>
    <group position={[0,.944,.451]} rotation-x={-.43}>
      <RoundedBox args={[.235,.386,.047]} radius={.021}><meshStandardMaterial color="#464654" metalness={.4} roughness={.34}/></RoundedBox>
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
      arms.current[i].rotation.x=flying?-.09:-d*.62*beat;
    });
  });
  return <group ref={root} scale={flying?.78:0} onClick={e=>{e.stopPropagation();toast('ELISA')}}>
    {sides.map((d,i)=><group key={d}>
      <group position={[d*.115,.15,0]} ref={el=>{if(el)legs.current[i]=el}}>
        <Felt p={[0,-.168,0]} r={[.081,.212,.08]} c={cream}/>
        <Felt p={[0,-.333,.04]} r={[.099,.087,.139]} c="#fffefe"/>
      </group>
      <group position={[d*.191,.596,.042]} ref={el=>{if(el)arms.current[i]=el}}>
        <Felt p={[0,-.157,0]} r={[.077,.227,.077]} c={skin}/>
        <Felt p={[0,-.357,0]} r={[.081,.09,.08]} c={skin}/>
      </group>
    </group>)}
    <Felt p={[0,.49,0]} r={[.246,.315,.196]} c={cream}/>
    <mesh position={[0,.292,0]} castShadow>
      <cylinderGeometry args={[.195,.34,.37,48]}/><Fabric color={cream} finish="weave"/>
    </mesh>
    <Tulle layer={0}/><Tulle layer={1}/>
    <Felt p={[0,.577,.199]} r={[.031,.034,.014]} c={gold}/>
    <Cord c="#84805e" r={.009} points={[[-.173,.634,-.07],[-.159,.675,.058],[-.099,.603,.171],[.04,.509,.219],[.168,.418,.29],[.24,.35,.322]]}/>
    <group position={[.208,.314,.316]} rotation={[0,.14,-.1]} scale={.95}><CatBag mint/></group>
    <group position={[0,1,0]}><Face sun/></group>
  </group>
}

export function Sisters({elisa,toast}:{elisa:boolean;toast:Toast}){
  return <><Charis toast={toast}/>{elisa && <Elisa toast={toast}/>}</>
}
