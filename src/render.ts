import {terrain,unit} from './art'
import {save} from './save'
import {sound} from './audio'
import type {Point,Simulation,FX} from './contracts'
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
const ground=document.createElement('canvas')
type Anim=FX&{age:number,life:number}
const sparks:Anim[]=[],pool:Anim[]=[]
const palette=['#fff4a0','#ff952d','#ffcf79','#65eaff','#ff5d16','#fff6b1','#ff3943','#78faff','#b1efff','#5fffda','#fa4033']
let shake=0
export const view={x:0,y:360,w:900,h:420,z:1,auto:true,quality:2,ring:null as (Point&{radius:number,red?:boolean})|null}
export function locate(x:number,y:number):Point{
 return {x:view.x+(x/innerWidth-.5)*view.w,y:view.y+(y/innerHeight-.5)*view.h}
}
export function reset(s:Simulation){
 ground.width=Math.ceil(s.length+600);ground.height=720
 terrain(ground.getContext('2d')!,s)
 sparks.length=0;shake=0
 Object.assign(view,{x:430,y:s.road(380),auto:true,z:1,ring:null,quality:save.quality})
}
function burst(p:FX,n:number){
 for(let i=0;i<n;i++){
  const a=Math.random()*6.28,d=15+Math.random()*59
  add({kind:'hit',x:p.x,y:p.y,to:{x:Math.cos(a)*d,y:Math.sin(a)*d}},.28+Math.random()*.53)
 }
}
function add(e:FX,life:number){
 if(sparks.length>90+view.quality*65)return
 const a=pool.pop()
 if(a)sparks.push(Object.assign(a,{label:undefined,to:undefined,value:undefined,radius:undefined,type:undefined},e,{age:0,life}))
 else sparks.push({...e,age:0,life})
}
function events(s:Simulation,dt:number){
 shake=Math.max(0,shake-dt*28)
 for(let i=sparks.length-1;i>=0;i--){
  const a=sparks[i]
  a.age+=dt
  if(a.age>=a.life){pool.push(a);sparks[i]=sparks[sparks.length-1];sparks.pop()}
 }
 for(const e of s.events){
  const k=e.kind
  if(k==='boom'){shake=save.shake?4:0;burst(e,7+view.quality*4);if(save.vibration)navigator.vibrate?.(18)}
  if(k==='build')burst(e,6)
  if(k==='shot'||k==='build'||k==='warning'||k==='boom'||k==='ability')sound(k,e.type)
  if(k!=='hit'||view.quality&&Math.random()<.65)add(e,e.duration??(k==='shot'?(e.type===2?.21:e.type===9?.25:.17):k==='hit'?.52:k==='ability'?1.12:.91))
 }
 s.events.length=0
}
type C=CanvasRenderingContext2D
function disk(c:C,x:number,y:number,r:number,color:string,h=r){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,h,0,0,6.284);c.fill()
}
function label(c:C,x:number,y:number,msg:string,color='#fff',size=15){
 c.font='800 '+size+'px "Barlow Condensed"';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#231915';c.strokeText(msg,x,y);c.fillStyle=color;c.fillText(msg,x,y)
}
function ring(c:C,x:number,y:number,r:number,color:string){
 disk(c,x,y,r,color+'22');c.strokeStyle=color;c.lineWidth=2;c.setLineDash([7,4]);c.stroke();c.setLineDash([])
}
function glow(c:C,x:number,y:number,r:number,color:string){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'white');g.addColorStop(.2,color);g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function drawFX(c:C,a:Anim){
 const {x,y,to,kind,type:i=0,radius:r=70}=a,t=a.age/a.life
 c.save()
 c.globalAlpha=Math.min(1,2*(1-t))
 if(kind==='shot'&&to){
  const color=palette[i],dx=to.x-x,dy=to.y-y
  if(i===9){
   c.strokeStyle='#21262a';c.lineWidth=3
   for(const side of [-1,1]){
    c.beginPath();c.moveTo(x-9,y-14+side*6);c.lineTo(x+9,y-14-side*6);c.stroke()
    for(const wing of [-1,1])disk(c,x+wing*9,y-14+side*6,6,'#20212899',2.5)
   }
   disk(c,x,y-14,6,'#352d28',4);disk(c,x,y-15,4,'#ffc248',2)
  }
  if(i===7)ring(c,to.x,to.y,14+85*t,color)
  if(i===5)ring(c,to.x,to.y,24-19*t,color)
  c.translate(x,y-14);c.rotate(Math.atan2(dy+5,dx))
  const d=Math.hypot(dx,dy+5)
  if(i===2){
   const m=t*t*d
   for(let j=0;j<m;j+=7)disk(c,j,2*Math.sin(j),4+6*(m-j)/d,'#eae2d39c')
   glow(c,m-8,0,18,'#ff8514')
   disk(c,m,0,10,'#332d27',3.6);disk(c,m,0,8,'#f3e3c7',2)
   disk(c,m+6,0,3,'#fa4929')
   c.restore();return
  }
  c.strokeStyle=color;c.lineWidth=[1.7,4,3,3,6,1,5,4,4,2,1.8][i]
  if(i===3||i===7||i===6){c.shadowColor=color;c.shadowBlur=9}
  c.beginPath();c.moveTo(i===0||i===10?d*t*.75:0,0)
  if(i===3)for(let j=8;j<d;j+=9)c.lineTo(j,Math.random()*12-6)
  c.lineTo(d,0);c.stroke()
  if(i===6||i===8){c.strokeStyle='white';c.lineWidth=1.4;c.stroke()}
  if(i===4)for(let j=0;j<10;j++)glow(c,d*j/10,Math.sin(j*38+t*17)*6,10+j,'#ff7816')
  glow(c,d,0,12,color);glow(c,12,0,i===1?25:12,'#ffb124')
 }else if(kind==='hit'&&to){
  disk(c,x+t*to.x,y+t*to.y-32*Math.sin(t*3.14),2,t>.6?'#492c19':'#ffcf42')
 }else if(kind==='boom'||kind==='build'){
  for(let j=0;j<8;j++)disk(c,x+Math.sin(j*17)*t*27,y+Math.cos(j*13)*t*19-27*t,4+15*t,kind==='boom'?'#3f3128aa':'#ffebb680')
  glow(c,x,y-8,(kind==='boom'?67:35)*(1-t)+5,kind==='boom'?'#ff7212':'#4cffff')
 }else if(kind==='warning'){
  ring(c,x,y,r,'#ff331b');disk(c,x,y,r*t,'#ff361339');label(c,x,y-22,a.label||'!','#ffda72',21)
 }else if(kind==='ability'){
  const col=['#ff821a','#ff3344','#67ff92','#ffba22','#31eaff','#ffe089','#68beff'][i]
  ring(c,x,y,(r||50)*Math.min(1,t*3),col)
  if(i===1||i===0||i===3){
   c.strokeStyle=col;c.lineWidth=i===1?17:4;c.beginPath();c.moveTo(x-(i===1?0:280),y-500);c.lineTo(x,y);c.stroke();glow(c,x,y,93,col)
  }else for(let j=0;j<14;j++)glow(c,x+Math.cos(j*7)*r*.7,y+Math.sin(j*7)*r*.7-30*t,18,col)
 }else label(c,x,y-27-t*32,a.label??(kind==='cash'?'+$':'−')+Math.ceil(a.value||0),kind==='hit'?'#fff1dc':'#ffdd58',kind==='hit'?13:18)
 c.restore()
}
export function paint(c:C,s:Simulation,dt:number){
 events(s,dt)
 const v=view,k=Math.min(c.canvas.width/810,c.canvas.height/410)*v.z
 v.w=c.canvas.width/k;v.h=c.canvas.height/k
 if(v.auto){
  const f=dt===0?1:Math.min(1,dt*6)
  v.x+=(s.distance+v.w*.14-v.x)*f
  const boss=s.units.find(u=>u.kind==="enemy"&&u.type>=9)
  const roadY=(s.road(s.distance+140)+s.road(s.distance-65))/2
  const y=boss?roadY*.52+boss.y*.48:roadY
  v.y+=(y-v.y)*f
 }
 v.x=clamp(v.x,v.w/2,ground.width-v.w/2)
 v.y=clamp(v.y,v.h/2,720-v.h/2)
 const left=v.x-v.w/2,top=v.y-v.h/2
 c.setTransform(k,0,0,k,(-left+shake*(Math.random()-.5))*k,(-top+shake*(Math.random()-.5))*k)
 c.drawImage(ground,left,top,v.w,v.h,left,top,v.w,v.h)
 for(const p of s.pads){
  if(p.x<s.distance-315||Math.abs(p.x-v.x)>v.w/2+40||s.units.some(u=>u.kind==='tower'&&u.x===p.x))continue
  const {x,y}=p
  disk(c,x,y+6,32,'#341d18aa',19)
  disk(c,x,y,30,'#202830cc',18);c.lineWidth=2;c.strokeStyle='#fff1bb';c.stroke()
  disk(c,x,y,24,'#ffffff12',14);c.strokeStyle='#ffbb42';c.setLineDash([6,3]);c.stroke();c.setLineDash([])
  c.fillStyle='#ffcc54';c.fillRect(x-10,y-2,20,4);c.fillRect(x-2,y-10,4,20)
 }
 if(v.ring)ring(c,v.ring.x,v.ring.y,v.ring.radius,v.ring.red?'#ff4b37':'#67edff')
 const time=s.time
 for(const u of s.units.filter(u=>u.hp>0&&Math.abs(u.x-v.x)<v.w/2+93).sort((a,b)=>a.y-b.y)){
  const {x,y,kind,type}=u
  const enemy=kind==='enemy',boss=enemy&&type>=9
  if((kind==='vehicle'&&s.speed||enemy)&&v.quality>0){
   for(let j=0;j<6;j++){
    const t=(time*1.7+j*.17)%1
    disk(c,x-Math.cos(u.angle)*(21+t*49),y-Math.sin(u.angle)*(21+t*49)+Math.sin(j*21)*9,5+t*12,'#ffdda539')
   }
  }
  c.save();c.translate(x,y);unit(c,u,time);c.restore()
  if(u.shield)ring(c,x,y,40,'#80ebff')
  if(u.burn||u.hp<u.maxHp*.29){
   for(let j=0;j<5;j++){const t=(time*1.7+j*.2)%1;disk(c,x+Math.sin(j*75)*6,y-41*t,5+t*6,'#39292177')}
   glow(c,x,y-8,14+3*Math.sin(time*27),'#ff6d14')
  }
  if(u.id===s.focus)ring(c,x,y,29,'#ff381f')
  const w=boss?76:enemy?30:42,h=y-(boss?65:kind==='tower'?53:enemy?34:39)
  c.fillStyle='#1a1919';c.fillRect(x-w/2-1,h-1,w+2,6)
  c.fillStyle=enemy?'#ff5640':'#95e75c';c.fillRect(x-w/2,h,w*u.hp/u.maxHp,4)
  if(u.disabled)label(c,x,h-4,'EMP','#72eeff')
 }
 for(const a of sparks)drawFX(c,a)
 if(s.config.mission>30&&s.config.mission<=40){
  c.fillStyle='#d9914470';c.fillRect(left,top,v.w,v.h)
  c.fillStyle='#ffe8ac77'
  for(let i=0;i<95;i++)c.fillRect(left+v.w-(time*450+i*531)%v.w,top+i*231%v.h,12,1)
 }
}
