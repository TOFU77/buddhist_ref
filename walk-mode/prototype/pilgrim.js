// 巡礼。1つの経典（または1人の著者）の店を、牛車で順に巡る
import * as THREE from 'three';
const NAMES={ヨハネ:'ヨハネの福音書',マタイ:'マタイの福音書',ローマ:'ローマ人への手紙'},clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// まとまりの名前。論語・荘子などは篇の名を外し、著者のある本は著者でまとめる
export function group(e,s){const q=e.典籍.replace(/（.*?）/g,'').replace(/[0-9０-９:：].*$/,'').trim(),n=s===9||s===10?q.split('・')[0]:q.split('『')[0]||q;return NAMES[n]??n}
// 章や節の番号。「7B」は7の下とみなし、大正蔵の番号（T04-210）は数えない
const nums=t=>[...t.replace(/T\d+-\d+/g,'').matchAll(/(\d+)([AB])?/g)].map(m=>m[1]*2+(m[2]==='B'?1:0)),cmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]??-1)-(b[i]??-1);if(d)return d}return 0},title=s=>s.e.典籍.match(/『.+?』/)?.[0]??'';
// 並べ方。どの句にも番号があれば番号の順（by）、なければ収録の順。本が何冊かあれば、本ごとにまとめる
export function courses(shops,min=3){const m=new Map(),id=s=>nums(s.id);for(const s of shops){const k=group(s.e,s.s);(m.get(k)??m.set(k,[]).get(k)).push(s)}
 return[...m].filter(q=>q[1].length>=min).map(([name,l])=>{l.sort((a,b)=>cmp(id(a),id(b)));const T=[...new Set(l.map(title))],no=[s=>nums(s.e.典籍),s=>nums(s.e.出典ID)].find(f=>l.every(s=>f(s).length));return{name,by:!!no,s:Math.min(...l.map(s=>s.s)),l:l.sort((a,b)=>T.indexOf(title(a))-T.indexOf(title(b))||(no?cmp(no(a),no(b)):0)||cmp(id(a),id(b)))}}).sort((a,b)=>a.s-b.s||b.l.length-a.l.length)}
// 1回に巡るのは8軒まで。長い経典は、同じくらいの長さに分ける
export const MAX=8,parts=c=>{const n=Math.ceil(c.l.length/MAX);return Array.from({length:n},(_,i)=>c.l.slice(Math.round(i*c.l.length/n),Math.round((i+1)*c.l.length/n)))};

export function createPilgrim({el,tex,cut,town,me,view,cam,shops,schools,word,where,route,spotOf,face,calm,ink,dog,dogMat,pace,remember,enter,toast,onStart,onEnd}){
 const bar=document.getElementById('pil'),sheet=document.getElementById('tour'),list=document.getElementById('tours'),ALL=courses(shops),of=new Map(ALL.flatMap(c=>c.l.map(s=>[s,c]))),STAY=7;
 // ---- 牛と、車の縁。車の向き（head）に合わせて置くので、横を向くと画面から外れる
 const G=new THREE.Group();G.visible=false;town.add(G);const art=[0,1,2,3,10,14].map(i=>{const c=cut('ox_cart',i,360);return{m:new THREE.MeshBasicMaterial({map:tex(c),alphaTest:.4,side:THREE.DoubleSide}),r:c.width/c.height}});
 const plane=(i,h,y,z)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(h*art[i].r,h).translate(0,h/2,0),art[i].m);o.position.set(0,y,z);G.add(o);return o},ox=plane(0,.46,0,-1.25),graze=plane(4,.36,0,-1.25),rail=plane(5,.24,.17,-.72);
 const shade=new THREE.Mesh(new THREE.CircleGeometry(.2,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:ink,transparent:true,opacity:.3,depthWrite:false}));shade.position.set(0,.012,-1.25);G.add(shade);
 // ---- 道のり。角は、前後の点の間を取って丸める
 let R=null;const at=(p,d)=>{d=clamp(d,0,p.length-1);const i=Math.min(p.length-2,d|0),f=d-i;return i<0?p[0]:[p[i][0]+(p[i+1][0]-p[i][0])*f,p[i][1]+(p[i+1][1]-p[i][1])*f]},mid=(p,d)=>{const r=Math.min(.42,d,p.length-1-d),a=at(p,d-r),b=at(p,d+r);return[(a[0]+b[0])/2,(a[1]+b[1])/2]};
 function leave(){const s=R.l[R.n],to=face(s),p=route([Math.round(me.x),Math.round(me.y)],to);R.phase='go';R.pan=0;R.ask=false;R.left=0;if(!p){R.path=null;return next()}
  R.path=[[me.x,me.y],...p.slice(1,-1),...(p.length>1?[to]:[]),spotOf(s)].filter((q,i,a)=>!i||Math.hypot(q[0]-a[i-1][0],q[1]-a[i-1][1])>.05);R.d=0;draw()}
 // 分けた経典は、区切りの最後の店で待ち、続けるか降りるかを選んでもらう
 const more=()=>R.i+1<R.P.length,last=()=>R.n+1>=R.l.length&&more(),label=(c,P,i)=>P.length>1?`${c.name}（${i+1}／${P.length}）`:c.name;
 function next(){if(R.n+1<R.l.length)R.n++;else if(more()){R.i++;R.l=R.P[R.i];R.n=0;R.label=label(R.c,R.P,R.i);toast(`続けて、${R.label}の${R.l.length}軒を巡ります。`)}else{end(`${R.name}の巡礼を終えました。${R.met}つの言葉を訪ねました。`);return}leave()}
 function start(c,P,i=0){const l=P[i];sheet.hidden=true;onStart();R={c,P,i,l,n:0,met:0,name:c.name,label:label(c,P,i),phase:'go',v:0,hold:false,head:me.yaw,free:9,step:0,up:0};G.visible=true;bar.hidden=false;document.body.classList.add('riding');toast(`${c.name}の${l.length}軒を、${c.by?'章句の順':'収録の順'}に巡ります。`);leave();lens();view.focus()}
 function end(t){if(!R)return;R=null;G.visible=false;bar.hidden=true;document.body.classList.remove('riding');cam.clearViewOffset();onEnd();if(t)toast(t,6000)}
 // ---- 下の帯
 const line=el('p'),b1=el('button',{onclick(){if(R.phase==='stop')next();else{R.hold=!R.hold;draw()}view.focus()}}),b2=el('button',{textContent:'店の中へ',className:'go',onclick(){enter(R.l[R.n])}}),b3=el('button',{textContent:'降りる',onclick(){end('牛車を降りました。ここからは歩いて巡れます。');view.focus()}});bar.append(el('header',{},line,b1,b2,b3));
 function draw(){if(!R)return;const s=R.l[R.n],stop=R.phase==='stop';line.replaceChildren(el('b',{textContent:R.ask?`${R.label}を巡り終えました`:stop?word(s.id):`${R.label}　${R.n+1}／${R.l.length}`}),el('span',{textContent:R.ask?`続きは${R.P[R.i+1].length}軒です。続けますか。`:stop?`${s.e.典籍}　${s.e.章句}　${R.n+1}／${R.l.length}`:`次は「${where(s)}」の街区へ`}));b1.textContent=stop?(R.n+1<R.l.length?'次の店へ':more()?'続きを巡る':'巡礼を終える'):R.hold?'進む':'止まる';b2.hidden=!stop;lens()}
 function lens(){if(!R)return;if(!bar.offsetHeight){cam.clearViewOffset();return}const w=view.clientWidth,h=view.clientHeight;const oy=Math.min(bar.offsetHeight,h*.4)/2-8;cam.setViewOffset(w,h,0,oy,w,h);
  // 荷台の底を、下の帯の上端にそろえる
  rail.position.y=clamp(.55-Math.tan(Math.atan((h/2-(h-bar.offsetTop)+10+oy)/(h/2)*Math.tan(cam.fov*Math.PI/360))-.07)*.72,.02,.22)}
 // ---- 行き先を選ぶ
 function menu(){list.replaceChildren(...schools.flatMap((n,k)=>{const l=ALL.filter(c=>c.s===k);return l.length?[el('h3',{textContent:n}),el('div',{className:'row'},...l.flatMap(c=>{const P=parts(c);return P.map((p,i)=>el('button',{onclick:()=>start(c,P,i)},label(c,P,i),el('small',{textContent:` ${p.length}軒`})))}))]:[]}));sheet.hidden=false;sheet.scrollTop=0;sheet.querySelector('button').focus()}
 return{ALL,parts,menu,end,lens,has:s=>of.get(s),on:()=>!!R,state:()=>R,
  // その店から先の句を巡る。終わりまで来たら、はじめへ戻って、残りを続ける
  from(s){const c=of.get(s);if(!c)return;const i=c.l.indexOf(s);start(c,parts({l:[...c.l.slice(i),...c.l.slice(0,i)]}))},
  look(){if(R)R.free=0,R.turn=true},
  // 店から出たときは、少し待ってから次へ進む
  back(s){if(!R)return;if(s!==R.l[R.n]){next();return}R.phase='stop';R.ask=false;R.left=3;R.head=R.head??me.yaw;R.v=0;draw();lens()},
  act(){if(R?.phase==='stop')enter(R.l[R.n]);else if(R){R.hold=!R.hold;draw()}},
  next(){if(R?.phase==='stop')next()},
  height:()=>R?R.up*.13:0,
  step(dt,i,blocked){const s=R.l[R.n];R.up=Math.min(1,R.up+dt*2);R.free+=dt;if(Math.abs(i.t)+Math.abs(i.p)>.05){me.yaw-=i.t*dt*1.9;me.pitch=clamp(me.pitch+i.p*dt*1.1,-.5,.6);R.free=0;R.turn=true}
   // 見回した角度（pan）は、車の向きに対して保つ。車が曲がれば、視点も同じだけ曲がる
   if(R.turn){R.turn=false;R.pan=wrap(me.yaw-R.head)}const was=R.head;let want=me.yaw,go=0,near=false;if(R.phase==='go'&&R.path){const p=R.path,len=p.length-1,rest=len-R.d,max=pace()*(i.f>.3?2:1);go=R.hold||i.f<-.3?0:Math.min(max,.3+rest*.8);R.v+=(go-R.v)*Math.min(1,dt*(go<R.v?5:1.6));if(!go&&R.v<.05)R.v=0;
     R.d=Math.min(len,R.d+R.v*dt);[me.x,me.y]=mid(p,R.d);const q=mid(p,Math.min(len,R.d+1.25));if(rest>1.3)R.head+=wrap(Math.atan2(me.x-q[0],q[1]-me.y)-R.head)*Math.min(1,dt*(calm?9:4.5));near=rest<1.2;want=near?spotYaw(s):R.head+R.pan;if(!near)me.yaw+=wrap(R.head-was);
     if(rest<.01){[me.x,me.y]=p[len];R.phase='stop';R.left=STAY;R.v=0;R.met++;remember(s.id,true);draw()}}
   else{R.v=0;if(R.phase==='stop'){want=spotYaw(s);if(!blocked&&i.f>-.3)R.left-=dt*(i.f>.5?4:1);if(R.left<=0&&!blocked){if(!last()){next();if(!R)return 0}else if(!R.ask){R.ask=true;draw()}}}}
   // 店の前では、店の正面へ向き直る。そこで見回したときは、2.5秒待ってから戻す
   const face1=near||R.phase==='stop';if(face1?R.free>2.5:!blocked){me.yaw+=wrap(want-me.yaw)*Math.min(1,dt*3);if(face1)me.pitch*=1-Math.min(1,dt*2)}
   R.step+=dt*R.v*2.6;const walk=R.v>.15,o=walk?[0,1,2,3][(R.step|0)%4]:0;ox.material=art[o].m;graze.visible=R.phase==='stop'&&R.left<STAY-1;ox.visible=!graze.visible;G.position.set(me.x,calm?0:Math.abs(Math.sin(R.step*1.57))*.006,-me.y);G.rotation.y=R.head;
   // 牛は、これから進む道の上を行く。角では、車より先に曲がる
   {let a=0,r=1.25;if(R.phase==='go'&&R.path&&R.path.length-1-R.d>1.3){const q=mid(R.path,R.d+1.25),x=q[0]-me.x,y=q[1]-me.y;a=clamp(wrap(Math.atan2(-x,y)-R.head),-.95,.95);r=clamp(Math.hypot(x,y),.9,1.25)}const k=Math.min(1,dt*8);R.ox=(R.ox??0)+(a-(R.ox??0))*k;R.or=(R.or??1.25)+(r-(R.or??1.25))*k;for(const o of[ox,graze,shade]){o.position.x=-Math.sin(R.ox)*R.or;o.position.z=-Math.cos(R.ox)*R.or}ox.rotation.y=R.ox*.6}
   dog.material=dogMat;dog.center.set(.5,.1);dog.scale.set(.16,.16,1);const c=Math.cos(R.head),n=Math.sin(R.head);dog.position.set(me.x-n*.62-c*.1,rail.position.y+.062,-me.y-c*.62+n*.1);dog.visible=true;return R.v}};
 function spotYaw(s){return face(s,1)}
}
