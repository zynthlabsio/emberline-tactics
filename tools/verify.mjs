import{create,alive,dist,flood,canAttack,move,attack,useAbility,endTurn,campaignNext}from'../game/src/world.js';
import{enemyTurn}from'../game/src/ai.js';import{hash}from'../game/src/random.js';
const cell=(s,x,y)=>s.emberTiles.some(t=>t.x===x&&t.y===y);
function choose(s,h){
 const enemies=s.enemies.filter(alive),allies=s.heroes.filter(alive);
 if(h.ability==='Mend'&&h.cd===0&&allies.some(a=>a.hp/a.max<.5)){const hurt=[...allies].sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];if(dist(h,hurt)>h.range&&!h.moved){const reach=flood(s,h);const spots=[...reach.keys()].map(k=>{const[x,y]=k.split(',').map(Number);return{x,y}}).sort((a,b)=>Math.max(0,dist(a,hurt)-h.range)-Math.max(0,dist(b,hurt)-h.range)+(cell(s,a.x,a.y)?5:0)-(cell(s,b.x,b.y)?5:0));if(spots[0])move(s,h,spots[0].x,spots[0].y)}if(dist(h,hurt)<=h.range&&useAbility(s,h,'3',{...hurt,id:hurt.id}))return}
 if(h.ability==='Ember Blast'&&h.cd===0){let centers=[];for(const e of enemies)if(dist(h,e)<=h.range)centers.push(e);for(const center of centers){const pack=enemies.filter(e=>Math.abs(e.x-center.x)<=1&&Math.abs(e.y-center.y)<=1);if(pack.length>=2){s.cursor={x:center.x,y:center.y};if(useAbility(s,h,'3',s.cursor))return}}}
 const inRange=enemies.filter(e=>canAttack(s,h,e));if(h.ability==='Volley'&&h.cd===0&&inRange.length>=2){useAbility(s,h,'2');return}
 if(inRange.length){attack(s,h,[...inRange].sort((a,b)=>a.hp-b.hp||dist(h,a)-dist(h,b))[0]);return}
 if(h.ability==='Shield Wall'&&h.cd===0&&enemies.some(e=>dist(h,e)<=e.move+e.range)){useAbility(s,h,'1');return}
 const reach=flood(s,h);if(!reach.size)return;
 // Take a reachable, safe shard when doing so does not abandon the engagement completely.
 const shards=s.embers.filter(a=>!a.got&&reach.has(`${a.x},${a.y}`)&&!cell(s,a.x,a.y)).sort((a,b)=>reach.get(`${a.x},${a.y}`)-reach.get(`${b.x},${b.y}`));
 let destination=null;
 if(shards.length){const shard=shards[0],near=Math.min(...enemies.map(e=>dist(shard,e)));if(near<=Math.min(...enemies.map(e=>dist(h,e)))+h.move+2)destination=shard}
 if(!destination){const target=[...enemies].sort((a,b)=>dist(h,a)-dist(h,b)||a.hp-b.hp)[0];const options=[...reach.keys()].map(k=>{const[x,y]=k.split(',').map(Number),pos={x,y};return{pos,d:dist(pos,target),hazard:cell(s,x,y)?1:0,atk:dist(pos,target)<=h.range&&canAttack(s,{...h,...pos},target)?1:0}}).sort((a,b)=>b.atk-a.atk||a.hazard-b.hazard||a.d-b.d||reach.get(`${a.pos.x},${a.pos.y}`)-reach.get(`${b.pos.x},${b.pos.y}`));destination=options[0]?.pos}
 if(destination)move(s,h,destination.x,destination.y);
 const after=enemies.filter(e=>canAttack(s,h,e));if(after.length)attack(s,h,[...after].sort((a,b)=>a.hp-b.hp||dist(h,a)-dist(h,b))[0]);
}
function run(){let s=create(0,1),reports=[];for(let m=0;m<3;m++){
 s.mode='battle';s.mission=m;s.missionScored=false;let startTurn=s.turn;
 for(let n=0;n<60&&s.mode==='battle';n++){
  for(const h of s.heroes.filter(alive)){if(s.mode!=='battle')break;if(!h.done)choose(s,h)}
  if(s.mode==='battle')endTurn(s,enemyTurn);
 }
 const won=s.mode==='victory'&&s.won;reports.push({mission:m+1,result:won?'WIN':'LOSS',score:s.score,turns:s.turn-startTurn+1,kills:s.missionKills,hp:s.heroes.map(h=>h.hp),hash:hash(JSON.stringify({mission:m,round:s.round,turn:s.turn,score:s.score,kills:s.kills,shards:s.shards,hp:s.heroes.map(h=>h.hp),enemy:s.enemies.map(e=>e.hp)}))});
 if(!won)return{reports,win:false,failed:{mode:s.mode,heroes:s.heroes.map(h=>[h.name,h.hp,h.x,h.y]),enemies:s.enemies.filter(alive).map(e=>[e.name,e.hp,e.x,e.y])}};
 if(m<2){s=campaignNext(s);s.mode='battle'}
 }
 return{reports,win:true,finalHash:hash(JSON.stringify(reports))}}
const a=run(),b=run(),one=JSON.stringify(a),two=JSON.stringify(b);for(const r of a.reports)console.log(JSON.stringify({...r,deterministic:one===two?'YES':'NO'}));if(a.failed)console.log(JSON.stringify(a.failed));console.log(`CAMPAIGN_HASH ${a.finalHash??'incomplete'} DETERMINISTIC ${one===two?'YES':'NO'}`);if(!a.win||!b.win||one!==two)process.exitCode=1;
