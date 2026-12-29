import {save} from './save'
let ctx:AudioContext, noise:AudioBuffer, motor:GainNode, song:AudioBufferSourceNode, volume:GainNode
let lastMusic=-1,lastEngine=-1
export function mix(active:boolean,moving:boolean){
 if(!ctx)return
 const level=save.music&&!document.hidden?(active?.32:.51):0
 const rpm=active&&save.sfx?(moving?.16:.06):0
 if(lastMusic!==level)volume.gain.setTargetAtTime(lastMusic=level,ctx.currentTime,.06)
 if(lastEngine!==rpm)motor.gain.setTargetAtTime(lastEngine=rpm,ctx.currentTime,.18)
}
export function unlock(){
 if(ctx){if(ctx.state!=='running')void ctx.resume();return}
 if(!window.AudioContext)return
 ctx=new AudioContext()
 noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 motor=ctx.createGain();motor.gain.value=0;motor.connect(ctx.destination)
 const filter=ctx.createBiquadFilter();filter.frequency.value=320;filter.connect(motor)
 const wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true;wind.connect(filter);wind.start()
 const engine=ctx.createOscillator();engine.frequency.value=43;engine.type='sawtooth'
 const rev=ctx.createOscillator(),mod=ctx.createGain()
 mod.gain.value=3;rev.frequency.value=2.2;rev.connect(mod);mod.connect(engine.frequency);rev.start()
 engine.connect(filter);engine.start()
 volume=ctx.createGain();volume.connect(ctx.destination);volume.gain.value=0
 fetch(import.meta.env.BASE_URL+'score.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>{
  song=ctx.createBufferSource();song.buffer=b;song.loop=true;song.connect(volume);song.start()
 }).catch(()=>{})
}
function pulse(start:number,end:number,duration:number,amp:number,type:OscillatorType|'noise'='sine',delay=0){
 if(!ctx||!save.sfx||document.hidden)return
 const t=ctx.currentTime+delay,g=ctx.createGain()
 g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(amp,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 g.connect(ctx.destination)
 if(type==='noise'){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter()
  f.frequency.setValueAtTime(start,t);f.frequency.exponentialRampToValueAtTime(end,t+duration)
  s.buffer=noise;s.connect(f);f.connect(g);s.start(t,Math.random()*.45);s.stop(t+duration)
 }else{
  const s=ctx.createOscillator();s.type=type;s.frequency.setValueAtTime(start,t);s.frequency.exponentialRampToValueAtTime(end,t+duration)
  s.connect(g);s.start(t);s.stop(t+duration)
 }
}
export function sound(name:string,i=0){
 if(name==='shot'){
  const f=[166,98,360,1520,93,410,925,260,640,515,124][i]||200
  pulse(f,i===7?900:42,i===1?.43:.16,.095,i===3||i===6?'sawtooth':'triangle')
  pulse(i===2?850:4300,i===2?4700:133,[.12,.55,.4,.12,.21,.29,.06,.3,.4,.1,.095][i]||.15,.15,'noise')
 }else if(name==='boom'){pulse(145,26,.6,.27);pulse(2400,95,.83,.44,'noise')}
 else if(name==='warning'){pulse(510,920,.32,.08,'square');pulse(550,900,.24,.07,'square',.32)}
 else if(name==='ability'){pulse(130+i*70,1450,.52,.16,'triangle');pulse(2300,200,.82,.31,'noise',.3)}
 else if(name==='build'){pulse(1100,400,.24,.24,'noise');pulse(380,i?1320:760,i?.39:.21,.16,'triangle',.08)}
 else if(name==='lost'||name==='won'){pulse(name==='won'?230:330,name==='won'?920:55,1.35,.25,'triangle');pulse(550,150,.95,.3,'noise')}
 else pulse(880,320,.083,.1,'triangle')
}
