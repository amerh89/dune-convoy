/**
 * Painted terrain & orthographic miniature workshop.
 * Project the pieces individually: tires, bodywork and gun can all rotate
 * independently without tilting the world-space highlights.
 */
import type { Simulation, Unit } from './contracts'

type Ctx = CanvasRenderingContext2D
type Color = string | CanvasGradient
type P = [number,number]
const {sin,cos,PI,round,abs} = Math, tau = PI*2
let c:Ctx
function poly(pts:P[],color:Color,stroke?:Color,w=.8) {
  c.beginPath(); for (const p of pts) c.lineTo(...p); c.closePath()
  c.fillStyle=color; c.fill()
  if(stroke){ c.strokeStyle=stroke; c.lineWidth=w; c.stroke() }
}
function line(a:P,b:P,col:Color,w=1) {
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke()
}
function oval(x:number,y:number,a:number,b:number,col:Color) {
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,0,0,tau);c.fill()
}
function grad(y:number,h:number,...colors:string[]) {
  const g=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
function glow(x:number,y:number,r:number,col:string) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  oval(x,y,r,r,g)
}
function ring(n:number,x:number,y:number,rx:number,ry=rx):P[]{
  return Array.from({length:n},(_,i)=>[x+cos(tau*(i+.5)/n)*rx,y+sin(tau*(i+.5)/n)*ry])
}
const ink='#211f28', iron='#494b53', plate='#848594', steel='#cdc3b6', cream='#fff5c5', azure='#6afcff', red='#ef492e', amber='#ffb22b'
let a=0
function p(x:number,y:number,z:number):P {return [x*cos(a)-y*sin(a), (x*sin(a)+y*cos(a))*.64-z] }
function panel(x:number,y:number,w:number,d:number,cut:number):P[] {
 const X=x-w/2,Y=y-d/2
 return [[X+cut,Y],[X+w-cut,Y],[X+w,Y+cut],[X+w,Y+d-cut],[X+w-cut,Y+d],[X+cut,Y+d],[X,Y+d-cut],[X,Y+cut]]
}
function extrude(path:P[],z:number,h:number,col:string,bevel=true){
 const pts = path.map(([x,y])=>p(x,y,z+h))
 if(h) {
   for(let i=0;i<pts.length;i++){
     const [x,y]=pts[i],[u,v]=pts[(i+1)%pts.length]
     if(u>x) continue
     poly([[x,y],[u,v],[u,v+h],[x,y+h]],col,ink)
     const l=(v-y)/Math.hypot(u-x,v-y)
     poly([[x,y],[u,v],[u,v+h],[x,y+h]],l>.66?'#fff4ce24':l<-.45?'#100f20aa':l>.25?'#2c213b55':'#281b3388')
   }
 }
 poly(pts,col,h?ink:undefined)
 if(bevel&&h) for(let i=0;i<pts.length;i++){
   const q=pts[i],r=pts[(i+1)%pts.length]
   line(q,r,r[0]-q[0]<.5*(r[1]-q[1])?'#fff1c777':'#ffeed544',.85)
 }
}
function box(x:number,y:number,z:number,w:number,d:number,h:number,col:string,cut=0){
 extrude(panel(x,y,w,d,cut),z,h,col)
}
function cylinder(x:number,y:number,z:number,r:number,h:number,col:string,n=10){extrude(ring(n,x,y,r),z,h,col)}
const bossSkins=['#996345','#875759','#988375','#505568','#7a574f']
function body(enemy:boolean,t:number){
 const boss=enemy&&t>=9, bike=enemy&&t===0, quad=enemy&&t===1, air=enemy&&[2,5,12].includes(t)
 const paint=enemy?(boss?bossSkins[t-9]:'#a5654d'):['#c39964','#ae8a67','#9a967f','#87949a','#b5b3a1','#99877d','#6d888c'][t]
 const trim=enemy?red:amber
 if(!air) {
   oval(-7,7,34,12,'#49233866');oval(-4,4,32,11,'#361c30aa');oval(0,1,28,9,ink)
 }
 if(air) {
   if(t===2){
     for(const j of [-1,1]) for (const k of [-1,1]){
       line([0,0],p(j*11,k*13,0),ink,5)
       cylinder(j*11,k*13,0,5,3,iron)
       cylinder(j*11,k*13,3,2,1,red)
     }
     box(0,0,0,24,14,8,'#4c3b40',5)
     cylinder(4,0,8,4,2,red)
   }else {
     if(t===12)for (const side of [-1,1]){
       extrude([[-6,4*side],[10,12*side],[-17,39*side],[-14,18*side]],8,4,iron)
       box(-14,32*side,12,14,4,3,red)
       box(1,16*side,8,19,8,7,iron,2)
       box(8,16*side,15,2,8,1,trim)
       for(let j=0;j<3;j++)box(j*3-5,16*side,15,1,6,0,plate)
       line(p(-13,37*side,14),p(8,11*side,12),steel,1.2)
     }
     box(-29,0,4,44,5,4,paint,1)
     box(-44,0,7,10,4,11,iron,1)
     box(-37,0,8,7,23,1,paint,2)
     box(1,0,3,12,56,2,paint,3)
     for(const k of [-1,1]){
       box(5,k*22,1,16,6,7,iron,1)
       box(10,k*22,8,3,6,1,red)
     }
     box(2,0,0,48,20,12,paint,8)
     box(16,0,12,15,15,3,'#172432',5)
     box(18,0,15,3,11,0,'#5389a4')
     box(15,0,15,15,1,1,steel)
     for(const k of [-1,1]){
       box(-1,10*k,4,9,2,5,'#436379')
       line(p(-38,0,12),p(-23,0,10),red,2)
       line(p(20,8*k,7),p(34,11*k,7),ink,2.5)
       glow(...p(21,7*k,6),5,red)
     }
     for(const k of [-1,1]) box(-9,k*6,12,15,6,4,iron,2)
     cylinder(0,0,12,3,8,steel)
   }
   return
 }
 if(enemy&&[6,9,11].includes(t)){
   for(let i=5;i>=0;i--) {
     const x=17-i*10,y=sin(i)*5,h=4+cos(i)*4,r=15-i*1.5
     cylinder(x,y,h,r,9,iron,8)
     cylinder(x,y,h+9,r-2,2,paint,8)
     box(x,y,h+11,3,5,4,red)
     for(const j of [-1,1]){
       poly([p(x-8,y+j*(r+5),h),p(x-4,y+j*4,h+10),p(x+4,y+j*(r-2),h+7)],steel,ink)
     }
   }
   if(t===9) for (const j of [-1,1]){
     for (let i=0;i<3;i++){
       const x=i*12
       poly([p(x-27,5*j,14),p(x-33,(21-i*3)*j,30),p(x-10,10*j,16)],i%2?iron:'#b74428',ink)
       line(p(x-33,(21-i*3)*j,30),p(x-10,10*j,16),amber,1)
     }
     poly([p(12,10*j,18),p(30,23*j,21),p(44,9*j,24),p(28,16*j,23)],steel,ink)
   }
   for(let i=0;i<10;i++){
     const tooth=(k:number,d:number,h:number)=>p(17+cos(k*tau/10)*d,5+sin(k*tau/10)*d,h)
     poly([tooth(i,15,17),tooth(i+.5,9,28),tooth(i+1,15,17)],cream,ink)
   }
   cylinder(17,5,16,9,2,ink); cylinder(17,5,18,5,2,red)
   cylinder(17,5,20,2,1,amber)
   if(t===11)for(let j=-1;j<=1;j+=2){
      for(let i=0;i<4;i++){
        const x=i*10-25,y=7*j
        cylinder(x,y,14,4,3,iron)
        cylinder(x,y,17,2,1,red)
      }
      line(p(-28,j*6,16),p(-4,j*6,16),red,1)
   }
   return
 }
 const width=bike?8:quad?17:24
 box(0,0,4,bike?33:52,width,3,iron,3)
 const tank=enemy&&[4,10,13].includes(t)
 for(const side of [-1,1].sort((x,y)=>(x-y)*cos(a))) {
   if(tank) box(0,side*12,0,54,8,8,ink,3)
   for(const x of bike?[-15,15]:quad?[-17,17]:tank?[-21,-13,-5,3,11,19]:t===0?[-17,17]:[-21,-10,4,18]){
     const y=side*width*.48
     box(x,y,0,10,6,10,ink,1.2)
     const [u,v]=p(x,y+side*3.3,5)
     if(side*cos(a)>0){
       oval(u,v,5.25,5.3,ink);oval(u,v,3.5,3.5,iron);oval(u,v,2.5,2.5,'#877764');oval(u,v,1.4,1.4,ink)
     }
   }
 }
 if(bike||quad){
   box(-1,0,7,28,width,4,paint,2)
   box(3,0,11,11,10,7,iron,3)
   cylinder(4,0,18,5,3,red)
   box(12,0,11,6,width,3,trim)
   for (const k of [-1,1]){
     line(p(-1,3*k,16),p(12,7*k,14),steel,2)
     if(quad){
       line(p(-14,7*k,10),p(-4,7*k,22),ink,2.5)
       line(p(-4,7*k,22),p(12,7*k,14),ink,2.5)
       line(p(-14,10*k,9),p(-2,10*k,9),steel,2)
       box(11,7*k,13,15,2,2,iron)
     }
   }
   if(quad)line(p(-4,7,22),p(-4,-7,22),ink,2)
   else box(-8,0,13,4,9,5,'#84563f')
   glow(...p(16,0,11),5,'#fff399')
   return
 }
 box(0,0,8,55,width,5,paint,3)
 for(const s of [-1,1]) box(0,s*12,10,53,tank?7:3,3,iron,1)
 if(!tank){
   // Windshield with a central divider, bull bar, roof hatch, hood louvres.
   box(11,0,13,17,22,4,'#182b3a',2)
   box(11,0,16,18,22.5,1,'#49718b',2)
   box(9,0,17,18,20,1,paint,2)
   box(19,0,13,4,1,4,steel)
   box(22,0,13,8,18,1,paint,1)
   for (const s of [-1,1]) {
     box(10,s*11.5,13,2,1,5,paint)
     box(17,s*12,14,3,4,2,ink)
     box(16,s*10,18,2,2,1,cream)
     box(5,s*10,18,2,2,1,trim)
     box(-25,11*s,8,3,3,3,red)
     box(27,s*7,9,2,4,3,cream)
     glow(...p(28,s*7,11),6,'#ffe465bf')
   }
   box(28,0,5,4,21,2,iron)
   for (let i=-3;i<=3;i++)box(27.6,i,7,1,.55,5,iron)
   for(let i=-4;i<=4;i+=2) box(22,i,14,5,.8,0,iron)
   box(7,0,18,7,12,0,iron)
   box(8,0,18,3,12,0,trim)
 } else {
   box(0,0,13,47,25,4,paint,5)
   for(const s of [-1,1])for(let i=-2;i<3;i++)box(i*10,13*s,13,9,6,2,i===1?trim:paint,1)
 }
 box(-13,0,13,27,21,3,paint,2)
 if(!enemy&&t===1) {
   box(-13,0,16,26,24,9,'#a28861',3)
   for(const j of [-1,1])box(-13,j*10,25,25,3,1,'#cbb283')
   for(let i=-22;i<=-4;i+=9){
     box(i,0,25,2,23,1,iron)
     for(const j of [-1,1])box(i,12*j,13,2,1,12,iron)
   }
   box(-13,0,26,10,9,1,iron)
   box(-13,0,27,7,6,1,trim)
   box(-13,0,28,2,6,0,cream)
 } else if (!enemy&&t===4){
   box(-13,0,16,27,21,5,steel,1)
   box(-13,0,21,15,5,0,red);box(-13,0,21,5,15,0,red)
   for (const j of [-1,1])box(-13,j*11,13,27,2,3,red)
   box(5,0,18,3,15,2,azure)
 } else {
   box(-21,0,16,7,18,1,iron)
   for(let i=-6;i<7;i+=3)box(-21,i,17,7,1,0,plate)
   cylinder(-5,0,16,9,2,iron)
   line(p(-24,8,14),p(-25,8,34),ink,1)
   line(p(-25,8,34),p(-25,8,30),trim,1.6)
 }
 if(!enemy&&t===2)for (const k of [-1,1]){
   for(let i=0;i<4;i++)box(i*9-21,13*k,11,7,3,5,plate,1)
   box(6,8*k,18,9,4,2,iron)
 }
 if(!enemy&&t===0)for (const k of [-1,1]){
   box(-13,k*11,13,25,2,4,'#263f4c')
   for(let i=0;i<3;i++)box(i*9-21,k*11.3,13,2,2,5,paint)
 }
 if(enemy&&t===13)for(const side of [-1,1]){
   cylinder(-14,side*14,15,6,6,iron)
   box(0,side*14,19,24,4,3,plate)
   box(9,side*14,19,4,5,4,red)
 }
 if(enemy&&t===10){
   for(const k of [-1,1]) {
     line(p(15,k*12,9),p(28,k*24,6),ink,7)
     for(const l of [-1,1])poly([p(24,k*25,6),p(37,k*25+l*10,9),p(47,k*25+l*3,8),p(35,k*25+l*4,8)],red,ink)
   }
   line(p(-18,0,11),p(-36,0,36),ink,9)
   line(p(-36,0,36),p(-7,0,41),paint,8)
   for(let i=0;i<4;i++)cylinder(-36+i*7,0,34+i,5,6,i%2===0?iron:paint)
   for(let i=0;i<3;i++)box(-30+i*4,0,16+i*-6,7,10,6,plate,1)
   line(p(-8,0,38),p(-4,0,31),steel,3)
   box(-10,0,38,10,7,5,red)
 }
}
function emplacement(level:number,trim:string){
 a=0
 oval(-4,3,30,15,'#42213880')
 cylinder(0,0,0,27,3,iron,8)
 cylinder(0,0,3,22,7,'#726c69',8)
 for(const i of [-1,1]) for(const j of [-1,1]){
   box(i*14,j*13,2,8,8,8,iron,2)
   box(i*14,j*13,10,6,3,1,trim)
 }
 cylinder(0,0,10,19,2,steel)
 cylinder(0,0,12,15,4,iron)
 cylinder(0,0,16,12,1,trim)
 for(let i=0;i<level;i++)box((i-(level-1)/2)*4,20,4,2,1,4,cream)
}
function weapon(t:number,trim:string){
 const color=trim===red?'#a44938':['#de9d32','#9a9078','#ba7041','#7396a2','#995c39','#b9bbac','#549aaa','#5293c3','#626b83','#ab8c51'][t]
 const energy=trim===red?red:azure
 switch(t){
 case 3: case 7:
   cylinder(0,0,0,9,21,iron)
   for(let h=4;h<21;h+=6)cylinder(0,0,h,10,2,energy)
   if(t===7){
     for(let i=0;i<4;i++){
       const x=cos(i*PI/2)*10,y=sin(i*PI/2)*10
       box(x,y,18,6,6,13,plate,1);box(x,y,31,5,5,1,energy)
     }
   }else{
     cylinder(0,0,21,12,3,steel)
     cylinder(0,0,24,6,4,energy)
   }
   glow(0,-27,18,energy+'a0')
   break
 case 2:
   for(const s of [-1,1]){
     box(0,s*7,0,24,13,13,iron,2);box(1,s*7,13,16,11,1,color)
     box(5,s*7,14,2,11,0,cream)
     for(let i=0;i<3;i++)box(-4+i*3,s*7,14,1,7,0,ink)
     for (const z of [3,9])box(0,s*13.5,z,14,1,1,plate)
     for(const j of [4,10])for(const z of [4,10]){
       const [x,y]=p(12,s*j,z)
       oval(x,y,3,3,ink);oval(x,y,1.7,1.7,red)
     }
   }
   break
 case 9:
   box(0,0,0,29,27,7,plate,2)
   box(0,0,7,25,23,1,iron)
   for(const j of [-1,1])box(0,j*9,8,23,2,0,amber)
   cylinder(0,0,8,7,3,color)
   for(const s of [-1,1]) for(const j of [-1,1]) {
     line([0,-11],p(s*10,j*8,13),steel,2)
     cylinder(s*10,j*8,11,4,2,energy)
   }
   break
 default:{
   const long=t===5||t===8,len=long?39:t===1?30:23
   box(-2,0,0,21,21,11,color,4)
   box(-1,0,11,13,15,2,iron,2)
   box(-1,0,13,4,14,0,trim)
   for(const side of [-1,1]){
     box(-3,side*10,3,12,3,6,iron,1)
     for(let i=0;i<3;i++)box(-6+i*3,side*10,9,1.5,3,1,plate)
     if(t===1||t===8){
       box(5,side*8,5,14,5,6,plate,1)
       box(5,side*8,11,2,4,1,ink)
     }
     if(t===6)cylinder(-4,side*9,8,4,5,energy)
     if(t===0)box(-4,side*10,9,8,4,3,color,1)
   }
   if(t===4)for(const s of [-1,1])box(-5,10*s,2,18,6,8,red,2)
   for(const offset of t===0?[-3,0,3]:t===8?[-4,4]:[0]){
     const d=t===0?2:t===1?8:5
     box(8+len/2,offset,5,len,d,d,iron)
     box(12,offset,5,10,d+1,d+1,plate)
     box(len+6,offset,4,6,d+2,d+2,t===4?red:ink)
     if(t===8||t===6)box(7+len/2,offset,5+d,len,2,1,energy)
   }
   if(t===6)glow(...p(30,0,7),11,energy)
   if(t===1||t===5)box(len+5,0,t===1?14:11,3,5,1,steel)
   if(t===5)box(0,5,13,16,4,4,plate)
 }
 }
}

// Lazily rasterize only orientations seen in play. Keep a bounded cache.
// Four-by-four atlas pages keep the working set small even on WebKit.
// Slots cycle once the cap is reached. Reuse canvas memory across missions.
const pages:HTMLCanvasElement[]=[]
const sprites=new Map<string,number>()
const slots:string[]=[]
let nextSlot=0
function sprite(key:string,draw:()=>void){
 const found=sprites.get(key),slot=found??nextSlot
 const page=slot>>4,x=192*(slot&3),y=144*((slot>>2)&3)
 let cv=pages[page]
 if(!cv){
   cv=document.createElement('canvas');cv.width=768;cv.height=576
   pages[page]=cv
 }
 if(found===undefined){
   const previous=c
   c=cv.getContext('2d')!
   c.save()
   c.clearRect(x,y,192,144)
   c.beginPath();c.rect(x,y,192,144);c.clip()
   c.translate(x,y);c.scale(1.5,1.5);c.translate(64,60);c.lineJoin='round'
   draw()
   c.restore();c=previous
   sprites.delete(slots[slot])
   slots[slot]=key
   sprites.set(key,slot)
   nextSlot=(slot+1)%192
 }
 c.drawImage(cv,x,y,192,144,-64,-60,128,96)
}
const guns=[0,-1,1,2,-1,9,3], enemyGuns=[-1,-1,-1,0,1,-1,-1,7,2,-1,0,-1,-1,2]
export function unit(ctx:Ctx,u:Unit,time:number){
 c=ctx;c.save()
 const enemy=u.kind==='enemy',tower=u.kind==='tower',t=u.type
 const air=enemy&&[2,5,12].includes(t)
 const scale=enemy?[.75,.84,.8,.99,1.05,.97,.9,.97,1.02,1.4,1.48,1.85,1.58,1.78][t]:tower?1.09:t===0?1:t===1?1.22:1.16
 c.scale(scale,scale)
 if(air) {
   oval(-14,13,27,9,'#44223b77')
   c.translate(0,-10+sin(time*4+u.id)*4)
 }
 const trim=enemy?red:u.branch===1?'#ff7a21':u.branch===2?azure:amber
 a=round((u.angle||0)*8/PI)*PI/8
 if(tower)sprite('pad'+u.level+trim,()=>emplacement(u.level,trim))
 else sprite(u.kind+t+'_'+a,()=>body(enemy,t))
 if(air) {
   const rotor=(x:number,y:number,r:number)=>{
     c.save();c.translate(x,y);c.scale(1,.64)
     c.rotate(time*24);oval(0,0,r,r,'#18243321')
     for(let j=0;j<2;j++){line([-r,0],[r,0],'#201b2999',2.7);c.rotate(PI/2)}
     c.restore()
   }
   if(t===2) for (const j of [-1,1])for(const k of [-1,1])rotor(...p(j*11,k*13,5),8)
   else rotor(0,-21,42)
 }
 const gun=tower?t:enemy?enemyGuns[t]:guns[t]
 if(gun>=0){
   if(tower)c.translate(0,-17)
   else { c.translate(...p(-5,0,18)); const s=t===0?.54:t===2?.7:.74;c.scale(s,s) }
   a=round((u.aim||0)*12/PI)*PI/12
   sprite('w'+gun+trim+'_'+a,()=>weapon(gun,trim))
   if(gun===9){
     const phase=time*2+u.id
     const x=sin(phase)*20,y=cos(phase)*9-21
     line([x-7,y-3],[x+7,y+3],ink,2)
     line([x+7,y-3],[x-7,y+3],ink,2)
     for(const j of [-1,1])for(const k of [-1,1])oval(x+j*7,y+k*3,4,2,'#282936aa')
     oval(x,y,4,3,amber);oval(x,y,2,1.4,cream)
   }
 }
 c.restore()
 if(u.hp<u.maxHp*.55){
   for(let i=0;i<5;i++){
     const t=(time*1.9+i/5)%1
     c.globalAlpha=(1-t)*.8; oval(-8-t*15,-19-t*27,2+t*6,3+t*5,ink)
     if(u.hp<u.maxHp*.3)glow(-8,-19-t*8,7,'#ff6400')
   }
   c.globalAlpha=1
 }
}

// Terrain
export function terrain(ctx:Ctx,sim:Simulation){
 c=ctx;c.save();c.lineJoin='round'
 const road=(x:number)=>sim.road(x)
 const region=Math.floor((sim.config.mission-1)/10)
 let seed=sim.config.seed^sim.config.mission
 function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const width=c.canvas.width, height=720
 c.fillStyle=grad(0,height,'#e29763','#efb57a','#d98859')
 c.fillRect(0,0,width,height)
 // Wind-scoured sand, shallow dune crests & flecks of aggregate.
 for(let i=0;i<520;i++){
   const x=r()*width,y=r()*height,w=16+r()*160,h=3+r()*18
   c.beginPath()
   c.moveTo(x-w,y);c.quadraticCurveTo(x,y-h*2,x+w,y-10)
   c.quadraticCurveTo(x,y-h*.8,x-w,y)
   c.fillStyle=grad(y-h,h,'#bc623327','#fbc58322');c.fill()
   c.strokeStyle='#fff1a725';c.lineWidth=1;c.stroke()
 }
 const highway=region===1||region===4
 const lane=(offset:number,w:number,col:string,noise=0,dash:number[]=[])=>{
   c.beginPath()
   for(let i=0;i<=width+6;i+=6){
     const slope=(road(i+3)-road(i-3))/6
     c.lineTo(i,road(i)+(offset+(r()-.5)*noise)*Math.sqrt(1+slope*slope))
   }
   c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash);c.stroke();c.setLineDash([])
 }
 for(let i=0;i<6;i++)lane(0,121-i*6,'#a3533824',12)
 lane(0,82,highway?'#7f6a61':'#efb07b',4)
 lane(0,72,highway?'#6d5c56':'#e9a771',2)
 for(const s of [-1,1]){
   lane(36*s,2,'#fff4c799',.4)
   lane(34*s,1,'#86442e77',.5)
   for(const d of [11,24]){
     lane(d*s,12,'#743e2c26',1)
     lane(d*s,6.5,'#743e2c1c',.3)
     lane(d*s,5,'#773f292e',.2,[1.4,1.6])
     lane((d+3)*s,1.3,'#ffcf9377',.5)
   }
 }
 if(highway)lane(0,2,'#ffcc7799',0,[20,18])
 for(let i=35;i<sim.length-85;i+=189){
   c.save();c.translate(i,road(i));c.rotate(Math.atan2(road(i+3)-road(i-3),6))
   for(let j=0;j<3;j++){
     const x=j*12
     poly([[x,-7],[x+6,-7],[x+11,0],[x+6,7],[x,7],[x+5,0]],'#fff4bbbc')
   }
   c.restore()
 }
 for(let i=0;i<16000;i++){
   const x=r()*width,y=r()*height
   c.fillStyle=r()<.4?'#fff5c451':'#7338282e'
   c.fillRect(x,y,1+r()*3,.5+r()*1.25)
 }
 const queue:{y:number,draw:()=>void}[]=[]
 const place=(y:number,draw:()=>void)=>queue.push({y,draw})
 function rock(x:number,y:number,s:number){
   const h=s*(.3+r()*.8)
   oval(x-s*.4,y+s*.23,s*1.4,s*.51,'#62213155')
   poly([[x-s,y],[x-s*.65,y-h],[x+s*.3,y-h*1.2],[x+s,y],[x+s*.3,y+s*.41],[x-s*.55,y+s*.25]],'#863e32')
   poly([[x-s,y],[x-s*.65,y-h],[x+s*.3,y-h*1.2],[x+s*.16,y-h*.4]],'#bf603b')
   poly([[x+s*.16,y-h*.4],[x+s*.3,y-h*1.2],[x+s,y],[x+s*.3,y+s*.41]],'#ea8858')
   line([x-s*.65,y-h],[x+s*.3,y-h*1.2],'#ffbc7c',s*.22)
 }
 function bush(x:number,y:number,s:number,cactus:boolean){
   c.save();c.translate(x,y);c.scale(s,s)
   oval(-4,2,10,3,'#68332c55')
   for(let i=0;i<18;i++){
     const h=r()*14,x=r()*19-9
     poly([[0,1],[x,-h],[x*.3,2]],['#844530','#ae652d','#e89238','#ffce71'][Math.floor(r()*4)])
   }
   if(cactus){
     c.lineCap='round'
     for(const [color,w,dx] of [['#4e3725',6,0],['#64602d',4,.5],['#bdac49',1.5,1.6]] as const){
       line([dx,0],[dx,-34],color,w)
       for(const j of [-1,1]){
         line([dx,-12],[dx+j*8,-16],color,w*.73)
         line([dx+j*8,-16],[dx+j*8,-25-j*4],color,w*.73)
       }
     }
   }
   c.restore()
 }
 function cliff(x:number,y:number,s:number,h:number){
   // Build each mesa from the bottom up. Fissures persist through
   // successive strata, while individual sandstone bands erode unevenly.
   const n=s>60?24:13
   const pts=ring(n,0,0,s,s*.52).map(([u,v]):P=>{
     const k=.81+r()*.33
     return [u*k,v*k]
   })
   const tones=pts.map(()=>r())
   const divisions=Math.max(3,round(h/9))
   let prev=pts.map(([u,v]):P=>[x+u,y+v])
   const colors=['#75302b','#8e392c','#ac472d','#c65730','#db7042','#eb8250','#ffa461']
   for(let j=1;j<=divisions;j++){
     const t=j/divisions
     const size=1-t*.23+sin(t*11)*.035
     const next=pts.map(([u,v]):P=>[x+u*size+r()*3,y+v*size-h*t+r()*3])
     poly(next,'#b75435')
     for(let i=0;i<n;i++){
       const k=(i+1)%n,b=prev[i],d=prev[k],u=next[i],v=next[k]
       if(v[0]>u[0])continue
       const shade=(u[1]-v[1])/Math.hypot(u[1]-v[1],u[0]-v[0])
       const tone=Math.max(0,Math.min(6,round(1.4+shade*2.2+t*1.6+(tones[i]-.5)*3+r()*.8)))
       poly([b,d,v,u],colors[tone],colors[tone],1)
       line(u,v,r()<.6?'#ffc77f66':'#61293133',.5+r()*1.8)
       if(tones[i]>.44)poly([b,u,[u[0]-r()*4,u[1]+2]],'#55223377')
       if(tones[i]>.7)line([b[0]+1,b[1]],[u[0]+1,u[1]],'#ffaf7966',1.5)
       if(tones[i]<.25)line(b,u,'#48253a77',2)
       if(r()>.52)poly([v,[v[0]+2,v[1]+2],[v[0]+6,v[1]],[v[0]+3,v[1]-1]],'#65232877')
       if(r()>.5)line([u[0]-2,u[1]+2],[u[0]*.3+v[0]*.7,u[1]*.3+v[1]*.7+2],'#59223755',1)
     }
     prev=next
   }
   poly(prev,grad(y-h-s*.4,s*.95,'#ca6037','#f6985e','#ffb976'),'#ffc282',1.5)
   for(let i=0;i<round(s*.75);i++){
     const a=r()*tau,d=r()*s*.68
     const u=x+d*cos(a),v=y-h+d*.52*sin(a)
     if(i%7===0)rock(u,v,r()*s*.04+1.5)
     else line([u,v],[u+2+r()*5,v-1],r()>.6?'#ffcf8a99':'#8d382a55',.6+r()*1.8)
   }
 }
 // Find the furthest edge under a wide prop, including tight turns.
 function verge(x:number,side:number,radius=0){
   let bound=-Infinity
   for(let i=-4;i<=4;i++){
     const u=x+radius*i/4
     const stretch=Math.hypot(1,(road(u+5)-road(u-5))/10)
     bound=Math.max(bound,side*road(u)+41*stretch)
   }
   return bound*side
 }
 const cliffs:number[][]=[]
 for(const side of [-1,1]){
   for(let row=0;row<3;row++){
     for(let x=-70;x<width+100;x+=60+r()*119){
       const s=42+r()*82,h=32+r()*85
       const margin=verge(x,side,s)
       const y=side*Math.max(side*road(x)+157+row*117+s*.28,side*margin+s*.54+6)+(side>0?h:0)
       if(y+h<0||y-h>height+45)continue
       const X=x
       cliffs.push([X,y,s,h])
       poly(ring(12,X-h*.59,y+9,s*1.22+h*.42,s*.54+13),'#6f303643')
       glow(X-h*.24,y+4,s*1.35,'#5c24358a')
       oval(X-h*.42,y+4,s+h*.33,s*.54+7,'#74303455')
       place(y,()=>cliff(X,y,s,h))
     }
   }
 }
 for(let i=0;i<1150;i++){
   const x=r()*width,y=r()*height
   const d=abs(y-road(x))
   if(d<56*Math.hypot(1,(road(x+6)-road(x-6))/12)||sim.pads.some(p=>Math.hypot(p.x-x,p.y-y)<48)||cliffs.some(([X,Y,s,h])=>abs(X-x)<s&&y<Y+s*.5&&y>Y-s*.4-h))continue
   const s=1+r()**3*12
   place(y,()=>{
     rock(x,y,s)
     if(s>6)for(let i=0;i<5;i++)rock(x+r()*30-15,y+r()*8,r()*3)
     if(r()<.19)bush(x+11,y+2,.55+r()*.85,d>96&&r()<.24)
   })
 }
 // Flat-topped sandstone platforms put towers on natural lookouts.
 for(const {x,y} of sim.pads){
   const side=y<road(x)?-1:1
   const gap=(y-verge(x,side,40))*side
   const size=Math.min(60,Math.max(46,gap*1.8))
   const h=side===-1?Math.max(8,Math.min(27,gap-size*.36)):18
   oval(x-14,y+h+6,size,22,'#69313b88')
   place(y+h+11,()=>cliff(x,y+h,size,h))
 }
 // Radio camps and bridge remnants
 function camp(x:number,y:number){
   c.save();c.translate(x,y)
   oval(-15,3,62,14,'#77403577')
   a=.25
   if(region===1){
     box(0,0,0,76,25,9,'#866253')
     box(1,2,9,71,21,3,iron)
     for(const j of [-1,1]) for(let i=0;i<4;i++)box(i*18-29,j*11,12,13,2,4,plate)
     a=-.5; c.translate(10,-10);body(true,3)
     box(-4,0,18,11,11,2,ink)
     for(let i=0;i<4;i++)oval(-2-i*4,-17-i*4,4+i,3+i,'#36233688')
   }else if(region===2){
     for(const j of [-1,1]){
       cylinder(26*j,0,0,19,27,plate)
       cylinder(26*j,0,14,20,4,red)
       cylinder(26*j,0,18,19,9,plate)
       cylinder(26*j,0,27,8,2,iron)
       line(p(26*j,17,17),p(26*j,17,1),ink,3)
       box(26*j,17,2,3,3,13,amber)
     }
     for(let j=0;j<5;j++){
       const y=-j*17,w=17-j*3
       for(const k of [-1,1])line([w*k,y],[(w-3)*k,y-17],ink,3)
       line([-w,y],[w,y],iron,3);line([w,y],[-w+3,y-17],ink,2)
     }
   }else if(region===4){
     box(0,0,0,77,41,27,'#7e6958',7)
     box(0,0,27,64,29,4,iron)
     for(const j of [-1,1]){
       box(0,18*j,23,52,3,3,ink)
       box(30*j,17,1,9,7,21,iron)
       box(30*j,17,17,10,8,4,red)
     }
     box(0,20,0,16,3,17,iron)
     for(let i=0;i<5;i++)box(0,22,3+i*3,15,1,1,plate)
     c.translate(0,-33);weapon(2,red)
   }else{
     poly([[-34,-3],[-31,-27],[13,-21],[16,6]],'#63372a')
     poly([[16,6],[13,-21],[29,-37],[36,-5]],'#b46437')
     poly([[-33,-25],[-17,-43],[29,-37],[13,-17]],'#de9256','#fbbe77')
     for(const j of [-33,13,36])line([j,4],[j,-30],ink,2)
     for(let j=-31;j<=12;j+=7)line([j,-24+(j+31)*.16],[j+15,-39+(j+31)*.1],'#94533388',1.5)
     for(let i=0;i<3;i++){
       box(-23+i*16,8,0,14,12,9,'#946346')
       for(const j of [-1,1])box(-23+i*16+j*4,8,9,2,12,1,iron)
     }
     line([21,8],[21,-14],ink,2);line([11,5],[21,-14],ink)
     line([21,-14],[32,9],ink);cylinder(36,4,0,5,9,iron)
     cylinder(36,4,9,5,3,red)
   }
   c.restore()
 }
 for(let x=164;x<width;x+=584){
   const X=x,y=Math.min(road(x)-90,verge(x,-1,47)-18)
   if(!sim.pads.some(p=>Math.hypot(p.x-x,p.y-y)<102))place(y,()=>camp(X,y))
 }
 for(let x=320;x<width;x+=1200){
   const X=x,y=Math.min(road(x)-115,verge(x,-1,110)-33)
   place(y+20,()=>{
     c.save();c.translate(X,y)
     oval(-34,2,130,24,'#75313555')
     poly([[-78,-60],[-34,-75],[44,-83],[79,-65],[42,-28],[30,-43],[15,-51],[-13,-47],[-31,-36],[-40,-21]],'#7b392f')
     cliff(-69,0,53,80);cliff(63,0,46,85)
     cliff(0,-64,98,29)
     c.restore()
   })
 }
 for(const x of [sim.length,242,sim.length*.67]){
   const y=verge(x,1,25)+31
   if(x!==sim.length&&sim.pads.some(p=>Math.hypot(p.x-x,p.y-y)<77))continue
   place(y+10,()=>{
     line([x,y],[x-24,y+6],'#67403b66',4)
     line([x,y],[x,y-64],ink,3)
     line([x+1,y],[x+1,y-64],steel,1)
     const end=x===sim.length
     poly([[x+1,y-60],[x+27,y-57],[x+28,y-33],[x+16,y-26],[x+2,y-31]],end?'#137477':'#b53423','#ffbe6a')
     for(const j of [0,6]){
       line([x+6,y-51+j],[x+14,y-46+j],cream,2)
       line([x+14,y-46+j],[x+23,y-50+j],cream,2)
     }
   })
 }
 queue.sort((a,b)=>a.y-b.y).forEach(p=>p.draw())
 c.save();c.translate(sim.length,road(sim.length));c.rotate(Math.atan2(road(sim.length+2)-road(sim.length-2),4))
 for(let j=0;j<12;j++)for(let k=0;k<3;k++){
   c.fillStyle=(j+k)%2?'#341b27af':'#fff5c4ca'
   c.fillRect(k*6,j*6-36,6,6)
 }
 c.restore()
 // Texture grain from a small repeating noise tile.
 const tile=document.createElement('canvas')
 tile.width=tile.height=192
 const tc=tile.getContext('2d')!,im=tc.createImageData(192,192)
 for(let i=0;i<im.data.length;i+=4) {
   im.data[i]=im.data[i+1]=im.data[i+2]=r()<.5?0:255
   im.data[i+3]=r()*20
 }
 tc.putImageData(im,0,0)
 c.fillStyle=c.createPattern(tile,'repeat')!
 c.fillRect(0,0,width,height)
 c.fillStyle=grad(0,height,'#ffc8a259','#ffd2950c','#8f1c2100','#52182c49')
 c.fillRect(0,0,width,height)
 if(region)c.fillStyle=['','#bf935029','#643c6840','#ffd16c50','#522b4933'][region]
 if(region)c.fillRect(0,0,width,height)
 c.restore()
}
