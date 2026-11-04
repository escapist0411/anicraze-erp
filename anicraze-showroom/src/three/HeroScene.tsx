import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Group, MathUtils, MeshBasicMaterial, SRGBColorSpace, Texture, TextureLoader } from 'three'
import products from '../data/products.json'

function ProductPlane({index,progress,mobile,visible,onReady}:{index:number;progress:number;mobile:boolean;visible:boolean;onReady:()=>void}){
 const group=useRef<Group>(null);const material=useRef<MeshBasicMaterial>(null)
 const [texture,setTexture]=useState<Texture|null>(null)
 const {invalidate,viewport}=useThree();const p=products[index]
 const aspect=p.width/p.height
 useEffect(()=>{
  let cancelled=false;let owned:Texture|undefined
  new TextureLoader().load(mobile?p.small:p.image,t=>{owned=t;if(cancelled){t.dispose();return}t.colorSpace=SRGBColorSpace;setTexture(t);invalidate();if(index===0)onReady()},undefined,()=>{/* DOM product remains available if texture loading fails */})
  return()=>{cancelled=true;owned?.dispose()}
 },[p.image,p.small,mobile,index,invalidate,onReady])
 useEffect(()=>{if(visible)invalidate()},[progress,visible,invalidate])
 useFrame(state=>{
  if(!group.current||!material.current||!visible)return
  const assemble=MathUtils.smoothstep(progress,.86,.98)
  const step=Math.min(9,progress/.88*10)
  const distance=index-step
  const angle=(index/10)*Math.PI*2-.45
  const finalX=mobile?(index===0?1.05:index===6?-1.05:0):Math.cos(angle)*3.6*1.35
  const finalY=mobile?(index===3?2.25:-2.1):Math.sin(angle)*2.25
  const x=MathUtils.lerp((mobile?0:2.05)+distance*4.8,finalX,assemble)
  const storyFocused=progress>.055
  const y=MathUtils.lerp(mobile?(storyFocused?-1:-.68):.1,finalY,assemble)
  const z=MathUtils.lerp(-Math.abs(distance)*2.8,Math.sin(angle)*1.1-2.5,assemble)
  // Keep wide swords/bases inside the phone viewport. The ten-product scene
  // and desktop composition are unchanged; story images clear the mobile copy.
  const mobileSize=Math.min(storyFocused?3.15:3.4,viewport.width*.88/aspect)
  const size=MathUtils.lerp(mobile?mobileSize:5.55,(mobile?1.65:2.25)+(index%3)*.1,assemble)
  const position=group.current.position
  position.x=MathUtils.lerp(position.x,x,.16);position.y=MathUtils.lerp(position.y,y,.16);position.z=MathUtils.lerp(position.z,z,.16)
  group.current.scale.setScalar(MathUtils.lerp(group.current.scale.x,size,.16))
  group.current.rotation.y=MathUtils.lerp(group.current.rotation.y,MathUtils.clamp(-distance*.14,-.3,.3)+(mobile?0:state.pointer.x*.045),.12)
  group.current.rotation.z=MathUtils.lerp(group.current.rotation.z,assemble*(index%2===0?.1:-.08),.12)
  const opacity=assemble>.1?1:MathUtils.clamp(1-Math.abs(distance)*1.4,0,1)
  material.current.opacity=MathUtils.lerp(material.current.opacity,opacity,.2)
  group.current.visible=opacity>.015 && (!mobile || assemble<.3 || [0,3,6].includes(index))
  if(Math.abs(position.x-x)+Math.abs(position.z-z)+Math.abs(position.y-y)>.003 || Math.abs(group.current.scale.x-size)>.003)state.invalidate()
 })
 return texture?<group ref={group} position={[index===0?(mobile?0:2.05):30,mobile?-.68:.1,0]} scale={mobile?3.4:5.55}>
  <mesh><planeGeometry args={[aspect,1]}/><meshBasicMaterial ref={material} map={texture} transparent alphaTest={.02} depthWrite={false} toneMapped={false}/></mesh>
 </group>:null
}

function Scene({progress,mobile,visible,onReady}:Omit<Parameters<typeof HeroScene>[0],'onFailure'>){
 const {gl,invalidate}=useThree()
 const [loadedUntil,setLoadedUntil]=useState(0)
 const stableReady=useRef(onReady);stableReady.current=onReady
 const [firstReady]=useState(()=>()=>stableReady.current())
 useEffect(()=>{const current=Math.min(9,Math.floor(progress/.88*10));setLoadedUntil(n=>Math.max(n,Math.min(9,current+1)))},[progress])
 useEffect(()=>{gl.setClearColor('#101011',0);const pointer=()=>invalidate();gl.domElement.addEventListener('pointermove',pointer);invalidate();return()=>gl.domElement.removeEventListener('pointermove',pointer)},[gl,invalidate])
 return <>{products.slice(0,progress>.86?10:loadedUntil+1).map((p,i)=><ProductPlane key={p.id} index={i} progress={progress} mobile={mobile} visible={visible} onReady={firstReady}/>)}</>
}
export default function HeroScene(props:{progress:number;mobile:boolean;visible:boolean;onReady:()=>void;onFailure:()=>void}){
 return <Canvas frameloop="demand" dpr={props.mobile?[1,1.25]:[1,1.6]} camera={{position:[0,0,10],fov:40}} gl={{alpha:true,antialias:true,powerPreference:'low-power'}} onCreated={({gl})=>{gl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();props.onFailure()},{once:true})}} fallback={null}>
  <Scene progress={props.progress} mobile={props.mobile} visible={props.visible} onReady={props.onReady}/>
 </Canvas>
}
