import {test} from 'node:test'
import assert from 'node:assert/strict'
import type {Simulation} from './contracts'

const data=new Map<string,string>()
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
 getItem:(key:string)=>data.get(key)??null,
 setItem:(key:string,value:string)=>data.set(key,value)
}})
const load=await import('./save')
const initial=JSON.stringify(load.save)

test('campaign records stay at the best rating and first-clear credits only apply once',()=>{
 const won={config:{mission:1,difficulty:0,mode:'campaign'},status:'won',wave:4,stars:3,kills:15} as Simulation
 const first=load.award(won)
 assert.equal(load.nextMission(),2)
 assert.equal(load.rank(load.save.xp),2)
 const replay=load.award({...won,stars:1})
 assert.ok(first.credits>replay.credits)
 assert.equal(load.save.stars[0],3)
 load.award({...won,status:'lost',stars:0,config:{...won.config,mission:2}})
 assert.equal(load.nextMission(),2)
 assert.equal(load.save.runs,3)
 assert.equal(load.save.wins,2)
 assert.equal(load.save.kills,45)
})

test('daily records expire at midnight UTC and leave campaign progress alone',()=>{
 const sim={config:{mission:2,difficulty:0,mode:'daily'},status:'won',wave:4,stars:3,kills:15} as Simulation
 const result=load.award(sim)
 assert.equal(load.best('daily'),result.score)
 load.save.date='2021-10-19'
 assert.equal(load.best('daily'),0)
 assert.equal(load.nextMission(),2)
})

test('save import rejects corrupt and incompatible data atomically',()=>{
 const before=JSON.stringify(load.save)
 assert.throws(()=>load.importSave('{"version":1'))
 for(const bad of [{scores:null},{version:9},{levels:[5]},{xp:-1},{difficulty:3},{quality:4},{vehicles:[0,1,6]},{vehicles:[1,1]},{vehicles:[0,2]}]){
  assert.throws(()=>load.importSave(JSON.stringify({...JSON.parse(initial),...bad})))
 }
 assert.equal(JSON.stringify(load.save),before)
 load.importSave(initial)
 assert.equal(JSON.stringify(load.save),initial)
})

test('recovery restores a backup and falls back to defaults if neither copy loads',async()=>{
 load.save.credits=810
 load.persist()
 data.set('duneConvoy.save','bad')
 const reload=(tag:string)=>import('./save.ts?'+tag)
 const backup=await reload('backup')
 assert.equal(backup.save.credits,810)
 assert.ok(backup.saveWarning)
 data.set('duneConvoy.save.bak','bad')
 const fresh=await reload('fresh')
 assert.equal(JSON.stringify(fresh.save),initial)
})
