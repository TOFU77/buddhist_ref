// 店の中。部屋の中央に立ち、見回して読む。奥=句の全文、左=典籍、右=概念、うしろ=本棚と出口
import * as THREE from 'three';
const R=2.4,HI=2.9,EYE=1.42,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>a-TAU*Math.round(a/TAU);
// 宗派ごとの床、句の全文を掛ける枠（verse の番号）
const FLOOR=['r_wood','r_mat','r_mat','r_mat','r_wood','r_mat','r_brick','r_brick','r_brick','r_mat','r_wood','r_blue','r_brick','r_wood','r_blue','r_brick'];
// 店の素材と、店の中の上の壁。外の側面は、この素材を正面の柱や帯の枠にはめたもの（assets/prepare.py の SIDE）。上の壁は漆喰と藤が基本で、東アジアの5つだけ板。
// 腰壁は店の素材に合わせる。上の壁と同じ素材になる店は、腰壁で区切らず床まで通す
const WALL=['w_brick','w_timber','w_timber','w_board','w_stone','w_board','w_stone','w_white','w_timber','w_board','w_board','w_stone','w_brick','w_stone','w_white','w_brick'];
const UP=WALL.map((_,i)=>[3,4,5,9,10].includes(i)?'w_board':'w_white'),DADO=WALL.map((w,i)=>i===7?'r_blue':w);
const STAND=[[11,3],[14,15],[11,2]],SIDE=[[7,13],[8,12],[5,12],[9,2],[7,12],[9,13],[4,13],[7,12],[8,13],[5,2],[9,12],[4,2],[4,15],[7,15],[5,15],[6,13]];

export function createRoom({el,canvas,tex,sprites:SP,image,font,ink,rim,dog,entries,word,school,wiki,book,context,go,leave,down,tour,view}){
 const scene=new THREE.Scene(),keep=new Map(),once=(k,f)=>{if(!keep.has(k))keep.set(k,f());return keep.get(k)},$=i=>document.getElementById(i),info=$('info'),bar=$('roombar');
 const mat=o=>new THREE.MeshBasicMaterial(o);scene.background=new THREE.Color('#3d534f');
 const tile=(n,x,y,c='#fff')=>{const t=tex(image(n),1);t.repeat.set(x,y);if(n[0]==='w'){t.wrapS=THREE.MirroredRepeatWrapping;if(n==='w_white')t.offset.x=1}return mat({map:t,color:c})};// 壁は1枚おきに裏返し、端で切れた蔦をつなぐ。藤は部屋の角に来る
 const cut=(n,i)=>{const e=SP[n][i];return canvas(e.w,e.h,g=>g.drawImage(image(n),e.x,e.y,e.w,e.h,0,0,e.w,e.h))};
 let G=null,hot=[],own=[],shop=null,want=null,out=0,joy=9,pup=null;const me={yaw:0,pitch:0},ray=new THREE.Raycaster();
 // 物は、部屋の中央に立つ人のほうを向く
 const stand=(m,w,h,x,y,z)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h).translate(0,h/2,0),m);o.position.set(x,y,z);o.rotation.y=Math.atan2(-x,-z);G.add(o);own.push(o.geometry);return o};
 const thing=(i,h,x,y,z)=>{const e=SP.room_props[i];return stand(once('p'+i,()=>mat({map:tex(cut('room_props',i)),alphaTest:.4})),h*e.w/e.h,h,x,y,z)};
 const shade=(x,z,r)=>{const o=new THREE.Mesh(once('sg',()=>new THREE.CircleGeometry(1,24).rotateX(-Math.PI/2)),once('sm',()=>mat({color:'#20302e',transparent:true,opacity:.28,depthWrite:false})));o.scale.set(r,1,r*.5);o.rotation.y=Math.atan2(-x,-z);o.position.set(x,.006,z);G.add(o)};
 const fresh=c=>{const m=mat({map:tex(c),alphaTest:.4});own.push(m.map,m);return m};
 const plaque=(t,x,y,z,s)=>{const n=[...t].length,z0=n>9?44:56,w=Math.max(190,n*z0+70),c=canvas(w,104,(g,W,H)=>{[[ink,0],[rim[s][0],4],[rim[s][1],13],['#bed2b3',18]].forEach(([q,d])=>{g.fillStyle=q;g.fillRect(d,d,W-2*d,H-2*d)});g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.font=`700 ${z0}px ${font}`;g.fillText(t,W/2,H*.53,W-50)}),k=Math.min(.0023,1.5/w);return stand(fresh(c),w*k,104*k,x,y,z)};
 // 縦書き。行の頭に来てはいけない字は、前の行の下にぶら下げる
 function column(g,s,x,y,w,h,max){const a=[...s],NO='、。」』）！…ー々ゃゅょっ',split=n=>{const o=[];let q=[];for(const c of a){if(q.length>=n&&!NO.includes(c)){o.push(q);q=[]}q.push(c)}o.push(q);return o};let z=max,L;for(;z>20;z-=2){L=split(Math.floor(h/(z*1.08))-1);if(L.length*z*1.55-z*.55<=w)break}
  g.font=`700 ${z}px ${font}`;g.textAlign='center';g.textBaseline='middle';const P=z*1.08,W=(L.length-1)*z*1.55;L.forEach((q,i)=>{const X=x+w/2+W/2-i*z*1.55;q.forEach((c,j)=>{const Y=y+P*(j+.5);if('「」『』（）―—…ー'.includes(c)){g.save();g.translate(X,Y);g.rotate(Math.PI/2);g.fillText(c,0,0);g.restore()}else if('、。'.includes(c))g.fillText(c,X+z*.6,Y-z*.6);else if('ゃゅょっャュョッァィゥェォ'.includes(c))g.fillText(c,X+z*.08,Y-z*.08);else g.fillText(c,X,Y)})})}
 const add=(o,name,open)=>{hot.push({o,name,open,yaw:Math.atan2(-o[0].position.x,-o[0].position.z)})};
 function build(s){
  if(G){scene.remove(G);own.forEach(q=>q.dispose())}own=[];hot=[];G=new THREE.Group();scene.add(G);const e=s.e,k=s.s;
  const plane=(w,h,m,x,y,z,ry=0,rx=0)=>{const o=new THREE.Mesh(once(`g${w},${h}`,()=>new THREE.PlaneGeometry(w,h)),m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);G.add(o)};
  plane(R*2,R*2,once(FLOOR[k],()=>tile(FLOOR[k],2.6,2.6)),0,0,0,0,-Math.PI/2);plane(R*2,R*2,once('ceil',()=>tile('r_wood',2,2,'#a99a80')),0,HI,0,0,Math.PI/2);
  for(let i=0;i<4;i++){const a=i*Math.PI/2,x=-Math.sin(a)*R,z=-Math.cos(a)*R,D=DADO[k]===UP[k]?0:.82,t=UP[k]==='w_board'?['#e0d8c8','#cfc8b9'][i%2]:i%2?'#dfe4d6':'#f4f5ea',beam=once('rail',()=>mat({color:'#734534'}));
   plane(R*2,HI-D,once('u'+UP[k]+i%2,()=>tile(UP[k],2,1,t)),x,D+(HI-D)/2,z,a);if(D)plane(R*2,D,once('d'+DADO[k]+i%2,()=>tile(DADO[k],4,.5,i%2?'#dfe4d6':'#f4f5ea')),x*.998,D/2,z*.998,a);plane(R*2,D?.06:.1,beam,x*.995,D||.05,z*.995,a);plane(R*2,.1,beam,x*.995,HI-.05,z*.995,a)}
  // 奥: 句の全文
  const vi=k?k+1:0,vn=vi<8?'verse_1':'verse_2',v=SP[vn][vi%8],U=2,c=canvas(v.w*U,v.h*U,(g,w,h)=>{g.drawImage(image(vn),v.x,v.y,v.w,v.h,0,0,w,h);const[a,b,p,q]=v.sign.map(n=>n*U);g.fillStyle=ink;column(g,e.訳文,a+16,b+26,p-32,q-52,84)}),VH=2.45,scroll=stand(fresh(c),VH*v.w/v.h,VH,0,.3,-R+.12);
  add([scroll],'言葉',()=>panel(e.訳文,[el('p',{className:'src',textContent:`${e.典籍}　${e.章句}`}),...e.原文?[el('p',{className:'org',textContent:e.原文})]:[],el('small',{textContent:`${e.出典ID?'出典: '+e.出典ID+'　':''}${e.日本語?'著者の日本語のまま載せています。':'訳文はAIによる意訳です。'}`})],1));
  shade(-1.2,-1.75,.42);thing(14,.72,-1.2,0,-1.75);thing(SIDE[k][0],.42,-1.17,.68,-1.7);shade(1.45,-1.8,.3);thing(SIDE[k][1]===15?13:SIDE[k][1],.85,1.45,0,-1.8);
  // 左: 典籍
  shade(-1.75,0,.55);const desk=thing(6,.72,-1.75,0,0),open=thing(1,.42,-1.66,.55,0),bn=e.典籍.replace(/（.*?）/g,'').replace(/[0-9０-９].*$/,''),lb=plaque(bn,-2.1,1.45,0,k);
  const cx=context(s.id);add([open,desk,lb],cx?'場面と典籍':'典籍',()=>article(bn,book(e),cx?[el('h3',{textContent:'この言葉の場面'}),el('p',{className:'ctx',textContent:cx.context}),el('small',{},`AIが${cx.source.by||/wiki(pedia|quote)/.test(cx.source.url)?'解説':/英訳/.test(cx.source.text)?'英訳':'原典'}を読んで書いたものです。`,el('a',{href:cx.source.url,target:'_blank',rel:'noopener',textContent:'出典: '+cx.source.text})),el('h3',{textContent:bn+'について'})]:[]));
  // 右: 概念
  const T=e.主題.split('・').map(t=>[t,wiki(k,t)]).filter(q=>q[1]).slice(0,3);T.forEach(([t,w],i)=>{const a=(i-(T.length-1)/2)*.72,x=Math.cos(a)*1.85,z=Math.sin(a)*1.85,[b,o]=STAND[i];shade(x,z,.36);const p=thing(b,b===14?.7:.55,x,0,z),q=thing(o,.46,x*.97,b===14?.66:.5,z*.97),l=plaque(t,x*1.12,1.45,z*1.12,k);add([q,p,l],t,()=>article(t,w))});
  // うしろ: 本棚と出口
  shade(-1,1.95,.75);const shelf=thing(0,1.75,-1,0,1.95);add([shelf,plaque('本棚',-1.1,1.88,2.1,k)],'本棚',()=>shelfList(s));
  const door=stand(once('door',()=>mat({map:tex(canvas(240,480,(g,w,h)=>{g.fillStyle='#734534';g.fillRect(0,0,w,h);const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#eef3e6');q.addColorStop(.6,'#bed2b3');q.addColorStop(1,'#be9c79');g.fillStyle=q;g.fillRect(18,18,w-36,h-18);g.fillStyle='#9e703c';g.fillRect(18,18,w-36,10);g.fillStyle=ink;g.font=`700 52px ${font}`;g.textAlign='center';g.textBaseline='middle';g.fillText('外へ',w/2,h*.42)}))})),1,2,1.05,0,2.1);add([door],'外へ出る',()=>leave());
  // 案内役の犬
  pup=new THREE.Sprite(dog.sit);pup.center.set(.5,.1);pup.scale.set(.62,.62,1);pup.position.set(.72,0,-1.6);G.add(pup);shade(.72,-1.6,.2);
  bar.replaceChildren(...hot.map(h=>el('button',{textContent:h.name,onclick:()=>{want=h.yaw;h.open();view.focus()}})));
 }
 let turn=0;
 function panel(title,kids,big){turn++;info.replaceChildren(el('button',{className:'x',textContent:'閉じる',onclick:()=>{shut();view.focus()}}),el('h2',{className:big?'big':'',textContent:title}),...kids);info.hidden=false;info.scrollTop=0}
 function shut(){turn++;info.hidden=true}
 // Wikipedia の冒頭。読めないときも、本編へのリンクは出す
 async function article(name,title,lead=[]){
  if(!title){panel(name,[...lead,el('p',{textContent:'この言葉に合う記事は、まだ見つかっていません。'})]);return}
  const url='https://ja.wikipedia.org/wiki/'+encodeURIComponent(title.replace(/ /g,'_')),p=el('p',{className:'ext',textContent:'読み込んでいます。'}),lic=el('small',{hidden:true,textContent:`冒頭の文章: Wikipedia「${title}」（CC BY-SA 4.0）`});
  panel(name,[...lead,...title===name?[]:[el('p',{className:'src',textContent:`記事: ${title}`})],p,el('a',{className:'more',href:url,target:'_blank',rel:'noopener',textContent:'続きを Wikipedia で読む'}),lic]);const id=turn;
  try{const r=await fetch('https://ja.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(title.replace(/ /g,'_')));if(!r.ok)throw 0;let t=((await r.json()).extract||'').trim();if(!t)throw 0;if(t.length>260){const i=t.lastIndexOf('。',260);t=i>70?t.slice(0,i+1):t.slice(0,250)+'…'}if(id!==turn)return;p.textContent=t;lic.hidden=false}catch{if(id===turn)p.textContent='いまは解説を読み込めません。通信の状態を確かめてください。'}}
 // 本棚: 同じ典籍の句と、似た主題の句。選ぶとその店の前へ移る
 function shelfList(s){const key=book(s.e),th=new Set(s.e.主題.split('・')),all=entries.filter(q=>q!==s),same=all.filter(q=>q.s===s.s&&book(q.e)===key),near=all.filter(q=>q.s!==s.s).map(q=>[q.e.主題.split('・').filter(t=>th.has(t)).length,q]).filter(q=>q[0]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(q=>q[1]);
  const at=same.findIndex(q=>q.i>s.i),order=at<0?same:[...same.slice(at),...same.slice(0,at)],list=(t,l)=>l.length?[el('h3',{textContent:t}),el('ul',{},...l.map(q=>el('li',{},el('button',{onclick:()=>go(q)},el('b',{textContent:word(q.id)}),el('span',{textContent:q.e.典籍})))))]:[];
  const k=[...list('同じ典籍の言葉',order.slice(0,8)),...list('ほかの思想の、似た主題の言葉',near)];panel('本棚',[el('button',{className:'more',textContent:`地下へ降りる・${school(s.s)}の屋台`,onclick:()=>down(s)}),...tour(s)?[el('button',{className:'more',textContent:`牛車で${tour(s).name}を巡る`,onclick:()=>tour(s).go()})]:[],...k.length?[el('p',{className:'src',textContent:'選ぶと、その言葉の店の前へ移ります。'}),...k]:[el('p',{textContent:'つながる言葉は、まだ見つかっていません。'})]])}
 return{scene,me,get shop(){return shop},get hot(){return hot},shut,
  open(s){shop=s;me.yaw=me.pitch=0;want=null;out=-.4;joy=9;shut();build(s);bar.hidden=false},
  close(){shop=null;shut();bar.hidden=true},
  back(){if(!info.hidden)shut();else leave()},
  // 本棚のほうを向く。地下から戻ったときに使う
  shelf(){me.yaw=hot.find(h=>h.name==='本棚').yaw},
  // 中央に見えている物を開く
  act(){const h=hot.map(h=>[Math.abs(wrap(h.yaw-me.yaw)),h]).sort((a,b)=>a[0]-b[0])[0];if(h&&h[0]<.5)h[1].open()},
  drag(dx,dy){want=null;me.yaw+=dx*2.2;me.pitch=clamp(me.pitch+dy*1.6,-.7,.7)},
  tap(x,y,cam){ray.setFromCamera(new THREE.Vector2(x,y),cam);const p=ray.intersectObject(pup)[0],l=hot.flatMap(h=>h.o.map(o=>[ray.intersectObject(o)[0]?.distance??99,h])).sort((a,b)=>a[0]-b[0])[0];if(l&&l[0]<99&&!(p&&p.distance<l[0])){want=l[1].yaw;l[1].open()}else if(p)joy=0;else shut()},
  tick(dt,i,cam){const t=clamp(i.t-i.s,-1,1);if(i.t||i.s||i.p){want=null;me.yaw-=(i.t+i.s)*dt*1.9;me.pitch=clamp(me.pitch+i.p*dt*1.1,-.7,.7)}
   if(want!==null){const a=wrap(want-me.yaw);me.yaw+=a*Math.min(1,dt*6);me.pitch*=1-Math.min(1,dt*5);if(Math.abs(a)<.004)want=null}
   out=i.f<-.4?out+dt:Math.min(0,out+dt);if(out>.35){out=-9;leave();return}
   joy+=dt;pup.material=joy<1.05?dog.jump:dog.sit;pup.position.y=joy<1.05?Math.abs(Math.sin(joy/1.05*TAU))*.12:0;
   // 見る向きの反対側へ少し下がって、足元の物まで見えるようにする
   const b=cam.aspect>1?1.15:.1;cam.position.set(Math.sin(me.yaw)*b,EYE,Math.cos(me.yaw)*b);cam.rotation.set(me.pitch-(cam.aspect>1?.07:.05),me.yaw,0)}};
}
