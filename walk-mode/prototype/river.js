// 時代の舟。前6世紀から現在までの川を下る。川は北へ下るので、左の岸は西（ペルシアから西）、右の岸は東（インドから東）の言葉
// 川は北へ流れる。座標は街と同じで、東が x+、北が y+。川の中心は cx(y) でゆるく曲がる
import * as THREE from 'three';
import {timber} from './under.js';
const B=1.15,GAP=2.1,ROWS=8,HEAD=3.4,EYE=.78,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const ART=['sky_sea','u_beam'],PER=HEAD+GAP*ROWS;
const EAST=new Set(['95-1','95-14','95-16']); // 現代の思想のうち、東アジアの人
export const west=s=>[6,7,11,12,13,15].includes(s.s)||s.s===14&&!EAST.has(s.id);
export const cx=y=>Math.sin(y*.11)*1.1,turn=y=>-Math.atan(Math.cos(y*.11)*.121);
const mix=l=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// 1つの時代に並べる組。同じ主題の句は4組まで向かい合わせ、残りは順不同。
// 岸に出す数は、集めた句のおよそ4割まで（2〜8句）。seen は前に出した回数で、少ない句から選ぶので、句の少ない時代でも乗るたびに入れ替わる
export function choose(l,seen={},n=ROWS){
 const fresh=a=>mix(a).sort((x,y)=>(seen[x.id]||0)-(seen[y.id]||0)),cap=a=>Math.min(n,Math.max(2,Math.ceil(a.length*.4))),E=l.filter(s=>!west(s)),V=l.filter(west),pool=a=>{const q=fresh(a),m=q.length?seen[q[0].id]||0:0;return q.slice(0,Math.max(cap(a),q.filter(s=>(seen[s.id]||0)===m).length))},e=pool(E),w=pool(V),rows=[],used=new Set(),th=s=>s.e.主題.split('・');
 for(const a of e){if(rows.length>=Math.min(4,cap(E),cap(V)))break;const b=w.find(q=>!used.has(q)&&th(q).some(t=>th(a).includes(t)));if(!b)continue;const t=th(b).find(t=>th(a).includes(t));if(rows.some(r=>r.t===t))continue;used.add(a).add(b);rows.push({e:a,w:b,t})}
 const re=e.filter(s=>!used.has(s)),rw=w.filter(s=>!used.has(s)),k=n-rows.length,put=q=>{const o=Array(k).fill(null);mix(o.keys()).slice(0,q.length).forEach((i,j)=>o[i]=q[j]);return o},x=put(re.slice(0,cap(E)-rows.length)),y=put(rw.slice(0,cap(V)-rows.length));
 for(let i=0;i<k;i++)rows.push({e:x[i],w:y[i],t:null});return mix(rows)}

export function createRiver({el,canvas,tex,sprites:SP,image,font,ink,rim,calm,view,cam,eras,shops,word,short,dogArt,caption,place,go,up,seen:look_}){
 const scene=new THREE.Scene(),info=document.getElementById('info'),bar=document.getElementById('sail'),END=eras.length*PER+2,memo=new Map(),once=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k)},mat=o=>new THREE.MeshBasicMaterial(o);
 scene.background=new THREE.Color('#c6dcc3');scene.fog=new THREE.Fog('#c6dcc3',9,40);
 const rep=n=>once('t'+n,()=>tex(image(n),1)),mesh=(g,m,x=0,y=0,z=0,to=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);to.add(o);return o};
 // ---- 空と水。水平線は絵の下から31％にある
 const st=tex(image('sky_sea'),1);st.wrapS=THREE.MirroredRepeatWrapping;st.repeat.set(-4,1);const sky=mesh(new THREE.CylinderGeometry(60,60,84,48,1,true),mat({map:st,side:THREE.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-2;sky.frustumCulled=false;
 const wt=tex(image('pond'),1);wt.repeat.set(60,120);const sea=mesh(new THREE.PlaneGeometry(200,400).rotateX(-Math.PI/2),mat({map:wt}),0,-.09,-END/2);sea.frustumCulled=false;
 // ---- 岸。川の曲がりに沿った帯
 const strip=(v0,h0,v1,h1,n,color,ts=1.7,to=END+5)=>{const p=[],uv=[],ix=[];let i=0;for(let y=-14;y<=to;y+=.7){const c=cx(y);p.push(c+v0,h0,-y,c+v1,h1,-y);uv.push(h0===h1?(c+v0)/ts:0,y/ts,h0===h1?(c+v1)/ts:.1,y/ts);if(i)ix.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2);i++}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);mesh(g,mat({map:rep(n),color,side:THREE.DoubleSide})).frustumCulled=false};
 for(const q of[-1,1]){strip(q*B,-.09,q*B,.02,'w_stone','#cfd6c6');strip(q*B,.02,q*(B+.62),.02,'sand','#f3efd9');strip(q*(B+.62),.02,q*46,.02,'grass','#e6eede')}
 const cut=(n,i,max=420)=>{const e=SP[n][i],k=Math.min(1,max/Math.max(e.w,e.h));return canvas(Math.round(e.w*k),Math.round(e.h*k),(g,w,h)=>{g.imageSmoothingQuality='high';g.drawImage(image(n),e.x,e.y,e.w,e.h,0,0,w,h)})};
 const thing=(i,h,x,y)=>{const e=SP.props[i],o=new THREE.Sprite(once('p'+i,()=>new THREE.SpriteMaterial({map:tex(cut('props',i)),alphaTest:.4})));o.center.set(.5,0);o.scale.set(h*e.w/e.h,h,1);o.position.set(x,.02,-y);scene.add(o)};
 // 西の左岸はオリーブと広葉樹、東の右岸は柳と竹
 for(let y=-8;y<END+3;y+=1.5)for(const q of[-1,1]){const r=Math.random;thing(q>0?r()<.5?0:2:r()<.5?3:1,1.2+r()*.8,cx(y)+q*(B+1.5+r()*1.1),y+r());thing(q>0?r()<.5?0:2:r()<.5?3:1,1.5+r()*.9,cx(y)+q*(B+3.4+r()*3),y+r())}
 // ---- 文字
 const fit=(g,t,w,z)=>{do g.font=`700 ${z}px ${font}`;while(g.measureText(t).width>w&&--z>14);return z},frame=(g,x,y,w,h,c,u,paper)=>{[[ink,0],[c[0],u],[c[1],u*2.6],[paper,u*3.6]].forEach(([q,d])=>{g.fillStyle=q;g.fillRect(x+d,y+d,w-2*d,h-2*d)});g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'};
 const sign=(t,c,z=70)=>{const k=canvas([...t].length*z+70,z*1.7|0,(g,w,h)=>{frame(g,0,0,w,h,c,4,'#dbe5c9');fit(g,t,w-44,z);g.fillText(t,w/2,h*.54)});return[k,k.width/k.height]};
 // 灯籠。縦書きで、8字以上は2行に分ける。下の札に典籍の名
 const lamp=s=>canvas(300,700,(g,W)=>{const c=rim[s.s];g.fillStyle=ink;g.fillRect(28,0,W-56,26);g.fillRect(8,20,W-16,14);frame(g,16,34,W-32,548,c,4,'#fbeec6');const G=g.createRadialGradient(W/2,300,20,W/2,300,330);G.addColorStop(0,'#fff9e2');G.addColorStop(1,'#f3dca2');g.fillStyle=G;g.fillRect(32,50,W-64,516);g.fillStyle=ink;g.fillRect(8,582,W-16,14);
  const a=[...s.k.replace(/、/g,'　')],k=a.length>7?Math.ceil(a.length/2):a.length,L=k<a.length?[a.slice(0,k),a.slice(k)]:[a],z=Math.min(L.length>1?(W-84)/2.15:W-110,490/k);g.font=`700 ${z}px ${font}`;L.forEach((l,j)=>{const X=W/2+(L.length>1?(j?-.54:.54)*z:0);l.forEach((q,i)=>{const Y=308+(i-(k-1)/2)*z;if('ー「」（）…―'.includes(q)){g.save();g.translate(X,Y);g.rotate(Math.PI/2);g.fillText(q,0,0);g.restore()}else g.fillText(q,X,Y)})});
  frame(g,0,612,W,86,c,3,'#dbe5c9');fit(g,short(s.e),W-36,50);g.fillText(short(s.e),W/2,658)});
 // ---- 橋。時代の境にかけ、時代の名を書く
 const{beam,post}=timber(image,canvas,tex,once),stone=()=>once('st',()=>mat({map:rep('w_stone'),color:'#dfe4d6'}));
 eras.forEach((n,i)=>{const y=i*PER+1,G=new THREE.Group(),w=B*2+1.3;G.position.set(cx(y),0,-y);G.rotation.y=turn(y);scene.add(G);for(const q of[-1,1])mesh(new THREE.BoxGeometry(.6,1.72,.9),stone(),q*(B+.35),.86,0,G);mesh(new THREE.BoxGeometry(w,.12,.92),mat({map:rep('plank'),color:'#d8c7a6'}),0,1.76,0,G);
  for(const z of[.43,-.43]){for(const h of[2.12,1.95])mesh(new THREE.BoxGeometry(w,.035,.035),beam(3),0,h,z,G);for(let k=0;k<6;k++)mesh(new THREE.BoxGeometry(.055,.4,.055),post(.5),(k/5-.5)*w,1.98,z,G)}
  const[c,r]=sign(n,['#30717c','#c49853'],84),h=Math.min(.4,2.2/r);mesh(new THREE.PlaneGeometry(h*r,h),mat({map:tex(c)}),0,1.84,.48,G)});
 // ---- 舟。へさきだけが見える
 const boat=new THREE.Group();scene.add(boat);
 {const O=[[.44,.7,.2],[.44,-.5,.2],[.31,-1.05,.24],[0,-1.55,.38]],p=[],uv=[],tri=(...v)=>v.forEach(([x,y,z])=>{p.push(x,y,z);uv.push((x+y)*1.2,z*1.2)}),quad=(a,b,c,d)=>tri(a,b,c,a,c,d),geo=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p.splice(0),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv.splice(0),2));return g};
  for(const q of[-1,1])for(let i=0;i<3;i++){const[a,b,h]=O[i],[c,d,k]=O[i+1];quad([q*a,h,b],[q*c,k,d],[q*c*.8,.04,d*.94],[q*a*.8,.04,b<0?b*.94:b])}mesh(geo(),mat({map:rep('plank'),color:'#b98a72',side:THREE.DoubleSide}),0,0,0,boat);
  for(let i=0;i<3;i++){const[a,b]=O[i],[c,d]=O[i+1];quad([-a*.8,.04,b<0?b*.94:b],[a*.8,.04,b<0?b*.94:b],[c*.8,.04,d*.94],[-c*.8,.04,d*.94])}mesh(geo(),mat({map:rep('plank'),color:'#cbb08a',side:THREE.DoubleSide}),0,0,0,boat);
  // 舟のふちは、木目が長さの方向に流れるように貼る
  const edge=g=>{const t=[0,.9,1.35,1.8],U=[];for(let k=0;k<6;k++){const a=t[k%3],b=t[k%3+1];U.push(a,0,a,1,b,1,a,0,b,1,b,0)}g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g};
  for(const q of[-1,1])for(let i=0;i<3;i++){const[a,b,h]=O[i],[c,d,k]=O[i+1];quad([q*(a-.03),h,b],[q*(a+.04),h,b],[q*(c+(i<2?.04:.02)),k,d-.02],[q*Math.max(0,c-.03),k,d+.03])}mesh(edge(geo()),mat({map:beam(1).map,color:'#e6c4b4',side:THREE.DoubleSide}),0,.004,0,boat);
  for(const q of[-1,1])for(let i=0;i<3;i++){const[a,b,h]=O[i],[c,d,k]=O[i+1];quad([q*(a+.04),h,b],[q*(c+.04),k,d],[q*c*.85,-.09,d*.95],[q*a*.85,-.09,b<0?b*.95:b])}mesh(geo(),mat({map:rep('plank'),color:'#b07a68',side:THREE.DoubleSide}),0,0,0,boat);
  mesh(new THREE.BoxGeometry(.7,.03,.2),beam(1),0,.15,-.62,boat)}
 const dog=new THREE.Sprite(dogArt[12][0]);dog.center.set(.5,.1);dog.scale.set(.32,.32,1);boat.add(dog);dog.position.set(0,.17,-.95);
 // ---- 灯籠を並べる。乗るたびに選び直し、近くのものだけ絵にする
 let rows=[],lamps=[],on=false,u=0,v=0,run=true,yaw=0,pitch=0,calmT=9,clock=0,era=-1,done=false;
 const byEra=eras.map((_,i)=>shops.filter(s=>s.era===i));
 let seen={};try{seen=JSON.parse(localStorage.getItem('ku.sail'))??{}}catch{}
 function lay(){for(const r of rows)hide(r);rows=byEra.flatMap((l,i)=>choose(l,seen).map((r,j)=>({...r,i,y:i*PER+HEAD+(j+.5)*GAP,G:null})));for(const r of rows)for(const s of[r.e,r.w])if(s)seen[s.id]=(seen[s.id]||0)+1;try{localStorage.setItem('ku.sail',JSON.stringify(seen))}catch{}}
 function show(r){const G=r.G=new THREE.Group();scene.add(G);r.o=[];
  for(const[s,q]of[[r.w,-1],[r.e,1]])if(s){const g=new THREE.Group(),x=q*(B+.3);g.position.set(cx(r.y)+x,0,-r.y);g.rotation.y=turn(r.y)-q*.36;mesh(once('post',()=>new THREE.BoxGeometry(.06,1.72,.06)),post(1),q*.3,.86,-.03,g);mesh(once('arm',()=>new THREE.BoxGeometry(.5,.05,.05)),beam(.5),q*.1,1.66,-.03,g);const m=mat({map:tex(lamp(s)),alphaTest:.4}),o=mesh(once('lp',()=>new THREE.PlaneGeometry(.51,1.19)),m,0,1.04,.02,g);o.userData={s,r};r.o.push(o);G.add(g)}
  // 同じ主題で向かい合う組には、綱を渡して主題の札を下げる
  if(r.t){const g=new THREE.Group();g.position.set(cx(r.y),0,-r.y);g.rotation.y=turn(r.y);mesh(once('rope',()=>new THREE.BoxGeometry(B*2+.6,.02,.02)),beam(2),0,1.7,0,g);const[c,k]=sign(r.t,['#9c4941','#c49853'],64);r.tag=mesh(new THREE.PlaneGeometry(.21*k,.21),mat({map:tex(c)}),0,1.62,.02,g);G.add(g)}}
 function hide(r){if(!r.G)return;scene.remove(r.G);for(const o of[...r.o,...r.tag?[r.tag]:[]]){o.material.map.dispose();o.material.dispose()}r.tag?.geometry.dispose();r.G=r.tag=null;r.o=[]}
 function dress(n=1){for(const r of rows){const d=r.y-u,near=d<17&&d>-2.5;if(r.G&&!near)hide(r)}for(const r of rows.filter(r=>!r.G&&r.y-u<17&&r.y-u>-2.5).sort((a,b)=>a.y-b.y).slice(0,n))show(r);lamps=rows.flatMap(r=>r.o||[])}
 // ---- 下の帯。止める、時代を選ぶ
 const stop=el('button',{className:'go',onclick(){run=!run;if(run&&done){lay();jump(0)};mark();view.focus()}}),chips=eras.map((n,i)=>el('button',{textContent:n,onclick(){jump(i);view.focus()}}));
 bar.replaceChildren(el('div',{className:'chips',role:'group',ariaLabel:'時代'},...chips),stop);
 function mark(){stop.textContent=done?'はじめから下る':run?'舟を止める':'舟を進める';const i=Math.max(0,era),b=chips[i],c=b.parentElement;chips.forEach((b,k)=>b.setAttribute('aria-pressed',k===i&&!done));c.scrollLeft=b.offsetLeft-c.offsetLeft-(c.clientWidth-b.offsetWidth)/2;place(done?'川の終わり':eras[i])}
 function jump(i){shut();u=i*PER-2;v=0;run=true;done=false;era=i;yaw=pitch=0;dress(99);mark()}
 // 下の帯に隠れない範囲の真ん中に、景色の中心を合わせる
 function lens(){if(!on)return;const w=view.clientWidth,h=view.clientHeight;cam.setViewOffset(w,h,0,Math.min(bar.offsetHeight,h*.5)/2-8,w,h)}
 // ---- 読む欄
 function shut(){info.hidden=true}
 const part=s=>[el('p',{textContent:s.e.訳文}),el('p',{className:'src',textContent:`${s.e.典籍}　${s.e.章句}　${s.e.日本語?'著者の日本語のまま':'AIによる意訳'}`}),el('button',{textContent:'この言葉の店の前へ行く',onclick:()=>go(s)})];
 function read({s,r}){look_(s);const o=s===r.e?r.w:r.e;info.replaceChildren(el('button',{className:'x',textContent:'閉じる',onclick:()=>{shut();view.focus()}}),el('h2',{textContent:word(s.id)}),...part(s),...o&&r.t?[el('h3',{textContent:`向かいの岸の「${r.t}」: ${word(o.id)}`}),...part(o)]:[],el('p',{className:'src',textContent:`${eras[r.i]}に置いた言葉です。年代には諸説があり、伝承の言葉は、伝えられてきた人の時代に置いています。`}));info.hidden=false;info.scrollTop=0}
 const ray=new THREE.Raycaster();
 return{scene,END,on:()=>on,shut,lens,jump,dress,state:()=>({u,run,era,done,rows}),
  enter(){on=true;caption(null);bar.hidden=false;lay();jump(0);lens()},
  leave(){on=false;shut();bar.hidden=true;cam.clearViewOffset()},
  back(){if(!info.hidden)shut();else up()},
  // いちばん手前の灯籠を読む
  act(){if(!info.hidden){shut();return}const l=lamps.filter(o=>o.userData.r.y-u>.6).sort((a,b)=>a.userData.r.y-b.userData.r.y)[0];if(l)read(l.userData)},
  drag(dx,dy){yaw=clamp(yaw+dx*2.3,-1.5,1.5);pitch=clamp(pitch+dy*1.6,-.5,.6);calmT=0},
  tap(x,y){ray.setFromCamera(new THREE.Vector2(x,y),cam);const h=ray.intersectObjects(lamps)[0];if(h)read(h.object.userData);else shut()},
  tick(dt,i,speed){clock+=dt;const hold=!info.hidden;yaw=clamp(yaw-i.t*dt*1.5-i.s*dt*.8,-1.5,1.5);pitch=clamp(pitch+i.p*dt*1.1,-.5,.6);calmT=Math.abs(i.t)+Math.abs(i.p)+Math.abs(i.s)>.05?0:calmT+dt;if(calmT>2.5&&!hold){const k=1-Math.min(1,dt*1.2);yaw*=k;pitch*=k}
   // 前へ押すと速く、後ろへ押すと戻る
   const want=hold||!dt?0:Math.abs(i.f)>.1?i.f*(i.f>0?3:2):run&&!done?speed:0;v+=(want-v)*Math.min(1,dt*2.5);u=clamp(u+v*dt,-2,END);
   if(u>=END-.05&&!done&&v>0){done=true;run=false;mark()}else if(done&&u<END-1){done=false;mark()}
   const n=clamp(Math.floor((u+2.4)/PER),0,eras.length-1);if(n!==era){era=n;mark()}dress();
   const x=cx(u),t=turn(u),b=calm?0:Math.sin(clock*1.3)*.012,s=t*.8;boat.position.set(x,b,-u);boat.rotation.set(calm?0:Math.sin(clock*1.1)*.008,t,calm?0:Math.sin(clock*.9)*.014);if(!calm)wt.offset.set(Math.sin(clock*.2)*.02,-clock*.012);sky.position.set(x,EYE+42-84*.31,-u);
   cam.position.set(x-Math.sin(t)*-.35,EYE+b,-u+Math.cos(t)*.35);cam.rotation.set(pitch+.02,s+yaw,0)}};
}
