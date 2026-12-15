import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {OrnamentType} from '../../types/wish';
import {textile} from './Textiles';

type Point = [number,number,number];
const cream='#fff5da', gold='#ffc052', cherry='#ee1c42', ink='#20111d', pine='#058974';

// Bake the embroidered details into one vertex-coloured mesh per keepsake.
function pattern(kind:OrnamentType|'bow'|'letter'|'holly') {
  const parts:T.BufferGeometry[]=[];
  function add(source:T.BufferGeometry,color:string,x=0,y=0,z=0,angle=0){
    const g=source.index?source.toNonIndexed():source;
    g.rotateZ(angle).translate(x,y,z);
    const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    parts.push(g);
  }
  function oval(color:string,x:number,y:number,z:number,w:number,h=w,d=w,a=0){
    add(new T.SphereGeometry(1,14,10).scale(w,h,d),color,x,y,z,a);
  }
  function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,r=.015){
    add(new RoundedBoxGeometry(w,h,d,2,r),color,x,y,z);
  }
  function thread(color:string,r:number,...points:Point[]){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    add(new T.TubeGeometry(path,Math.max(6,points.length*3),r,7),color);
  }
  function face(x:number,y:number,z:number,span=.048){
    for(const s of [-1,1]){
      oval(ink,x+s*span,y,z,.015);
      oval('#ffffff',x+s*span-.004,y+.005,z+.013,.004);
    }
    thread(ink,.0048,[x-.019,y-.019,z+.003],[x,y-.029,z+.005],[x+.019,y-.019,z+.003]);
  }
  function bow(y:number,z:number,color:string){
    for(const s of [-1,1]){
      add(new T.TorusGeometry(.035,.012,8,18).scale(1.33,.75,1.2),color,.05*s,y+.016,z,s*.41);
      oval(color,.032*s,y-.033,z,.016,.044,.01,s*.55);
    }
    oval(color,0,y,z+.009,.024);
  }
  if(kind==='letter'){
    box(cream,0,0,0,.24,.14,.026);
    thread('#c29056',.005,[-.112,.058,.015],[0,-.012,.015],[.112,.058,.015]);
    oval(cherry,0,-.008,.02,.023,.023,.009);
  }else if(kind==='holly'){
    for(const s of [-1,1])oval(pine,s*.064,.025,0,.044,.094,.028,-s*1.05);
    for(const s of [-1,0,1])oval(cherry,s*.046,Math.abs(s)*.029,.035,.035);
  }else if(kind==='bow'){
    bow(0,0,'white');
  }else{
    add(new T.TorusGeometry(.039,.009,7,18).scale(1,1.55,1),gold,0,.211,0);
    box(gold,0,.157,0,.058,.04,.047);
    if(kind==='star'){
      const outline=new T.Shape();
      for(let i=0;i<10;i++){
        const t=i*Math.PI/5,r=i%2?.1:.186;
        const x=r*Math.sin(t),y=r*Math.cos(t);
        if(!i)outline.moveTo(x,y);else outline.lineTo(x,y);
      }
      outline.closePath();
      add(new T.ExtrudeGeometry(outline,{depth:.052,bevelSize:.023,bevelThickness:.025,bevelSegments:4}).center(),gold,0,.017);
      face(0,.012,.054);
    }else if(kind==='gingerbread'){
      for(const s of [-1,1]){
        oval('#d77a32',s*.073,-.125,0,.055,.095,.05,s*.43);
        oval('#d77a32',s*.119,-.018,0,.053,.091,.049,-s*1.21);
        oval(cream,s*.152,-.004,0,.056,.011,.051,-s*1.21);
      }
      oval('#d77a32',0,-.064,0,.107,.10,.07);
      oval('#e59047',0,.078,0,.122,.117,.088);
      thread(cream,.009,[-.09,.135,.043],[-.04,.142,.069],[.014,.128,.081],[.08,.144,.043]);
      face(0,.084,.082);
      bow(-.032,.077,cherry);
      oval(cream,0,-.113,.062,.015);
    }else if(kind==='stocking'){
      box(cherry,0,-.019,0,.193,.274,.147,.066);
      oval(cherry,.055,-.111,0,.145,.084,.081,.21);
      oval(cream,.158,-.088,0,.055,.076,.073,.23);
      box(cream,0,.11,0,.244,.104,.177,.045);
      for(let i=-3;i<=3;i++)oval(cream,i*.03,.108,.076,.019,.047,.018);
      face(0,.005,.074);
    }else if(kind==='candy_cane'){
      const path=new T.CatmullRomCurve3([[-.057,-.175],[-.057,.089],[-.024,.158],[.061,.164],[.108,.086]].map(([x,y])=>new T.Vector3(x,y,0)));
      const tube=new T.TubeGeometry(path,90,.059,18);
      add(tube,cream);
      const g=parts[parts.length-1],uv=g.attributes.uv;
      const red=new T.Color(cherry);
      for(let i=0;i<uv.count;i+=3){
        if((uv.getX(i)*6+uv.getY(i))%1<.49)for(let j=i;j<i+3;j++)g.attributes.color.setXYZ(j,red.r,red.g,red.b);
      }
      oval(cherry,-.057,-.175,0,.059);
      oval(cream,.108,.086,0,.059);
      bow(.005,.067,pine);
      face(-.057,-.087,.054,.029);
    }else{
      box('#21c7b6',0,-.034,0,.268,.215,.17,.039);
      box('#0c988c',0,.056,0,.287,.064,.185,.02);
      box(gold,0,-.027,0,.05,.227,.191);
      bow(.119,.055,gold);
      face(0,-.035,.096,.065);
    }
  }
  return mergeGeometries(parts);
}

const models=new Map<string,T.BufferGeometry>();
export function Charm({kind,tint='white'}:{kind:Parameters<typeof pattern>[0];tint?:string}){
  if(!models.has(kind))models.set(kind,pattern(kind));
  const cloth=textile('nap');
  return <mesh geometry={models.get(kind)}>
    <meshStandardMaterial vertexColors map={cloth} bumpMap={cloth} bumpScale={.0009}
      color={tint} roughness={.81} emissive={tint} emissiveMap={cloth} emissiveIntensity={.016}/>
  </mesh>;
}
export function OrnamentBody({type}:{type:OrnamentType}){
  return <group scale={1.12}><Charm kind={type}/></group>;
}
