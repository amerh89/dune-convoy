import './menu.css'
import {createElement,ChevronsRight,ChevronsUp,Settings,Map,Warehouse,Trophy,Hexagon,Swords,ChevronLeft,ChevronRight,Lock,Star,Skull,Radio,Shield,FlaskConical,Coins,Crosshair,CalendarDays,Infinity as Forever,Target,Medal,CircleCheck,TriangleAlert,ArrowUp,Check,Plus,Minus,Download,Upload,Flag,ShieldCheck,Timer,Music,Volume2,Vibrate,Monitor} from 'lucide'
import {save,persist,saveWarning,rank,award,today,load,nextMission,best,importSave,capacity,costs,towerRanks,unlockRanks} from './save'
import {vehicles,towers,regions,type Config,type Mode,type Simulation,type Unit} from './contracts'
import {trucks} from './engine'
import {unit} from './art'

const icons={ChevronsRight,ChevronsUp,Settings,Map,Warehouse,Trophy,Hexagon,Swords,ChevronLeft,ChevronRight,Lock,Star,Skull,Radio,Shield,FlaskConical,Coins,Crosshair,CalendarDays,Forever,Target,Medal,CircleCheck,TriangleAlert,ArrowUp,Check,Plus,Minus,Download,Upload,Flag,ShieldCheck,Timer,Music,Volume2,Vibrate,Monitor}
type Icon=keyof typeof icons
type Start=(config:Config)=>void
type Fn=()=>void
const root=()=>document.getElementById('menu')!
let start:Start
let actions:Fn[]=[]
let region=0
const two=(n:number)=>String(n).padStart(2,'0')
const lvl=()=>rank(save.xp)
const icon=(name:Icon)=>createElement(icons[name]).outerHTML
const button=(html:string,fn:Fn,cls='',disabled=false,label='')=>
 `<button class="mb ${cls}" data-action="${actions.push(fn)-1}" ${disabled?'disabled':''} ${label?'aria-label="'+label+'"':''}>${html}</button>`
const credits=(n:number)=>icon('Coins')+n.toLocaleString('en-US')
const title=(t:string,s:string)=>`<span class="mst">${t}<small>${s}</small></span>`
const stats=(a:[string,number][])=>`<div class="mstats">${a.map(([t,n])=>title(n.toLocaleString('en-US'),t)).join('')}</div>`
const settingsButton=()=>button(icon('Settings'),settings,'gear',false,'Settings')
const rating=(n:number)=>`<span class="rating">${[1,2,3].map(i=>`<i class="${i<=n?'lit':''}">${icon('Star')}</i>`).join('')}</span>`
function show(html:string,cls:string,scroll=0){
 const el=root()
 const handlers=actions
 actions=[]
 el.innerHTML=`<section class="mview ${cls}">${html}${saveWarning?`<div class="mwarn">${saveWarning}</div>`:''}</section>`
 el.onclick=e=>{
  const b=(e.target as Element).closest<HTMLButtonElement>('[data-action]')
  if(b&&!b.disabled)handlers[Number(b.dataset.action)]?.()
 }
 const list=el.querySelector('.mscroll')
 if(list)list.scrollTop=scroll
}
function screen(heading:string,sub:string,body:string,side='',scroll=0){
 show(`<header>${button(icon('ChevronLeft'),home,'gear',false,'Back')}${title(heading,sub)}<div class="mright">${side||credits(save.credits)}</div></header><div class="mscroll">${body}</div>`,'mscreen',scroll)
}
function scrollY(){return root().querySelector('.mscroll')?.scrollTop||0}
function launch(mode:Mode,mission:number){
 const daily=mode==='daily'
 const seed=daily?Number(today().replaceAll('-','')):mission*3127
 start({mode,mission:daily?1+(seed*17)%50:mission,difficulty:daily?0:save.difficulty,
  seed,vehicles:daily?[0,1,2,3]:[...save.vehicles],levels:daily?Array(7).fill(3):[...save.levels],
  research:daily?[3,3,3]:[...save.research],unlocked:daily?10:towerRanks.filter(n=>n<=lvl()).length})
}
export function menu(onStart:Start){start=onStart;home()}

function home(){
 const mission=nextMission()
 const dust=Array.from({length:22},(_,i)=>`<i style="top:${40+(i*27)%60}%;animation-delay:-${(i*.66)%10}s"></i>`).join('')
 show(`<div class="mhero"></div><div class="mdust">${dust}</div>
 <header><div class="mrank"><b>${icon('ChevronsUp')}</b><span>Commander <strong>LV. ${two(lvl())}</strong><i><em style="width:${save.xp%150/1.5}%"></em></i></span></div>
 <div class="mright"><span class="mcash">${credits(save.credits)}</span>${settingsButton()}</div></header>
 <div class="mleft">
 <div class="mlogo">
 <svg role="img" aria-label="Dune Convoy" viewBox="0 0 360 192">
 <defs>
 <filter id="mfracture"><feTurbulence type="fractalNoise" baseFrequency=".47 .74" numOctaves="3" seed="12"/><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 12 0 0 0 -2.7"/></filter>
 <mask id="mwear"><rect width="100%" height="100%" fill="white" filter="url(#mfracture)"/></mask>
 <linearGradient id="mgold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffda76"/><stop offset="1" stop-color="#f8931c"/></linearGradient>
 </defs><g mask="url(#mwear)" font-weight="900" font-size="130" letter-spacing="-1">
 <text x="-5" y="91" fill="#fff4d9" lengthAdjust="spacingAndGlyphs" textLength="369">DUNE</text>
 <text x="-4" y="185" fill="url(#mgold)" lengthAdjust="spacingAndGlyphs" textLength="366">CONVOY</text></g></svg>
 <span>Desert Warfare</span></div>
 ${button(title(save.runs?'Continue':'Start convoy',`Mission ${two(mission)} &nbsp;/&nbsp; ${regions[Math.floor((mission-1)/10)]}`)+icon('ChevronsRight'),()=>launch('campaign',mission),'gold deploy',false,save.runs?'Continue':'Start convoy')}
 <div class="mpair">${button(icon('Map')+'Campaign',()=>{region=Math.floor((nextMission()-1)/10);campaign()})}${button(icon('Swords')+'Modes',modes)}</div>
 </div>
 <nav>${button(icon('Warehouse')+'Garage',garage)}${button(icon('FlaskConical')+'Research',research)}${button(icon('Trophy')+'Medals',achievements,'',false,'Achievements')}</nav>`,'mhome')
}
const difficulty=(rerender:Fn)=>button(['Normal','Hard','Nightmare'][save.difficulty]+icon('ChevronRight'),()=>{save.difficulty=(save.difficulty+1)%3;persist();rerender()},'mdiff',false,'Change difficulty')
// Nested contour lines and a two-row route, regenerated for each sector.
function survey(points:number[][]){
 let contours=''
 for(let i=0;i<6;i++){
  const cx=80+i*166, cy=(i+region)%2?282:12
  for(let ring=1;ring<=10;ring++){
   const strokes=[]
   for(let j=0;j<60;j++){
    const a=j*Math.PI/30
    const r=(1+.14*Math.sin(3*a+i)+.07*Math.sin(5*a+region)+.05*Math.cos(9*a+i))*(ring*14+3)
    strokes.push(Math.round(cx+Math.cos(a)*r)+','+Math.round(cy+Math.sin(a)*r))
   }
   contours+='<polygon points="'+strokes.join(' ')+'"/>'
  }
 }
 const route=points.map(([x,y])=>x*10+','+y*3).join(' ')
 return `<svg class="msurvey" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
  <g fill="none" stroke="#be9048" stroke-width="1.5" opacity=".26">${contours}</g>
  <polyline fill="none" stroke="#201204" stroke-width="12" points="${route}"/>
  <polyline fill="none" stroke="#ffd583" stroke-width="3" stroke-dasharray="10 8" points="${route}"/>
 </svg>`
}
function campaign(){
 const completed=save.stars.slice(region*10,region*10+10).reduce((a,b)=>a+b)
 const points=Array.from({length:10},(_,i)=>[
   10+(i<5?i:9-i)*20+Math.round(Math.sin(i+region)*2),
   (i<5?24:73)+Math.round(Math.sin(2*i+region)*5)
 ])
 const map=points.map(([x,y],i)=>{
  const n=region*10+i+1, locked=n>nextMission(),boss=n%5===0
  const badge=button(`<span>${locked?icon('Lock'):boss?icon('Skull'):icon('Flag')}${two(n)}</span>`,()=>launch('campaign',n),`${boss?'mboss':''} ${n===nextMission()?'gold':''}`,locked,'Mission '+two(n))
  return `<div class="mmarker" style="left:${x}%;top:${y}%">${badge}${rating(save.stars[n-1])}</div>`
 }).join('')
 screen('Campaign','Select a mission to deploy',`
 <div class="mregion">${button(icon('ChevronLeft'),()=>{region--;campaign()},'gear',region===0,'Previous region')}
 ${title(regions[region],`Sector ${two(region+1)} &nbsp; / &nbsp; ${completed} of 30 stars`)}
 ${button(icon('ChevronRight'),()=>{region++;campaign()},'gear',region===4,'Next region')}</div>
 <div class="mmap">${survey(points)}${map}</div>`,difficulty(campaign))
}
const specials:[Mode,string,Icon,string][]=[
 ['endless','Endless Survival','Forever','Hold against escalating waves.'],
 ['daily','Daily Challenge','CalendarDays','Fixed fleet and upgrades · resets at 00:00 UTC.'],
 ['boss','Boss Rush','Skull','Face five bosses in succession.'],
 ['hardcore','Hardcore','TriangleAlert','Lost vehicles stay destroyed for this run.']
]
function modes(){
 screen('Combat modes','Select an operation to deploy',specials.map(([mode,name,symbol,desc])=>
 button(icon(symbol)+title(name,desc)+title(String(best(mode)),'Best')+icon('ChevronsRight'),()=>launch(mode,mode==='hardcore'?nextMission():1),'mrow')).join(''),difficulty(modes))
}
function garage(){
 const scroll=scrollY()
 const desc=['Light escort','Protect at all costs','Armored escort','Blast damage','Restores hulls','Drone support','Shields allies']
 const list=vehicles.map((name,id)=>{
  const level=save.levels[id],price=100*level,owned=save.vehicles.includes(id)
  const blocked=lvl()<unlockRanks[id],full=save.vehicles.length>=4||load(save.vehicles)+costs[id]>capacity
  const [hp,armor,speed]=trucks[id]
  function toggle(){
   if(owned)save.vehicles.splice(save.vehicles.indexOf(id),1)
   else save.vehicles.push(id)
   persist();garage()
  }
  const deploy=blocked?button(icon('Lock')+'Lv. '+unlockRanks[id],toggle,'',true):
   button(id===1?'Required':owned?icon('Minus')+'Remove':full?'Full':icon('Plus')+'Deploy',toggle,owned?'mactive':'',id===1||(owned?save.vehicles.length<=2:full))
  const upgrade=button(level===5?'Max':icon('ArrowUp')+credits(price),()=>{save.credits-=price;save.levels[id]++;persist();garage()},'mupgrade',blocked||level===5||save.credits<price,'Upgrade '+name)
  return `<article class="mrow"><canvas width="180" height="108"></canvas>${title(name+' · '+level,desc[id]+' · '+costs[id]+' supply')}${title(Math.round(hp*(1+.15*(level-1))*(1+.06*save.research[1]))+' HP',armor+' armor · '+speed+' spd')}${upgrade}${deploy}</article>`
 }).join('')
 screen('Garage',`Fleet ${save.vehicles.length}/4  ·  Supply ${load(save.vehicles)}/${capacity}  ·  +15% hull and damage per level`,list,'',scroll)
 root().querySelectorAll('canvas').forEach((c,type)=>{
  const ctx=c.getContext('2d')!
  ctx.translate(90,64);ctx.scale(2,2)
  const u:Unit={id:type,x:0,y:0,type,kind:'vehicle',hp:100,maxHp:100,level:save.levels[type],angle:.35,aim:.35,range:0}
  unit(ctx,u,0)
 })
}
function research(){
 const scroll=scrollY()
 const branches:[string,Icon,string][]=[['Ballistics','Crosshair','+6% damage'],['Composite plating','Shield','+6% hull strength'],['Logistics','Coins','+$50 starting funds']]
 const upgrades=branches.map(([name,symbol,desc],i)=>{
  const level=save.research[i], price=150*(level+1)
  return `<article class="mrow">${icon(symbol)}${title(name,desc+' per rank')}${title(level+' / 5','Rank')}${button(level>=5?'Max':icon('ArrowUp')+credits(price),()=>{save.credits-=price;save.research[i]++;persist();research()},'mupgrade',level>=5||save.credits<price,'Upgrade '+name)}</article>`
 }).join('')
 screen('Research','Permanent upgrades · earn credits in combat',upgrades+`<h3>Defense unlocks</h3><div class="munlocks">${towers.map((name,i)=>`<span>${icon(towerRanks[i]<=lvl()?'Check':'Lock')}${name} · LV ${towerRanks[i]}</span>`).join('')}</div>`,'',scroll)
}
function achievements(){
 const complete=save.stars.filter(Boolean).length
 const medals:[string,string,boolean][]=[
  ['First light','Win your first operation',save.wins>0],['Sharpshooter','Eliminate 100 hostiles',save.kills>=100],
  ['Gold standard','Earn three stars on a mission',save.stars.includes(3)],['Giant killer','Finish a boss operation',save.bosses>0],
  ['Mechanic','Fully upgrade a vehicle',save.levels.includes(5)],['War veteran','Play 25 operations',save.runs>=25],
  ['Pathfinder','Clear Red Canyon',complete>=10],['Convoy commander','Clear all 50 missions',complete===50]
 ]
 screen('Achievements',`${medals.filter(m=>m[2]).length} of ${medals.length} medals earned · ${save.xp} XP`,
 stats([['Kills',save.kills],['Runs',save.runs],['Victories',save.wins],['Stars',save.stars.reduce((a,b)=>a+b)]])+
 `<div class="mmedals">${medals.map(([name,s,done])=>`<article class="mrow ${done?'':'mlock'}">${icon(done?'Medal':'Lock')}${title(name,s)}</article>`).join('')}</div>`)
}
function settings(){
 const y=scrollY()
 const toggles:[keyof Pick<typeof save,'music'|'sfx'|'vibration'|'shake'>,Icon,string][]=[
  ['music','Music','Music'],['sfx','Volume2','Sound effects'],['shake','Monitor','Screen shake'],['vibration','Vibrate','Vibration']
 ]
 const rows=toggles.map(([k,s,t])=>{
  const disabled=k==='vibration'&&!navigator.vibrate
  return button(icon(s)+t+`<strong>${disabled?'Unavailable':save[k]?'ON':'OFF'}</strong>`,()=>{save[k]=!save[k];persist();settings()},'mrow',disabled)
 }).join('')
 screen('Settings','Preferences save automatically',`<div class="mmedals">${rows}
 ${button(icon('Monitor')+'Graphics<strong>'+['Low','Medium','High'][save.quality]+'</strong>',()=>{save.quality=(save.quality+1)%3;persist();settings()},'mrow')}
 ${button(icon('Shield')+'Difficulty<strong>'+['Normal','Hard','Nightmare'][save.difficulty]+'</strong>',()=>{save.difficulty=(save.difficulty+1)%3;persist();settings()},'mrow')}
 ${button(icon('Download')+'Export save',exportFile,'mrow')}${button(icon('Upload')+'Import save',importFile,'mrow')}
 </div>`,'',y)
}
function exportFile(){
 const link=document.createElement('a')
 link.download='dune-convoy-'+today()+'.json'
 link.href=URL.createObjectURL(new Blob([JSON.stringify(save)],{type:'application/json'}))
 document.body.appendChild(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function importFile(){
 const input=document.createElement('input')
 input.type='file';input.accept='.json,application/json'
 input.onchange=async()=>{
  const file=input.files?.[0]
  if(!file||!confirm('Replace your local progress with this save?'))return
  try{
   if(file.size>65536)throw Error('File too large')
   importSave(await file.text())
   home()
  }catch{alert('Invalid or incompatible save. Your progress is unchanged.')}
 }
 input.click()
}
export function results(sim:Simulation,onStart:Start){
 start=onStart
 const {mission,mode}=sim.config
 const won=sim.status==='won',campaign=mode==='campaign'
 const {xp,credits:reward,prev,score}=award(sim)
 const unlocks=[...vehicles.filter((_,i)=>unlockRanks[i]>prev&&unlockRanks[i]<=lvl()),...towers.filter((_,i)=>towerRanks[i]>prev&&towerRanks[i]<=lvl())]
 const label=campaign?'Mission '+two(mission)+' · '+regions[Math.floor((mission-1)/10)]:specials.find(s=>s[0]===mode)![1]
 const after=won&&campaign&&mission<50
 show(`<div class="mafter">
 <strong>${label}</strong>
 <h2>${won?'Mission complete':mode==='endless'?'Last stand':'Mission failed'}</h2>
 ${won?rating(sim.stars):''}
 ${stats([['Kills',sim.kills],['Score',score],['Credits',reward],['XP',xp]])}
 <div class="mbonus">${unlocks.length?'Unlocked · '+unlocks.join(' / '):'Commander LV. '+lvl()+' · '+(150-save.xp%150)+' XP to promotion'}</div>
 <div class="mpair">${button('Main menu',home)}${button((after?'Next mission':'Retry')+icon('ChevronsRight'),()=>launch(mode,after?mission+1:mission),'gold')}</div>
 </div>`,'mresult')
}
