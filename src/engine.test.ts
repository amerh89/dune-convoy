import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Battle, recharge, sellValue } from './engine'
import { prices, type Config, type Mode } from './contracts'

function setup(mission=1,mode:Mode='campaign'):Config {
  const rank=[5,11,21,37].filter(n=>mission>=n).length
  return {
    mission, mode, difficulty:0, seed:mission*3127,
    levels:Array(7).fill(rank+1), research:[rank,rank,rank],
    vehicles:mission>=3?[0,1,2,3]:[0,1,2], unlocked:5,
  }
}

// The pilot has no special privileges: two cheap towers per gate,
// repair cargo below half and use support when threats cluster.
function run(s:Battle,limit=400){
  s.act({kind:'move',speed:1})
  const bosses = new Set<number>()
  while(s.time<limit&&s.status==='playing'){
    for(const [pad,p] of s.pads.entries()){
      if(p.x-s.distance>270||p.x-s.distance< -125)continue
      s.act({kind:'build',pad,type:pad%2===1?2:0})
    }
    const cargo=s.units.find(u=>u.kind==='vehicle'&&u.type===1)!
    if(s.cooldowns[2]===0&&cargo.hp<.65*cargo.maxHp)s.act({kind:'ability',type:2,x:cargo.x,y:cargo.y})
    if(cargo.hp<.5*cargo.maxHp)s.act({kind:'repair',id:cargo.id})
    const enemies=s.units.filter(u=>u.kind==='enemy')
    const boss=enemies.find(u=>u.type>=9)
    if(boss)bosses.add(boss.type)
    if(boss&&s.cooldowns[1]===0)s.act({kind:'ability',type:1,x:boss.x,y:boss.y})
    if(enemies.length>=4&&s.cooldowns[0]===0)s.act({kind:'ability',type:0,x:enemies[0].x,y:enemies[0].y})
    s.step(.25)
    assert.ok(s.cash>=0&&s.units.length<32)
    s.events.length=0
  }
  return bosses
}

test('all 50 normal missions can be cleared on a first-run budget',()=>{
  let earned=150
  for(let mission=1;mission<=50;mission++){
    const config=setup(mission)
    const n=config.research[0]
    // Four vehicles and three research branches upgraded at menu prices.
    assert.ok(earned>=(4*100+3*150)*n*(n+1)/2)
    const s=new Battle(config)
    const bosses=run(s)
    assert.equal(s.status,'won','mission '+mission)
    assert.equal(s.distance,s.length)
    assert.equal(s.wave,s.waves)
    assert.ok(s.stars>0&&s.stars<=3)
    assert.deepEqual([...bosses],mission%5===0?[9+Math.floor((mission-1)/10)]:[])
    earned+=s.kills*3+180+(mission%5===0?100:0)
  }
})

test('all five bosses appear consecutively, endless continues on another lap',()=>{
  const rush=new Battle(setup(1,'boss'))
  assert.deepEqual([...run(rush)],[9,10,11,12,13])
  assert.equal(rush.status,'won')
  const endless=new Battle(setup(1,'endless'))
  run(endless)
  assert.ok(endless.wave>8)
  assert.notEqual(endless.status,'won')
})

test('deployment waits for start, unattended convoy loses and restart restores it',()=>{
  const s=new Battle(setup())
  s.step(300)
  assert.equal(s.time,0)
  s.act({kind:'move',speed:1})
  s.step(180)
  assert.equal(s.status,'lost')
  const restarted=new Battle(setup())
  assert.equal(restarted.status,'playing')
  assert.equal(restarted.distance,250)
  assert.ok(restarted.units.every(v=>v.hp===v.maxHp))
})

test('no cash farming while parked, no duplicate pad occupancy, single salvage',()=>{
  const s=new Battle(setup())
  const start=s.cash
  s.act({kind:'build',type:5,pad:0})
  assert.equal(s.cash,start,'locked tower')
  s.act({kind:'build',type:0,pad:0})
  s.act({kind:'build',type:0,pad:0})
  assert.equal(s.cash,start-prices[0])
  const t=s.units.find(u=>u.kind==='tower')!
  s.act({kind:'sell',id:t.id})
  s.act({kind:'sell',id:t.id})
  assert.equal(s.cash,start-35)
  s.act({kind:'move',speed:1.5})
  s.act({kind:'move',speed:0})
  s.step(11.9)
  assert.equal(s.distance,250)
  assert.equal(s.cash,start-35)
  s.step(1)
  assert.ok(s.distance>250)
})

test('all weapons fire, expose priority, cap at level five and retain branch',()=>{
  for(const [type,price] of prices.entries()){
    const s=new Battle({...setup(),unlocked:10})
    s.cash=10000
    s.act({kind:'build',pad:1,type})
    const t=s.units.find(u=>u.kind==='tower')!
    assert.equal(s.cash,10000-price)
    s.act({kind:'priority',id:t.id})
    assert.equal(t.priority,1)
    const branch=type%2+1
    for(let i=0;i<5;i++)s.act({kind:'upgrade',id:t.id,branch})
    assert.equal(t.level,5)
    assert.equal(t.branch,branch)
    assert.equal(sellValue(t),Math.floor((10000-s.cash)*.65))
    s.act({kind:'move',speed:1})
    s.step(11)
    assert.ok(t.damage>0,'tower '+type)
    assert.ok(s.events.some(f=>f.kind==='shot'&&f.type===type))
  }
})

test('daily seed reproduces combat, ability cooldown rejects repeated deployment',()=>{
  const a=new Battle(setup(23,'daily'))
  const b=new Battle(setup(23,'daily'))
  for(const s of [a,b]){
    s.act({kind:'move',speed:1})
    s.step(5)
    for(const [type,seconds] of recharge.entries()){
      s.act({kind:'ability',type,x:455,y:300})
      s.act({kind:'ability',type,x:455,y:300})
      assert.equal(s.cooldowns[type],seconds)
    }
    assert.equal(s.events.filter(f=>f.kind==='ability').length,recharge.length)
    s.step(18)
    assert.ok(!s.units.some(u=>u.kind==='tower'),'reinforcement expired')
  }
  assert.deepEqual(a.events,b.events)
  assert.deepEqual(a.units,b.units)
})

test('a destroyed escort is recovered in campaign but stays lost in hardcore',()=>{
  for(const mode of ['campaign','hardcore'] as const){
    const s=new Battle(setup(2,mode))
    s.units[0].hp=1
    s.act({kind:"move",speed:1})
    s.step(10)
    run(s)
    assert.equal(s.status,'won')
    assert.equal(s.units.some(u=>u.kind==='vehicle'&&u.type===0),mode==='campaign')
  }
})

test('display refresh rate and 2x preserve the same simulation',()=>{
  const replay=(rate:number,seconds:number)=>{
    const s=new Battle(setup())
    s.act({kind:'move',speed:1})
    for(let i=0;i<rate*seconds;i++)s.step(18/(seconds*rate))
    return s.units
  }
  assert.deepEqual(replay(120,18),replay(30,9))
})
