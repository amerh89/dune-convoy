import type {Mode,Simulation} from './contracts'

const key='duneConvoy.save'
export const unlockRanks=[1,1,1,2,4,6,8]
export const towerRanks=[1,1,1,1,1,2,3,5,7,9]
export const costs=[2,1,3,4,3,4,3]
export const capacity=11
export const load=(fleet:number[])=>fleet.reduce((a,b)=>a+costs[b],0)
const fresh=()=>({
 version:1,music:true,sfx:true,shake:true,vibration:true,quality:2,difficulty:0,
 credits:150,xp:0,kills:0,wins:0,runs:0,bosses:0,
 stars:Array<number>(50).fill(0), scores:{campaign:0,endless:0,daily:0,boss:0,hardcore:0},
 date:'',dailyScore:0,
 vehicles:[0,1,2], levels:Array<number>(7).fill(1),research:[0,0,0]
})
type Save=ReturnType<typeof fresh>
export const rank=(xp:number)=>1+Math.floor(xp/150)
function decode(data:string):Save{
 const s=JSON.parse(data)
 function validate(v:unknown,template:unknown):boolean{
  if(typeof template==='number')return Number.isSafeInteger(v)&&Number(v)>=0
  if(Array.isArray(template))return Array.isArray(v)&&v.length===template.length&&v.every(n=>validate(n,0))
  if(typeof template==='object'&&template){
   if(!v||typeof v!=='object'||Array.isArray(v))return false
   return Object.keys(v).length===Object.keys(template).length && Object.entries(template).every(([k,t])=>Object.hasOwn(v,k)&&validate((v as Record<string,unknown>)[k],t))
  }
  return typeof v===typeof template
 }
 const template=fresh()
 if(!s||!Array.isArray(s.vehicles)||s.vehicles.length>4)throw Error('Invalid fleet')
 template.vehicles=s.vehicles
 if(!validate(s,template)||s.version!==1)throw Error('Invalid or outdated save')
 const test:Save=s
 if(test.quality>2||test.difficulty>2||test.stars.some(n=>n>3)||test.levels.some(n=>n>5||n<1)||
 test.research.some(n=>n>5)||test.vehicles.length<2||new Set(test.vehicles).size!==test.vehicles.length||
 !test.vehicles.includes(1)||test.vehicles.some(n=>n>6||unlockRanks[n]>rank(test.xp))||load(test.vehicles)>capacity||
 !/^([0-9]{4}-[0-9]{2}-[0-9]{2})?$/.test(test.date))throw Error('Invalid progress data')
 return test
}
export let saveWarning=''
function read(){
 try{
  for(const k of [key,key+'.bak']){
   const data=localStorage.getItem(k)
   if(!data)continue
   try{return decode(data)}catch{saveWarning='Save damaged. Loaded recovery data.'}
  }
 }catch{saveWarning='Storage unavailable. Export your progress.'}
 return fresh()
}
export const save=read()
export function persist(){
 try{
  const data=JSON.stringify(save)
  localStorage.setItem(key,data)
  localStorage.setItem(key+'.bak',data)
  saveWarning=''
 }catch{saveWarning='Unable to save locally. Export your progress.'}
}
export function importSave(data:string){
 Object.assign(save,decode(data))
 persist()
}
export const today=()=>new Date().toISOString().slice(0,10)
export const nextMission=()=>{const i=save.stars.indexOf(0);return i<0?50:i+1}
export const best=(mode:Mode)=>mode==='daily'?(save.date===today()?save.dailyScore:0):save.scores[mode]
export function award(sim:Simulation){
 const {mode,mission,difficulty}=sim.config
 const win=sim.status==='won', prev=rank(save.xp)
 const first=mode==='campaign'&&win&&!save.stars[mission-1]
 const score=Math.floor(sim.kills*100+sim.wave*200+sim.stars*500)
 const xp=Math.min(150,sim.kills*3)+(win?80:0)+(first?40:0)
 const credits=Math.floor((sim.kills*3+(win?100:0)+(first?80:0)+(win&&mission%5===0?100:0))*(1+difficulty*.4))
 save.runs++
 save.kills+=sim.kills
 save.xp+=xp
 save.credits+=credits
 save.wins+=Number(win)
 if(win&&(mode==='boss'||mission%5===0))save.bosses++
 if(mode==='campaign'&&win)save.stars[mission-1]=Math.max(save.stars[mission-1],sim.stars)
 if(mode==='daily'){
  save.dailyScore=Math.max(best('daily'),score)
  save.date=today()
 }
 save.scores[mode]=Math.max(save.scores[mode],score)
 persist()
 return {xp,credits,prev,score}
}
