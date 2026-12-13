import {HEROES,ENEMIES,MAPS,W,H} from './config.js';
export const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export const alive=u=>u.hp>0;
export function create(m=0,seed=1){
 const hs=HEROES.map((v,i)=>({id:'p'+i,team:'p',name:v[0],role:v[1],hp:v[2],max:v[2],move:v[3],range:v[4],dmg:v[5],ability:v[6],cd:0,x:1,y:1+i*2,done:false,moved:false,armor:0}));
 const spots=[[8,1],[9,3],[8,6],[10,7],[6,2],[10,5],[7,7],[10,4]];
 const es=MAPS[m].map((kind,i)=>{const v=ENEMIES[kind],p=spots[i],scale=m===2?.75:1;return{id:'e'+i,team:'e',name:kind==='Warlord'?'Vorgath':kind,role:kind,hp:Math.ceil(v[0]*scale),max:Math.ceil(v[0]*scale),move:v[1],range:v[2],dmg:v[3],x:p[0],y:p[1],done:false,armor:0}});
 const rocks=[];for(let y=1;y<8;y++)if((y+m)%3===0)rocks.push({x:5,y});
 const forestSets=[[[2,2],[3,2],[2,3],[7,3],[7,4],[8,4]],[[2,1],[3,1],[3,2],[7,5],[8,5],[8,6]],[[2,2],[3,2],[2,3],[7,4],[8,4],[8,5]]];
 const embers=[[3,1],[6,7],[9,5]].map(([x,y])=>({x,y,got:false}));
 return{mission:m,seed,round:1,turn:1,score:0,kills:0,missionKills:0,shards:0,heroes:hs,enemies:es,units:[...hs,...es],rocks,forests:forestSets[m].map(([x,y])=>({x,y})),emberTiles:[[4,4],[7,1],[10,6]].map(([x,y])=>({x,y})),embers,selected:hs[0],cursor:{x:1,y:1},phase:'player',mode:'battle',log:['Ashen Vanguard enters the vale.'],banner:'',bannerTime:0,flash:0,won:false,lost:false,missionScored:false};
}
export function campaignNext(s){if(s.mission>=2){s.mode='victory';s.won=true;return s}const next=create(s.mission+1,s.seed);next.mode='intro';next.score=s.score;next.kills=s.kills;next.shards=s.shards;next.heroes.forEach((h,i)=>{h.hp=Math.min(h.max,s.heroes[i].hp+Math.ceil(s.heroes[i].max*.5))});next.log=[`Mission ${next.mission+1}: ${['Ashen Ford','Emberwood Crossing','The Hollow Gate'][next.mission]}`,...s.log].slice(0,6);return next}
export function log(s,t){s.log=[t,...s.log].slice(0,6)}
export function blocked(s,x,y,ignore){return x<0||y<0||x>=W||y>=H||s.rocks.some(r=>r.x===x&&r.y===y)||s.units.some(u=>u!==ignore&&alive(u)&&u.x===x&&u.y===y)}
export function flood(s,u,limit=u.move){let q=[[u.x,u.y,0]],seen=new Map([[`${u.x},${u.y}`,0]]);for(let i=0;i<q.length;i++){let[x,y,d]=q[i];if(d>=limit)continue;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){let a=x+dx,b=y+dy,k=`${a},${b}`;if(!blocked(s,a,b,u)&&!seen.has(k)){seen.set(k,d+1);q.push([a,b,d+1])}}}seen.delete(`${u.x},${u.y}`);return seen}
export function lineOfSight(s,a,b){let x0=a.x,y0=a.y,x1=b.x,y1=b.y,dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;while(x0!==x1||y0!==y1){const e2=2*err;if(e2>=dy){err+=dy;x0+=sx}if(e2<=dx){err+=dx;y0+=sy}if(x0===x1&&y0===y1)break;if(s.rocks.some(r=>r.x===x0&&r.y===y0))return false}return true}
export function canAttack(s,a,b){return alive(a)&&alive(b)&&a.team!==b.team&&dist(a,b)<=a.range&&lineOfSight(s,a,b)}
export function defense(s,u){return(s.forests.some(t=>t.x===u.x&&t.y===u.y)?2:0)+(u.armor||0)}
export function takeDamage(s,u,amount){const forest=s.forests.some(t=>t.x===u.x&&t.y===u.y)?2:0,armor=u.armor||0,actual=Math.max(0,amount-forest-armor);u.hp=Math.max(0,u.hp-actual);u.armor=0;return actual}
export function collectShard(s,u){const a=s.embers.find(v=>v.x===u.x&&v.y===u.y&&!v.got);if(!a)return false;a.got=true;u.hp=Math.min(u.max,u.hp+4);s.shards++;s.score+=50;log(s,`${u.name} gathers an Ember Shard (+4 HP).`);return true}
export function startPlayerTurn(s){for(const u of s.heroes.filter(alive)){const ember=s.emberTiles.some(a=>a.x===u.x&&a.y===u.y);if(ember){takeDamage(s,u,3);log(s,`${u.name} takes 3 ember damage.`)}}if(!s.heroes.some(alive)){s.mode='defeat';s.lost=true}}
export function move(s,u,x,y){if(!alive(u)||u.team!=='p'||u.done||u.moved)return false;const reachable=flood(s,u);if(!reachable.has(`${x},${y}`))return false;u.x=x;u.y=y;u.moved=true;collectShard(s,u);return true}
export function attack(s,u,target){if(!canAttack(s,u,target)||u.team!=='p'||u.done)return false;const amount=u.dmg,actual=takeDamage(s,target,amount);u.done=true;if(!target.hp){s.kills++;s.missionKills++;s.score+=100;log(s,`${u.name} defeats ${target.name} (+100).`)}else log(s,`${u.name} hits ${target.name} for ${actual}.`);if(!s.enemies.some(alive)){finishMission(s)}return true}
function hit(s,target,amount,source){const actual=takeDamage(s,target,amount);if(!target.hp&&target.team==='e'){s.kills++;s.missionKills++;s.score+=100}log(s,`${source} hits ${target.name} for ${actual}.`)}
export function useAbility(s,u,key,targetTile=s.cursor){if(!alive(u)||u.team!=='p'||u.done||u.cd>0)return false;let affected=[];
 if(u.ability==='Shield Wall'&&key==='1'){u.armor=4;u.cd=3;s.banner='SHIELD WALL';log(s,'Kael raises Shield Wall (+4 armor).')}
 else if(u.ability==='Volley'&&key==='2'){affected=s.enemies.filter(e=>canAttack(s,u,e)).sort((a,b)=>a.hp-b.hp||dist(u,a)-dist(u,b)).slice(0,2);if(!affected.length)return false;for(const e of affected)hit(s,e,6,'Volley');u.cd=3;s.banner='VOLLEY!';}
 else if(u.ability==='Ember Blast'&&key==='3'&&dist(u,targetTile)<=u.range){affected=s.enemies.filter(e=>alive(e)&&Math.abs(e.x-targetTile.x)<=1&&Math.abs(e.y-targetTile.y)<=1&&lineOfSight(s,u,e));if(!affected.length)return false;for(const e of affected)hit(s,e,5,'Ember Blast');u.cd=4;s.banner='EMBER BLAST!';}
 else if(u.ability==='Mend'&&key==='3'){const ally=targetTile?.id?s.heroes.find(h=>h.id===targetTile.id):[...s.heroes].filter(alive).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];if(!ally||!alive(ally)||dist(u,ally)>u.range)return false;ally.hp=Math.min(ally.max,ally.hp+10);u.cd=3;s.banner='MEND! +10';log(s,`${u.name} mends ${ally.name} for 10.`)}else return false;
 u.done=true;if(!s.enemies.some(alive))finishMission(s);log(s,s.banner);return true}
export function finishMission(s){if(s.missionScored)return;s.missionScored=true;const par=[8,10,12][s.mission],under=Math.max(0,par-s.turn);s.score+=under*25;if(under)log(s,`Under par: +${under*25} score.`);s.won=true;s.mode='victory'}
export function endTurn(s,enemyPhase){if(s.mode!=='battle')return false;s.phase='enemy';enemyPhase(s);s.round++;s.turn++;s.phase='player';s.heroes.forEach(h=>{h.done=false;h.moved=false;if(h.cd>0)h.cd--});s.enemies.forEach(e=>e.done=false);if(!s.heroes.some(alive)){s.mode='defeat';s.lost=true}else if(!s.enemies.some(alive))finishMission(s);else startPlayerTurn(s);return true}
