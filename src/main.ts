import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/rajdhani/latin-600.css'
import '@fontsource/rajdhani/latin-700.css'
import './style.css'
import Phaser from 'phaser'
import {createElement,Pause,Play,Square,Plane,LocateFixed,Crosshair,Coins,Skull,X,ShieldPlus,ChevronsUp,ChevronsRight,Truck,Check,RotateCcw,House,Shield,Zap,Satellite,Helicopter,Bomb} from 'lucide'
import {menu,results} from './menu'
import {type Config,type Unit,type Point,towers,prices,abilities,enemies,vehicles,regions} from './contracts'
import {Battle,ranges,radii,sellValue} from './engine'
import {save} from './save'
import {mix,unlock,sound} from './audio'
import {unit} from './art'
import {reset,view,locate,paint} from './render'

const $=(id:string)=>document.getElementById(id)!
const hud=$('hud'),field=$('field'),menus=$('menu')
const icons={Pause,Play,Square,Plane,LocateFixed,Crosshair,Coins,Skull,X,ShieldPlus,ChevronsUp,ChevronsRight,Truck,Check,RotateCcw,House,Shield,Zap,Satellite,Helicopter,Bomb}
type Icon=keyof typeof icons
const icon=(i:Icon)=>createElement(icons[i]).outerHTML
let s:Battle,active=false,paused=false,rate=1,started=false,scene:Board|undefined
let selected:Unit|undefined,pad=-1,ability=-1,target:Point|undefined
let builds=0
const abilityIcons:Icon[]=['Plane','Satellite','ShieldPlus','Bomb','Zap','Helicopter','Shield']
const descriptions=['Rapid • AA','Anti-armor','Splash • AA','Chain • AA','Burn','Critical','Beam','Disable','Pierce','Air patrol']
const button=(id:string,label:string,i?:Icon,cls='',disabled=false)=>`<button data-id="${id}" class="${cls}" aria-label="${label||i}" ${disabled?'disabled':''}>${i?icon(i):''}${label}</button>`
const close=()=>button('close','','X')
function start(config:Config){
 s=new Battle(config)
 selected=undefined;pad=ability=-1;target=undefined;paused=started=false;rate=1;builds=0
 reset(s);active=true;menus.style.display='none';hud.hidden=false
 hud.innerHTML=`<div class="top">
 <div class="mission"><b>${String(config.mission).padStart(2,'0')}</b><div>${config.mode==='campaign'?regions[Math.floor((config.mission-1)/10)]:config.mode}<div class="progress"><div id="route"></div></div></div></div>
 <div id="boss"></div><div class="meter">${icon('Truck')}<span id="health"></span></div>
 <div class="meter">${icon('Skull')}<span id="wave"></span></div>
 <div class="meter gold">${icon('Coins')}<span id="cash"></span></div>
 ${button('rate','1×')}${button('pause','','Pause')}</div>
 <div id="notice"></div>
 <div id="controls"></div><div id="modal" hidden></div>`
 controls();update();scene?.refresh()
}
function clear(){
 selected=undefined;pad=ability=-1;target=undefined;view.ring=null
}
function home(){
 active=false;hud.hidden=true;menus.style.display='block';menu(start)
}
function controls(){
 const u=selected
 let html=''
 if(ability===-2){
  html=abilities.map((a,i)=>button('call'+i,a,abilityIcons[i],'stack',s.cooldowns[i]>0)).join('')+close()
 }else if(ability>=0){
  html=`<strong>${abilities[ability]}<small>Tap terrain to aim</small></strong>`+button('fire','Confirm','Check','go',!target)+close()
 }else if(pad>=0){
  html=towers.slice(0,s.config.unlocked).map((a,i)=>`<button data-id="build${i}" class="turret" aria-label="${a}" ${s.cash<prices[i]?'disabled':''}><canvas width="130" height="96"></canvas>${a}<b>$${prices[i]}</b></button>`).join('')+close()
 }else if(u){
  const tower=u.kind==='tower',cost=s.upgradeCost(u)
  html=`<strong>${(tower?towers:vehicles)[u.type]} · L${u.level}<small id="details"></small></strong>`
  if(tower){
   if(u.level<5)html+=(u.level===2?[1,2]:[0]).map(i=>button('up'+i,['Upgrade','Power','Range'][i]+' $'+cost,'ChevronsUp','go',cost>s.cash)).join('')
   html+=button('priority',['Near','Strong','Weak'][u.priority||0],'Crosshair')+button('sell','Sell $'+sellValue(u))
  }else html+=button('repair','Repair','ShieldPlus')
  html+=close()
 }else{
  html=button('move',s.speed?'Halt':'Move',s.speed?'Square':'Play','go')+button('rush',s.speed===1.5?'Cruise':'Boost','ChevronsRight')+
   '<div class="gap"></div>'+button('center','','LocateFixed')+button('support','Support','Plane','support')
 }
 $('controls').innerHTML=html
 $('controls').className=pad>=0?'building':''
 hud.querySelectorAll('canvas').forEach((c,type)=>{
  const ctx=c.getContext('2d')!;ctx.translate(65,77);ctx.scale(1.52,1.52)
  unit(ctx,{kind:'tower',type,aim:-.28,angle:0,hp:1,maxHp:1,level:1,x:0,y:0,id:0,range:1},0)
 })
 update()
}
function set(id:string,value:string){
 const el=$(id);if(el&&el.textContent!==value)el.textContent=value
}
function update(){
 const fleet=s.units.filter(u=>u.kind==='vehicle')
 const hp=fleet.reduce((a,u)=>a+u.hp,0)/fleet.reduce((a,u)=>a+u.maxHp,0)
 set('health',Math.round(100*(hp||0))+'%')
 set('wave',s.wave+'/'+(s.waves===Infinity?'∞':s.waves))
 set('cash',String(s.cash))
 $('route').style.width=(s.distance-250)/(s.length-250)*100+'%'
 const boss=s.units.find(u=>u.kind==='enemy'&&u.type>=9)
 set('boss',boss?enemies[boss.type]:'')
 if(boss)$('boss').style.setProperty('--life',100*boss.hp/boss.maxHp+'%')
 if(selected&&!s.units.some(u=>u===selected)){clear();controls();return}
 let note=''
 if(selected){
  const u=selected
  view.ring={x:u.x,y:u.y,radius:u.range||45}
  set('details',Math.ceil(u.hp)+' HP  /  '+Math.floor(u.damage||0)+' DMG')
  const b=hud.querySelector<HTMLButtonElement>('[data-id=repair]')
  if(b){const cost=s.repairCost(u);b.disabled=!cost||cost>s.cash;b.textContent=cost?'Repair $'+cost:'Full health'}
  if(u.kind==='tower')note=descriptions[u.type]+'  •  Range '+Math.round(u.range)
 }else if(pad>=0)note='Select defense  /  65% automatic salvage'
 else if(ability===-2){
  abilityIcons.forEach((ic,i)=>{
   const b=hud.querySelector<HTMLButtonElement>('[data-id=call'+i+']')!
   const cd=Math.ceil(s.cooldowns[i]);b.disabled=cd>0
   if(b.dataset.cd!==String(cd)){b.innerHTML=icon(ic)+(cd?cd+'s':abilities[i]);b.dataset.cd=String(cd)}
  })
 }else if(ability===-1&&!boss){
  if(!started)note=builds?'Tap Move to depart':s.config.mission===1?'Tap a + pad to build a defense':s.objective
  else if(!s.speed)note='Auto-move after 12s'
  else if(s.engaged&&s.wave===1&&s.config.mission===1)note='Tap enemy to focus fire'
 }
 $('notice').className=started&&!selected&&pad<0?'lower':'';set('notice',boss?'':note)
}
function pause(){
 if(!active)return
 paused=true
 $('modal').hidden=false
 $('modal').innerHTML=`<section><strong>Operation paused</strong><p>Escort cargo to extraction • ${s.objective}</p><p>Tap + to build. Tap towers to upgrade and trucks to repair.<br>Drag to scout. Pinch to zoom. Defenses recycle for 65%.</p><div>${button('resume','Resume','Play','go')+button('restart','Restart','RotateCcw')+button('home','Menu','House')}</div></section>`
}
hud.onclick=e=>{
 const id=(e.target as HTMLElement).closest('button')?.dataset.id
 if(!id)return
 const n=Number(id.slice(-1))
 if(id==='home'){home();return}
 if(id==='restart'){start(s.config);return}
 if(id==='pause'){pause();return}
 if(id==='resume'){paused=false;$('modal').hidden=true;return}
 if(id==='rate'){
  rate=3-rate
  hud.querySelector('[data-id=rate]')!.textContent=rate+'×';return
 }
 if(id==='move'||id==='rush'){
  started=true;s.act({kind:'move',speed:id==='move'?s.speed?0:1:s.speed===1.5?1:1.5})
 }
 if(id==='center'){view.auto=true;view.z=1}
 if(id==='close')clear()
 if(id==='support')ability=-2
 if(id.startsWith('call'))ability=n
 if(id==='fire'&&target){s.act({kind:'ability',type:ability,...target});clear()}
 if(id.startsWith('build')){
  s.act({kind:'build',pad,type:n});builds++;clear()
 }
 if(selected){
  const uid=selected.id
  if(id.startsWith('up'))s.act({kind:'upgrade',id:uid,branch:n})
  if(id==='priority'||id==='sell'||id==='repair')s.act({kind:id,id:uid})
  if(id==='sell')clear()
 }
 controls()
}
hud.onpointerover=e=>{
 const id=(e.target as HTMLElement).closest('button')?.dataset.id
 if(pad>=0&&id?.startsWith('build'))view.ring={...s.pads[pad],radius:ranges[Number(id.slice(-1))]}
}
function tap(p:Point){
 if(ability>=0){
  target=p;view.ring={...p,radius:radii[ability]||45,red:[0,1,3].includes(ability)}
 }else{
  clear()
  const dist=(a:Point)=>Math.hypot(p.x-a.x,p.y-a.y+('kind' in a?9:0))
  const u=s.units.filter(a=>a.hp>0&&dist(a)<37).sort((a,b)=>dist(a)-dist(b))[0]
  if(u?.kind==='enemy')s.act({kind:'focus',id:u.id})
  else if(u?.kind==='vehicle'||u?.spent)selected=u
  else{
   pad=s.pads.findIndex(a=>a.x>=s.distance-315&&dist(a)<39)
   if(pad>=0)view.ring={...s.pads[pad],radius:ranges[0]}
  }
 }
 controls()
}
const pointers=new Map<number,Point>()
let moved=false,initial:Point
const span=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
function zoom(z:number){view.z=Math.max(.84,Math.min(1.65,z))}
field.onpointerdown=e=>{
 if(!active||paused)return
 field.setPointerCapture(e.pointerId)
 initial={x:e.clientX,y:e.clientY};pointers.set(e.pointerId,initial);moved=pointers.size>1
}
field.onpointermove=e=>{
 const prev=pointers.get(e.pointerId)
 if(!prev||paused)return
 const x=e.clientX,y=e.clientY,d=pointers.size===2?span():0
 pointers.set(e.pointerId,{x,y})
 if(d){zoom(view.z*span()/d);return}
 if(!moved&&Math.hypot(x-initial.x,y-initial.y)<7)return
 moved=true;view.auto=false;view.x-=(x-prev.x)*view.w/innerWidth;view.y-=(y-prev.y)*view.h/innerHeight
}
field.onpointerup=e=>{
 if(pointers.delete(e.pointerId)&&!moved&&active&&!paused)tap(locate(e.clientX,e.clientY))
}
field.onpointercancel=e=>pointers.delete(e.pointerId)
field.onwheel=e=>zoom(view.z*Math.exp(-e.deltaY*.001))
document.addEventListener('pointerdown',e=>{unlock();if((e.target as HTMLElement).closest('button'))sound('tap')},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();mix(false,false)}})
window.addEventListener('blur',pause)
window.addEventListener('resize',()=>{if(innerWidth<innerHeight)pause()})

class Board extends Phaser.Scene{
 tex!:Phaser.Textures.CanvasTexture
 sprite!:Phaser.GameObjects.Image
 slow=0
 create(){
  scene=this
  this.tex=this.textures.createCanvas('battle',900,420)!
  this.sprite=this.add.image(0,0,'battle').setOrigin(0)
  this.scale.on('resize',()=>this.refresh())
  this.refresh()
 }
 refresh(){
  if(!active)return
  const scale=Math.min(devicePixelRatio,1500/innerWidth,720/innerHeight,[1,1.25,1.65][view.quality])
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale)
  this.tex.setSize(w,h);this.sprite.setDisplaySize(this.scale.width,this.scale.height)
  paint(this.tex.context,s,0);this.tex.refresh()
 }
 update(_time:number,ms:number){
  mix(active&&!paused,active&&!!s.speed)
  if(!active||paused)return
  if(ms>29&&view.quality>0&&++this.slow>80){view.quality--;this.slow=0;this.refresh()}
  const dt=Math.min(.12,ms*.001)*rate,prev=s.speed
  if(ability===-1&&pad<0&&!selected){
   s.step(dt)
   if(prev!==s.speed)controls()
  }
  paint(this.tex.context,s,dt);this.tex.refresh();update()
  if(s.status!=='playing'){
   sound(s.status);active=false;hud.hidden=true;menus.style.display='block';results(s,start)
  }
 }
}
menu(start)
const game=new Phaser.Game({type:Phaser.AUTO,parent:field,scale:{mode:Phaser.Scale.RESIZE},scene:Board,audio:{noAudio:true},input:{touch:false,mouse:false,keyboard:false},banner:false})
if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
