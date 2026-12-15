import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import {CatmullRomCurve3, Vector3, SphereGeometry, CylinderGeometry, DoubleSide, type Group} from 'three';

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

function Cord({points,r,c}:{points:Vec[];r:number;c:string}){
  const curve=useMemo(()=>new CatmullRomCurve3(points.map(p=>new Vector3(...p))),[points]);
  return <mesh castShadow>
    <tubeGeometry args={[curve,Math.max(16,points.length*2),r,9,false]}/>
    <meshStandardMaterial color={c} roughness={.78}/>
  </mesh>
}

// Curved panel for a straight fringe, with a soft rolled edge at brow height.
function Fringe({curly}:{curly:boolean}) {
  const cap=useMemo(()=>{
    const g=new SphereGeometry(1,72,28,-Math.PI*.012,Math.PI*1.024,0,Math.PI/2);
    const a=g.attributes.position;
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      const edge=(curly?.157:.087)-.05*x*x+.004*Math.sin(14*x+.3);
      a.setXYZ(i,.402*x,edge+(.445-edge)*y,.383*z-.021+.005*Math.sin(28*x)*z*(1-y));
    }
    a.needsUpdate=true;
    g.computeVertexNormals();
    return g;
  },[curly]);
  return <group>
    <mesh geometry={cap} castShadow><meshStandardMaterial side={DoubleSide} color={curly?'#382124':hair} roughness={.88}/></mesh>
    {curly ? Array.from({length:6},(_,i)=>{
      const x=(i-2.5)*.115, z=.35-1.42*x*x;
      return <group key={i} position={[x,.154+.025*Math.sin(i*3.8)-.38*x*x,z]} rotation-y={x*2.3}>
        <Felt p={[0,.047,-.034]} r={[.098,.118,.08]} c="#392327"/>
        <Cord r={.033} c={i%2?'#412525':'#4b2c29'} points={Array.from({length:26},(_,j)=>{
          const a=j*.28+.12, r=.093-j*.003;
          return [Math.cos(a)*r,Math.sin(a)*r+.009,.006+j*.002] as Vec;
        })}/>
      </group>
    }) : <Cord c={hair} r={.013} points={Array.from({length:41},(_,i)=>{
      const a=i*Math.PI/40,x=Math.cos(a);
      return [.397*x,.093-.05*x*x+.004*Math.sin(14*x+.3),.371*Math.sin(a)-.019] as Vec;
    })}/>}
  </group>
}

function Ringlets({d}:{d:number}){
  return <>{[0,1,2].map(i=>{
    const points=Array.from({length:62},(_,j)=>{
      const u=j/61,a=u*Math.PI*(5.1+i*.43)+i*1.75;
      const radius=(.056+.012*i)*Math.min(1,u*5);
      const spread=Math.min(1,u*4);
      const forward=i===0 ? .16+.03*Math.sin(Math.PI*u) : -.095-(i-1)*.155;
      return [d*(.245+spread*(.115+.026*i)+.036*Math.sin(u*Math.PI)+radius*Math.sin(a)),
        .19-u*(.91+.09*Math.cos(2*i)),forward*spread+radius*Math.cos(a)-.015*u] as Vec;
    });
    const color=['#432624','#331d20','#492a28'][i];
    return <group key={i}>
      <Cord points={points} r={.056+i*.007} c={color}/>
      <Felt p={points[0]} r={[.063,.064,.064]} c={color}/>
      <Felt p={points[61]} r={[.056+i*.007,.059,.056+i*.007]} c={color}/>
    </group>
  })}</>
}

function CatBag({mint=false}:{mint?:boolean}){
  const fur=mint?'#99b19e':'#fffdfa', blush='#f19ca3', red='#cb0b2a';
  return <group>
    {mint ? <Felt p={[0,0,0]} r={[.159,.142,.084]} c={fur}/> :
      <RoundedBox args={[.334,.221,.131]} radius={.063} smoothness={5} castShadow>
        <meshPhysicalMaterial color={fur} roughness={.95} sheen={.5}/>
      </RoundedBox>}
    {sides.map(d=><group key={d}>
      <mesh position={[d*.117,.112,0]} rotation-z={-d*.455}>
        <coneGeometry args={[.067,.123,16]}/><meshStandardMaterial color={fur}/>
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
  return <mesh geometry={panel} renderOrder={layer+1}>
    <meshPhysicalMaterial color={layer?'#f2fbff':'#fffdf8'} transparent opacity={layer?.41:.57}
      roughness={.57} sheen={.87} sheenColor="#e6f8ff" side={DoubleSide} depthWrite={false}/>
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
      <Felt p={[d*.32,-.30,-.142]} r={[sun?.147:.112,.574,.213]} tilt={d*.07} c={yarn}/>
      {sun && <Ringlets d={d}/>}
    </group>)}
    <Fringe curly={sun}/>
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
      <cylinderGeometry args={[.195,.34,.37,48]}/><meshPhysicalMaterial color={cream} sheen={.9} sheenColor="#cfefff"/>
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
