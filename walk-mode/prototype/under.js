// 地下街。地上とは逆に、思想ごとの屋台が並び、屋台のあいだに問題意識の記号を置く
// 十字の形で、北=仏教、東=東洋、西=西洋、南=近現代。座標は街と同じで、東が x+、北が y+
import * as THREE from 'three';
import {createDog,placeDog,stepDog,dogView} from './dog.js';
const P=2.15,PITCH=2.3,HI=2.55,EYE=.62,AISLE=.82,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>a-TAU*Math.round(a/TAU);
// 屋台の番号は思想の番号。左右の列に、広場に近い順で並べる。wall は壁の柄、cat は階段が通じる街区
export const ZONES=[{name:'仏教',d:[0,1],rows:[[0,2,4],[1,3,5]],wall:'u_wave',cat:8},{name:'東洋',d:[1,0],rows:[[9,8],[10,7]],wall:'u_geo',cat:5},{name:'近現代',d:[0,-1],rows:[[12],[14]],wall:'u_leaf',cat:2},{name:'西洋',d:[-1,0],rows:[[11,6],[13,15]],wall:'u_line',cat:0}];
export const ART=['under_props','icon_cat','u_floor','u_wave','u_geo','u_leaf','u_line','u_beam','u_block','sky_under'];
const GOODS=[4,5,4,11,9,10,4,7,5,5,4,7,6,10,6,6]; // 屋台の脇に置く道具（under_props の番号）
const EYES=ZONES.map(z=>Math.atan2(-z.d[0],z.d[1]));

// ---- 問題意識の数え方。どの思想でも真理・修行・倫理・救済が多いので、街全体の割合とくらべて目立つものを選ぶ
export function weigh(shops,N=14){
 const S=Math.max(...shops.map(s=>s.s))+1,all=Array(N).fill(0),n=Array(S).fill(0),M=Array.from({length:S},()=>Array(N).fill(0));
 for(const s of shops){n[s.s]++;for(const c of s.e.cats){all[c]++;M[s.s][c]++}}
 const of=l=>{const k=l.reduce((a,s)=>a+n[s],0),m=all.map((_,c)=>l.reduce((a,s)=>a+M[s][c],0));return{n:k,m,r:m.map((v,c)=>v/k/(all[c]/shops.length))}};
 const top=s=>{const q=of([s]),min=q.n<20?2:3;return all.map((_,c)=>c).filter(c=>q.m[c]>=min).sort((a,b)=>q.r[b]-q.r[a]||q.m[b]-q.m[a]).slice(0,3)};
 // 両どなりのどちらでも目立つもの。句の5%に満たないものは数えない。used にあるものは避ける
 const shared=(a,b,used)=>{const x=of(a),y=of(b),few=(q,c)=>q.m[c]<Math.max(2,q.n*.05),l=all.map((_,c)=>c).filter(c=>!few(x,c)&&!few(y,c)),q=l.filter(c=>!used.has(c)),c=(q.length?q:l).sort((i,j)=>Math.min(x.r[j],y.r[j])-Math.min(x.r[i],y.r[i]))[0];used.add(c);return c};
 return{M,n,of,top,shared};
}

// 木目は横長の絵。柱には縦に回して貼る。n は長さの方向にくり返す数。舟の場面でも使う
export const timber=(image,canvas,tex,once)=>{const mat=map=>new THREE.MeshBasicMaterial({map});return{
 beam:n=>once('beam'+n,()=>{const t=tex(image('u_beam'),1);t.repeat.set(n,1);return mat(t)}),
 post:n=>once('post'+n,()=>{const t=tex(canvas(64,512,(g,w,h)=>{g.rotate(Math.PI/2);g.drawImage(image('u_beam'),0,-w,h,w)}),1);t.repeat.set(1,n);return mat(t)})}};
export function createUnder({el,canvas,tex,sprites:SP,image,font,ink,rim,calm,view,cam,schools,cats,shops,word,dogArt,caption,place,go,up,stairs}){
 const scene=new THREE.Scene(),info=document.getElementById('info'),me={x:0,y:0,yaw:0,pitch:0},hot=[],memo=new Map(),once=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k)};
 scene.background=new THREE.Color('#2c423f');scene.fog=new THREE.Fog('#2c423f',7,19);
 const mat=o=>new THREE.MeshBasicMaterial(o),nick=c=>cats[c].split('・')[0],W=weigh(shops,cats.length),bySchool=schools.map((_,s)=>shops.filter(q=>q.s===s));
 const tile=(n,w,h,u,color='#fff')=>{const t=tex(image(n),1);t.repeat.set(w/u,h/u);return mat({map:t,color})};
 const cut=(n,i,max=420)=>{const e=SP[n][i],k=Math.min(1,max/Math.max(e.w,e.h));return canvas(Math.round(e.w*k),Math.round(e.h*k),(g,w,h)=>{g.imageSmoothingQuality='high';g.drawImage(image(n),e.x,e.y,e.w,e.h,0,0,w,h)})};
 const art=(n,i)=>once(n+i,()=>mat({map:tex(cut(n,i)),alphaTest:.4})),plane=(w,h)=>once(`p${w.toFixed(3)},${h.toFixed(3)}`,()=>new THREE.PlaneGeometry(w,h).translate(0,h/2,0));
 const mesh=(g,m,x=0,y=0,z=0,to=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);to.add(o);return o};
 const thing=(n,i,h,x,y,z,to)=>mesh(plane(h*SP[n][i].w/SP[n][i].h,h),art(n,i),x,y,z,to);
 const box=(w,h,d,c,x,y,z,to)=>mesh(new THREE.BoxGeometry(w,h,d),once('c'+c,()=>mat({color:c})),x,y,z,to);
 const{beam,post}=timber(image,canvas,tex,once),bar=(w,h,d,m,x,y,z,to)=>mesh(once(`b${w},${h},${d}`,()=>new THREE.BoxGeometry(w,h,d)),m,x,y,z,to);
 const shade=(w,x,z,to)=>{const o=mesh(once('sg',()=>new THREE.CircleGeometry(1,20).rotateX(-Math.PI/2)),once('sm',()=>mat({color:ink,transparent:true,opacity:.3,depthWrite:false})),x,.008,z,to);o.scale.set(w,1,w*.42)};
 // 札。色の縁を二重にとる
 const board=(g,x,y,w,h,c,u=4)=>{[[ink,0],[c[0],u],[c[1],u*2.6],['#dbe5c9',u*3.6]].forEach(([q,d])=>{g.fillStyle=q;g.fillRect(x+d,y+d,w-2*d,h-2*d)});g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'};
 const fit=(g,t,w,z)=>{do g.font=`700 ${z}px ${font}`;while(g.measureText(t).width>w&&--z>14);return z};
 const sign=(t,c,icon)=>{const n=[...t].length,w=n*78+(icon!==undefined?150:64),k=canvas(w,132,(g,W,H)=>{board(g,0,0,W,H,c,5);const i=icon!==undefined;if(i)g.drawImage(image('icons'),icon*96,96,96,96,24,20,92,92);fit(g,t,W-(i?160:50),74);g.fillText(t,i?(W+92)/2:W/2,H*.54)});return[k,w/132]};
 // 縦書き。8字以上は2行に分ける
 function strip(g,t,x,y,w,h,c){board(g,x,y,w,h,c,3);const a=[...t.replace(/、/g,'　')],k=a.length>7?Math.ceil(a.length/2):a.length,L=k<a.length?[a.slice(0,k),a.slice(k)]:[a],z=Math.min(L.length>1?(w-44)/2.15:w-50,(h-50)/k);g.font=`700 ${z}px ${font}`;L.forEach((l,j)=>{const X=x+w/2+(L.length>1?(j?-.54:.54)*z:0);l.forEach((q,i)=>{const Y=y+h/2+(i-(k-1)/2)*z;if('ー「」（）…―'.includes(q)){g.save();g.translate(X,Y);g.rotate(Math.PI/2);g.fillText(q,0,0);g.restore()}else g.fillText(q,X,Y)})})}

 // ---- 広間
 const ends=ZONES.map(z=>P+Math.max(...z.rows.map(r=>r.length))*PITCH+1.1),far=Math.max(...ends);
 {const f=mesh(new THREE.PlaneGeometry(far*2,far*2).rotateX(-Math.PI/2),tile('u_floor',far*2,far*2,1.9,'#dfe6dc'));f.position.y=0;mesh(new THREE.PlaneGeometry(far*2,far*2).rotateX(Math.PI/2),tile('w_stone',far*2,far*2,1.6,'#64807a'),0,HI,0)}
 const spot=(z,u,v)=>[z.d[0]*u-z.d[1]*v,z.d[1]*u+z.d[0]*v]; // 広場からの距離 u と、進む向きの左へのずれ v
 const face=(o,x,y,yaw)=>{o.position.set(x,o.position.y,-y);o.rotation.y=yaw;scene.add(o);return o};
 ZONES.forEach((z,k)=>{const L=ends[k]-P,yaw=EYES[k],m=tile(z.wall,L,HI-.42,1.5,'#e8ece0'),low=tile('w_stone',L,.42,.9,'#b9c4b6');
  for(const v of[P,-P]){const[x,y]=spot(z,P+L/2,v),r=yaw+(v>0?Math.PI/2:-Math.PI/2);face(new THREE.Mesh(new THREE.PlaneGeometry(L,HI-.42).translate(0,.42+(HI-.42)/2,0),m),x,y,r);face(new THREE.Mesh(new THREE.PlaneGeometry(L,.42).translate(0,.21,.01),low),x,y,r)}
  const[ex,ey]=spot(z,ends[k],0),b=tex(image('sky_under'));b.repeat.set(.92,.87);b.offset.set(.08,.1);face(new THREE.Mesh(new THREE.PlaneGeometry(P*2,HI).translate(0,HI/2,0),mat({map:b,color:'#b9cbc4'})),ex,ey,yaw);
  // 梁と柱。梁を少し厚くして、柱の面と重ならないようにする（重なると、動いたときに点滅する）
  for(let u=P;u<ends[k]-.2;u+=PITCH){const[x,y]=spot(z,u,0);face(bar(P*2,.15,.2,beam(3),0,HI-.08,0),x,y,yaw);for(const v of[P-.06,.06-P]){const[a,c]=spot(z,u,v);const s=once('block',()=>mat({map:tex(image('u_block'))}));face(bar(.16,HI,.16,post(2),0,HI/2,0),a,c,yaw);face(bar(.23,.12,.23,s,0,HI-.215,0),a,c,yaw);face(bar(.24,.16,.24,s,0,.08,0),a,c,yaw)}}
  // 奥の階段は、地上の小広場の階段に通じる
  const[sx,sy]=spot(z,ends[k]-.35,0),s=new THREE.Group();face(s,sx,sy,yaw);const st=thing('landmarks',1,1.75,0,0,0,s),[c,q]=sign(`地上へ・${nick(z.cat)}`,['#30717c','#c49853']),h=.2;mesh(new THREE.PlaneGeometry(h*q,h),mat({map:tex(c)}),0,1.86,.03,s);hot.push({o:[st],x:sx,y:sy,near:1.7,name:`${nick(z.cat)}の街区へ上がる`,open:()=>up(k)});
  // 頭の上の吊り看板。どちらから見ても読める
  const e=SP.under_props[15],cs=cut('under_props',15),g=cs.getContext('2d');g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';fit(g,z.name,cs.width*.6,cs.height*.34);g.fillText(z.name,cs.width*.5,cs.height*.69);const hm=mat({map:tex(cs),alphaTest:.4}),[hx,hy]=spot(z,P+.02,0);for(const r of[0,Math.PI]){const o=new THREE.Mesh(plane(.62*e.w/e.h,.62),hm),t=r?-.09:.09;o.position.y=1.83;face(o,hx-z.d[0]*t,hy-z.d[1]*t,yaw+r)}
  for(let i=0;i<Math.max(...z.rows.map(r=>r.length));i++)for(const v of[-.98,.98]){const o=new THREE.Sprite(once('lamp',()=>new THREE.SpriteMaterial({map:art('under_props',12).map,alphaTest:.4}))),a=SP.under_props[12],[x,y]=spot(z,P+.05+(i+1)*PITCH,v);o.center.set(.5,1);o.scale.set(.42*a.w/a.h,.42,1);o.position.set(x,HI-.1,-y);scene.add(o)}
 });
 // 広場。明かり取りと、床の方位
 {const c=canvas(512,512,(g,w)=>{g.fillStyle='#bfe6e4';g.fillRect(0,0,w,w);const a=g.createRadialGradient(256,256,20,256,256,360);a.addColorStop(0,'#fbfff2');a.addColorStop(1,'#8ccbd0');g.fillStyle=a;g.fillRect(0,0,w,w);g.fillStyle='#3d534f';for(let i=0;i<=6;i++){g.fillRect(i*83,0,10,w);g.fillRect(0,i*83,w,10)}});mesh(new THREE.PlaneGeometry(2.9,2.9).rotateX(Math.PI/2),mat({map:tex(c),fog:false}),0,HI-.02,0);
  const s=canvas(64,128,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#e8fff455');a.addColorStop(1,'#e8fff400');g.fillStyle=a;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';const b=g.createLinearGradient(0,0,w,0);b.addColorStop(0,'#fff0');b.addColorStop(.5,'#fff');b.addColorStop(1,'#fff0');g.fillStyle=b;g.fillRect(0,0,w,h)}),m=mat({map:tex(s),transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false});for(let i=0;i<4;i++){const o=mesh(new THREE.PlaneGeometry(1.1,HI),m,(i-1.5)*.62,HI/2,(i%2-.5)*.9);o.rotation.set(0,.5+i*.35,.16);o.renderOrder=4}
  const o=mesh(new THREE.PlaneGeometry(1.7,1.7).rotateX(-Math.PI/2),mat({map:tex(cut('icon_cat',14)),alphaTest:.4,color:'#dfe6dc'}),0,.012,0);o.renderOrder=1}

 // ---- 屋台
 const stalls=[];
 function stall(s,x,y,yaw,z){const G=new THREE.Group(),c=rim[s];face(G,x,y,yaw);shade(.85,0,.05,G);
  for(const a of[-.74,.74]){bar(.055,1.5,.055,post(1),a,.75,-.32,G);bar(.055,1.34,.055,post(1),a,.67,.36,G)}
  bar(1.5,.05,.05,beam(1),0,1.2,-.3,G);
  const cv=canvas(1200,560),t=tex(cv),back=mesh(new THREE.PlaneGeometry(1.4,.653),mat({map:t,alphaTest:.3}),0,.86,-.27,G);
  const cloth=canvas(640,256,(g,w,h)=>{for(let i=0;i<10;i++){g.fillStyle=i%2?'#eef3e6':c[0];g.fillRect(i*64,0,64,h)}g.fillStyle='#20302e22';g.fillRect(0,h-16,w,16)}),skirt=canvas(640,80,(g,w,h)=>{for(let i=0;i<10;i++){g.fillStyle=ink;g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64+64,0);g.lineTo(i*64+64,h-34);g.arc(i*64+32,h-34,32,0,Math.PI);g.fill();g.fillStyle=i%2?'#eef3e6':c[0];g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64+64,0);g.lineTo(i*64+60,h-36);g.arc(i*64+32,h-36,28,0,Math.PI);g.fill()}});
  const top=mesh(new THREE.PlaneGeometry(1.66,.8),mat({map:tex(cloth),side:THREE.DoubleSide}),0,1.44,.02,G);top.rotation.x=-Math.PI/2+.28;mesh(new THREE.PlaneGeometry(1.66,.17),mat({map:tex(skirt),alphaTest:.4,side:THREE.DoubleSide}),0,1.25,.41,G);
  const desk=thing('under_props',0,.44,-.17,0,.14,G);thing('under_props',GOODS[s],.4,.5,0,.2,G);
  // 名前の看板。思想の印を添える
  const[k,q]=sign(schools[s],c,s),h=Math.min(.25,1.56/q),nm=mesh(new THREE.PlaneGeometry(h*q,h),mat({map:tex(k)}),0,1.46,.44,G);
  // ほかの思想とくらべて目立つ問題意識を、軒から三つ下げる
  W.top(s).forEach((n,i)=>{const w=.21-i*.02,o=mesh(new THREE.PlaneGeometry(w,w),once('tag'+n,()=>mat({map:tex(canvas(140,140,g=>{board(g,0,0,140,140,['#3d534f','#c49853'],3);g.drawImage(cut('icon_cat',n,112),70-cut('icon_cat',n,112).width/2,70-cut('icon_cat',n,112).height/2)}))})),[-.54,0,.54][i],1.115,.4,G);box(.012,.06,.012,'#734534',o.position.x,1.115+w/2+.02,.39,G)});
  const S={s,x,y,yaw,z,o:[nm,back,desk,top],near:2.5,name:`${schools[s]}の屋台を見る`,open:()=>openStall(S),
   // 短冊に4句。元の店から来たときは、その店の句を先頭に掛ける
   dress(mine){const l=[],T=W.top(s);if(mine)l.push(mine);for(const c of[...T,...T,...W.M[s].map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).map(q=>q[1])]){if(l.length>3)break;const q=bySchool[s].filter(q=>!l.includes(q)&&q.e.cats.includes(c)).sort((a,b)=>[...a.k].length-[...b.k].length||a.i-b.i)[0];if(q)l.push(q)}
    const g=cv.getContext('2d');g.clearRect(0,0,1200,560);l.forEach((q,i)=>strip(g,q.k,1200-(i+1)*296-2,6,282,548,q===mine?['#9c4941','#c49853']:c));t.needsUpdate=true;S.shown=l;S.mine=!!mine}};
  S.dress(null);stalls[s]=S;hot.push(S)}
 // ---- 記号の箱。両どなりに共通して目立つ問題意識を、ガラスの箱に入れて置く
 const cases=[];
 function glass(c,a,b,x,y,yaw){const G=new THREE.Group();face(G,x,y,yaw);shade(.42,0,0,G);const H=.72,bx=thing('under_props',2,H,0,0,0,G),e=SP.icon_cat[c],h=.27*Math.min(1,e.h/e.w),ic=thing('icon_cat',c,h,0,H*.375,.02,G),[k,q]=sign(nick(c),['#3d534f','#c49853']),lb=mesh(new THREE.PlaneGeometry(.15*q,.15),mat({map:tex(k)}),0,H+.12,.02,G);const S={c,a,b,x,y,yaw,o:[bx,ic,lb],near:1.6,name:`${nick(c)}の記号を見る`,open:()=>openCase(S)};cases.push(S);hot.push(S)}
 ZONES.forEach((z,k)=>{const used=new Set();z.rows.forEach((r,j)=>{const v=j?-1.5:1.5,yaw=EYES[k]+(j?Math.PI/2:-Math.PI/2)+Math.PI;r.forEach((s,i)=>{const[x,y]=spot(z,P+1.15+i*PITCH,v);stall(s,x,y,yaw,k);if(i+1<r.length){const[a,b]=spot(z,P+(i+1)*PITCH,v*1.04);glass(W.shared([s],[r[i+1]],used),[s],[r[i+1]],a,b,yaw)}});
  // 列が短い側には長椅子を置く
  for(let i=r.length;i<Math.max(...z.rows.map(q=>q.length));i++){const G=new THREE.Group(),[x,y]=spot(z,P+1.15+i*PITCH,v*1.1);face(G,x,y,yaw);shade(.6,0,0,G);thing('under_props',8,.6,0,0,0,G);thing('under_props',9,.5,.85,0,.02,G)}})});
 {const used=new Set();ZONES.forEach((z,k)=>{const n=ZONES[(k+1)%4],x=(z.d[0]+n.d[0])*1.62,y=(z.d[1]+n.d[1])*1.62;glass(W.shared(z.rows.flat(),n.rows.flat(),used),z.rows.flat(),n.rows.flat(),x,y,Math.atan2(-x,y));Object.assign(cases.at(-1),{an:z.name,bn:n.name})})}

 // ---- 犬
 const dog=new THREE.Sprite(dogArt[12][0]),dp=createDog(0,0);let dv=null;dog.center.set(.5,.1);dog.scale.set(.3,.3,1);scene.add(dog);
 const inArm=(x,y,m)=>ZONES.some((z,k)=>{const u=x*z.d[0]+y*z.d[1],v=Math.abs(x*z.d[1]-y*z.d[0]);return u>=0&&u<=ends[k]-1.15+m&&v<=AISLE+m}),open=(x,y,m=0)=>Math.abs(x)<=1.25+m&&Math.abs(y)<=1.25+m||inArm(x,y,m);
 function dogStep(dt,speed){stepDog(dp,me,speed,false,(x,y)=>open(x,y,.15),dt);dv=dogView(dp,cam.position.x,-cam.position.z,dv);const a=Math.abs(dv),f=dp.step|0,on=dp.moving||dp.turning||dp.v>.2;dog.material=on?[dogArt[f%4],dogArt[16+f%4],dogArt[4+f%4],dogArt[20+f%4],dogArt[8+f%4]][a][dv<0?1:0]:a===4&&dp.idle>.5?dogArt[12][0]:dogArt[24+a][dv<0?1:0];dog.position.set(dp.x,0,-dp.y);dog.visible=Math.hypot(dp.x-me.x,dp.y-me.y)>.3}

 // ---- 読む欄。店の中と同じ枠を使う
 function shut(){info.hidden=true}
 function panel(title,kids){info.replaceChildren(el('button',{className:'x',textContent:'閉じる',onclick:()=>{shut();view.focus()}}),el('h2',{textContent:title}),...kids);info.hidden=false;info.scrollTop=0;caption(null)}
 const icon=c=>el('i',{className:'ic',ariaHidden:'true',style:`background-position:-${c*30}px 0`}),list=l=>el('ul',{},...l.map(q=>el('li',{},el('button',{onclick:()=>go(q)},el('b',{textContent:word(q.id)}),el('span',{textContent:`${q.e.典籍}　${q.e.章句}`})))));
 const src=t=>el('p',{className:'src',textContent:t});
 function openStall(S,cat=null){const l=bySchool[S.s],T=W.top(S.s),shown=cat===null?l:l.filter(q=>q.e.cats.includes(cat)),mine=S.mine?S.shown[0]:null;
  const row=el('div',{className:'issues',role:'group',ariaLabel:'問題意識で選ぶ'},...cats.map((_,c)=>[W.M[S.s][c],c]).filter(q=>q[0]).sort((a,b)=>b[0]-a[0]).map(([n,c])=>{const b=el('button',{title:cats[c],onclick:()=>openStall(S,cat===c?null:c)},icon(c),el('span',{textContent:nick(c)}),el('small',{textContent:n}));b.setAttribute('aria-pressed',cat===c);if(T.includes(c))b.classList.add('top');return b}));
  panel(`${schools[S.s]}の屋台`,[src(`${l.length}の言葉があります。色の濃い記号は、ほかの思想とくらべて目立つ問題意識です。この街に集めた句の中での数です。`),row,...mine&&cat===null?[el('h3',{textContent:'いま来た店の言葉'}),list([mine])]:[],el('h3',{textContent:cat===null?'すべての言葉':`${cats[cat]}の言葉`}),src('選ぶと、その言葉の店の前へ上がります。'),list(shown)])}
 function openCase(S){const names=S.an?[S.an,S.bn]:[schools[S.a[0]],schools[S.b[0]]];
  panel(cats[S.c],[src(`${names[0]}と${names[1]}の、${[S.a,S.b].every(l=>W.of(l).r[S.c]>=1.1)?'どちらでも目立つ':'どちらにも多い'}問題意識です。選ぶと、その言葉の店の前へ上がります。`),...[S.a,S.b].flatMap((l,i)=>{const q=l.flatMap(s=>bySchool[s]).filter(q=>q.e.cats.includes(S.c));return[el('h3',{textContent:`${names[i]}（${q.length}句）`}),list(q.slice(0,12)),...q.length>12?[src(`ほか${q.length-12}句は、屋台で見られます。`)]:[]]})])}

 // ---- 動き
 let on=false,near=null,rest=0,push=0,want=null,bob=0;const ray=new THREE.Raycaster();
 const see=h=>{const dx=h.x-me.x,dy=h.y-me.y;return{d:Math.hypot(dx,dy),a:Math.abs(wrap(Math.atan2(-dx,dy)-me.yaw))}};
 const find=()=>hot.map(h=>({h,...see(h)})).filter(q=>q.d<q.h.near&&q.a<.62).sort((a,b)=>a.d+a.a-b.d-b.a)[0]?.h??null;
 function name(){let k=ZONES.findIndex(z=>me.x*z.d[0]+me.y*z.d[1]>1.7);return k<0?'地下街の広場':`地下街・${ZONES[k].name}`}
 return{scene,me,stalls,cases,ends,weigh:W,open,get hot(){return hot},on:()=>on,shut,
  // 本棚から来たときは、その店の思想の屋台の前に立つ。階段から来たときは、階段を背にする
  enter({shop,arm,at}){on=true;near=null;rest=push=0;want=null;me.pitch=0;shut();stalls.forEach(S=>S.dress(shop&&S.s===shop.s?shop:null));
   if(shop){const S=stalls[shop.s],b=2.1;me.x=S.x+Math.sin(S.yaw)*b;me.y=S.y-Math.cos(S.yaw)*b;me.yaw=wrap(S.yaw)}else if(at){me.x=0;me.y=-.6;me.yaw=0}else{const z=ZONES[arm];[me.x,me.y]=spot(z,ends[arm]-1.5,0);me.yaw=wrap(EYES[arm]+Math.PI)}
   placeDog(dp,me);dv=null;place(name())},
  leave(){on=false;shut();caption(null)},
  back(){if(!info.hidden)shut();else up(null)},
  act(){(near??find())?.open()},
  drag(dx,dy){want=null;me.yaw+=dx*2.3;me.pitch=clamp(me.pitch+dy*1.6,-.6,.6)},
  tap(x,y){ray.setFromCamera(new THREE.Vector2(x,y),cam);const l=hot.flatMap(h=>h.o.map(o=>[ray.intersectObject(o)[0]?.distance??99,h])).sort((a,b)=>a[0]-b[0])[0];if(l&&l[0]<4.2){want=Math.atan2(me.x-l[1].x,l[1].y-me.y);l[1].open()}else shut()},
  tick(dt,i,speed){let m=0;if(i.t||i.p||i.f||i.s)want=null;me.yaw-=i.t*dt*1.9;me.pitch=clamp(me.pitch+i.p*dt*1.1,-.6,.6);
   if(want!==null){const a=wrap(want-me.yaw);me.yaw+=a*Math.min(1,dt*6);if(Math.abs(a)<.004)want=null}
   const v=Math.max(1.1,speed*1.4),s=Math.sin(me.yaw),c=Math.cos(me.yaw),dx=(-s*i.f+c*i.s)*v*dt,dy=(c*i.f+s*i.s)*v*dt;
   if(dx&&open(me.x+dx,me.y)){me.x+=dx;m+=dx*dx}if(dy&&open(me.x,me.y+dy)){me.y+=dy;m+=dy*dy}const now=dt?Math.sqrt(m)/dt:0;
   if(now>.4&&!info.hidden&&i.f>.3)shut();
   // 階段へ向かって進みつづけると、地上へ上がる
   const q=find();push=i.f>.3&&now<.15&&q&&hot.indexOf(q)>=0&&/上がる$/.test(q.name)?push+dt:0;if(push>.35){push=0;q.open();return}
   rest=now>.05||Math.abs(i.t)>.05?0:rest+dt;if(!info.hidden||rest<.45){if(near){near=null;caption(null)}}else if(q!==near){near=q;caption(q?{name:q.name,open:q.open}:null)}
   place(name());dogStep(dt,now);bob+=dt*now*6;
   // 横に長い画面では、少し下がって屋台の全体を入れる
   cam.position.set(me.x,EYE+(calm?0:Math.sin(bob)*.005*Math.min(1,now)),-me.y);cam.rotation.set(me.pitch+.12,me.yaw,0)}};
}
