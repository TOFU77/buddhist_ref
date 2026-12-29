// 句の街。14の街区と524軒を歩き、横目に入る言葉に出会う
import * as THREE from 'three';
import {sides} from './thick.js';
import {PROP,recall} from './talk.js';
import {createRoom} from './room.js';
import {createSky,SCH} from './sky.js';
import {createUnder,ZONES,timber,ART as LOW} from './under.js';
import {createRiver,ART as SEA} from './river.js';
import {createPilgrim} from './pilgrim.js';
import {createDog,placeDog,stepDog,dogView} from './dog.js';
const $=i=>document.getElementById(i),el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
const FONT='"Machi Mincho","Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",serif',INK='#20302e',calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const DIR={N:[0,1],E:[1,0],S:[0,-1],W:[-1,0]},ROT={N:Math.PI,E:Math.PI/2,S:0,W:-Math.PI/2}; // 北は z のマイナス
const key=(x,y)=>x+','+y,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const canvas=(w,h,f)=>{const c=el('canvas',{width:w,height:h});f?.(c.getContext('2d'),w,h);return c};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
// ---- 歩き方の設定。第1段階で決め直す値
const OPT={speed:['歩く速さ',[[.6,'ゆっくり（0.6）'],[.8,'ふつう（0.8）'],[1.1,'速め（1.1）'],[1.5,'かなり速い（1.5）']]]};
const set={speed:.8,...load('ku.set',{})};
async function main(){
// 更新の直後に、古い位置の一覧と新しい絵が混ざらないよう、一覧は毎回新しいかを確かめる
const json=u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});
const ART=['facade_1','facade_2','facade_3','facade_4','facade_5','back','landmarks','props','dog','sand','moss','pond','plank','grass','dirt','sides','eaves','u_beam','w_stone','w_tile','w_hedge','sky_mountain','transport','icons','ox_cart'];
// 看板の字は絵に描くので、書体を読み終えてから始める（読めなければ端末の明朝体で進む）
await Promise.race([Promise.allSettled([400,700].map(w=>document.fonts.load(`${w} 20px "Machi Mincho"`,'句'))),new Promise(r=>setTimeout(r,8000))]);
let got=0;const [LAY,KAKE,SP,...im]=await Promise.all([json('../layout/town-layout.json'),json('../kakeku.json'),json('../assets/ready/sprites.json'),...ART.map(async n=>{const i=new Image();i.src=`../assets/ready/${n}.webp`;await i.decode();loadStep(++got,ART.length);return i})]);
const IMG=Object.fromEntries(ART.map((n,i)=>[n,im[i]])),ENT={};for(let d=81;d<=96;d++)for(const e of window['DB_'+d].entries)ENT[e.id]={...e,s:d-81};
// ---- 地図。道の種類と、街区の並び（山門から時計回り）
const PATHS=LAY.paths,path=new Map(PATHS.map(([x,y,k])=>[key(x,y),k])),shops=LAY.shops.map(([x,y,f,id,z,,era],i)=>{const e=ENT[id];return{i,x,y,f,id,e,z,era,k:KAKE[id].掛け句,bx:x+DIR[f][0]*.46,by:y+DIR[f][1]*.46,s:e.s}}),shopAt=new Set(shops.map(s=>key(s.x,s.y)));
const RING=[...LAY.districts.filter(d=>d.dir>0).sort((a,b)=>a.x-b.x),...LAY.districts.filter(d=>d.dir<0).sort((a,b)=>b.x-a.x)],nick=d=>d.name.split('・')[0],[EASTX]=LAY.size.map(v=>v-1);
// 池は、経の道の輪の内側
const UP=[],LO=[];for(const[x,y,k]of PATHS)if(k==='prom'&&x>0&&x<EASTX){if(y>0)UP[x]=Math.min(UP[x]??99,y);else LO[x]=Math.max(LO[x]??-99,y)}
const inPond=(x,y)=>x>0&&x<EASTX&&y<UP[x]&&y>LO[x],isBridge=(x,y)=>{const k=path.get(key(x,y));return inPond(x,y)&&(k==='bridge'||k==='pocket')},free=(x,y)=>!path.has(key(x,y))&&!shopAt.has(key(x,y)),water=(x,y)=>inPond(x,y)&&free(x,y);
// 階段、気球、舟、東屋の立つ場所は歩けない
const FAR=d=>d.y-d.dir*2,[IX,IY]=LAY.island,STAIR=RING;const land=new Map(path);for(const d of STAIR)path.delete(key(d.plaza,FAR(d)));for(const x of[IX+2,IX+3])for(const y of[IY+1,IY+2])path.delete(key(x,y));
const FAC=[['facade_1',0],['facade_1',2],['facade_2',0],['facade_2',1],['facade_2',2],['facade_2',3],['facade_3',0],['facade_3',1],['facade_3',2],['facade_3',3],['facade_4',0],['facade_4',1],['facade_4',2],['facade_4',3],['facade_1',3],['facade_5',0]];
const BACK=[0,2,1,1,2,3,2,1,1,3,3,2,0,2,3,0];
const facOf=s=>s.s<2?['facade_1',s.s*2+s.i%2]:FAC[s.s];
// ---- 描画の土台
const view=$('view'),R=new THREE.WebGLRenderer({antialias:true}),cv=R.domElement;view.prepend(cv);
const town=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.04,140);cam.rotation.order='YXZ';town.background=new THREE.Color('#bed2b3');town.fog=new THREE.Fog('#bcd3c0',8,72);
const tex=(c,rep)=>{const t=new THREE.Texture(c);t.needsUpdate=true;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t},basic=o=>new THREE.MeshBasicMaterial(o);
const T=n=>TT[n]??=tex(IMG[n],1),TT={};
const cut=(n,i,max=600)=>{const e=SP[n][i],k=Math.min(1,max/Math.max(e.w,e.h));return canvas(Math.round(e.w*k),Math.round(e.h*k),(g,w,h)=>{g.imageSmoothingQuality='high';g.drawImage(IMG[n],e.x,e.y,e.w,e.h,0,0,w,h)})};
let sky;// 遠景。歩く人についてくる。水平線は絵の下から19％にある
{const t=tex(IMG.sky_mountain,1);t.repeat.set(-2,1);const m=new THREE.Mesh(new THREE.CylinderGeometry(62,62,130,48,1,true),basic({map:t,side:THREE.BackSide,fog:false,depthWrite:false,transparent:true}));sky=m;m.frustumCulled=false;m.renderOrder=-2;m.position.y=65-130*.19+.4;town.add(m)}
const floor=(l,n,h,color='#fff',ts=1.7)=>{const p=[],uv=[],ix=[];l.forEach(([x,y,w=1,d=1],i)=>{for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const X=x+a*w/2,Y=y+b*d/2;p.push(X,h,-Y);uv.push(X/ts,Y/ts)}ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const m=new THREE.Mesh(g,basic({map:T(n),color}));m.frustumCulled=false;town.add(m)};
// 横に続くマスを1枚にまとめる
const runs=l=>{const o=[];for(const[x,y]of[...l].sort((a,b)=>a[1]-b[1]||a[0]-b[0])){const q=o[o.length-1];if(q&&q.y===y&&q.x+q.n===x)q.n++;else o.push({x,y,n:1})}return o.map(q=>[q.x+(q.n-1)/2,q.y,q.n,1])};
const kinds=(k,t=()=>true)=>runs([...land].map(([c,v])=>[...c.split(',').map(Number),v]).filter(p=>k.includes(p[2])&&t(p[0],p[1]))),WATER=-.07,ground=[],pond=[];
for(let y=-40;y<=42;y++)for(let x=-20;x<=EASTX+20;x++)(inPond(x,y)?pond:ground).push([x,y]);
floor(runs(ground),'grass',0,'#e6eede');floor([[42,82,300,79],[42,-80,300,79],[-65,1,89,83],[148,1,89,83]],'grass',0,'#e6eede');floor(runs(pond),'pond',WATER,'#fff',3.4);
const dry=(x,y)=>!inPond(x,y);floor(kinds(['street','lane']),'moss',.005);floor(kinds(['alley']),'dirt',.005);floor(kinds(['pocket'],dry),'grass',.005,'#fff');floor(kinds(['prom','gate']),'sand',.005);floor(kinds(['plaza','island']),'sand',.005,'#f3efd9');floor(kinds(['bridge','pocket'],inPond),'plank',.005);floor(runs(shops.map(s=>[s.x,s.y])),'moss',.004,'#d5dccd');
// 池の縁。岸は石、橋は板の側面を見せる
{const wall=(l,n,b,color)=>{const p=[],uv=[],ix=[];l.forEach(([x,y,dx,dy],i)=>{const X=x+dx/2,Y=y+dy/2;[[-1,b],[1,b],[1,.005],[-1,.005]].forEach(([a,h])=>{p.push(X+dy*a/2,h,-(Y+dx*a/2));uv.push((x+y+a/2)/1.7,h/1.7)});ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);town.add(new THREE.Mesh(g,basic({map:T(n),color,side:THREE.DoubleSide})))},bank=[],deck=[];
 for(const[x,y]of pond)if(water(x,y))for(const[dx,dy]of Object.values(DIR))if(!water(x+dx,y+dy))(isBridge(x+dx,y+dy)?deck:bank).push([x,y,dx,dy]);
 wall(bank,'w_stone',WATER,'#cfd6c6');wall(deck,'plank',-.045,'#b9a78c');
 // 橋の欄干
 const wood=timber(n=>IMG[n],canvas,tex,(k,f)=>f()),O=new THREE.Object3D(),rail=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.028,.03),wood.beam(1),deck.length*2),post=new THREE.InstancedMesh(new THREE.BoxGeometry(.045,.25,.045),wood.post(.5),deck.length*2);
 deck.forEach(([x,y,dx,dy],i)=>{const X=x+dx*.53,Y=y+dy*.53;[.2,.11].forEach((h,j)=>{O.position.set(X,h,-Y);O.rotation.y=dx?Math.PI/2:0;O.updateMatrix();rail.setMatrixAt(i*2+j,O.matrix)});[-.5,0].forEach((a,j)=>{O.position.set(X+(dx?0:a),.105,-(Y+(dx?a:0)));O.rotation.y=0;O.updateMatrix();post.setMatrixAt(i*2+j,O.matrix)})});rail.frustumCulled=post.frustumCulled=false;town.add(rail,post)}
// ---- 店。正面の絵の奥に、壁の箱と屋根を置く
const FW=1.02,TH=.07,put=(o,x,y,f,h=0)=>{o.position.set(x,h,-y);o.rotation.y=ROT[f];town.add(o);return o},front=(s,o=0)=>[s.x+DIR[s.f][0]*(.2+o),s.y+DIR[s.f][1]*(.2+o)];
const solid=[],memo=new Map(),once=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k)};
// 軒下の板は、左右と下の面だけ。正面と背面は絵があるので貼らない（絵と重なると、動いたときに点滅する）
const box=new THREE.BoxGeometry(.93,.67,.66),eaves=new THREE.BoxGeometry(.98,.055,.675);eaves.setIndex([...eaves.index.array].filter((_,i)=>i<12||i>17&&i<24));eaves.clearGroups();
// 寄棟の屋根。横にも瓦の面が下り、壁の上端は軒の下に入る。棟の高さは、正面と背面の絵の輪郭からはみ出さないように店の絵ごとに測った
const EAVE=.68,TOP=[.97,.94,.92,.95,.94,.85,.94,.95,.94,.97,.9,.94,.94,.88,.95,.96],hip=h=>{const w=.49,d=.3375,r=.16,H=h-EAVE,f=Math.hypot(d,H),g=Math.hypot(w-r,H),P=[],U=[],u=1.02;
 for(const[a,b]of[[1,0],[-1,0]]){P.push(-w*a,0,d*a, w*a,0,d*a, r*a,H,0, -w*a,0,d*a, r*a,H,0, -r*a,H,0);U.push(0,0, 2*w*u,0, (w+r)*u,f*u, 0,0, (w+r)*u,f*u, (w-r)*u,f*u);P.push(w*a,0,d*a, w*a,0,-d*a, r*a,H,0);U.push(0,0, 2*d*u,0, d*u,g*u)}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return o};
const fitText=(g,s,w,z)=>{do g.font=`700 ${z}px ${FONT}`;while(g.measureText(s).width>w&&--z>12);return z};
const work=e=>e.典籍.replace(/（.*?）/g,'');
const O=new THREE.Object3D(),many=(key,geo,mat,at)=>{const m=new Map();for(const s of shops){const k=key(s);(m.get(k)??m.set(k,[]).get(k)).push(s)}return[...m].map(([k,l])=>{const o=new THREE.InstancedMesh(geo(k),mat(k),l.length);l.forEach((s,i)=>{const[x,y,h,turn]=at(s);O.position.set(x,h,-y);O.rotation.y=ROT[s.f]+(turn||0);O.updateMatrix();o.setMatrixAt(i,O.matrix)});o.userData.list=l;town.add(o);return o})};
const face=(n,i)=>once(n+i,()=>{const e=SP[n][i],H=FW*e.h/e.w,c=cut(n,i);return{m:basic({map:tex(c),alphaTest:.5,side:THREE.DoubleSide}),g:new THREE.PlaneGeometry(FW,H).translate(0,H/2,0),r:sides(c,FW,H,TH)}}),rim=basic({vertexColors:true,side:THREE.DoubleSide}),fk=s=>facOf(s).join(),fo=k=>{const[n,i]=k.split(',');return face(n,+i)};
const fronts=many(fk,k=>fo(k).g,k=>fo(k).m,s=>[...front(s,TH),0]);
solid.push(...many(s=>s.s,()=>box,k=>basic({map:tex(canvas(400,432,g=>g.drawImage(IMG.sides,k%4*400,(k>>2)*432,400,432,0,0,400,432))),color:'#eceee2'}),s=>[...front(s,-.34),.335]));
many(s=>TOP[s.s],hip,()=>once('tile',()=>basic({map:T('w_tile'),side:THREE.DoubleSide,color:'#dfe6df'})),s=>[...front(s,-.34),EAVE]);many(()=>0,()=>eaves,()=>basic({map:T('eaves')}),s=>[...front(s,-.34),EAVE-.0275]);
many(s=>BACK[s.s],b=>{const e=SP.back[b],h=FW*e.h/e.w;return new THREE.PlaneGeometry(FW,h).translate(0,h/2,0)},b=>basic({map:tex(cut('back',b,480)),alphaTest:.5}),s=>[...front(s,-.69),0,Math.PI]);
// ---- 掛け句。店の正面の看板に、横書きの1行で掲げる
function short(e){if(e.s===7)return'コーラン';if(e.s===8)return'ギーター';if(e.s===15)return e.典籍.replace(/[『（].*$/,'').replace('アッシジの','');if(e.s>13){const n=e.典籍.split('『')[0];return n.length>8?n.split('・').pop():n}const q=e.典籍.replace(/（.*?）/g,''),m=q.match(/『(.+?)』/);return(m?m[1]:q).replace(/[・0-9０-９:：].*$/,'').trim()||q}
// 宗派ごとの縁の色（claude-monet-12 から2色ずつ）
const RIM=[['#76834a','#c49853'],['#9e703c','#be9c79'],['#30717c','#c49853'],['#734534','#be9c79'],['#9c4941','#c49853'],['#3d534f','#be9c79'],['#46929e','#be9c79'],['#30717c','#6db7cd'],['#9e703c','#c49853'],['#536c45','#76834a'],['#536c45','#6db7cd'],['#3d534f','#46929e'],['#734534','#9c4941'],['#9c4941','#46929e'],['#3d534f','#6db7cd'],['#9c4941','#76834a']];
const panel=(g,w,h,c,u)=>{[[INK,0],[c[0],u],[c[1],u*3.4],['#bed2b3',u*4.6]].forEach(([q,d])=>{g.fillStyle=q;g.fillRect(d,d,w-2*d,h-2*d)});g.fillStyle=INK;g.textAlign='center';g.textBaseline='middle'};
const edge=c=>once('edge'+c,()=>basic({color:c})),slab=(w,h,d,map,s,back)=>new THREE.Mesh(once('g'+w,()=>{const g=new THREE.BoxGeometry(w,h,d);g.clearGroups();g.addGroup(0,24,0);g.addGroup(24,back?12:6,1);return g}),[edge(RIM[s.s][0]),basic({map})]);
const BH=.14;let boards=[];
// 文字の入った看板と絵の厚みは、近くの店だけに作り、離れたら片づける
function hang(s){const G=s.own=new THREE.Group(),put=(o,x,y,f,h=0)=>{o.position.set(x,h,-y);o.rotation.y=ROT[f];G.add(o);return o};town.add(G);put(new THREE.Mesh(fo(fk(s)).r,rim),...front(s,TH),s.f);
 // 板いっぱいの大きさにする。8字までは同じ大きさ、それより長い句は幅に合わせて小さくする
 // 位置と幅は、店の絵に描かれた看板を測った値（sprites.json の sign）に合わせる。＋44は看板の縁のぶん
 const[fn,fi]=facOf(s),e=SP[fn][fi],[sx,sy,sw,sh]=e.sign,u=FW/e.w,W=(sw+44)*u,z=Math.min(.086,(W-.07)/[...s.k].length),c=canvas(Math.round(W*1200),168,(g,w,h)=>{panel(g,w,h,RIM[s.s],4);g.font=`700 ${z*1200}px ${FONT}`;g.fillText(s.k,w/2,h*.53,w*.93)});
 s.board=slab(W,BH,.03,tex(c),s);put(s.board,...front(s,TH+.02),s.f,(e.h-sy-sh/2)*u);s.board.translateX((sx+sw/2-e.w/2)*u);
 // 経典名の小さな袖看板。通りへ張り出し、両面に書く
 const n=[...short(s.e)],k=canvas(104,336,(g,w,h)=>{panel(g,w,h,RIM[s.s],4);const q=Math.min(62,(h-44)/n.length);g.font=`700 ${q}px ${FONT}`;n.forEach((t,i)=>{const y=h/2+(i-(n.length-1)/2)*q;if('ー・'.includes(t)&&t==='ー'){g.save();g.translate(w/2,y);g.rotate(Math.PI/2);g.fillText(t,0,0);g.restore()}else g.fillText(t,w/2,y)})}),o=slab(.105,.34,.025,tex(k),s,1),t=[DIR[s.f][1],-DIR[s.f][0]],[x,y]=front(s,TH+.065);
 o.position.set(x+t[0]*.47,.79,-(y+t[1]*.47));o.rotation.y=ROT[s.f]+Math.PI/2;G.add(o);s.sleeve=o}
function unhang(s){town.remove(s.own);for(const o of[s.board,s.sleeve]){o.material[1].map.dispose();o.material[1].dispose()}s.own=s.board=s.sleeve=null}
function dress(max=2){const want=[];let gone=false;for(const s of shops){const d=Math.hypot(s.x-me.x,s.y-me.y);if(s.own){if(d>13){unhang(s);gone=true}}else if(d<10)want.push([d,s])}want.sort((a,b)=>a[0]-b[0]).slice(0,max).forEach(w=>hang(w[1]));if(gone||want.length)boards=shops.filter(s=>s.own)}
// ---- 門と小物
const GW=1.9,GE=SP.landmarks[0],GH=GW*GE.h/GE.w,GG=new THREE.PlaneGeometry(GW,GH).translate(0,GH/2,0);let gateRim;
const gate=(name,at,f)=>{const c=cut('landmarks',0),[a,b,w,h]=GE.sign,g=c.getContext('2d'),k=c.width/GE.w;gateRim??=sides(cut('landmarks',0),GW,GH,.12);g.fillStyle=INK;g.textAlign='center';g.textBaseline='middle';fitText(g,name,w*k*.92,h*k*.7);g.fillText(name,(a+w/2)*k,(b+h*.54)*k);const m=basic({map:tex(c),alphaTest:.4});for(const[x,y]of at){const o=new THREE.Group(),A=new THREE.Mesh(GG,m),B=new THREE.Mesh(GG,m),E=new THREE.Mesh(gateRim,rim);A.position.z=.06;B.position.z=-.06;B.rotation.y=Math.PI;E.position.z=.06;o.add(A,B,E);put(o,x,y,f)}};
for(const d of RING)gate(d.name,d.streets.map(x=>[x,d.y+d.dir*.46]),'S');gate('句の街',[[LAY.gate[0]+1.5,0]],'W');
// 道しるべ。経の道の先にある街区を指す。裏から見ると左右が入れ替わる
RING.forEach((d,i)=>{const n=k=>nick(RING[(i+k+14)%14]),e=SP.landmarks[3],H=.82,W=H*e.w/e.h,p=new THREE.PlaneGeometry(W,H).translate(0,H/2,0),mk=(a,b,c)=>{const q=cut('landmarks',3),g=q.getContext('2d'),k=q.width/e.w;g.fillStyle=INK;g.textAlign='center';g.textBaseline='middle';[[a,264,114],[b,216,213],[c,264,316]].forEach(([t,x,y])=>{fitText(g,t,150*k,48*k);g.fillText(t,x*k,y*k)});return new THREE.Mesh(p,basic({map:tex(q),alphaTest:.4}))},o=new THREE.Group(),A=mk(n(-1),n(1),n(-2)),B=mk(n(1),n(-1),n(2));A.position.z=.004;B.position.z=-.004;B.rotation.y=Math.PI;o.add(A,B);
 // 表は、池を向いて立つ人から見える面。街の並びの次の街区は左、前の街区は右にある
 put(o,d.plaza+2.42,FAR(d),d.dir>0?'N':'S')});
const props=[],PH=[1.25,1.1,.95,1,.24,.24,.26,.3,.5,.26,.34,.42,.13,.3,.3,.28],prop=(i,x,y,h=PH[i])=>{const[n,j]=i>19?['ox_cart',i===20?13:11]:i>17?['transport',i-18]:i>15?['landmarks',i-15]:['props',i],m=once('p'+i,()=>new THREE.SpriteMaterial({map:tex(cut(n,j,i>15?600:300)),alphaTest:.4})),e=SP[n][j],o=new THREE.Sprite(m);o.center.set(.5,0);o.scale.set(h*e.w/e.h,h,1);o.position.set(x,(water(Math.round(x),Math.round(y))?WATER:0),-y);o.userData={i,h,t:9,n:0};town.add(o);props.push(o);return o};
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,TREE=[1,2,3],SMALL=[4,6,5,8,10,14,12,9,11,15,7,13,6,5];let sm=0;const small=(x,y)=>prop(SMALL[sm++%SMALL.length],x,y),busy=(x,y)=>path.has(key(x,y))||shopAt.has(key(x,y));
// 木は、道と店のまわりの空き地に
for(const[x,y]of ground)if(!busy(x,y)){let d=3;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(busy(x+a,y+b))d=Math.min(d,Math.max(Math.abs(a),Math.abs(b)));if(d<3&&rnd()<(d<2?.62:.42))prop(TREE[rnd()*3|0],x+(rnd()-.5)*.3,y+(rnd()-.5)*.3,d<2?.75+rnd()*.3:1.05+rnd()*.5)}
// 言葉のない余白、突き当たりの小道、小広場、岸辺に置物
for(const[x,y,k]of PATHS){const sides=Object.values(DIR).filter(([a,b])=>free(x+a,y+b));
 if(k==='pocket')for(const[a,b]of sides)isBridge(x,y)?prop(5,x+a*.6,y+b*.6,.2).position.setY(0):inPond(x+a,y+b)?y&&prop(0,x+a*.95,y+b*.95):small(x+a*.66,y+b*.66);
 if(k==='lane')for(const[a,b]of sides)if(b&&rnd()<.6)small(x+a*.7,y+b*.7);
 if(k==='prom')for(const[a,b]of sides)if(inPond(x+a,y+b)&&(x*3+y)%5===0)prop((x+y)%2?0:6,x+a*.72,y+b*.72)}
for(const d of RING){const y=FAR(d);prop(4,d.plaza-.36,y+d.dir);prop(6,d.plaza+2.4,y+d.dir*.95);if(d.role==='階段')prop(16,d.plaza,y-d.dir*.2,.98);else if(d.role==='気球')prop(18,d.plaza,y-d.dir*.2,1.55);else prop(19,d.plaza,y-d.dir*.15,.46)}
// 牛車の乗り場は、山門のわき
for(const[i,x,y,h]of[[20,2.3,1,.72],[21,2.62,.72,.3]]){const X=LAY.gate[0]+x;for(const p of[...props])if(p.userData.i<7&&Math.hypot(p.position.x-X,p.position.z+y)<(p.userData.i<4?1.5:.7)){town.remove(p);props.splice(props.indexOf(p),1)}prop(i,X,y,h)}
prop(17,IX+2.5,IY+1.5,1.5);for(const[a,b,i]of[[-.35,-.35,1],[5.35,3.35,3],[5.35,-.35,6],[-.35,3.35,2],[.6,3.4,4],[4.4,-.4,5]])prop(i,IX+a,IY+b,i<4?.9:PH[i]);for(const y of[-.62,.62]){prop(5,LAY.gate[0]+.4,y);if(y<0)prop(6,LAY.gate[0]+2.4,y*1.05)}
// ---- 犬
const flip=c=>canvas(c.width,c.height,(g,w)=>{g.translate(w,0);g.scale(-1,1);g.drawImage(c,0,0)}),DF=Array.from({length:32},(_,i)=>{const c=canvas(250,250,g=>g.drawImage(IMG.dog,i%8*256,(i>>3)*256,256,256,0,0,250,250));return[c,flip(c)].map(q=>new THREE.SpriteMaterial({map:tex(q),alphaTest:.4}))});
const at=load('ku.pos',null),fit=at&&path.has(key(Math.round(at[0]),Math.round(at[1]))),me={x:fit?at[0]:LAY.gate[0]+.6,y:fit?at[1]:0,yaw:fit?at[2]:-Math.PI/2,pitch:0,free:-1e9},dog=new THREE.Sprite(DF[12][0]),dp=createDog(me.x,me.y);dog.center.set(.5,.1);town.add(dog);placeDog(dp,me);let dv=null;
// ---- 操作
const keys=new Set(),stick={x:0,y:0,id:null},eye={x:0,y:0,id:null},KEY={ShiftLeft:'shift',ShiftRight:'shift',ArrowUp:'f',KeyW:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'},sheet=()=>[...document.querySelectorAll('.sheet')].find(s=>!s.hidden);
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const s=sheet();if(e.code==='Escape'&&s){s.hidden=true;view.focus();return}if(pil.on()&&!s&&!inside){if(e.code==='Escape'){pil.end('牛車を降りました。ここからは歩いて巡れます。');return}if(e.code==='Enter'&&document.activeElement===view){pil.act();return}}if(low()&&!s){if(e.code==='Escape'){deck.back();return}if(e.code==='Enter'&&document.activeElement===view){deck.act();return}}else if(air.on()&&!s){if(e.code==='Escape'){air.back();return}if(e.code==='Enter'&&document.activeElement===view){air.act();return}}else if(inside&&!s){if(e.code==='Escape'){room.back();return}if(e.code==='Enter'&&document.activeElement===view){room.act();return}}else if(e.code==='Enter'&&!s&&shown&&document.activeElement===view){use(shown);return}const k=KEY[e.code];if(e.code==='KeyF'&&!s&&!e.repeat)askDog();if(k&&!s){e.preventDefault();keys.add(k)}});
addEventListener('keyup',e=>keys.delete(KEY[e.code]));addEventListener('blur',()=>{keys.clear();stick.off();eye.off()});
// スマホでは、音とおまかせのボタンも上の帯に収める
let spotKey='';const touch=()=>{document.body.classList.add('touch');spotKey='';$('place').lastElementChild.prepend($('bmute'),$('bauto'),$('bride'))};if(matchMedia('(pointer:coarse)').matches)touch();addEventListener('touchstart',touch,{once:true,passive:true});
// 左手で歩く（左右は平行移動）、右手で見る（左右は向き、上下は見上げ・見下ろし）
for(const[id,v]of[['move',stick],['eye',eye]]){const s=$(id),n=s.firstElementChild,mv=e=>{const r=s.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/46,dy=(e.clientY-r.top-r.height/2)/46,l=Math.max(1,Math.hypot(dx,dy));v.x=dx/l;v.y=-dy/l;n.style.transform=`translate(${v.x*40}px,${-v.y*40}px)`};
 v.off=()=>{v.id=null;v.x=v.y=0;n.style.transform=''};s.onpointerdown=e=>{if(v.id!==null)return;v.id=e.pointerId;s.setPointerCapture(e.pointerId);mv(e)};s.onpointermove=e=>{if(e.pointerId===v.id)mv(e)};s.onpointerup=s.onpointercancel=e=>{if(e.pointerId===v.id)v.off()}}
let drag=null;cv.onpointerdown=e=>{view.focus();drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!drag){if(e.pointerType==='mouse'&&!inside&&!air.on()&&!low())cv.style.cursor=pickAt(e.clientX,e.clientY)?'pointer':'';return}if(drag.id!==e.pointerId)return;drag.m+=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);if(drag.m<8){drag.x=e.clientX;drag.y=e.clientY;return}const h=cv.clientHeight;if(low()){deck.drag((e.clientX-drag.x)/h,(e.clientY-drag.y)/h);drag.x=e.clientX;drag.y=e.clientY;return}if(air.on()){air.look((e.clientX-drag.x)/h,(e.clientY-drag.y)/h);drag.x=e.clientX;drag.y=e.clientY;return}if(inside){room.drag((e.clientX-drag.x)/h,(e.clientY-drag.y)/h);drag.x=e.clientX;drag.y=e.clientY;return}me.yaw+=(e.clientX-drag.x)/h*2.4;me.pitch=clamp(me.pitch+(e.clientY-drag.y)/h*1.6,-.5,.6);drag.x=e.clientX;drag.y=e.clientY;me.free=performance.now();pil.look()};cv.onpointercancel=()=>drag=null;cv.onpointerup=e=>{const d=drag;drag=null;if(!d||d.m>=8)return;if(air.on()){const b=cv.getBoundingClientRect();air.tap(e.clientX-b.left,e.clientY-b.top);return}if(inside||low()){const b=cv.getBoundingClientRect();(inside?room:deck).tap((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2,cam);return}const o=pickAt(e.clientX,e.clientY);o===dog?askDog():o?poke(o):tapShop(e)||hush()};
// コントローラ: 左スティックで歩く、右スティックで見る、L1・R1 で平行移動。十字キーは矢印キーと同じ
const dead=(v=0,d=.18)=>Math.abs(v)<d?0:(v-Math.sign(v)*d)/(1-d);
let padA=false,padB=false,padX=false,padY=false;function pad(){let g;try{g=[...navigator.getGamepads()].find(p=>p?.connected)}catch{}if(!g)return{f:0,s:0,t:0,p:0};const b=n=>g.buttons[n]?.pressed?1:0,a=g.axes;if(b(0)&&!padA)low()?deck.act():air.on()?air.act():inside?room.act():pil.on()?pil.next():askDog();padA=!!b(0);if(b(1)&&!padB)low()?deck.back():air.on()?air.back():inside?room.back():pil.on()?pil.act():shown&&use(shown);padB=!!b(1);if(b(2)&&!padX&&air.on())air.next(0);padX=!!b(2);if(b(3)&&!padY&&air.on())air.next(1);padY=!!b(3);return{f:-dead(a[1])+b(12)-b(13),s:dead(a[0])+b(5)-b(4),t:dead(a[2])+b(15)-b(14),p:-dead(a[3])}}
// f=前後 s=平行移動 t=向き p=見上げ
const input=()=>{const k=n=>keys.has(n)?1:0,q=pad(),lr=k('r')-k('l'),sh=k('shift');let f=clamp(k('f')-k('b')+dead(stick.y,.12)+q.f,-1,1),s=clamp((sh?lr:0)+dead(stick.x,.25)+q.s,-1,1);const l=Math.max(1,Math.hypot(f,s));return{f:f/l,s:s/l,t:clamp((sh?0:lr)+dead(eye.x,.15)+q.t,-1,1),p:clamp(dead(eye.y,.2)+q.p,-1,1)}};
// ---- 歩く
const M=.17,open=(x,y)=>path.has(key(Math.round(x),Math.round(y))),ok=(x,y)=>open(x-M,y-M)&&open(x+M,y-M)&&open(x-M,y+M)&&open(x+M,y+M);let speed=0,auto=null,bob=0;
// 街を1周する道順。どの街区でも、通りを上って突き当たりを通り、隣の通りを下る
const STEP=Object.values(DIR),route=(a,b,okay)=>{const from=new Map([[key(...a),null]]),q=[a];for(const c of q){if(b(c)){const o=[];for(let p=c;p;p=from.get(key(...p)))o.unshift(p);return o}for(const[x,y]of STEP){const n=[c[0]+x,c[1]+y],k=key(...n);if(!from.has(k)&&path.has(k)&&okay(path.get(k),n)){from.set(k,c);q.push(n)}}}return null};
const TOUR=[];{const stops=RING.flatMap(d=>{const t=d.y+d.dir*d.end,[a,b,c]=d.dir>0?d.streets:[...d.streets].reverse();return[[a,d.y],[a,t],[b,t],[b,d.y],...c?[[c,d.y],[c,t],[c,d.y]]:[]]});stops.forEach((a,i)=>{const b=stops[(i+1)%stops.length];TOUR.push(...route(a,c=>c[0]===b[0]&&c[1]===b[1],(k,n)=>k!=='alley'&&!inPond(...n)).slice(0,-1))})}
const tourAt=new Map();TOUR.forEach((c,i)=>{const k=key(...c);(tourAt.get(k)??tourAt.set(k,[]).get(k)).push(i)});
// 近くの道順へ入り、向いているほうへ進む
function startAuto(){const pre=route([Math.round(me.x),Math.round(me.y)],c=>tourAt.has(key(...c)),()=>true),c=pre[pre.length-1],N=TOUR.length;let best=[-9];for(const n of tourAt.get(key(...c)))for(const d of[1,-1]){const q=TOUR[(n+d+N)%N],v=-Math.sin(me.yaw)*(q[0]-c[0])+Math.cos(me.yaw)*(q[1]-c[1])+(d>0?.1:0);if(v>best[0])best=[v,(n+d+N)%N,d]}
 if(pre.length>1)pre.shift();else if(best[0]>.5)pre.length=0;auto={pre,n:best[1],d:best[2]};$('bauto').setAttribute('aria-pressed',true);$('bauto').textContent='止まる'}
function stopAuto(){if(!auto)return;auto=null;$('bauto').setAttribute('aria-pressed',false);$('bauto').replaceChildren('おまかせ',el('span',{textContent:'で歩く'}))}
$('bauto').onclick=()=>{auto?stopAuto():startAuto();view.focus()};
function walk(dt){const i=input(),now=performance.now();if(pil.on()){speed=pil.step(dt,i,!!drag&&drag.m>=8);return}if(auto&&(Math.abs(i.f)>.05||Math.abs(i.s)>.05))stopAuto();
 if(i.t||i.p){me.yaw-=i.t*dt*1.9*(.45+.55*Math.abs(i.t));me.pitch=clamp(me.pitch+i.p*dt*1.1,-.5,.6);if(auto||i.p)me.free=now}
 if(auto){const p=auto.pre[0]||TOUR[auto.n],dx=p[0]-me.x,dy=p[1]-me.y,d=Math.hypot(dx,dy),a=d>.02?angle(Math.atan2(-dx,dy)-me.yaw):0;
  // 角では止まらず、曲がり始めてから速さを戻す
  if(performance.now()-me.free>1200){me.yaw+=clamp(a*Math.min(1,dt*3.2),-1.2*dt,1.2*dt);me.pitch*=1-Math.min(1,dt*2)}
  const v=set.speed*(Math.abs(a)>.5&&performance.now()-me.free>1200?.25:1),m=Math.min(d,v*dt);if(d>1e-6){me.x+=dx/d*m;me.y+=dy/d*m}speed=v;if(d-m<.02){if(auto.pre.length)auto.pre.shift();else auto.n=(auto.n+auto.d+TOUR.length)%TOUR.length}return}
 const s=Math.sin(me.yaw),c=Math.cos(me.yaw),dx=(-s*i.f+c*i.s)*set.speed*dt,dy=(c*i.f+s*i.s)*set.speed*dt;let m=0;if(dx&&ok(me.x+dx,me.y)){me.x+=dx;m+=dx*dx}if(dy&&ok(me.x,me.y+dy)){me.y+=dy;m+=dy*dy}speed=dt?Math.sqrt(m)/dt:0;
 // 店に向かって進みつづけると、中へ入る
 push=i.f>.3&&speed<.12&&ahead()?push+dt:0;if(push>.3){push=0;enter(ahead());return}
 // 手を離さず歩いている間は、道の向きと中央へゆるく寄せる
 if(Math.abs(i.f)>.05&&Math.abs(i.s)<.05&&Math.abs(i.t)<.12&&!drag&&now-me.free>1200){const ax=Math.round(me.yaw/(Math.PI/2))*Math.PI/2,a=ax-me.yaw;if(Math.abs(a)<.4){me.yaw+=a*Math.min(1,dt*2.6);const cx=Math.round(me.x),cy=Math.round(me.y),ns=Math.abs(Math.cos(ax))>.5,wide=ns?open(cx+1,cy)||open(cx-1,cy):open(cx,cy+1)||open(cx,cy-1);if(!wide){const e=(ns?cx-me.x:cy-me.y)*Math.min(1,dt*1.6);if(ns){if(ok(me.x+e,me.y))me.x+=e}else if(ok(me.x,me.y+e))me.y+=e}}me.pitch*=1-Math.min(1,dt*2)}}
// ---- 目に入った札と、足を止めたときの全文
// いま見ている句。URL の末尾に「#句の番号/カテゴリの番号」で残し、「一覧へ」で本編の同じ句を開く
const askedFor=()=>{const m=location.hash.match(/^#(\d+-\d+)(?:\/(\d+))?$/),s=m&&shops.find(s=>s.id===m[1]);return s?{s,cat:s.e.cats.includes(+m[2])?+m[2]:s.z}:null};
let cur=null,came=askedFor();function mark(id){if(id===cur)return;cur=id;const h=`#${id}/${came?.s.id===id?came.cat:shops.find(s=>s.id===id).z}`,a=$('place').querySelector('a');a.href='../../index.html'+h;a.title='この句を一覧で見る';if(location.hash!==h)try{history.replaceState(null,'',h)}catch{}}
const hist=load('ku.hist',[]).filter(h=>ENT[h.id]&&KAKE[h.id]).map(h=>({...h,old:true})),seen=new Map();let still=0,shown=null,py=0,pp=0;
function remember(id,stop){if(stop)mark(id);const i=hist.findIndex(h=>h.id===id),o=i<0?{id}:hist.splice(i,1)[0];hist.push({id,stop:!!(stop||!o.old&&o.stop)});if(hist.length>60)hist.shift();store('ku.hist',hist.map(({id,stop})=>({id,stop})))}
const rel=(s,x=s.bx,y=s.by)=>{const dx=x-me.x,dy=y-me.y;return{d:Math.hypot(dx,dy),a:Math.abs(angle(Math.atan2(-dx,dy)-me.yaw)),o:(me.x-s.x)*DIR[s.f][0]+(me.y-s.y)*DIR[s.f][1]}};
function notice(dt){const half=Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect);for(const s of boards){const r=rel(s);if(r.d<2.2&&r.a<half*.92&&r.o>.4){const t=(seen.get(s.id)||0)+dt;seen.set(s.id,t);if(t>=.7&&t-dt<.7)remember(s.id)}else if(r.d>4)seen.delete(s.id)}}
const CART={name:'牛車で巡礼に出る',open:()=>pil.menu()},RIDE={name:'気球に乗る',open:()=>board()},PIER={name:'時代の舟に乗る',open:()=>sail(here())},DOWN=ZONES.map((z,i)=>({name:'地下街へ降りる',open:()=>dive({arm:i})})),use=s=>s.open?s.open():enter(s);
function caption(s){if(s===shown)return;shown=s;const c=$('cap');c.hidden=!s;if(s){if(!s.open)remember(s.id,true);c.replaceChildren(el('button',{textContent:s.name??'店の中へ入る',onclick:()=>use(s)}))}}
// 店の前の「店の中へ入る」。長めに立ち止まったときだけ出し、歩くか見回すかしはじめたらすぐ消す
function pause(dt){const i=input(),go=Math.abs(i.f)+Math.abs(i.s)+Math.abs(i.t)+Math.abs(i.p)>.08||Math.abs(me.yaw-py)+Math.abs(me.pitch-pp)>.004;py=me.yaw;pp=me.pitch;
 if(speed>.05||go||auto||talk||pil.on()){still=0;caption(null);return}still+=dt;if(still<1.4)return;let b=null,bd=1e9;for(const s of boards){{const r=rel(s);if(r.d<2.2&&r.a<.6&&r.o>.4&&r.d<bd){b=s;bd=r.d}}const fx=-Math.sin(me.yaw)*DIR[s.f][0]+Math.cos(me.yaw)*DIR[s.f][1],q=rel(s,...front(s));if(fx<-.75&&q.d<1.3&&q.a<.55&&q.d-1<bd){b=s;bd=q.d-1}}if(!b){const p=props.find(p=>(p.userData.i>17||p.userData.i===16)&&Math.hypot(p.position.x-me.x,p.position.z+me.y)<1.9&&Math.abs(angle(Math.atan2(me.x-p.position.x,-p.position.z-me.y)-me.yaw))<.8);if(p)b=p.userData.i>19?CART:p.userData.i===19?PIER:p.userData.i===18?RIDE:DOWN[armOf(p)]}caption(b)}
// ---- 犬と置物。押すと反応して、吹き出しで話す
let talk=null,back=0,asked=-1e9,joy=9;const ray=new THREE.Raycaster(),box2=$('talk'),v3=new THREE.Vector3();
const spot=(o,up)=>{v3.copy(o.position);v3.y+=o.scale.y*up;v3.project(cam);return[(v3.x+1)/2*cv.clientWidth,(1-v3.y)/2*cv.clientHeight,v3.z]};
const hidden=o=>{const p=o.position.clone();p.y+=o.scale.y*.5;const d=p.sub(cam.position),l=d.length();ray.set(cam.position,d.normalize());ray.far=l-.05;const h=ray.intersectObjects(solid).length>0;ray.far=Infinity;return h};
function pickAt(cx,cy){const b=cv.getBoundingClientRect(),x=cx-b.left,y=cy-b.top,l=[dog,...props].filter(o=>o.visible&&o.position.distanceTo(cam.position)<(o===dog?9:6));ray.setFromCamera(new THREE.Vector2(x/b.width*2-1,1-y/b.height*2),cam);
 for(const h of ray.intersectObjects(l)){const c=h.object.material.map.image,g=c.getContext('2d',{willReadFrequently:true});if(g.getImageData(Math.min(c.width-1,h.uv.x*c.width|0),Math.min(c.height-1,(1-h.uv.y)*c.height|0),1,1).data[3]>60&&!hidden(h.object))return h.object}
 // 小さく見えている物は、少し外れても拾う
 let q=null,qd=24;for(const o of l){const[a,c,z]=spot(o,.45),d=Math.hypot(a-x,c-y);if(z<1&&d<qd&&!hidden(o)){q=o;qd=d}}return q}
function speak(o,say,e,ms=9000){talk={o,left:ms/1000};caption(null);$('toast').hidden=true;box2.replaceChildren(el('b',{textContent:say}),...e?[el('p',{textContent:e.訳文}),el('small',{textContent:`${e.典籍}　${e.章句}　AIによる意訳`})]:[]);box2.hidden=false;placeTalk()}
function hush(){talk=null;box2.hidden=true}
// 吹き出しは相手の頭の上。画面からはみ出すときは内側へ寄せる
function placeTalk(){const W=cv.clientWidth,H=cv.clientHeight,[x,y,z]=spot(talk.o,1.04),w=box2.offsetWidth,h=box2.offsetHeight,off=z>1||x<-40||x>W+40,X=off?W/2:x,left=clamp(X-w/2,12,W-w-12),top=clamp((off?H*.6:y)-h-14,64,H-h-12);box2.style.left=left+'px';box2.style.top=top+'px';box2.style.setProperty('--x',clamp(X-left,22,w-22)+'px');box2.classList.toggle('tail',!off&&top+h<y)}
// 一度目はハートだけ。続けて二度触ると、いちばん新しい句から話す。話しているあいだに触ると、一つずつさかのぼる
function askDog(){if(inside||air.on()||low())return;const now=performance.now();const gap=now-asked,on=talk?.o===dog;if(gap<(on?350:90))return;asked=now;joy=0;if(!on&&gap>1200){hush();burst(dog,'#9c4941',1);return}back=on?back+1:0;const q=recall(hist,back,ENT,id=>KAKE[id].掛け句);speak(dog,q.say,q.e,12000);if(q.end)back=-1;burst(dog,'#9c4941',1)}
function poke(o){if(o.userData.i>19){pil.menu();return}if(o.userData.i===19){sail(here());return}if(o.userData.i===18){board();return}if(o.userData.i===16){dive({arm:armOf(o)});return}const u=o.userData,[say,ids,c]=PROP[u.i];u.t=0;speak(o,say,ENT[ids[u.n++%ids.length]]);burst(o,c)}
const dotTex=tex(canvas(8,8,g=>{g.fillStyle='#fff';g.fillRect(0,0,8,8)})),heartTex=tex(canvas(28,24,g=>{g.fillStyle='#fff';['.##.##.','#######','#######','.#####.','..###..','...#...'].forEach((l,y)=>[...l].forEach((q,x)=>q==='#'&&g.fillRect(x*4,y*4,4,4)))}));
const bits=Array.from({length:7},()=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,alphaTest:.3}));o.visible=false;town.add(o);return o});let bt=9;
function burst(o,c,heart){bt=0;bits.forEach((b,i)=>{b.material.map=heart?heartTex:dotTex;b.material.color.set(c);b.userData={o,x:(i/6-.5)*o.scale.x*.9,y:o.scale.y*(heart?.95:.75+i%3*.1),s:heart?.055:.022,up:heart?1:-1,d:i*.05};b.visible=!heart||i<3})}
function react(dt){joy+=dt;bt+=dt;for(const b of bits)if(b.visible){const u=b.userData,k=(bt-u.d)/1.1;if(k>1){b.visible=false;continue}const q=Math.max(0,k);b.position.set(u.o.position.x+Math.cos(me.yaw)*u.x*(u.up>0?1.6:1),Math.max(.01,u.o.position.y+u.y+u.up*q*.22),u.o.position.z-Math.sin(me.yaw)*u.x);b.scale.set(u.s*(u.up>0?1.15:1),u.s,1)}
 for(const p of props){const u=p.userData;if(u.t<.6){u.t+=dt;p.scale.y=u.h*(calm||u.t>=.6?1:1+Math.sin(u.t/.6*Math.PI*4)*.09*(1-u.t/.6))}}
 // 置物の吹き出しは、いちばん近づいた所から0.9マス離れたら消す。犬はついてくるので、時間だけで消す
 if(talk){talk.left-=dt;let far=false;if(talk.o!==dog){const d=Math.hypot(talk.o.position.x-me.x,talk.o.position.z+me.y);talk.near=Math.min(talk.near??d,d);far=d>talk.near+.9}if(far||talk.left<=0)hush();else placeTalk()}}
// ---- 店の出入り
const WIKI=await json('../wiki.json'),CTX=await json('../context.json'),bookOf=e=>WIKI.books[e.典籍.replace(/（.*?）/g,'').replace(/[0-9０-９].*$/,'')],OUT={N:0,E:-Math.PI/2,S:Math.PI,W:Math.PI/2};let room=null,under=null,river=null,deck=null,from=null,inside=false,push=0,busyDoor=false;
function ahead(){for(const s of boards){const fx=-Math.sin(me.yaw)*DIR[s.f][0]+Math.cos(me.yaw)*DIR[s.f][1];if(fx>-.8)continue;const dx=me.x-s.x,dy=me.y-s.y,o=dx*DIR[s.f][0]+dy*DIR[s.f][1],l=Math.abs(dx*DIR[s.f][1]-dy*DIR[s.f][0]);if(o>.4&&o<.85&&l<.5)return s}return null}
function tapShop(e){const b=cv.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),cam);const h=ray.intersectObjects(fronts)[0];if(!h||h.distance>2.6)return false;enter(h.object.userData.list[h.instanceId]);return true}
const fade=f=>{busyDoor=true;$('fade').classList.add('on');setTimeout(async()=>{try{await f()}finally{$('fade').classList.remove('on');busyDoor=false}},calm?0:220)};
async function enter(s){if(!s||inside||busyDoor||air.on()||low())return;stopAuto();hush();remember(s.id,true);fade(async()=>{
 if(!room){await Promise.all(['w_brick','w_timber','w_white','w_board','room_props','verse_1','verse_2','r_wood','r_mat','r_brick','r_blue'].map(async n=>{const i=new Image();i.src=`../assets/ready/${n}.webp`;await i.decode();IMG[n]=i}));
  room=createRoom({el,canvas,tex,sprites:SP,image:n=>IMG[n],font:FONT,ink:INK,rim:RIM,dog:{sit:DF[12][0],jump:DF[14][0]},entries:shops,word:id=>KAKE[id].掛け句,school:i=>SCH[i],down:s=>dive({shop:s}),tour:s=>pil.has(s)&&{name:pil.has(s).name,go:()=>exit(null,()=>pil.from(s))},wiki:(s,t)=>WIKI.themes[s+':'+t]??WIKI.themes[t],book:bookOf,context:id=>CTX[id],go:s=>exit(s),leave:()=>exit(),view})}
 step1(s)})}
function step1(s){mark(s.id);caption(null);keys.clear();stick.off();eye.off();$('toast').hidden=true;inside=true;room.open(s);document.body.classList.add('inside');cam.clearViewOffset();$('place').firstElementChild.textContent=s.e.典籍}
// 出ると、店の中で向いていた方角のまま通りに立つ。掛け軸のほうが、店の看板のほうになる。to を渡すと、その店の前へ移る
// 店の前に立つ。向かいの店の壁まで下がって、店を引きで見せる。look は店の正面から見た向き（0=店、π=店を背にする）
// 立つ所は道の中に置き、目の位置だけを壁ぎわまで引く（pull）。歩くか見回すかすると、目は立つ所へ戻る
let pull=null;
const reach=s=>{const[a,b]=DIR[s.f];let k=1;while(k<1.6&&ok(s.x+a*(k+.03),s.y+b*(k+.03)))k+=.03;return k};
function stand(s,look=0){mark(s.id);const[a,b]=DIR[s.f],c=Math.cos(look),out=c<-.6;let k=out?.67:1;if(c>.6)k=reach(s);me.x=s.x+a*k;me.y=s.y+b*k;me.yaw=OUT[s.f]+Math.PI+look;me.pitch=0;if(Math.abs(c)<=.6){pull=null;return}
 const o=shops.find(q=>q.x===s.x+a*2&&q.y===s.y+b*2),far=out||!o||DIR[o.f][0]===-a&&DIR[o.f][1]===-b,m=(out?-1:1)*Math.max(0,Math.min(far?.3:.1,out?1:1.63-k));pull={x:a*m,y:b*m,yaw:me.yaw,v:1}}
const facing=()=>shops.find(s=>{const[a,b]=DIR[s.f];return s.x+a===Math.round(me.x)&&s.y+b===Math.round(me.y)&&-Math.sin(me.yaw)*a+Math.cos(me.yaw)*b<-.75});
function exit(to,then){if(!inside||busyDoor)return;const look=to?0:room.me.yaw;fade(()=>{const s=to||room.shop;room.close();inside=false;document.body.classList.remove('inside');keys.clear();stand(s,look);speed=still=push=0;spotKey='';placeDog(dp,me);dress(999);where(0);if(pil.on())pil.back(s);then?.()})}
// ---- 気球。乗り場のほか、「歩き方」から今いる場所へも呼べる
const air=createSky({shops,ring:RING,dir:DIR,town,cam,view,me,el,tex,canvas,cut,icons:IMG.icons,font:FONT,ink:INK,calm,word:id=>KAKE[id].掛け句,work,dog,dogMat:DF[12][0],onLand:arrive,onHome:q=>arrive(null,q)});
// 店の中からは、いったん外へ出て、店の前で乗る
function board(){if(air.on()||busyDoor)return;pil.end();$('set').hidden=true;if(low()){rise(null,true);return}if(inside)exit(null,lift);else lift()}
// 降りたあと、視点は屋根を越えて道の上まで来てから、目の高さへ下りる
let settle=null;const settled=()=>{if(!settle)return;settle=null;cam.clearViewOffset();sky.material.opacity=1};
function descend(dt){const s=settle,E=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};s.v+=dt/2.4;const a=E(s.v/.62),b=E((s.v-.38)/.62),e=E(s.v),p=cam.position;p.set(s.p.x+(p.x-s.p.x)*a,s.p.y+(p.y-s.p.y)*b,s.p.z+(p.z-s.p.z)*a);cam.quaternion.slerpQuaternions(s.q,cam.quaternion.clone(),e);cam.setViewOffset(view.clientWidth,view.clientHeight,0,-16*(1-e),view.clientWidth,view.clientHeight);sky.material.opacity=clamp(1.3-p.y/5,0,1);if(s.v>=1)settled()}
function lift(){settled();stopAuto();hush();caption(null);$('toast').hidden=true;keys.clear();stick.off();eye.off();document.body.classList.add('flying');dog.center.set(.5,.1);air.board();view.focus()}
function arrive(s,q){if(!calm){settle={v:0,p:cam.position.clone(),q:cam.quaternion.clone()};joy=0}document.body.classList.remove('flying');cv.style.cursor='';me.pitch=0;if(!s){me.x=q.x;me.y=q.y;me.yaw=q.yaw;pull=null;s=facing()}if(s)stand(s);speed=still=push=0;spotKey='';placeDog(dp,me);dress(999);where(0);view.focus()}
$('ride').onclick=board;
// ---- 地下街。店の本棚か、小広場の階段から降りる。階段は、地下の4つの奥とつながっている
const low=()=>!!deck?.on(),armOf=p=>{const d=RING.reduce((b,d)=>Math.hypot(d.plaza-p.position.x,FAR(d)+p.position.z)<Math.hypot(b.plaza-p.position.x,FAR(b)+p.position.z)?d:b);return ZONES.findIndex(z=>z.cat===d.id)};
function dive(o){if(busyDoor||air.on()||low())return;settled();pil.end();stopAuto();hush();caption(null);$('set').hidden=true;fade(async()=>{
 if(!under){await Promise.all([...LOW,'w_stone'].filter(n=>!IMG[n]).map(async n=>{const i=new Image();i.src=`../assets/ready/${n}.webp`;await i.decode();IMG[n]=i}));
  under=createUnder({el,canvas,tex,sprites:SP,image:n=>IMG[n],font:FONT,ink:INK,rim:RIM,calm,view,cam,schools:SCH,cats:LAY.cats,shops,word:id=>KAKE[id].掛け句,dogArt:DF,caption,place:n=>{const b=$('place').firstElementChild;if(b.textContent!==n)b.textContent=n},go:s=>rise(s),up:k=>k===null?rise():rise({arm:k})})}
 go_(o,under,['under'],'地上へ戻る')})}
// 地下街と舟に共通の、街を離れる手順。deck はいま居るほう
function go_(o,to,cls,name){from=o;deck=to;if(inside){room.close();inside=false;document.body.classList.remove('inside')}keys.clear();stick.off();eye.off();$('toast').hidden=true;document.body.classList.add(...cls);$('bup').hidden=false;$('bup').textContent=o.shop?'店の中へ戻る':name;deck.enter(o);view.focus()}
// ---- 時代の舟。5つの小広場の船着き場と、「歩き方」から乗る
function sail(o){if(busyDoor||air.on()||low())return;settled();pil.end();stopAuto();hush();caption(null);$('set').hidden=true;fade(async()=>{
 if(!river){await Promise.all(SEA.map(async n=>{const i=new Image();i.src=`../assets/ready/${n}.webp`;await i.decode();IMG[n]=i}));
  river=createRiver({el,canvas,tex,sprites:SP,image:n=>IMG[n],font:FONT,ink:INK,rim:RIM,calm,view,cam,eras:LAY.eras,shops,word:id=>KAKE[id].掛け句,short,dogArt:DF,caption,place:n=>$('place').firstElementChild.textContent=n,go:s=>rise(s),up:()=>rise(),seen:s=>mark(s.id)})}
 go_(o,river,['under','sailing'],'舟を降りる')})}
const here=()=>inside?{shop:room.shop}:{at:[me.x,me.y,me.yaw]};$('sailb').onclick=()=>sail(here());
// 地上へ。行き先がなければ、降りてきた所へ戻る。店から来たときは、その店の本棚の前
function rise(to,fly){if(!low()||busyDoor)return;fade(()=>{deck.leave();document.body.classList.remove('under','sailing');$('bup').hidden=true;keys.clear();stick.off();eye.off();const o=to??from;spotKey='';speed=still=push=0;
 if(o.shop&&!fly){step1(o.shop);room.shelf();return}
 if(o.arm!==undefined){const d=RING.find(d=>d.id===ZONES[o.arm].cat);me.x=d.plaza;me.y=FAR(d)+d.dir*.9;me.yaw=d.dir>0?0:Math.PI;me.pitch=0;pull=null}else if(o.x!==undefined&&o.e)stand(o);else if(o.shop)stand(o.shop);else if(o.at){[me.x,me.y,me.yaw]=o.at;me.pitch=0;pull=null}
 placeDog(dp,me);dress(999);where(0);view.focus();if(fly)setTimeout(lift,0)})}
$('dive').onclick=()=>dive(here());$('bup').onclick=()=>rise();
// ---- 牛車の巡礼。山門のわき、店の本棚、「歩き方」から始める
const pil=createPilgrim({el,tex,cut,town,me,view,cam,shops,schools:SCH,calm,ink:INK,dog,dogMat:DF[24][0],pace:()=>set.speed,remember,enter,toast:(...a)=>toast(...a),word:id=>KAKE[id].掛け句,where:s=>nick(RING.find(d=>d.id===s.z)),route:(a,b)=>route(a,c=>c[0]===b[0]&&c[1]===b[1],()=>true),
 face:(s,yaw)=>yaw?OUT[s.f]+Math.PI:[s.x+DIR[s.f][0],s.y+DIR[s.f][1]],spotOf:s=>{const k=reach(s);return[s.x+DIR[s.f][0]*k,s.y+DIR[s.f][1]*k]},
 onStart(){settled();stopAuto();hush();caption(null);pull=null;keys.clear();stick.off();eye.off();spotKey='';$('set').hidden=true},onEnd(){spotKey='';keys.clear();speed=still=0;dog.center.set(.5,.1);placeDog(dp,me)}});
// 「乗り物」から、いまいる所へ牛車・気球・舟を呼ぶ
const rides=on=>{$('rides').hidden=!on;$('bride').setAttribute('aria-expanded',on)};
$('bride').onclick=()=>{const on=$('rides').hidden;if(on)stopAuto();rides(on);if(on)$('rides').querySelector('button').focus()};
addEventListener('pointerdown',e=>{if(!e.target.closest?.('#rides,#bride'))rides(false)},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('rides').hidden){e.stopPropagation();rides(false);$('bride').focus()}},true);
$('rides').onclick=e=>{const k=e.target.closest('button')?.dataset.ride;if(!k)return;rides(false);view.focus();({cart:()=>pil.menu(),sky:board,boat:()=>sail(here())})[k]()};
$('tourb').onclick=()=>{$('set').hidden=true;if(low())return;if(inside)exit(null,()=>pil.menu());else pil.menu()};
// ---- いる場所の名前
const NAME=(x,y)=>{const k=land.get(key(x,y));if(k==='gate')return'山門';if(k==='island')return'中央の島';if(isBridge(x,y))return'池の橋';if((x===0||x===EASTX)&&Math.abs(y)<7)return'経の道';let b,bd=1e9;for(const d of RING)if(d.dir*y>0){const e=Math.max(d.x-1-x,x-d.x-d.w+1,0);if(e<bd){b=d;bd=e}}return b.name};
let saved=0;function where(dt){const x=Math.round(me.x),y=Math.round(me.y),k=key(x,y);if(k!==spotKey){spotKey=k;const t=NAME(x,y),n=document.body.classList.contains('touch')&&!pil.on()?t.split('・')[0]:t,b=$('place').firstElementChild;if(b.textContent!==n)b.textContent=n}saved+=dt;if(saved>2){saved=0;store('ku.pos',[+me.x.toFixed(2),+me.y.toFixed(2),+me.yaw.toFixed(2)])}}
function go(x,y,yaw){pil.end();settled();air.gone();if(inside){room.close();inside=false;document.body.classList.remove('inside');spotKey=''}stopAuto();hush();caption(null);still=0;pull=null;me.x=x;me.y=y;me.yaw=yaw;me.pitch=0;placeDog(dp,me);dress(999);$('set').hidden=true;view.focus()}
// ---- 音楽。いつも止まった状態で始まり、「音を流す」を押したときだけ流れる
const bgm=new Audio('../assets/sound/bgm.m4a');bgm.loop=true;bgm.preload='none';bgm.volume=.7;let music=false;
const sound=()=>{music&&!document.hidden?bgm.play().catch(()=>{}):bgm.pause();label()};
const label=()=>{const t=music?'音を止める':'音を流す',m=$('bmute');$('bbgm').textContent=m.title=m.ariaLabel=t;m.classList.toggle('playing',music)};label();
$('bbgm').onclick=$('bmute').onclick=()=>{music=!music;sound()};document.addEventListener('visibilitychange',()=>{if(document.hidden)bgm.pause();else if(music)sound()});
// ---- 設定と知らせ
let tt;const toast=(s,ms=4200)=>{const t=$('toast');t.textContent=s;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,ms)};
$('opts').replaceChildren(...Object.entries(OPT).map(([k,[n,l]])=>{const b=l.map(([v,t])=>el('button',{textContent:t,onclick(){set[k]=v;store('ku.set',set);mark()}})),mark=()=>b.forEach((q,i)=>q.setAttribute('aria-pressed',l[i][0]===set[k]));mark();return el('fieldset',{},el('legend',{textContent:n}),el('div',{className:'row'},...b))}));
$('bset').onclick=()=>{stopAuto();$('set').hidden=false;$('set').querySelector('button').focus()};document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{b.closest('.sheet').hidden=true;view.focus()});
// ---- 毎回の描画
function size(){const w=view.clientWidth,h=view.clientHeight;R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(w,h,false);cam.aspect=w/h;cam.fov=clamp(2*Math.atan(Math.tan(31*Math.PI/180)/cam.aspect)*180/Math.PI,56,86);cam.updateProjectionMatrix();air.lens();river?.lens();pil.lens()}new ResizeObserver(size).observe(view);size();
function dogStep(dt){stepDog(dp,me,speed,false,open,dt);dv=dogView(dp,me.x,me.y,dv);const a=Math.abs(dv),f=dp.step|0,on=dp.moving||dp.turning||dp.v>.2;dog.material=on?[DF[f%4],DF[16+f%4],DF[4+f%4],DF[20+f%4],DF[8+f%4]][a][dv<0?1:0]:a===4&&dp.idle>.5?DF[dp.idle>18?15:12][0]:DF[24+a][dv<0?1:0];if(!on&&joy<1.05)dog.material=DF[14][0];else if(!on&&talk?.o===dog&&a===4)dog.material=DF[13][0];dog.scale.set(.22,.22,1);dog.position.set(dp.x,joy<1.05&&!calm?Math.abs(Math.sin(joy/1.05*Math.PI*2))*.06:0,-dp.y);dog.visible=Math.hypot(dp.x-me.x,dp.y-me.y)>.3}
function tick(dt){if(low()){deck.tick(sheet()?0:dt,sheet()?{f:0,s:0,t:0,p:0}:input(),set.speed);R.render(deck.scene,cam);return}if(inside){if(!sheet())room.tick(dt,input(),cam);if(inside){R.render(room.scene,cam);return}}
 if(air.on()){dress(air.falling()?2:0);const n=air.place(),b=$('place').firstElementChild;if(b.textContent!==n)b.textContent=n;air.step(dt,performance.now(),sheet()?{f:0,s:0,t:0,p:0}:input());if(!air.on()){if(!settle)sky.material.opacity=1;return}sky.position.set(me.x,65-130*.19+.4,-me.y);sky.material.opacity=clamp(1.3-cam.position.y/5,0,1);for(const p of props)p.visible=Math.hypot(p.position.x-me.x,p.position.z+me.y)<(p.userData.i<4||p.userData.i>15?38:14);react(dt);R.render(town,cam);return}
 air.leave(dt);if(busyDoor||settle)speed=0;else if(!sheet()){walk(dt);notice(dt);pause(dt)}else speed=0;dress();where(dt);if(!pil.on())dogStep(dt);sky.position.set(me.x,65-130*.19+.4,-me.y);bob+=dt*speed*7;if(pull){if(pull.v<1||speed>.05||Math.abs(angle(me.yaw-pull.yaw))>.35)pull.v-=dt*3;if(pull.v<=0)pull=null}const pv=pull?pull.v*pull.v*(3-2*pull.v):0;cam.position.set(me.x+(pull?.x||0)*pv,.42+pil.height()+(calm?0:Math.sin(bob)*.004*Math.min(1,speed)),-me.y-(pull?.y||0)*pv);cam.rotation.set(me.pitch+.07,me.yaw,0);if(settle)descend(dt);for(const p of props){const d=Math.hypot(p.position.x-me.x,p.position.z+me.y);p.visible=d<(settle?38:20)&&d>Math.max(.34,p.scale.y*.5)}react(dt);R.render(town,cam)}
// 句の番号つきで開いたときは、その店の前から始める。読み込み直しでは、いた所から続ける
if(came&&performance.getEntriesByType('navigation')[0]?.type==='navigate'){stand(came.s);placeDog(dp,me)}else if(came)mark(came.s.id);
addEventListener('hashchange',()=>{const q=askedFor();if(!q||low()||air.on()||busyDoor)return;came=q;cur=null;go(q.s.x,q.s.y,0);stand(q.s);placeDog(dp,me);dress(999)});
dress(999);tick(.016);$('load').remove();view.focus();toast(document.body.classList.contains('touch')?'左のスティックで歩き、右のスティックで見回します。店に向かって進むと、中へ入れます。':'矢印キーか WASD で歩きます。Shift を押しながら左右で、横へずれます。店に向かって進むと、中へ入れます。',6000);
let last=performance.now();R.setAnimationLoop(t=>{const dt=clamp((t-last)/1000,.001,.05);last=t;tick(dt)});
window.__walk={pil,sail,river:()=>river,land,ok,FAR,dive,rise,under:()=>under,me,bgm,air,board,enter,exit,room:()=>room,inside:()=>inside,LAY,RING,TOUR,NAME,go,dress,gl:R,live:()=>boards.length,shops,seen,set,cam,path,tick,short,startAuto,stopAuto,auto:()=>auto,hist,askDog,poke,pickAt,spot,dog,props,info:()=>R.info.render};
}
main().catch(e=>{loadFail(e.message);throw e});
