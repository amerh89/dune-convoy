export type Point={x:number,y:number}
export type Mode='campaign'|'endless'|'daily'|'boss'|'hardcore'
export type Config={
 mode:Mode, mission:number, difficulty:number, // 1..50, difficulty 0..2
 seed:number, vehicles:number[], // ordered indices incl cargo
 levels:number[], // 7 vehicle levels 1..5
 research:number[], // 3 ranks 0..5 damage,hp,starting cash
 unlocked:number // count of unlocked towers
}
export interface Unit extends Point {
 id:number,kind:'vehicle'|'enemy'|'tower',type:number,angle:number,aim:number,hp:number,maxHp:number,level:number,
 range:number, disabled?:number, shield?:number, burn?:number, priority?:number, // 0 near,1 strongest,2 weakest
 branch?:number, // 1 power or 2 range
 damage?:number, // total inflicted
 spent?:number
}
export type Action=
 |{kind:'build',pad:number,type:number}
 |{kind:'sell'|'repair'|'focus'|'priority',id:number}
 |{kind:'upgrade',id:number,branch?:number}
 |{kind:'ability',type:number,x:number,y:number}
 |{kind:'move',speed:number} // 0,1,1.5
export interface FX extends Point {
 kind:'shot'|'boom'|'hit'|'build'|'warning'|'ability'|'cash'|'text'
 type?:number // weapon index for shot, ability index for ability
 to?:Point, value?:number, label?:string, radius?:number, duration?:number
}
export interface Simulation {
 config:Config, road(x:number):number, pads:Point[],length:number,
 units:Unit[],events:FX[], // consumer splices
 cash:number,kills:number,wave:number,waves:number,
 distance:number, // current lead x
 speed:number, time:number, // seconds
 cooldowns:number[], // remaining sec
 status:'playing'|'won'|'lost',stars:number,
 objective:string, // short secondary 
 focus?:number, 
 step(dt:number):void,act(a:Action):void,
 upgradeCost(u:Unit):number,repairCost(u:Unit):number
}
export const prices=[100,200,300,350,250,400,600,450,900,750]
export const towers=['Machine Gun','Heavy Cannon','Missile Launcher','Tesla Tower','Flamethrower','Sniper Tower','Laser Cannon','EMP Tower','Railgun','Drone Station']
export const vehicles=['Armored SUV','Cargo Truck','Heavy APC','Missile Carrier','Repair Truck','Drone Command','Shield Generator']
export const enemies=['Raider','Dune Buggy','Explosive Drone','Armored Truck','Heavy Tank','Attack Helicopter','Sandworm','Jammer','Elite Assault','Sand Reaper','Iron Scorpion','Desert Leviathan','Black Vulture','Mobile Fortress']
export const abilities=['Airstrike','Orbital Laser','Emergency Repairs','Artillery Barrage','EMP Blast','Reinforcements','Energy Shield']
export const regions=['Red Canyon','Dead Highway','Black Oil','Sandstorm Valley','Iron Fortress']
