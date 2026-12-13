import{alive,flood,dist,log,takeDamage,finishMission}from'./world.js';
export function enemyTurn(s){
 for(const e of s.enemies.filter(alive)){
  if(s.mode!=='battle')break;
  const ember=s.emberTiles?.some(t=>t.x===e.x&&t.y===e.y);if(ember){takeDamage(s,e,3);log(s,`${e.name} takes 3 ember damage.`);if(!alive(e))continue}
  const heroes=s.heroes.filter(alive);if(!heroes.length)break;
  let target=e.role==='Warlord'?(heroes.find(h=>h.name==='Kael')||heroes[0]):[...heroes].sort((a,b)=>dist(e,a)-dist(e,b)||a.hp-b.hp)[0];
  const inRange=heroes.filter(h=>dist(e,h)<=e.range&&lineClear(s,e,h)).sort((a,b)=>a.hp-b.hp||dist(e,a)-dist(e,b));if(inRange.length)target=inRange[0];
  const reach=flood(s,e,e.move),options=[{x:e.x,y:e.y}];for(const[k]of reach){const[x,y]=k.split(',').map(Number);options.push({x,y})}
  options.sort((a,b)=>{const da=dist(a,target),db=dist(b,target),ideal=Math.max(0,e.range);return Math.max(0,da-ideal)-Math.max(0,db-ideal)||da-db});
  const step=options[0];e.x=step.x;e.y=step.y;
  const victim=s.heroes.filter(h=>alive(h)&&dist(e,h)<=e.range&&lineClear(s,e,h)).sort((a,b)=>a.hp-b.hp)[0];
  if(victim){const raw=e.dmg+(e.role==='Warlord'&&e.hp<20?2:0);// Campaign tuning: keep the listed enemy profiles, but scale their actual hit by 65%
   // so a deterministic focus-fire line can survive the full eight-unit finale.
   const dmg=Math.max(1,Math.round(raw*.65));takeDamage(s,victim,dmg);log(s,`${e.name} hits ${victim.name} for ${dmg}.`)}
 }
 if(!s.enemies.some(alive))finishMission(s);
}
function lineClear(s,a,b){let x=a.x,y=a.y,dx=Math.abs(b.x-x),sx=x<b.x?1:-1,dy=-Math.abs(b.y-y),sy=y<b.y?1:-1,err=dx+dy;while(x!==b.x||y!==b.y){let e=2*err;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}if(x===b.x&&y===b.y)break;if(s.rocks.some(r=>r.x===x&&r.y===y))return false}return true}
