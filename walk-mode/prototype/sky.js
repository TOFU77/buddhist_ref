// 気球。上空から街区と思想の2つの条件で店を探し、選んだ店の前に降りる
import * as THREE from 'three';
export const SCH=['初期仏教','北伝初期','大乗共通','大乗高僧','密教','禅','新約聖書','コーラン','ギーター','論語・孟子ほか','老子・荘子ほか','西洋古典','西洋近代','西洋異端','現代の思想'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function createSky({shops,ring,dir,town,cam,view,me,el,tex,canvas,cut,icons,font,ink,calm,word,work,dog,dogMat,onLand,onHome}){
const box=document.getElementById('fly'),basic=o=>new THREE.MeshBasicMaterial(o),xs=shops.map(s=>s.x),ys=shops.map(s=>s.y),lim=[Math.min(...xs)-4,Math.max(...xs)+4,Math.min(...ys)-8,Math.max(...ys)+3];
// ---- 空に出すもの
const grp=new THREE.Group();grp.visible=false;town.add(grp);
const sprite=(c,o={})=>new THREE.Sprite(new THREE.SpriteMaterial({map:tex(c),fog:false,...o}));
const art=cut('transport',0),ship=sprite(art,{alphaTest:.5}),SH=2.7;ship.center.set(.5,0);ship.scale.set(SH*art.width/art.height,SH,1);ship.renderOrder=6;grp.add(ship);
const shade=new THREE.Mesh(new THREE.CircleGeometry(.75,20).rotateX(-Math.PI/2),basic({color:ink,transparent:true,opacity:.34,depthTest:false,fog:false}));shade.renderOrder=1;grp.add(shade);
// 光の柱。同じ街区の店は太く、別の街区の店は細い
const ray=canvas(32,128,g=>{const a=g.createLinearGradient(0,0,0,128);a.addColorStop(0,'#fff7d600');a.addColorStop(.5,'#fff3c4aa');a.addColorStop(1,'#fffbe6');g.fillStyle=a;g.fillRect(0,0,32,128);g.globalCompositeOperation='destination-in';const b=g.createLinearGradient(0,0,32,0);b.addColorStop(0,'#fff0');b.addColorStop(.35,'#fff');b.addColorStop(.65,'#fff');b.addColorStop(1,'#fff0');g.fillStyle=b;g.fillRect(0,0,32,128)});
const one=new THREE.PlaneGeometry(.8,3.6).translate(0,2.3,0),two=one.clone().rotateY(Math.PI/2),cross=new THREE.BufferGeometry();
for(const n of['position','uv'])cross.setAttribute(n,new THREE.Float32BufferAttribute([...one.attributes[n].array,...two.attributes[n].array],n==='uv'?2:3));cross.setIndex([...one.index.array,...[...two.index.array].map(i=>i+4)]);
const beams=new THREE.InstancedMesh(cross,basic({map:tex(ray),transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false}),shops.length),D=new THREE.Object3D();beams.frustumCulled=false;beams.count=0;beams.renderOrder=3;grp.add(beams);
const at=s=>[s.x+dir[s.f][0]*-.1,s.y+dir[s.f][1]*-.1];
function light(){let i=0;for(const s of lit){const[x,y]=at(s),k=s===pick?1.7:cat===null||s.z===cat?1:.42;D.position.set(x,0,-y);D.scale.set(k,s===pick?1.3:k<1?.75:1,k);D.updateMatrix();beams.setMatrixAt(i++,D.matrix)}beams.count=i;beams.instanceMatrix.needsUpdate=true}
// 街区の名札。画面の上ではいつも同じ大きさ。押すと、その街区を選ぶ
const tags=ring.map(d=>{const l=shops.filter(s=>s.z===d.id),c=canvas(300,96),o=sprite(c,{depthTest:false}),t={d,o,x:l.reduce((a,s)=>a+s.x,0)/l.length,y:l.reduce((a,s)=>a+s.y,0)/l.length,paint(on){const g=c.getContext('2d'),n=d.name.split('・')[0];g.clearRect(0,0,300,96);g.font=`700 46px ${font}`;const w=Math.min(290,g.measureText(n).width+104),x=(300-w)/2;g.fillStyle=ink;g.fillRect(x,8,w,80);g.fillStyle=on?'#30717c':'#eef3e6';g.fillRect(x+4,12,w-8,72);g.drawImage(icons,d.id*96,0,96,96,x+8,14,68,68);g.fillStyle=on?'#eef3e6':ink;g.textBaseline='middle';g.fillText(n,x+84,50);o.material.map.needsUpdate=true}};o.renderOrder=5;grp.add(o);t.paint();return t});
// ---- 探す条件
let cat=null,sch=null,pick=null,lit=[],more=false,f=null;
const match=(c,k)=>shops.filter(s=>(c===null||s.e.cats.includes(c))&&(k===null||s.s===k));
const button=(t,fn,p={})=>{const b=el('button',{...p});b.append(...[t].flat());b.onclick=fn;return b};
const row=(name,names,set)=>{const l=names.map((n,i)=>{const c=el('small'),b=button([el('i',{ariaHidden:'true',style:`background-position:-${i*30}px ${name==='街区'?0:-30}px`}),el('span',{textContent:n}),c],()=>set(i));return{b,c}});return{l,node:el('div',{className:'pick'},el('b',{textContent:name}),el('div',{className:'chips',role:'group',ariaLabel:name},...l.map(q=>q.b)))}};
const CN=[...ring].sort((a,b)=>a.id-b.id).map(d=>d.name),A=row('街区',CN,i=>find(cat===i?null:i,sch)),B=row('思想',SCH,i=>find(cat,sch===i?null:i)),head=el('header'),body=el('div',{className:'found'});box.append(head,A.node,B.node,body);
// マウスのホイールで横へ送る
for(const e of[A.node.lastChild,B.node.lastChild,body])e.addEventListener('wheel',q=>{if(Math.abs(q.deltaY)>Math.abs(q.deltaX)&&e.scrollWidth>e.clientWidth){e.scrollLeft+=q.deltaY;q.preventDefault()}},{passive:false});
// 数が集まっている所
const middle=l=>{let b=l[0],m=-1;for(const s of l){let n=0;for(const t of l)if(Math.abs(t.x-s.x)+Math.abs(t.y-s.y)<9)n++;if(n>m){m=n;b=s}}return b};
function find(c,k){cat=c;sch=k;pick=null;more=false;const all=c===null&&k===null;lit=all?[]:match(c,k);light();if(all)f.want=15;else{const own=lit.filter(s=>s.z===c),m=middle(own.length?own:lit);f.want=12;f.level=true;drift(m.x,m.y)}draw();reveal()}
function choose(s){pick=s;if(!lit.includes(s)&&s){lit=[...lit.filter(q=>match(cat,sch).includes(q)),s]}light();if(s){f.want=8.5;f.level=true;drift(s.x,s.y,.4)}else f.want=12;draw()}
function clear(){lit=cat===null&&sch===null?[]:match(cat,sch);choose(null)}
function draw(){const all=cat===null&&sch===null,n=match(cat,sch).length;
 A.l.forEach((q,i)=>{const c=match(i,sch).length;q.b.disabled=!c;q.b.setAttribute('aria-pressed',cat===i);q.c.textContent=c||'収録なし'});B.l.forEach((q,i)=>{const c=match(cat,i).length;q.b.disabled=!c;q.b.setAttribute('aria-pressed',sch===i);q.c.textContent=c||'収録なし'});tags.forEach(t=>t.paint(t.d.id===cat));
 box.classList.toggle('chosen',!!pick);
 if(pick){head.replaceChildren(el('p',{},el('b',{textContent:word(pick.id)}),el('span',{textContent:`${pick.e.典籍}　${CN[pick.z]}の街区`})));body.replaceChildren(button('この店の前へ降りる',()=>land(pick),{className:'go'}),button('ほかの店を見る',clear))}
 else{const say=all?'街区か思想を選ぶと、店に光が立ちます。':`${[cat===null?'':CN[cat],sch===null?'':SCH[sch]].filter(Boolean).join(' と ')}: ${n}軒${cat!==null&&lit.some(s=>s.z!==cat)?'。細い光は、別の街区に建つ店です。':''}`;
  head.replaceChildren(el('p',{textContent:say}),...all?[]:[button('選び直す',()=>find(null,null))],button('元の場所へ戻る',home));
  const l=[...lit].sort((a,b)=>(cat!==null&&(b.z===cat)-(a.z===cat))||Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(b.x-me.x,b.y-me.y)),m=more?l:l.slice(0,8);body.replaceChildren(...m.map(s=>button([el('b',{textContent:word(s.id)}),el('span',{textContent:work(s.e)})],()=>choose(s))),...l.length>m.length?[button(`ほか${l.length-m.length}軒`,()=>{more=true;draw()})]:[]);body.scrollLeft=0}
 lens()}
// 選んだ条件が見えるところまで、横に送る
function reveal(){for(const[r,i]of[[A,cat],[B,sch]])if(i!==null){const b=r.l[i].b,c=b.parentElement;c.scrollLeft=b.offsetLeft-c.offsetLeft-(c.clientWidth-b.offsetWidth)/2}}
// 下の枠に隠れない範囲の真ん中に、景色の中心を合わせる
function lens(){if(!f)return;const w=view.clientWidth,h=view.clientHeight,p=box.hidden?0:box.offsetHeight;cam.setViewOffset(w,h,0,Math.min(p,h*.6)/2-16,w,h)}
// ---- 動き
const fwd=()=>[-Math.sin(me.yaw),Math.cos(me.yaw)];
// 選んだ店は、籠のすぐ下に見せる。気球の陰に隠さない
const drift=(x,y,k=.55)=>{const d=f.want*k,[a,b]=f.north?[0,1]:fwd();f.goal=[clamp(x-a*d,lim[0]-9,lim[1]+9),clamp(y-b*d,lim[2]-9,lim[3]+9)]};
// 北を向いて乗るので、街の北側で乗ったときは、街が見える所まで南へ流す
function board(){f={phase:'fly',alt:.3,want:15,v:[0,0],from:{x:me.x,y:me.y,yaw:me.yaw},north:true};if(me.y>-4)f.goal=[me.x,-4];me.pitch=0;grp.visible=true;box.hidden=false;for(const t of tags)t.o.visible=true;pick=null;lit=cat===null&&sch===null?[]:match(cat,sch);light();draw();reveal()}
const down=(x,y,yaw,done)=>{f.phase='down';f.north=false;f.goal=[x,y];f.yaw=yaw;f.want=.4;f.done=done;box.hidden=true;for(const t of tags)t.o.visible=false;lens()};
function land(s){lit=[s];pick=s;light();const[a,b]=dir[s.f];down(s.x+a,s.y+b,Math.atan2(a,-b),()=>onLand(s))}
function home(){lit=[];pick=null;light();const q=f.from;down(q.x,q.y,q.yaw,()=>onHome(q))}
function stop(){f=null;grp.visible=false;box.hidden=true;cam.clearViewOffset()}
const v=new THREE.Vector3(),rc=new THREE.Raycaster(),screen=(x,h,y)=>{v.set(x,h,-y).project(cam);return v.z>1?null:[(v.x+1)/2*view.clientWidth,(1-v.y)/2*view.clientHeight]};
const ground=(px,py)=>{rc.setFromCamera(v2.set(px/view.clientWidth*2-1,1-py/view.clientHeight*2),cam);const{origin:o,direction:d}=rc.ray;if(d.y>-.05)return null;const q=-o.y/d.y;return[o.x+d.x*q,-(o.z+d.z*q)]},v2=new THREE.Vector2();
// 名札、光の柱、建物、地面の順に、押したものを探す
function tap(px,py){if(f?.phase!=='fly')return;
 for(const t of[...tags].reverse()){const p=screen(t.x,3.6,t.y);if(p&&Math.abs(px-p[0])<t.w/2&&Math.abs(py-p[1])<Math.max(22,t.h/2)){find(cat===t.d.id?null:t.d.id,sch!==null&&!match(t.d.id,sch).length?null:sch);return}}
 let b=null,m=26;for(const s of lit){const[x,y]=at(s),a=screen(x,.4,y),c=screen(x,2.8,y);if(!a||!c)continue;const q=clamp(((px-a[0])*(c[0]-a[0])+(py-a[1])*(c[1]-a[1]))/((c[0]-a[0])**2+(c[1]-a[1])**2||1),0,1),d=Math.hypot(px-a[0]-q*(c[0]-a[0]),py-a[1]-q*(c[1]-a[1]));if(d<m){m=d;b=s}}if(b){choose(b);return}
 const g=ground(px,py);if(!g)return;b=null;m=.75;for(const s of shops){const d=Math.hypot(s.x-g[0],s.y-g[1]+.3);if(d<m){m=d;b=s}}if(b)choose(b);else drift(...g)}
// マウスは見る向きを変える。地上のドラッグと同じ向きと速さ
function look(dx,dy){if(f?.phase!=='fly')return;f.north=f.level=false;me.yaw+=dx*2.4;me.pitch=clamp(me.pitch+dy*1.6,-.5,.6)}
// 指は地面をつかんで動かす。空ではスティックを出さないので、これが飛ぶ手段になる
function drag(x0,y0,x1,y1){if(f?.phase!=='fly')return;const a=ground(x0,y0),b=ground(x1,y1);if(!a||!b)return;const dx=clamp(a[0]-b[0],-6,6),dy=clamp(a[1]-b[1],-6,6);f.goal=null;f.v=[0,0];me.x=clamp(me.x+dx,lim[0],lim[1]);me.y=clamp(me.y+dy,lim[2]-9,lim[3])}
// コントローラと Enter: いちばん近い光を選び、もう一度押すと降りる
function act(){if(f?.phase!=='fly')return;if(pick){land(pick);return}const[a,b]=fwd(),x=me.x+a*f.want*.8,y=me.y+b*f.want*.8,l=lit.length?lit:shops;choose(l.reduce((p,s)=>Math.hypot(s.x-x,s.y-y)<Math.hypot(p.x-x,p.y-y)?s:p))}
function back(){if(f?.phase!=='fly')return;if(pick)clear();else if(cat!==null||sch!==null)find(null,null);else home()}
// 街区と思想を、選べるものだけ順に送る
function next(which){if(f?.phase!=='fly')return;const c=which?sch:cat;for(let i=(c===null?-1:c)+1;i<(which?SCH:CN).length;i++)if(match(which?cat:i,which?i:sch).length){which?find(cat,i):find(i,sch);return}which?find(cat,null):find(null,sch)}
function step(dt,t,i){const go=Math.abs(i.f)>.05||Math.abs(i.s)>.05;let[a,b]=fwd();
 if(f.phase==='fly'){if(Math.abs(i.t)>.05)f.north=false;if(Math.abs(i.p)>.05)f.level=false;if(f.level)me.pitch*=1-Math.min(1,dt*3);me.yaw-=i.t*dt*1.4;me.pitch=clamp(me.pitch+i.p*dt*.8,-.5,.6);if(go){f.goal=null;const w=8;f.v[0]+=((a*i.f+b*i.s)*w-f.v[0])*Math.min(1,dt*3);f.v[1]+=((b*i.f-a*i.s)*w-f.v[1])*Math.min(1,dt*3)}}
 // 乗ったら北を上にそろえ、降りるときは店の向きに合わせる
 if(f.north||f.phase==='down'){const q=angle((f.north?0:f.yaw)-me.yaw);me.yaw+=q*Math.min(1,dt*(calm?20:1.8));if(f.phase==='down')me.pitch*=1-Math.min(1,dt*3)}
 [a,b]=fwd();
 if(f.goal){const x=f.goal[0]-me.x,y=f.goal[1]-me.y,d=Math.hypot(x,y),w=Math.min(calm?60:16,d*1.7);for(const j of[0,1])f.v[j]+=((d?[x,y][j]/d*w:0)-f.v[j])*Math.min(1,dt*4);if(d<.05&&f.phase==='fly')f.goal=null}else if(!go)for(const j of[0,1])f.v[j]*=1-Math.min(1,dt*2.5);
 me.x=clamp(me.x+f.v[0]*dt,lim[0]-9,lim[1]+9);me.y=clamp(me.y+f.v[1]*dt,lim[2]-9,lim[3]+9);
 const left=f.goal?Math.hypot(f.goal[0]-me.x,f.goal[1]-me.y):0,near=f.phase==='down'?clamp(1.4-left/9,0,1):1,to=f.alt+(f.want-f.alt)*near;f.alt+=(to-f.alt)*Math.min(1,dt*(calm?6:f.phase==='down'?2.6:1.3));
 const up=clamp((f.alt-.5)/8,0,1),bob=calm?0:Math.sin(t/800)*.07*up;ship.position.set(me.x,f.alt+bob,-me.y);shade.position.set(me.x,.03,-me.y);shade.scale.setScalar(1+f.alt*.05);
 // 気球の少し後ろの上から見下ろす。低いときは水平に近づける
 const p=clamp(-.1-.6*up+me.pitch*.8,-1.25,.1),d=5.4+up*2.2,mid=f.alt+1.1+bob;cam.rotation.set(p,me.yaw,0);cam.position.set(me.x-a*d*Math.cos(p),Math.max(.6,mid-d*Math.sin(p)),-(me.y-b*d*Math.cos(p))); // 犬は籠の背後。見る向きに沿って奥へずらし、縁から顔だけを出す
 cam.updateMatrixWorld();cam.getWorldDirection(v).multiplyScalar(.35);dog.material=dogMat;dog.visible=true;dog.scale.set(.6,.6,1);dog.position.set(me.x,f.alt+bob,-me.y).add(v).addScaledVector(v.set(0,1,0).applyQuaternion(cam.quaternion),.47);
 const k=2*Math.tan(cam.fov*Math.PI/360)/view.clientHeight,W=view.clientWidth<600?96:138;for(const g of tags){g.w=W;g.h=W*.32;const z=v.set(g.x,3.6,-g.y).applyMatrix4(cam.matrixWorldInverse).z;g.o.visible=f.phase==='fly'&&z<-1&&up>.5;if(g.o.visible)g.o.scale.set(-z*k*g.w,-z*k*g.h,1);g.o.position.set(g.x,3.6,-g.y)}
 if(f.phase==='down'&&left<.2&&f.alt<.7&&Math.abs(angle(f.yaw-me.yaw))<.12){const g=f.done;f.phase='end';stop();g()}
 return up}
// 真下にいちばん近い街区
const place=()=>tags.reduce((p,t)=>Math.hypot(t.x-me.x,t.y-me.y)<Math.hypot(p.x-me.x,p.y-me.y)?t:p).d.name+'の上空';
return{place,board,step,tap,drag,look,act,back,next,lens,find,choose,land,home,on:()=>!!f,falling:()=>f?.phase==='down',state:()=>({cat,sch,pick,lit,...f})}}
