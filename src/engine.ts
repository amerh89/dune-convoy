// All distances are in world pixels, all intervals in seconds.
// Hull, armour, travel speed, firing radius, shot damage, reload.
export const trucks = [
  [235,2,59,219,6,.45], [260,2,49,0,0,0], [340,5,47,223,14,.63],
  [215,2,48,265,50,2.35], [210,2,50,169,18,2.7], [204,1,52,224,6,.34],
  [247,3,48,155,0,0],
] as const

// Hull, armour, speed, range, damage, reload, bounty.
const hostiles = [
  [38,0,96,85,5,.82,16], // motorcycles
  [61,1,85,112,9,1.1,22],
  [38,0,116,23,40,1,19], // kamikaze
  [108,3,65,127,12,1.25,30],
  [176,5,51,180,31,2.25,48],
  [92,1,86,162,10,.95,34],
  [155,2,87,51,19,1.48,44],
  [98,2,71,112,7,1.12,35],
  [148,3,93,110,8,.52,41],
  [760,2,57,123,13,1,180], // Reaper
  [980,4,54,140,21,1.53,205],
  [1360,4,68,80,24,1.7,230],
  [1120,2,85,145,11,.73,255],
  [1710,6,42,152,28,1.9,280],
] as const

// Convoy gets close support from turrets. High-rate weapons deliberately
// lose much of their output to armour unless specialised.
const weapon = [
  // radius, shot damage, reload, armour penetration, anti-air
  [214,6,.156,0,true],
  [253,76,1.61,5,false],
  [273,69,1.86,2,true],
  [218,31,.81,2,true],
  [176,7,.14,3,false],
  [361,108,2.12,4,true],
  [250,12,.114,4,true],
  [197,21,3,6,true],
  [309,138,1.98,9,false],
  [304,17,.244,1,true],
] as const

const airborne = (type:number) => type === 2 || type === 5 || type === 12
const clamp = (x:number, lo:number, hi:number) => Math.min(hi, Math.max(lo,x))
import { prices,enemies, type Simulation,type Unit,type Config,type Action,type FX,type Point } from './contracts'

export const ranges = weapon.map(w=>w[0]) as number[]
export const radii = [120,78,170,142,175,0,165]
export const recharge = [32,40,29,37,27,44,38]
export const sellValue = (u:Unit) => Math.floor((u.spent ?? 0)*.65)

interface Actor extends Unit {
  slot:number
  reload:number
  shield:number
  burn:number
  disabled:number
  special:number
  phase:number
  ttl:number
  armor:number
  damage:number
}
const dist = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y)
const pos = ({x,y}:Point) => ({x,y})
const face = (a:Point,b:Point)=> Math.atan2(b.y-a.y,b.x-a.x)

const regions = [
  { types:[0,1,2,3,4], speed:1,   money:440, gap:448, turns:2.3 },
  { types:[1,3,5,0,4], speed:1.1, money:540, gap:503, turns:1.3 },
  { types:[3,4,2,7,1], speed:1,   money:625, gap:405, turns:2.7 },
  { types:[0,2,6,5,8], speed:1.2, money:695, gap:428, turns:1.9 },
  { types:[4,7,8,3,5], speed:1,   money:840, gap:485, turns:2.5 },
]
const objectives = ['Cargo ≥ 70%', 'No vehicle losses', 'Spend no repairs', 'Cargo ≥ 85%', 'Save $300']
const difficulty = [1,1.26,1.54]

export class Battle implements Simulation {
  units:Actor[]=[]
  events:FX[]=[]
  pads:Point[]=[]
  speed=0
  time=0
  distance=250
  length:number
  cash:number
  cooldowns=radii.map(()=>0)
  status:Simulation['status']='playing'
  focus?:number
  stars=0
  kills=0
  wave=0
  waves:number
  objective:string

  private id=1
  private seed:number
  private region:number
  private rank:number
  private spec:typeof regions[number]
  private gates:number[]=[]
  private started=false
  private stop=0
  private losses=0
  private repairs=0
  private speedLimit:number
  private attack=1
  private hull=1
  private challenge:number
  private objectiveIndex:number
  private reserves:number[]=[]
  private schedule:{at:number, run:()=>void}[]=[]
  private active=false
  get engaged(){return this.active}
  private pending=false
  private lap=0

  constructor(public config:Config){
    const {mode,mission,difficulty:d,research,vehicles,seed}=config
    this.seed=seed+mission*7919
    this.region=Math.floor((mission-1)/10)
    this.rank=(mission-1)%10
    this.spec=regions[this.region]
    this.challenge=difficulty[d]
    this.attack=1+research[0]*.06
    this.hull=1+research[1]*.06
    this.cash=(mode==='boss'?950:this.spec.money)+research[2]*50+25*(mission%4)
    this.waves=mode==='boss'?5:mode==='endless'?Infinity:mission===2?4:3+Math.min(3,Math.floor(mission/3))+mission%2
    this.objectiveIndex=(mission-1)%objectives.length
    this.objective=mode==='endless'?'Hold the route':objectives[this.objectiveIndex]
    let x=500
    for(let i=0;i<Math.min(this.waves,8);i++){
      this.gates.push(x)
      // Straddle the road on the inside of sharp bends. Placing pads
      // on the outer edges puts them under the HUD in landscape.
      const rise=this.road(x+70)-this.road(x-93)
      const side=Math.abs(rise)>24?Math.sign(rise):i%2?1:-1
      for(const dx of [-93,70]){
        const y=this.road(x+dx)+(dx<0?side:-side)*(91+this.random()*17)
        this.pads.push({x:x+dx,y})
      }
      x+=this.spec.gap+Math.round((this.random()-.5)*116)
    }
    this.length=this.gates[this.gates.length-1]+195
    this.speedLimit=Math.min(...vehicles.map(v=>trucks[v][2]))
    vehicles.forEach((type,i)=>this.addVehicle(type,i))
  }

  private random(){
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0
    return this.seed/4294967296
  }
  road(x:number){
    const a=x*(this.spec.turns+.08*this.rank)/350+(this.config.seed%11)*.6+this.config.mission
    return 360+Math.sin(a)*77+Math.sin(a*1.7+.9)*27
  }
  private spawn(kind:Actor['kind'],type:number,p:Point,hp:number,armor:number,range:number,level=1,slot=-1){
    const a:Actor={kind,type,...pos(p),hp,maxHp:hp,armor,range,level,slot,id:this.id++,angle:0,aim:0,
      shield:0,burn:0,disabled:0,reload:0,special:3,phase:1,ttl:Infinity,damage:0,priority:0}
    this.units.push(a)
    return a
  }
  private addVehicle(type:number,slot:number){
    const [base,armor,,range]=trucks[type]
    const level=this.config.levels[type]??1
    const x=this.distance-slot*75
    const u=this.spawn('vehicle',type,{x,y:this.road(x)},Math.round(base*this.hull*(1+.15*(level-1))),armor,range,level,slot)
    u.angle=Math.atan((this.road(x+5)-this.road(x-5))/10)
    return u
  }
  private later(seconds:number,run:()=>void){
    this.schedule.push({at:this.time+seconds,run})
  }
  private emit(kind:FX['kind'],p:Point,opts:Partial<FX>={}){
    this.events.push({...pos(p),kind,...opts})
  }

  upgradeCost(u:Unit){return Math.round(prices[u.type]*(.33+.15*u.level)/5)*5}
  repairCost(u:Unit){return Math.ceil((u.maxHp-u.hp)*.4)}
  act(a:Action){
    if(this.status!=='playing')return
    if(a.kind==='move'){
      if(a.speed!==0&&a.speed!==1&&a.speed!==1.5)return
      this.speed=a.speed
      if(this.speed)this.started=true
      return
    }
    if(a.kind==='ability'){
      if(this.cooldowns[a.type]!==0||!Number.isFinite(a.x+a.y))return
      this.cooldowns[a.type]=recharge[a.type]
      this.cast(a.type,pos(a))
      return
    }
    if(a.kind==='build'){
      const p=this.pads[a.pad], price=prices[a.type]
      if(!p||!price||price>this.cash||a.type>=this.config.unlocked||p.x<this.distance-315||
          this.units.some(t=>t.kind==='tower'&&t.slot===a.pad))return
      this.cash-=price
      const u=this.spawn('tower',a.type,p,Math.round((200+price*.4)*this.hull),3,ranges[a.type],1,a.pad)
      u.spent=price
      this.emit('build',u)
      return
    }
    const u=this.units.find(t=>t.id===a.id&&t.hp>0)
    if(!u)return
    if(u.kind==='enemy'){
      if(a.kind==='focus')this.focus=this.focus===a.id?undefined:a.id
      return
    }
    if(a.kind==='repair'){
      const cost=this.repairCost(u)
      if(cost>0&&cost<=this.cash){
        this.cash-=cost
        u.hp=u.maxHp
        this.repairs++
        this.emit('text',u,{label:'REPAIRED'})
      }
      return
    }
    if(u.kind!=='tower'||u.ttl!==Infinity)return
    if(a.kind==='sell')this.recycle(u)
    if(a.kind==='priority')u.priority=((u.priority??0)+1)%3
    if(a.kind==='upgrade'&&u.level<5){
      const price=this.upgradeCost(u)
      if(this.cash<price)return
      if(u.level===2){
        if(a.branch!==1&&a.branch!==2)return
        u.branch=a.branch
      }
      this.cash-=price
      u.spent=(u.spent??0)+price
      u.level++
      u.maxHp+=48
      u.hp=u.maxHp
      u.range=ranges[u.type]*(1+.04*(u.level-1)+(u.branch===2?.32:0))
      this.emit('build',u,{type:1})
    }
  }
  private recycle(u:Actor){
    const value=sellValue(u)
    this.cash+=value
    this.units.splice(this.units.indexOf(u),1)
    this.emit('cash',u,{value})
  }

  private cast(type:number,p:Point){
    const radius=radii[type]
    this.emit('ability',p,{type,radius})
    const affect=(fn:(u:Actor)=>void,hostile=true)=> {
      for(const u of this.units){
        if((u.kind==='enemy')===hostile&&u.hp>0&&dist(u,p)<=radius)fn(u)
      }
    }
    if(type===0)this.later(.45,()=>affect(u=>this.hurt(u,123)))
    if(type===1)for(let i=0;i<12;i++)this.later(i*.1,()=>affect(u=>this.hurt(u,23)))
    if(type===2)affect(u=>u.hp=Math.min(u.maxHp,u.hp+Math.round(u.maxHp*.42)),false)
    if(type===3)for(let i=0;i<6;i++)this.later(.35+i*.36,()=>{
      this.emit('boom',{x:p.x+this.random()*140-70,y:p.y+this.random()*140-70})
      affect(u=>this.hurt(u,32))
    })
    if(type===4)affect(u=>u.disabled=u.type>=9?2:5)
    if(type===5)this.spawn('tower',9,p,235,3,224).ttl=12
    if(type===6)affect(u=>u.shield=6,false)
  }

  // A finite roster per gate. No enemies or cooldown progress while
  // parked between fights. Endless laps reuse the same road and pads.
  private ambush(x:number){
    this.wave++
    const {mode,mission}=this.config
    const wave=this.wave
    const boss=mode==='boss'?8+wave:
      mode==='endless'?(wave%5===0?9+(wave/5-1)%5:0):
      mission%5===0&&wave===this.waves?9+this.region:0
    const roster:number[]=[]
    if(boss)roster.push(boss)
    const strength=mode==='endless'?Math.min(5,Math.floor(wave/3)):
      mode==='boss'?wave:Math.floor((mission+1)/3)
    const count=boss?(mode==='boss'?1:2):Math.min(10,3+Math.floor(strength*.315+wave*.34)+(strength===0&&wave>1?1:0))
    for(let i=0;i<count;i++){
      const list=mode==='boss'||mode==='endless'?regions[Math.min(4,strength)].types:this.spec.types
      const diversity=mission===1&&mode!=='boss'&&mode!=='endless'?Math.min(3,wave+1):Math.min(5,2+Math.floor((strength+wave-1)/2))
      roster.push(list[Math.floor(this.random()*diversity)])
    }

    if(mission===2&&mode!=='boss'&&mode!=='endless')roster.push(3)
    const p={x,y:this.road(x)}
    this.active=this.pending=true
    this.emit('warning',p,{label:boss?enemies[boss].toUpperCase():'AMBUSH',duration:1.4,radius:85})
    roster.forEach((type,i)=>{
      const rear=i%4===3
      const pt={x:x+(rear?-1:1)*(205+this.random()*72),y:p.y+(i%2?1:-1)*(40+this.random()*107)}
      this.later(1.4+i*.48,()=>{
        this.addEnemy(type,pt)
        if(i===roster.length-1)this.pending=false
      })
    })
    if(this.region===2&&wave%2===0)this.later(3,()=>{
      const pt={x:x+76,y:this.road(x)}
      this.emit('warning',pt,{radius:92,duration:1.5,label:'OIL FIRE'})
      this.later(1.5,()=>{
        this.emit('boom',pt)
        for(const u of this.units)if(dist(u,pt)<92)this.hurt(u,42)
      })
    })
  }
  private addEnemy(type:number,p:Point){
    const [hp,armor,,range]=hostiles[type]
    const m=this.config.mode
    const scaling=m==='endless'?1+this.wave*.077:m==='boss'?.82:1+(this.config.mission-1)*(type>=9?.008:.018)
    const u=this.spawn('enemy',type,p,Math.round(hp*scaling*this.challenge),armor,range)
    u.angle=u.aim=Math.PI
    return u
  }

  private hurt(u:Actor,dmg:number,source?:Actor,pierce=9){
    if(u.hp<=0||u.shield>0)return
    const raw=dmg*(source?.kind==='enemy'?this.challenge:1)
    const amount=Math.min(u.hp,Math.max(Math.ceil(raw*.18),Math.round(raw)-Math.max(0,u.armor-pierce)))
    u.hp-=amount
    if(source)source.damage+=amount
    this.emit('hit',u,{value:amount})
    if(u.hp>0)return
    this.emit('boom',u,{type:u.kind==='enemy'?u.type:0})
    if(u.kind==='vehicle'){
      this.losses++
      if(this.config.mode!=='hardcore'&&u.type!==1)this.reserves.push(u.slot)
    }
    if(u.kind==='enemy'){
      if(u.id===this.focus)this.focus=undefined
      this.kills++
      this.cash+=hostiles[u.type][6]
      if(u.type>=9){
        for(let i=1;i<=u.type-4;i++)this.later(.09*i,()=>{
          this.emit('boom',{x:u.x+i*8*Math.sin(i*u.type),y:u.y+i*5*Math.cos(i*u.type)})
        })
      }
    }
  }
  private bossAttack(u:Actor,victim:Actor){
    const phase=u.phase
    const p=pos(victim)
    const radius=55+phase*20
    const label=['SAND BLADES','STINGER EMP','BREACH','BOMB RUN','MORTARS'][u.type-9]
    u.special=7-phase*.9
    const fire=(pt:Point)=>{
      this.emit('warning',pt,{radius,duration:1.6,label})
      this.later(1.6,()=>{
        if(u.hp<=0)return
        this.emit('boom',pt)
        for(const v of this.units){
          if(v.kind==='enemy'||dist(v,pt)>radius)continue
          if(u.type===10)v.disabled=2.2
          this.hurt(v,u.type===10?23:u.type===12?21:32+phase*5,u)
        }
        if(u.type===11){u.x=pt.x+52;u.y=pt.y-29}
        if(u.type===9&&u.slot<phase){u.slot=phase;this.addEnemy(0,{x:pt.x-151,y:pt.y+100})}
      })
    }
    fire(p)
    if(u.type===12)fire({x:p.x-100,y:p.y})
    if(u.type===13)for(const v of this.units)if(v.kind==='tower'&&v!==victim&&dist(v,u)<360)fire(pos(v))
  }
  private pursue(u:Actor,dt:number){
    const t=u.type
    const [,,speed,,damage,reload]=hostiles[t]
    let target:Actor|undefined
    let best=Infinity
    for(const v of this.units){
      if(v.kind==='enemy'||v.hp<=0)continue
      const d=dist(v,u)
      if(t===7&&v.kind==='tower'&&d<138&&u.special<=0)v.disabled=2.1
      const cargo=v.kind==='vehicle'&&v.type===1
      let score=d
      if(cargo&&(t===0||t===2||t===8||t===11))score-=160
      if(v.kind==='tower'){
        if(d>285)continue
        score+=t===3||t===4||t===7||t===13?-99:115
      }
      if(score<best){target=v;best=score}
    }
    if(!target)return
    if(t===7&&u.special<=0)u.special=4.5
    if(t>=9){
      const phase=u.hp<=u.maxHp*.28?3:u.hp<=u.maxHp*.63?2:1
      if(phase!==u.phase){
        u.phase=phase
        u.special=0
        this.emit('text',u,{label:'PHASE '+phase})
      }
      if(u.special<=0)this.bossAttack(u,target)
    }
    const d=dist(u,target)
    u.aim=face(u,target)
    if(d>Math.max(u.range*.58,u.range+Math.min(0,u.special-1)*10)){
      u.angle=u.aim+(d>105?.49:.15)*Math.sin(u.id*1.71+this.time*1.6)
      const travel=dt*speed*this.spec.speed
      u.x+=Math.cos(u.angle)*travel
      u.y+=Math.sin(u.angle)*travel
      if(d>u.range)return
    }
    if(t===2){
      for(const v of this.units)if(v.kind!=='enemy'&&dist(v,u)<69)this.hurt(v,damage,u,1)
      u.hp=0
      this.emit('boom',u)
    }else if(u.reload<=0){
      u.reload=reload/(1+.19*(u.phase-1))
      this.emit('shot',u,{to:pos(target),type:10})
      this.hurt(target,damage,u,0)
    }
  }

  private defend(u:Actor){
    if(u.reload>0)return
    const vehicle=u.kind==='vehicle'
    const t=u.type
    if(vehicle&&t===6){
      for(const v of this.units)if(v.kind==='vehicle'&&dist(v,u)<=u.range)v.shield=1.7+.16*u.level
      u.reload=8
      return
    }
    if(vehicle&&t===4){
      for(const v of this.units)if(v.kind==='vehicle'&&v.hp>0&&v.hp<v.maxHp&&dist(u,v)<u.range){
        v.hp=Math.min(v.maxHp,v.hp+Math.round(18*(1+.15*(u.level-1))))
        this.emit('shot',u,{to:pos(v),type:3})
        u.reload=2.7
        break
      }
      return
    }
    if(!u.range)return
    const w=vehicle?[0,0,1,2,0,9,0][t]:t
    const [,damage,interval,pierce,air]=weapon[w]
    let best=Infinity
    let target:Actor|undefined
    for(const v of this.units){
      if(v.kind!=='enemy'||v.hp<=0||(!air&&airborne(v.type)))continue
      const d=dist(v,u)
      if(d>u.range)continue
      const score=v.id===this.focus?-Infinity:u.priority===1?-v.hp:u.priority===2?v.hp:d
      if(score<best){best=score;target=v}
    }
    if(!target)return
    u.aim=face(u,target)
    u.reload=vehicle?trucks[t][5]:interval
    const strength=vehicle?trucks[t][4]*(1+.15*(u.level-1)):
      damage*(1+.36*(u.level-1))*(u.branch===1?1.43:1)
    const hit=(v:Actor,scale=1,origin=u)=>{
      this.emit('shot',origin,{to:pos(v),type:w})
      this.hurt(v,strength*scale*this.attack,u,pierce)
    }
    switch(w){
      case 2:{
        const missile=target
        this.emit('shot',u,{to:pos(target),type:w})
        this.later(.21,()=>{
          this.emit('boom',missile)
          for(const v of this.units)if(v.kind==='enemy'&&dist(missile,v)<74)
            this.hurt(v,strength*this.attack*(v===missile?1:.68),u,pierce)
        })
        break
      }
      case 3:{
        hit(target)
        const linked=[target]
        let origin=target
        for(let i=0;i<3;i++){
          const next=this.units.find(v=>v.kind==='enemy'&&v.hp>0&&!linked.includes(v)&&dist(v,origin)<105)
          if(!next)break
          hit(next,.8**(i+1),origin)
          linked.push(next)
          origin=next
        }
        break
      }
      case 4:target.burn=1.35;hit(target);break
      case 5:hit(target,this.random()<.32?2.5:1);break
      case 7:
        for(const v of this.units)if(v.kind==='enemy'&&dist(target,v)<=108){
          v.disabled=v.type>=9?.79:1.85
          hit(v)
        }
        break
      case 8:{
        const dx=Math.cos(u.aim),dy=Math.sin(u.aim)
        for(const v of this.units){
          const x=v.x-u.x,y=v.y-u.y
          if(v.kind==='enemy'&&!airborne(v.type)&&Math.abs(x*dy-y*dx)<28&&x*dx+y*dy>=0&&dist(u,v)<u.range+48)hit(v)
        }
        break
      }
      case 9:{
        const a=this.time*3+u.id
        const launch={...target,x:target.x+Math.cos(a)*57,y:target.y-45+Math.sin(a)*38}
        hit(target,1,launch)
        break
      }
      default:hit(target)
    }
  }

  private accumulator=0
  step(dt:number){
    if(!this.started||!Number.isFinite(dt))return
    // Keep movement, target acquisition and cooldowns deterministic across
    // changing display rates, 2x mode and the headless balance suite.
    const frame=1/60
    this.accumulator+=dt
    while(this.accumulator+1e-9>=frame&&this.status==='playing'){
      this.tick(frame)
      this.accumulator-=frame
    }
  }

  // Avoid piling up into one sprite. Resolve each pair only once on
  // its own elevation layer. A gate has at most eleven hostiles.
  private separate(dt:number){
    for(let i=1;i<this.units.length;i++){
      const a=this.units[i]
      if(a.kind!=='enemy'||a.hp<=0)continue
      for(let j=0;j<i;j++){
        const b=this.units[j]
        if(b.kind!=='enemy'||b.hp<=0||airborne(a.type)!==airborne(b.type))continue
        const dx=a.x-b.x,dy=(a.y-b.y)*1.35
        const spacing=a.type>=9||b.type>=9?73:43
        const d=Math.hypot(dx,dy)
        if(d>=spacing||!d)continue
        const scale=(spacing-d)*Math.min(.5,dt*7)/d
        if(!a.disabled){a.x+=scale*dx;a.y+=scale*dy/1.35}
        if(!b.disabled){b.x-=scale*dx;b.y-=scale*dy/1.35}
      }
    }
  }
  private tick(dt:number){
    this.time+=dt
    if(!this.speed){
      this.stop+=dt
      if(this.stop>=12){
        this.speed=1
        this.emit('text',{x:this.distance,y:this.road(this.distance)},{label:'ROLLING OUT'})
      }
    }else this.stop=0
    if(this.speed||this.active)
      for(let i=0;i<this.cooldowns.length;i++)this.cooldowns[i]=Math.max(0,this.cooldowns[i]-dt)

    const index=this.wave-this.lap*this.gates.length
    const cap=this.active?this.gates[index-1]+33:this.length
    const before=this.distance
    this.distance=Math.min(cap,this.distance+dt*this.speed*this.speedLimit)
    const moved=before!==this.distance
    if(!this.active&&index<this.gates.length&&this.distance>=this.gates[index]-112)this.ambush(this.gates[index])
    for(let i=this.schedule.length-1;i>=0;i--){
      if(this.schedule[i].at<=this.time)this.schedule.splice(i,1)[0].run()
    }
    for(const u of this.units){
      if(u.hp<=0)continue
      if(u.kind==='vehicle'&&moved){
        u.x=this.distance-u.slot*75
        u.y=this.road(u.x)
        u.angle=Math.atan((this.road(u.x+5)-this.road(u.x-5))/10)
      }
      u.ttl-=dt
      u.reload-=dt
      u.special-=dt
      u.shield=Math.max(0,u.shield-dt)
      u.disabled=Math.max(0,u.disabled-dt)
      if(u.burn>0){
        const next=Math.max(0,u.burn-dt)
        if(Math.ceil(u.burn*4)>Math.ceil(next*4))this.hurt(u,4)
        u.burn=next
      }
      if(u.disabled||u.hp<=0)continue
      if(u.kind==='enemy')this.pursue(u,dt)
      else this.defend(u)
    }
    if(this.active)this.separate(dt)
    let cargo:Actor|undefined
    let foes=false
    for(let i=this.units.length-1;i>=0;i--){
      const u=this.units[i]
      if(!u.hp||u.ttl<=0){this.units.splice(i,1);continue}
      if(u.kind==='tower'&&u.x<this.distance-315)this.recycle(u)
      if(u.kind==='vehicle'&&u.type===1)cargo=u
      if(u.kind==='enemy')foes=true
    }
    if(!cargo){this.status='lost';return}

    if(this.active&&!this.pending&&!foes){
      this.active=false
      for(const slot of this.reserves){
        const v=this.addVehicle(this.config.vehicles[slot],slot)
        v.hp=Math.ceil(v.maxHp*.4)
        this.emit('text',v,{label:'RECOVERED'})
      }
      this.reserves=[]
      this.cash+=Math.round(67*cargo.hp/cargo.maxHp)
    }
    if(this.distance<this.length)return
    if(this.config.mode==='endless'){
      for(const u of [...this.units])if(u.kind==='tower')this.recycle(u)
      this.lap++
      this.distance=250
      return
    }
    const integrity=cargo.hp/cargo.maxHp
    const bonus=[integrity>=.7,this.losses===0,this.repairs===0,integrity>=.85,this.cash>=300]
    this.stars=1+Number(integrity>=.45)+Number(bonus[this.objectiveIndex])
    this.status='won'
  }
}
