/* Pace · drawing units, y down, clockwise degrees. The hip is the body pivot. */
(function(P){
'use strict';
const R=Math.PI/180,{cos,sin,hypot,abs,atan2,sqrt}=Math,
 cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),L=(a,b,t)=>a+(b-a)*t,
 sm=t=>(t=cl(t))*t*(3-2*t),pair=f=>[f(-1,0),f(1,1)],
 vec=(x,y,a=0)=>({x,y,a}),rot=(x,y,a)=>vec(x*cos(a*R)-y*sin(a*R),x*sin(a*R)+y*cos(a*R)),
 add=(p,q)=>vec(p.x+q.x,p.y+q.y),at=(p,x,y)=>add(p,rot(x/p.sy,(y-85)*p.sy,p.r)),
 shoulder=(p,m)=>at(p,m*(23-4*abs(p.turn)),45),hip=(p,m)=>at(p,m*p.hip+4*p.turn,85),
 angle=(p,q)=>atan2(q.y-p.y,q.x-p.x)/R,dist=(p,q)=>hypot(q.x-p.x,q.y-p.y),
 norm=a=>a-360*Math.round(a/360),lerpA=(a,b,t)=>a+norm(b-a)*t,
 set=(e,o)=>{let a=e._pace||(e._pace={});for(let k in o)if(a[k]!==o[k])e.setAttribute(k,a[k]=o[k]);return e},
 node=(g,n,o)=>{let e=document.createElementNS('http://www.w3.org/2000/svg',n);if(g)g.appendChild(e);return set(e,o)},
 grip=(x,y,a=0,done='#F0A040',open='#F5C995',b=0)=>({x,y,a,done,open,b,hand:'grip'}),
 arm=(x,y,b=0,hand='mitt',a)=>({x,y,b,hand,a}),
 sole=(x,y,a=0)=>({x,y,a,sole:true}),
 foot=(x,y=0,a=0,dir=1,plant=y===0)=>({x,y,a,dir,plant}),
 names='asleepSit yawn stretch look hello plateBoth toastBite chew peek ringSit ringHang'.split(' ');
function pose(name='look',o={}){
 const p={name,x:0,y:-35.4,r:0,h:0,turn:0,sy:1,hip:16,ears:[0,0],look:[0,0],mouth:'smile',mo:1,
  feet:pair(m=>foot(m*20,0,0,m)),arms:pair(m=>arm(m*44,-34,-m*11))};
 const body=(x,y,r,h,turn=0,sy=1)=>Object.assign(p,{x,y,r,h,turn,sy}),
 sit=(x=0,y=-18)=>{body(x,y,0,3,.1);p.front=true;p.feet=pair(m=>sole(x+m*27,y+17,m*13))},
 local=(x,y,...args)=>{let q=at(p,x,y);return arm(q.x,q.y,...args)},
 open=(x,y,b,a)=>arm(x,y,b,'open',a),
 tired=()=>{p.r=7;p.h=15;p.shut='down';p.ears=[9,15];p.arms=[local(-15,81,19),local(39,35,25)]},
 eat=()=>{p.plate={x:0,y:p.y-10,food:1};p.arms=pair(m=>arm(m*55,p.plate.y,-m*16,'dish',0));p.look=[1,2]};
 switch(name){
 case 'asleepSit':sit();tired();break;
 case 'yawn':body(0,-36,-4,-12,-.08,1.04);p.arms=[arm(-42,-89,-29),arm(43,-33,-13)];p.shut='down';p.mouth='open';p.mo=1.55;p.ears=[-12,12];break;
 case 'stretch':body(0,-37,-3,-7,0,1.04);p.arms=[open(-77,-104,-15,-37),open(58,-146,25,15)];p.shut='down';break;
 case 'hello':body(0,-35,-3,-6,.12);p.arms=[arm(-37,-38,19),open(76,-109,29,14)];break;
 case 'look':p.h=-2;p.turn=.14;break;
 case 'plateBoth':p.h=4;eat();break;
 case 'toastBite':case 'chew':{
  const c=name==='chew';body(0,-35,c?-2:2,c?-5:6,.3);eat();p.plate.x=-17;p.plate.taken=1;p.arms[0].x=-66;
  p.arms[1]=arm(c?64:35,c?-69:-72,24,'toast');p.toast={a:c?10:-14,bitten:c};p.mouth=c?'chew':'open';
  if(c){p.shut='up';p.puff=1}break}
 case 'peek':p.y=50;p.h=-3;p.peek=1;p.paws=[1,1];p.arms=pair(m=>arm(m*44,50));p.feet=pair(m=>foot(m*20,85));break;
 case 'ringSit':
  sit(0,72);p.seat=vec(0,92);
  p.arms=[grip(-92,0,90,'','',-9),arm(40,67,-9)];p.look=[1,1];break;
 case 'ringHang':p.front=true;break;
 }
 return Object.assign(p,o);
}
/* Two links with equal reach. Outward bend is the signed altitude of the elbow. */
function ik(j,e,l,side=1){
 const d=dist(j,e)||.001,h=sqrt(Math.max(0,l*l-d*d/4))*side/d;
 return vec((j.x+e.x)/2-(e.y-j.y)*h,(j.y+e.y)/2+(e.x-j.x)*h)
}
function joint(j,e,b){return ik(j,e,hypot(dist(j,e)/2,b),Math.sign(b))}
function mix(a,b,t){
 if(t<=0)return a;if(t>=1)return b;
 const pick=(u,v)=>t<.5?u:v,n=(x,y)=>L(x,y,t),p={...pick(a,b)};
 for(let k of ['x','y','r','h','sy','turn','hip','mo'])p[k]=n(a[k],b[k]);
 for(let k of ['ears','look','belly'])p[k]=pair((m,i)=>n(a[k]?.[i]||0,b[k]?.[i]||0));
 const link=(j,u,b,k,v,c,o)=>{
  const a=angle(j,u),d=angle(k,v),A=joint(j,u,b),B=joint(k,v,c),
   /* Keep both links on the same revolution through a folded elbow. */
   r=lerpA(a,d,t),bend=n(norm(angle(j,A)-a),norm(angle(k,B)-d)),l=n(dist(j,A),dist(k,B));
  return add(add(o,rot(l,0,r+bend)),rot(l,0,r-bend))
 };
 for(let k of ['arms','feet'])p[k]=pair((m,i)=>{
  const hand=k==='arms',j=hand?shoulder:hip,u=a[k][i],v=b[k][i],z={...pick(u,v)},J=j(a,m),K=j(b,m),O=j(p,m);
  if(hand){z.b=n(u.b,v.b);if(u.a!=null&&v.a!=null)z.a=lerpA(u.a,v.a,t)}
  else z.a=lerpA(u.a,v.a,t);
  if(dist(u,v)<.001)return z;
  const E=link(J,u,hand?u.b:6*m,K,v,hand?v.b:6*m,O);
  z.x=E.x;z.y=E.y;
  if(!hand){z.plant=false;if(!u.sole&&!v.sole)z.y=Math.min(z.y,Math.max(u.y,v.y))}
  if(hand&&u.hand==='grip'&&v.hand==='grip'&&u.a===v.a){z.x=n(u.x,v.x);z.y=n(u.y,v.y)}
  return z
 });
 if(a.bell!=null&&b.bell!=null)p.bell=lerpA(a.bell,b.bell,t);
 for(let k of ['plate','toast'])if(a[k]&&b[k])for(let key of ['x','y','a','k','taken','food'])if(Number.isFinite(a[k][key]+b[k][key]))p[k]={...p[k],[key]:n(a[k][key],b[k][key])};
 return p
}
function move(p,x,y,a=0){
 const q=v=>{let u=rot(v.x,v.y,a);return {...v,x:x+u.x,y:y+u.y,a:v.a==null?undefined:v.a+a}};
 let z={...q(p),r:p.r+a,arms:p.arms.map(q),feet:p.feet.map(f=>({...q(f),surface:(f.surface||0)+a}))};
 if(p.bellAt)z.bellAt=q(p.bellAt);
 if(p.plate)z.plate=q({...p.plate,a:p.plate.a||0});
 if(p.bell!=null)z.bell+=a;
 if(p.toast)z.toast=p.toast.x==null?{...p.toast,a:p.toast.a+a}:q(p.toast);
 if(p.seat)z.seat=q(p.seat);
 return z
}
const G='#8E98A4',SH='#7B8591',LT='#C9CFD6',INK='#1A1A1E',AM='#F0A040',WHITE='#FAF8F5',
 HEAD='M0-35C21-35 33-25 37-7C43 17 29 36 0 36C-29 36-43 17-37-7C-33-25-21-35 0-35Z',
 BODY='M-18 20C-30 31-37 54-37 73C-37 94-21 102 0 102C21 102 37 94 37 73C37 54 30 31 18 20Z',
 path=(e,d,fill=G)=>node(e,'path',{d,fill}),line=(e,d,stroke=INK,w=4)=>set(path(e,d,'none'),{stroke,'stroke-width':w,'stroke-linecap':'round'}),
 oval=(e,x,y,rx,ry,fill=G)=>node(e,'ellipse',{cx:x,cy:y,rx,ry,fill}),group=e=>node(e,'g'),
 show=(e,b)=>{let d=b?'':'none';if(e.style.display!==d)e.style.display=d},
 num=x=>Math.round(x*100)/100,T=(e,x,y,r=0,s=1,h=s)=>set(e,{transform:'translate('+num(x)+' '+num(y)+') rotate('+num(r)+') scale('+s+' '+h+')'}),
 box=(q,w,h=w)=>[q.x-w,q.y-h,q.x+w,q.y+h],
 union=(...bs)=>bs.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]),
 place=(e,g)=>{if(e.parentNode!==g)g.appendChild(e)};
let id=0;
function clip(g,d){let key='pc'+ ++id;path(node(g,'clipPath',{id:key}),d);return set(group(g),{'clip-path':'url(#'+key+')'})}
function fingers(g){
 for(let i of [-1,0,1])line(g,'M'+(9.1*i)+' '+(i?-3.05:-4.25)+'V'+(i?2.05:3.25),G,10.3);
 line(g,'M-4.55 1V5.8M4.55 1V5.8',SH,1.6)
}
function face(g,layers){
 const ears=pair(()=>{let e=group(g);oval(e,0,0,22.5,23.5);return [e,oval(e,0,.5,12,13,LT)]});
 path(g,HEAD);let mask=clip(g,HEAD),muzzle=oval(mask,0,22,18.5,11,WHITE),band=line(mask,'',AM,13.5),puff=oval(g,0,0,7,7,WHITE);
 let eyes=pair(()=>{let e=group(g);oval(e,0,0,7.4,9.2,INK);oval(e,-2.3,-3.4,2.7,2.7,'white');return [e,line(g,'')]});
 let mouth=group(g),smile=line(mouth,'M-7.5 23Q0 30.6 7.5 23',INK,4.4),gap=oval(mouth,0,26,6,6,INK),tongue=oval(mouth,0,29,3.5,2,'#C98A80'),
 nose=path(g,'M0-7.5C7.2-7.5 10.5-2 11.6 4.5C12.7 12.3 7.8 17 0 17C-7.8 17-12.7 12.3-11.6 4.5C-10.5-2-7.2-7.5 0-7.5Z',INK);
 if(layers)layers.face={eyes,smile,gap,tongue};
 return (p,headAt)=>{
  let t=cl(p.turn,-1,1),c=cos(t*20*R),s=sin(t*20*R),my=30*s,open=p.mouth==='open',o=open?cl(p.mo,0,1.6):0,round=p.mouth==='o',chew=p.mouth==='chew';
  T(nose,s*34,0);T(mouth,my,0);show(smile,!open&&!round);show(gap,open||round);show(tongue,open);
  T(smile,0,chew?5:0,0,chew?.76:1,chew?.85:1);set(gap,{cy:25+o*2,rx:round?3.7:5+o*1.4,ry:round?4.3:2.5+o*4.6});set(tongue,{cy:26.6+o*4.35,ry:o*1.85});
  set(muzzle,{cx:my,cy:22+o*2,ry:11+o*4});show(puff,p.puff);if(p.puff)T(puff,my+13*Math.sign(p.puff),23,0,abs(p.puff));
  set(band,{d:'M-50 -10Q'+14*t+' -31 50 -10'});
  return pair((m,i)=>{
   let far=Math.max(0,t*m),a=cl(p.ears[i],-22,22),q=rot(m*42*c-8*s-m*30,-14,a);q.x+=m*30;
   T(ears[i][0],q.x,q.y,a,1-.16*far,1);set(ears[i][1],{cx:m-3*t});
   let [e,l]=eyes[i],v=cl(p.lids?.[i]??p.eye??1),shut=p.shut||v<.44,x=m*22*c+27*s,fx=1-.14*far,safe=(u,w)=>34*s+m*Math.max(w,m*(u-34*s));
   show(e,!shut);show(l,shut);
   if(shut){set(l,{d:shut==='up'?'M-7.6 8Q0-3 7.6 8':'M-7.6 3Q0 12 7.6 3'});T(l,safe(x,21.7),0,0,fx*.95,1)}
   else T(e,safe(x+cl(p.look[0],-2.6,2.6),13+7.4*fx),4+cl(p.look[1],-2,2),0,fx,v);
   return box(headAt(q.x,q.y),23.6/Math.min(1,p.sy),24*Math.max(1,p.sy))
  })
 }
}
/* Quadratic silhouettes with normal offsets, radial shoulder and little cuff. */
function limb(g){
 let e=path(g,''),cap=oval(g,0,0,10,10),end=oval(g,0,0,1,1);
 return (j,k,f,w,v,color=G)=>{
  let a=angle(j,k),b=angle(k,f),m=angle(j,f),pt=(q,r,d)=>{let h=add(q,rot(0,r,d));return num(h.x)+' '+num(h.y)};
  T(cap,j.x,j.y,0,w/10);set(cap,{fill:color});T(end,f.x,f.y,0,v);set(end,{fill:color});
  let h=(w+v)/2;
  set(e,{fill:color,d:'M'+pt(j,w,a)+'Q'+pt(k,h,m)+' '+pt(f,v,b)+'L'+pt(f,-v,b)+'Q'+pt(k,-h,m)+' '+pt(j,-w,a)+'Z'});
  return union(box(j,w),box(f,v),box({x:(j.x+2*k.x+f.x)/4,y:(j.y+2*k.y+f.y)/4},h))
 }
}
const shoe=[];
for(let i=0;i<=48;i++){
 const t=i/48,u=1-t,f=(a,b,c,d)=>u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;
 shoe.push([f(14,19,17,9),f(-4,1.4,8.4,8.4)],[f(-9,-16,-17,-10),f(8.4,8.4,-3.6,-7)])
}
function leg(g){
 let body=limb(g),e=group(g),pad=group(e),step=group(e);
 path(step,'M-10-7C-3-10.5 8-10 14-4C19 1.4 17 8.4 9 8.4H-9C-16 8.4-17-3.6-10-7Z','inherit');
 line(step,'M6.8 3.4L6.2 7M12 2.4V6',SH,1.8);
 path(pad,'M0-15C9-15.4 13-8.6 12.4-.6C12 8.4 7.4 14.4 0 14.4C-7.4 14.4-12 8.4-12.4-.6C-13-8.6-9-15.4 0-15Z','inherit');
 path(pad,'M0-3.6C5.6-3.6 7.6.4 7 4C6.4 8.4 3.6 10.2 0 10.2C-3.6 10.2-6.4 8.4-7 4C-7.6.4-5.6-3.6 0-3.6Z',LT);
 for(let i of [-1,0,1])oval(pad,6.6*i,i?-7.6:-10,2.8,2.8,LT);
 return (p,f,m,far)=>{
  let j=hip(p,m),u=f.sole,dir=f.dir||1,a=f.a,color=far?'#828D99':G;
  let tilt=a-(f.surface||0),pivot=9*Math.sign(tilt),s=sin(tilt*R),c=cos(tilt*R),base=8.4*c+9*abs(s);
  // Keep the curved toe and heel tangent to the floor during roll.
  let depth=base;if(tilt&&!u)for(let q of shoe)depth=Math.max(depth,q[0]*dir*s+q[1]*c);
  let q=u?f:add(f,rot(pivot*(1-c)+8.4*s,-depth,f.surface||0)),end=add(q,rot(0,-4,a)),d=dist(j,end),
  k=ik(j,end,Math.max(d/2+.05,Math.min(16,d*.5+4)),p.shade?-Math.sign(p.turn||1):-m);
  set(e,{fill:color});T(e,q.x,q.y,a,u?1:dir,1);show(step,!u);show(pad,u);
  return union(body(j,k,end,p.shade?11:13,9.2,color),box(q,u?13:17,u?15:9+9*abs(sin(a*R))))
 }
}
function sleeve(g,top){
 let body=limb(g),cuff=path(g,'M-3.8-8.7Q-5.4 0-3.8 8.7Q0 10 3.8 8.7Q2 0 3.8-8.7Q0-10-3.8-8.7',AM),
 mitt=group(g),soft=oval(g,0,0,9,9),wave=group(g),palm=group(g),rail=group(palm),tips=group(top);
 path(mitt,'M-7-8C1-10.6 10-8.6 11.6-2.6C12.8 3.4 8 8.8 0 9.2C-6 9.4-9.4 5-9.6 0C-9.8-4-9.4-7-7-8Z');
 line(mitt,'M6.4-2.6L10.4-2.2M5.8 2.8L9.6 3.6',SH,1.7);
 oval(wave,0,0,10.6,10.4);
 for(let i of [-1,0,1]){let x=i*7,y=i?-15:-18.5;line(wave,'M'+i*4+' -6L'+x+' '+y,G,8);oval(wave,x,y+1,2.3,2.3,LT)}oval(wave,0,0,6.3,6,LT)
 path(palm,'M-12-3H12V5C12 13 6 14 0 14S-12 13-12 5Z');palm.appendChild(rail);
 let left=path(rail,'M-20-5H0V5H-20Z'),right=path(rail,'M0-5H20V5H0Z');fingers(tips);
 return (p,m,i,contacts)=>{
  let f=p.arms[i],j=shoulder(p,m),k=joint(j,f,f.b),a=angle(k,f),type=f.hand,hold=type==='grip',bar=type==='bar',
  open=type==='open',dish=type==='dish'||type==='toast',size=hold?16:open?22:12,
  ang=bar?p.bell??0:f.a??(open?a+90:a),t=cl(1-(bar?18:13)/(2*dist(k,f)||1),.48,.89),z=(x,y)=>vec(L(x.x,y.x,t),L(x.y,y.y,t)),
  u=z(j,k),v=z(k,f),q=z(u,v),b=body(j,k,f,10.6,7.9);
  T(cuff,q.x,q.y,angle(u,v));show(mitt,!open&&!hold&&!bar&&!dish);show(soft,dish);if(dish)T(soft,f.x,f.y);show(wave,open);show(palm,hold||bar);show(tips,hold||bar||dish);
  if(open)T(wave,f.x,f.y,ang);
  else if(hold||bar){
   T(palm,f.x,f.y,ang,bar?.73:1);T(tips,f.x,f.y,ang,bar?.73:1);
   show(rail,hold&&f.done);if(hold){if(f.done){set(left,{fill:f.done});set(right,{fill:f.open})}contacts.push(contact('paw',f))}
  }else{T(mitt,f.x,f.y,ang);if(dish)T(tips,f.x,f.y,type==='toast'?78:-m*78,type==='toast'?.7:.61)}
  return union(b,box(f,size))
 }
}
function contact(kind,f){return {kind,x:f.x,y:f.y,lineX:f.lineX??f.x,lineY:f.lineY??f.y}}
function rig(parent,layers){
 const root=group(parent),back=group(root),low=group(root),torso=group(root),high=group(root),arms=group(root),head=group(root),items=group(root),top=group(root),over=group(parent);
 let behind=pair(()=>group(back)),legs=pair(()=>group(low)),legDraw=legs.map(leg),armDraw=behind.map(g=>sleeve(g,top)),drawFace=face(head,layers),
 plate=P.prop(items,'plate'),toast=P.prop(items,'toast'),bell=P.prop(items,'bell');
 path(torso,BODY);let mask=clip(torso,BODY),belly=path(mask,'M0 38C13 38 24 53 24.5 71C25 88 14 96 0 96C-14 96-25 88-24.5 71C-24 53-13 38 0 38Z','#EDEFF2'),shadow=set(path(mask,HEAD,SH),{opacity:.55});
 let peeks=pair(()=>{let e=group(over);fingers(e);return e}),port=clip(parent,'M-125-200H125V0H-125Z');
 // The narrow layout poses the drawing once and pivots these same groups.
 if(layers)Object.assign(layers,{head,legs,sleeves:behind,tips:[...top.children],items:[...items.children]});
 return function koala(p){
  let contacts=[],props=[],boxes=[],t=p.turn,sy=cl(p.sy,.86,1.1),r=p.r;
  if(p.sy!==sy)p={...p,sy};
  const neck=at(p,0,30),hs=p.headSy??cl(sy,.96,1.04);
  let headAt=(x,y)=>{let u=rot(x,y-30,p.h);return add(neck,rot(u.x/hs,u.y*hs,r))},q=headAt(0,0);
  place(root,p.peek?port:parent);show(over,p.peek);show(top,!p.peek);show(torso,!p.peek);show(arms,!p.peek);show(back,!p.peek);show(low,!p.peek);show(high,!p.peek);
  if(p.peek){pair((m,i)=>{let h=p.paws[i];show(peeks[i],h>.08);if(h>.08)T(peeks[i],m*47,2*h,m*4,.87+.13*h,h*1.24)});place(over,parent)}
  let world='translate('+p.x+' '+p.y+') rotate('+r+') scale('+1/sy+' '+sy+') translate(0 -85)';
  set(torso,{transform:world});set(head,{transform:'translate('+neck.x+' '+neck.y+') rotate('+r+') scale('+1/hs+' '+hs+') rotate('+p.h+') translate(0 -30)'});set(shadow,{transform:'translate(0 6) rotate('+(p.h-2)+' 0 30)'});
  let lag=p.belly||[0,0];T(belly,7*t+cl(lag[0],-3,3),cl(lag[1],-3,3),0,1-.12*abs(t),1);
  let headBox=union(box(q,39/hs,36*hs),...drawFace({...p,sy:hs},headAt));boxes.push(headBox);
  if(p.peek){
   if(headBox[1]>=0)boxes.length=0;else headBox[3]=Math.min(0,headBox[3]);
   p.paws.forEach((h,i)=>{if(h>.08)boxes.push(box(vec(i?47:-47,2*h),15,12*h))});
   return {boxes,contacts,props,center:q}
  }
  let l=p.front?high:low,far=t<0?0:1;
  legs.forEach(e=>place(e,l));if(l.firstChild!==legs[far])l.insertBefore(legs[far],l.firstChild);
  const feet=pair((m,i)=>{let f=p.feet[i];if(f.plant)contacts.push(contact('foot',f));return legDraw[i](p,f,m,p.shade&&i===far)});
  if(p.seat)contacts.push(contact('seat',p.seat));
  boxes.push(union(box(at(p,0,61),39/sy,43*sy),...feet));
  pair((m,i)=>{let a=p.arms[i],wide=m*(a.x-p.x)>39&&a.hand!=='toast';
   place(behind[i],!a.over&&(wide||p.shade&&i===far&&a.hand==='mitt'&&p.name!=='push')?back:arms);boxes.push(armDraw[i](p,m,i,contacts))});
  let f=p.arms[1],b=p.toast;
  props.push(...plate(p.plate||null),...bell(p.bellAt||(p.bell!=null?{x:f.x,y:f.y,a:p.bell}:null)));
  let pos=b?.mouth?headAt(10*t,38):vec(f.x-11,f.y-8);
  props.push(...toast(b?{x:pos.x,y:pos.y,...b}:null));
  return {boxes,props,contacts,center:at(p,0,51)}
 }
}
Object.assign(P,{node,set,rig,pose,names,arm,foot,sole,grip,at,shoulder,hip,ik,move,mix,rot,cl,sm,lerp:L,union});
})(window.Pace={});

(function (P){
'use strict';
const {node,set}=P;
const amber='#F0A040',pale='#F5C995';
const radians=Math.PI / 180;
function transform({x=0,y=0,a=0,k=1,mirror=false}){
 return `translate(${x} ${y}) rotate(${a}) scale(${mirror?-k:k} ${k})`;
}
function box([l,t,r,b],{x=0,y=0,a=0,k=1}){
 const c=Math.cos(a*radians)*k,s=Math.sin(a*radians)*k;
 const w=((r-l)*Math.abs(c)+(b-t)*Math.abs(s)) / 2;
 const h=((r-l)*Math.abs(s)+(b-t)*Math.abs(c)) / 2;
 const cx=x+((l+r)*c-(t+b)*s) / 2;
 const cy=y+((l+r)*s+(t+b)*c) / 2;
 return [cx-w,cy-h,cx+w,cy+h];
}

const circle=(r,x=0,y=0,dir=0)=>`M${x + r},${y}a${r},${r} 0 1 ${dir} ${-2 * r},0a${r},${r} 0 1 ${dir} ${2 * r},0Z`;
function shell(r,inner,offset,angle){
 const outer=circle(r);
 if(!inner||offset>=r+inner) return outer;
 if(inner>=r+offset) return '';
 const c=Math.cos(angle),s=Math.sin(angle);
 if(offset+inner<=r) return outer+circle(inner,offset*c,offset*s,1);
 const x=(offset*offset+r*r-inner*inner) / (2*offset);
 const y=Math.sqrt(Math.max(0,r*r-x*x));
 const p=[x*c+y*s,x*s-y*c],q=[x*c-y*s,x*s+y*c];
 return `M${p}A${r},${r} 0 ${+(x > 0)} 0 ${q}A${inner},${inner} 0 ${+(x > offset)} 1 ${p}Z`;
}

const crust='C10,-17 19,-16 15,-7L16,11Q16,15 12,15H-12Q-16,15 -16,11Z';
const crumb='C8,-14 16,-13 12,-7L13,10Q13,12 11,12H-11Q-13,12 -13,10Z';
function egg(parent,x=0,y=0,a=0,k=1){
 const g=node(parent,'g',{transform:transform({x,y,a,k})});
 node(g,'path',{d:'M-10,-3C-10,-8 -4,-10 1,-9C7,-10 9,-6 10,-3C14,1 10,7 6,8C0,11 -6,8 -9,6C-13,4 -13,0 -10,-3Z',fill:'#FFFCF6'});
 node(g,'circle',{cx:1,cy:-.7,r:5.4,fill:'#F6AC30'});
 node(g,'ellipse',{cx:-.6,cy:-2.5,rx:1.7,ry:.9,fill:'#FFD887'});
 return g;
}
function toast(g){
 const edge=node(g,'path',{fill:'#AA6D35'});
 const middle=node(g,'path',{fill:'#E5AE62'});
 egg(g,1.1,.1,-7,.87);
 return ({bitten})=>{
  set(edge,{d:(bitten?'M-15,-7Q-9,-5 -8,-10Q-2,-10 -2,-16L0,-17':'M-15,-7C-19,-17 -9,-17 0,-17')+crust});
  set(middle,{d:(bitten?'M-12,-7Q-8,-6 -7,-10Q-3,-10 -2,-14H0':'M-12,-7C-16,-14 -7,-14 0,-14')+crumb});
  return [[-16.3,-17,16.3,15]];
};
}
function meal(g){
 egg(g,-20,7,-10,.83);egg(g,8,8,12,.83);
 const slice=(x,y,a)=>{
  const group=node(g,'g',{transform:transform({x,y,a,k:.83})});
  toast(group)({});
  return group;
};
 slice(-24,-12,-8);const right=slice(6,-11,5);
 const apple=node(g,'g',{transform:'translate(36 -7)'});
 node(apple,'path',{d:'M0,-8Q1,-15 5,-16',fill:'none',stroke:'#815226','stroke-width':2.2,'stroke-linecap':'round'});
 node(apple,'path',{d:'M0,-8C-5,-11 -12,-10 -12,-2C-12,5 -8,11 -3,11Q0,10 2,11C8,13 12,5 12,-2C12,-10 6,-11 0,-8Z',fill:'#E9AA31'});
 node(apple,'path',{d:'M-9,-4Q-9,-8 -4,-7Q-2,-7 -3,-5Q-6,-3 -7,0Q-9,1 -9,-4Z',fill:'#F7CF69'});
 const bounds=[[-40,-29,-8,3],[-10,-27,21,3],[-32,-4,-8,17],[-5,-3,20,18],[24,-25,49,5]];
 return taken=>{
  set(right,{opacity:taken?0:1});
  return taken?bounds.filter((_,i)=>i!==1):bounds
 };
}

function plate(g){
 const flat=node(g,'g',{transform:'scale(1 .32)'});
 node(flat,'circle',{r:58,cy:9.375,fill:'#C9C1B3'});
 node(flat,'circle',{r:58,fill:'#FFFDFC'});
 node(flat,'ellipse',{cy:1,rx:39.27,ry:36.72,fill:'#E9E8E4'});
 node(flat,'path',{d:shell(58,51,0,0),'fill-rule':'evenodd',fill:'#DBD4C9'});
 const food=meal(node(g,'g',{}));
 return o=>[[-58,-18.56,58,21.56],...food(o.taken)];
}

// The score uses the same path radius and stroke centre as the seat.
function disc(g){
 const rim=node(g,'path',{'fill-rule':'evenodd'});
 const done=node(g,'path',{stroke:amber,fill:'none','stroke-width':9.6,'stroke-linecap':'round'});
 return ({inner,offset,angle,open=pale,arc})=>{
  set(rim,{d:shell(96.8,inner,offset,angle*radians),fill:open});
  set(done,{opacity:arc?1:0});
  if(arc){
   const a=arc*2*Math.PI;
   set(done,{d:arc===1?'M0,-92A92,92 0 1 1 0,92A92,92 0 1 1 0,-92':`M0,-92A92,92 0 ${+(arc>.5)} 1 ${92*Math.sin(a)},${-92*Math.cos(a)}`})
  }
  return [[-96.8,-96.8,96.8,96.8]];
 };
}
function bell(g){
 node(g,'rect',{x:-17,y:-2.5,width:34,height:5,rx:2.5,fill:'#525256'});
 for(const sign of [-1,1]){
  const end=node(g,'g',{transform:`scale(${sign} 1)`});
  node(end,'rect',{x:10,y:-7,width:5,height:14,rx:2,fill:'#616166'});
  node(end,'rect',{x:13,y:-11,width:8,height:22,rx:2.6,fill:'#343438'});
}
 return ()=>[[-21,-11,21,11]];
}
function support(g){
 const line=node(g,'path',{fill:'none'});
 return ({w=120,width=9.6,fill=amber,cap=true})=>{
  set(line,{d:`M0,0H${w}`,stroke:fill,'stroke-width':width,'stroke-linecap':cap?'round':'butt'});
  const q=width / 2,end=cap?q:0;
  return [[Math.min(0,w)-end,-q,Math.max(0,w)+end,q]];
};
}
function stars(g){
 const d='M0,-1L.26,-.32L.98,-.31L.42,.15L.6,.82L0,.43L-.6,.82L-.42,.15L-.98,-.31L-.26,-.32Z';
 const stars=[node(g,'path',{d}),node(g,'path',{d})];
 return ({fill='#F7BD75',points=[[-104,-64,5.5],[94,-83,7]]})=>stars.map((star,i)=>{
  const [x,y,r]=points[i];
  set(star,{transform:transform({x,y,k:r}),fill});
  return [x-r,y-r,x+r,y+r];
});
}

const makers={plate,disc,toast,bell,support,stars};
const placement=new Set(['x','y','a','k','opacity','visible','mirror']);
function sameShape(a,b){
 for(const k in a) if(a[k]!==b[k]&&!placement.has(k)) return false;
 for(const k in b) if(a[k]===undefined&&b[k]!==undefined&&!placement.has(k)) return false;
 return true;
}
P.prop=(parent,type)=>{
 const group=node(parent,'g',{opacity:0});
 const draw=makers[type](group);
 let previous,boxes,lastTransform,lastOpacity=0;
 return (options={})=>{
  const opacity=!options||options.visible===false||options.k===0?0:options.opacity??1;
  if(lastOpacity!==opacity) set(group,{opacity:lastOpacity=opacity});
  if(opacity===0) return [];
  const move=transform(options);
  if(lastTransform!==move) set(group,{transform:lastTransform=move});
  if(!previous||!sameShape(options,previous)){
   boxes=draw(options);
   previous={...options};
 }
  return options.x||options.y||options.a||options.mirror||(options.k??1)!==1?boxes.map(b=>box(options.mirror?[-b[2],b[1],-b[0],b[3]]:b,options)):boxes;
};
};
})(window.Pace);

/* Choreography in seconds. Sampling is stateless, including the ear follow-through. */
(function(P){
'use strict';
const {sm,cl,lerp:L,pose,mix,move,arm}=P,{sin,PI}=Math,
 duration={wake:2.4,eat:2.6,lift:.48,doze:2.2,crown:.52},
 ease=(t,a,b)=>sm((t-a)/(b-a)),blink=t=>1-ease(t,0,.05)+ease(t,.08,.17),
 land=t=>t<0?1:.86+.17*ease(t,.07,.255)-.03*ease(t,.255,.33),
 wave=(t,start,d)=>sin(PI*cl((t-start)/d)),
 lag=(t,w)=>t<0?0:Math.exp(-.35*w*t)*sin(.937*w*t);
function clip(name,time,o={}){
 let t=cl(time,0,duration[name]),E=(a,b)=>ease(t,a,b),S=(...keys)=>{
  for(let i=2;i<keys.length;i+=2)if(t<=keys[i])return L(keys[i-1],keys[i+1],E(keys[i-2],keys[i]));
  return keys.at(-1)
 },key=(...keys)=>{
  const get=a=>typeof a==='string'?pose(a):a;
  for(let i=2;i<keys.length;i+=2)if(t<=keys[i]){
   const a=get(keys[i-1]),b=get(keys[i+1]),u=E(keys[i-2],keys[i]),p=mix(a,b,u);
   const lead=d=>ease(t+d,keys[i-2],keys[i]);
   for(let k of ['h','turn'])p[k]=L(a[k],b[k],lead(.08));
   p.look=a.look.map((x,j)=>L(x,b.look[j],lead(.16)));return p
  }return get(keys.at(-1))
 },p,beat=0;
 const ring=o.ring,side=o.side??1;
 switch(name){
 case 'wake':{
  let y=pose('yawn'),a=pose('asleepSit'),s=pose('stretch'),z=pose('hello');
  z.look=[side*2,-.5];z.turn=side*.42;z.h=side*4;
  p=key(0,a,.16,a,.35,y,.47,y,.71,s,.94,z,2.4,z);
  p.h-=8*wave(t,.58,.27);p.y+=2*wave(t,.13,.14);
  p.shut=t>=.28&&t<.74?'down':null;
  if(t<.28)p.lids=[E(0,.07),E(.115,.205)];
  p.mouth=t>.24&&t<.65?'open':'smile';p.mo=S(.24,.1,.38,1.55,.48,1.55,.65,.12);
  p.ears[0]-=16*wave(t,.03,.15);p.eye=blink(t-2.02);beat=.72;
  if(ring){
   let seat=pose('ringSit');p=move(p,0,72-p.y);p.front=true;p.feet=seat.feet;p.seat=seat.seat;
   const u=E(.5,.76);if(u>=1)p.arms[0]=seat.arms[0];
   else if(u>0){p.arms[0]=mix(p,seat,u).arms[0];p.arms[0].hand='mitt'}
  }break}
 case 'eat':{
  let a=pose('plateBoth'),b=pose('toastBite'),c=pose('chew'),z=pose('chew');z.shut=null;z.mouth='smile';z.h=3;z.turn=.04;z.puff=0;z.look=[0,0];
  p=key(0,a,.29,a,.74,b,.79,b,1.03,c,1.59,c,2.16,z,2.6,z);
  let lift=E(.29,.74),out=E(.79,1.05),drop=S(1.65,0,1.85,10,1.97,0),w=wave(t,.29,.45);
  p.plate={x:-17*E(.12,.55),y:-45+3*wave(t,.18,.4),taken:+(t>=.29)};
  p.arms[0]=arm(p.plate.x-54,p.plate.y,16,'dish');
  let x=p.plate.x+6,y=p.plate.y-11;
  if(t<.29){
   let u=E(.1,.29);p.arms[1]=arm(L(56.4,x+10,u),L(-45,y+7,u)-16*wave(t,.1,.19),-15+34*u,u<.5?'dish':'toast')
  }else{
   x=L(x,23,lift)+19*w+30*out;y=L(y,-80,lift)-5*w+3*out+drop;
   p.toast={x,y,k:.83+.17*lift,a:5-19*lift+24*out+drop*.85,bitten:t>=.774};
   p.arms[1]=arm(x+11,y+8-.55*drop,19+6*lift,'toast')
  }
  let chew=cl((t-.83)/.78),bite=sin(PI*3*chew)**2;
  p.shut=t>=.79&&t<1.61?'up':null;p.eye=blink(t-1.94);
  p.mouth=t>.48&&t<.795?'open':t>=.795&&t<1.64?'chew':'smile';p.mo=.32+.85*wave(t,.48,.315);
  p.puff=(.82+.48*bite)*E(.78,.88)*(1-E(1.52,1.68));p.h+=4*bite-4*wave(t,.16,.2)+6*wave(t,1.65,.36);
  p.look=[S(0,0,.14,2.5,1.6,2.5,2.24,0),S(0,0,.14,2,1.9,2,2.22,0)];beat=1.93;
  if(ring){p=move(p,0,72-p.y);p.front=true;p.feet=pose('ringSit').feet;p.seat={x:0,y:92}}break}
 default:throw Error('Unknown clip')
 }
 const v=1-E(duration[name]-.16,duration[name]);
 p.ears=p.ears.map((a,i)=>cl(a+(i?-1:1)*15*lag(t-beat,i?15.12:14)*v,-22,22));
 p.belly=[2.4*lag(t-beat+.08,12)*v,3*lag(t-beat,14)*v];return p
}
Object.assign(P,{clip,duration,blink,land});
})(window.Pace);

/* Retained scene. Layout in document px, poses and props in drawing units. */
(function(P){
'use strict';
const {node,set,cl,sm,lerp,union}=P, $=s=>document.querySelector(s),root=document.documentElement,
 now=()=>performance.now()/1000,scroll=()=>Math.max(0,window.scrollY),h=1/120;
function advance(b,x,w,z,n,limit=Infinity){
 n=Math.min(4,n);while(n-->0){
  b.v+=((x-b.x)*w*w-2*w*z*b.v)*h;
  b.x=cl(b.x+b.v*h,-limit,limit)
 }
 return b.x
}
function route(g,y){
 let a=g.arrive,b=g.leave,last=a.length-1;
 for(let i=0;i<=last;i++){
  if(y<=b[i]||i===last)return {s:i,u:cl((y-a[i])/Math.max(1,b[i]-a[i])),chapter:i,way:null};
  if(y<a[i+1]){let u=(y-b[i])/(a[i+1]-b[i]);return {s:i+u,chapter:i,u,way:g.ways[i]}}
 }
}
function start(v){
 if(!root.classList.contains('motion'))return;
 const story=$('.story'),mount=$('.mount'),version=v.version,
 make=(parent,tag,cls,first=false)=>{
  let e=tag==='div'?document.createElement(tag):node(null,'svg',{width:'100%',height:'100%'});
  set(e,{class:cls,'aria-hidden':'true'});if(first)parent.prepend(e);else parent.appendChild(e);return e
 },
 rider=make(story,'div','rider',true),
 shade=make(rider,'div','shade'),
 sky=make(document.body,'div','night-sky',true),
 live=set(make(rider,'svg','pace-live'),{viewBox:'-220 -220 440 440',width:440,height:440}),
 scene=node(live,'g'),under=node(scene,'g'),actor=node(scene,'g'),front=node(scene,'g'),draw=P.rig(actor),pool=[],
 meter=make(document.body,'div','pace-meter'),
 costs=[],cache={},waiters=[];
 meter.style.cssText='position:absolute;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
 let g,raf=0,timer=0,dead=false,stamp=0,carry=0,lastY=scroll(),speed=0,lastScroll=now(),
 dir=1,opposite=0,since=0,flick=false,lastStop=-1,entered=0,played=false,arrival=-1,
 blinkAt=-20,rare=false,paused=false,jump=false,snapshot=false,view=null,peak=0,exit,exitAt=0,exitTime=0,prior,
 observer,landed,restPose,position;
 const on=(el,name,fn)=>{el.addEventListener(name,fn,{passive:true});waiters.push(()=>el.removeEventListener(name,fn))},
 stop=()=>{cancelAnimationFrame(raf);clearTimeout(timer);raf=timer=0},
 wake=()=>{if(!dead&&!raf&&!document.hidden&&!snapshot)raf=requestAnimationFrame(tick)},
 queueBlink=()=>{if(!timer&&!dead&&!document.hidden&&!snapshot)timer=setTimeout(()=>{timer=0;blinkAt=now();rare=true;wake()},7000+Math.random()*5000)},
 reset=()=>{arrival=-1;for(let k in cache)delete cache[k];speed=carry=opposite=0;flick=rare=false;dir=1;blinkAt=-20;exit=prior=null},
 destroy=P.stop=()=>{
  dead=true;stop();waiters.forEach(f=>f());[live,rider,sky,meter].forEach(e=>e&&e.remove());
  observer?.disconnect();story.classList.remove('landed');delete window.__pace
 };
 function measure(){
  if(dead)return;
  const W=root.clientWidth,H=meter.offsetHeight;
  if(W<340||H<540||parseFloat(getComputedStyle(root).fontSize)>22)return v.pause();
  const y=window.scrollY,box=s=>{
   const el=typeof s==='string'?$(s):s,r=el.getBoundingClientRect();
   return {left:r.left,top:r.top+y,right:r.right,bottom:r.bottom+y,width:r.width,height:r.height,x:r.left+r.width/2,y:r.top+y+r.height/2}
  };
  if(getComputedStyle($('.lift .spread-inner')).display!=='grid')return window.paceOff();
  const titles=['intro','breakfast','workout','bedtime','tomorrow'].map(s=>box('#'+s));
  g={W,H,sky,shade,box,titles,story:box(story),dial:box('.dial'),ways:v.ways,
     clips:['wake','eat','lift','doze','crown'],max:Math.max(1,root.scrollHeight-H)};
  Object.assign(g,v.measure(g));
  if(!view){let skip=y>0||!!location.hash;paint(skip?'jump':'first',y)}
  else paint(snapshot?'seek':'resize',y)
 }
 function resize(){
  // With ResizeObserver the stable viewport meter is the signal. A
  // toolbar changing only the visual viewport has no layout work to do.
  if(!dead&&!observer&&(root.clientWidth!==g.W||meter.offsetHeight!==g.H))measure()
 }
 function tick(){raf=0;paint('run')}
 function paint(reason,offset=scroll()){
  if(dead||document.hidden)return;
  const started=performance.now(),t=started/1000,y=cl(offset,0,g.max),{H,W,story:b}=g,
   dy=y-lastY,initial=reason==='first',seek=reason==='seek',
   skip=seek||reason==='jump'||jump||Math.abs(dy)>.6*H,elapsed=stamp?t-stamp:0,
   dt=skip?0:cl(elapsed,0,1/30),inStory=y<b.bottom&&y+H>b.top;
  jump=false;stamp=t;
  if(skip||initial){reset();stop();lastScroll=skip?t-5:t}
  carry+=dt;let n=Math.floor(carry/h);carry-=n*h;
  let previous=speed;
  if(dy&&!skip){
   if(t-lastScroll>=4.5)for(let k in cache)delete cache[k];
   let sample=dy/Math.max(1/120,Math.min(.07,t-lastScroll));
   speed=sample;lastScroll=t;rare=false;clearTimeout(timer);timer=0;
   if(Math.sign(dy)!==dir){if(!opposite)since=t;opposite+=Math.abs(dy)}else opposite=0
  }else if(!skip)speed*=Math.exp(-dt*24);
  if(opposite>=24&&t-since>=.12){dir=-dir;opposite=0;blinkAt=t}
  if(Math.abs(speed)>3*H)flick=true;else if(Math.abs(speed)<1.5*H)flick=false;
  // The scroll position alone owns the suspension. Arrival actions can
  // finish on their clocks without a second, delayed journey of the hoop.
  const target=route(g,y),{s,chapter,way,u}=target,last=4,idle=t-lastScroll,
   at=!way,clip=at?g.clips[chapter]:null,length=P.duration[clip]||0;
  const spring=(key,goal,w=14,z=.35,limit=22,kick=0)=>{
   if(skip||!inStory||idle>=4.5){delete cache[key];return 0}
   let a=cache[key]||(cache[key]={x:0,v:0});a.v+=kick;return advance(a,goal,w,z,n,limit)
  };
  // A little finger jitter at a boundary belongs to the same performance.
  if(Math.abs(s-arrival)>.24)arrival=-1;
  if(!at&&lastStop>=0){exit=prior;exitTime=view?.clipT||0;exitAt=t;lastStop=-1}
  if(at&&(chapter!==lastStop||skip)){
   lastStop=chapter;exit=null;
   if(chapter!==arrival||skip){
    arrival=chapter;entered=t;played=skip||!inStory||dir<0||flick;
    if(!initial&&!skip&&chapter<2)blinkAt=t
   }
  }
  const age=t-entered,clipT=seek?u*length:played?length:cl(age,0,length),
   acting=!!clip&&!played&&age<length;
  const reading=Math.abs(speed)<60&&g.titles.some(r=>r.top-y>.25*H&&r.top-y<.65*H),
   rest=idle>=.18,settled=!acting&&(skip||idle>=1.6),
   f={y,t:skip?0:t,dt,n,s,chapter,way,u,clip,clipT,age:skip?length:age,acting,seek,jump:skip&&!seek,
    dir,flick,speed,dy:skip?0:dy,accel:speed-previous,idle:skip?10:idle,rest:skip||rest,reading,settled,spring,
    exit,exitTime,exitAge:exit?t-exitAt:1,leaving:at&&chapter!==last&&idle<.12&&speed>1?cl(1-(g.leave[chapter]-y)/(.2*speed)):0};
  lastY=y;
  let state={version,y,progress:y/g.max,story:s/last,chapter,way,u,clip,clipT,pose:'off',x:0,yWin:-H,k:1,carrier:'page',boxes:[],contacts:[],visible:0,settled:true};
  let next=false,canBlink=false;
  if(inStory){
   let r=v.frame(f,g),p=r.pose||P.clip(clip,clipT,r.options),k=r.k||1,A=r.angle||0,flip=r.flip?-1:1,held=r.carrier==='held',x=r.x,wy=held?r.y:r.y-y,
    host=held?rider:mount,hostY=held?Math.max(0,b.top-y):g.hostY(y);
   if(live.parentNode!==host)host.appendChild(live);
   if(live.style.display==='none')live.style.display='';
   set(scene,{transform:'rotate('+A+') scale('+flip*k+' '+k+')'});
   const project=(a,b)=>{let q=P.rot(a*flip*k,b*k,A);return [q.x+x,q.y+wy]},
    bounds=([a,b,c,d])=>{
     if(!A)return [x+k*(flip<0?-c:a),wy+k*b,x+k*(flip<0?-a:c),wy+k*d];
     let v=[project(a,b),project(a,d),project(c,b),project(c,d)];return union(...v.map(([x,y])=>[x,y,x,y]))
    };
   if(!skip&&!r.scrub){
    p={...p};let gaze=flip*Math.sign(g.titles[chapter].x-x);
    if(way&&rest&&!reading&&!p.shut&&!r.gaze&&idle<1.8){
     let w=sm((idle-.12)/.15)*sm((1.8-idle)/.32);
     p.look=[lerp(p.look[0],gaze*2,w),lerp(p.look[1],-1,w)]
    }
    if(f.leaving)p.look=[(r.ahead??gaze)*2.4,1.7];
    if(s<3&&!p.shut&&t-blinkAt<.17)p.eye=Math.min(p.eye??1,P.blink(t-blinkAt));
    if(!settled&&at){
     let drive=cl(-f.accel/H,-3,3);
     p.ears=p.ears.map((a,i)=>a+spring('ear'+i,0,i?15.12:14,.35,22,drive*32));
     let lag=spring('belly',0,12,.52,3,-drive*6);
     p.belly=[p.belly?.[0]||0,(p.belly?.[1]||0)+lag];
     if(!acting&&!way&&!p.shut&&!reading&&idle<4.5)p.h+=.7*Math.sin(idle*3)*sm((4.5-idle)/2)
    }
   }
   prior=p;
   let data=r.still&&restPose||draw(p),parts=data.boxes.map(bounds),boxes=parts.concat(data.props.map(bounds)),heldProps=r.props||[];
   restPose=r.still?data:null;
   for(let i=0;i<Math.max(heldProps.length,pool.length);i++){
    let o=heldProps[i],slot=pool[i]||(pool[i]={}),key=o&&(o.type||'disc')+(o.front?'F':'B');
    if(slot.active!==key&&slot.active)slot[slot.active](null);
    slot.active=key;
    if(o){let paint=slot[key]||(slot[key]=P.prop(o.front?front:under,o.type||'disc'));boxes.push(...paint(o).map(bounds))}
   }
   // Last constraint is applied to the actual projected silhouettes, including
   // an oblique weight and its rest. Move the complete suspension as one unit.
   if(held){
    let shift=0;
    for(const [,t,r,b] of boxes)for(const block of g.obstacles){
     if(block.top-y<b+29&&block.bottom-y>t-29)shift=Math.min(shift,block.left-29-r)
    }
    if(shift){
     x+=shift;r.x=x;
     for(const q of boxes){q[0]+=shift;q[2]+=shift}
    }
   }
   const transform='translate3d('+(x-(held?b.left:g.mount.left)-220)+'px,'+(wy-hostY-220)+'px,0)';
   if(position!==transform)live.style.transform=position=transform;
   let contacts=data.contacts.map(c=>{let [x,y]=project(c.x,c.y),[lineX,lineY]=project(c.lineX,c.lineY);return {kind:c.kind,x,y,lineX,lineY}});
   let [l,a,d,e]=union(...parts),[cx,cy]=project(data.center.x,data.center.y),
    visible=cl((Math.min(W,d)-Math.max(0,l))/(d-l))*cl((Math.min(H,e)-Math.max(0,a))/(e-a));
   if(r.boxes)boxes.push(...r.boxes);if(r.contacts)contacts.push(...r.contacts);
   if(landed!==!!r.score)story.classList.toggle('landed',landed=!!r.score);
   Object.assign(state,{pose:p.name,x:cx,yWin:cy,k,carrier:held?'held':'page',boxes,contacts,visible,settled:settled||r.scrub,score:!!r.score,arc:r.props[2].arc,lip:r.lip});
   canBlink=!r.scrub&&visible>0&&!p.shut&&s<3;
   next=!skip&&!r.scrub&&(acting||idle<.26||t-blinkAt<.17||!settled&&!rare||!!r.active);
   if(!visible&&s===last)next=canBlink=false;
   if(rare&&t-blinkAt>=.17){rare=false;next=false}
  }else{
   sky.style.opacity='0';delete sky.style._sky;live.style.display='none';lastStop=-1;
  }
  let cost=performance.now()-started;peak=Math.max(peak,cost);costs.push(cost);if(costs.length>100)costs.shift();
  view=state;
  if(next)wake();else{stop();if(canBlink&&!seek)queueBlink()}
  if(!window.paceDrawn){window.paceDrawn=true;clearTimeout(window.paceTimer)}
 }
 function state(){
  const a=costs.slice().sort((a,b)=>a-b);
  return {...view,loop:!!raf,cost:{last:costs.at(-1)||0,p95:a[Math.ceil(a.length*.95)-1]||0,max:peak}}
 }
 function seekY(px){
  if(dead)return state();snapshot=true;stop();
  window.scrollTo(0,cl(px,0,g.max));paint('seek');return state()
 }
 window.__pace={state,seekY,seek:p=>seekY(cl(p)*g.max)};
 on(window,'scroll',()=>{
  if(snapshot&&Math.abs(scroll()-lastY)<.5)return;
  snapshot=false;wake()
 });
 if(!window.ResizeObserver)on(window,'resize',resize);
 on(window,'pageshow',e=>{if(e.persisted){snapshot=false;paint('jump')}});
 on(window,'popstate',()=>{jump=true;wake()});
 on(document,'click',e=>{if(e.target.closest?.('a[href^="#"]'))jump=true});
 on(window,'keydown',e=>{if(e.key==='End'||e.key==='Home')jump=true});
 on(document,'visibilitychange',()=>{if(document.hidden){paused=true;stop()}else if(paused){paused=false;paint(snapshot?'seek':'jump')}});

 document.fonts?.ready.then(measure);
 if(window.ResizeObserver){
  observer=new ResizeObserver(measure);
  for(const el of [story,meter,$('.stage-size')])observer.observe(el)
 }
 measure()
}
Object.assign(P,{start,route,advance});
})(window.Pace);

/* The ring swing. Positions are relative to the centre of the same hoop all day. */
(function(P){
'use strict';
const {sm,cl,lerp:L,move,mix,pose,clip,grip,arm,sole,rot,node,set}=P,
 {sin,cos,sqrt,min,max,abs,PI}=Math,rad=PI/180,
 E=(u,a,b)=>sm((u-a)/(b-a)),wave=(u,a=0,b=1)=>sin(PI*cl((u-a)/(b-a))),
 pale='#F5C995',amber='#F0A040',gold='#F7BD75',
 $=s=>document.querySelector(s);

// The little eye stays on the twelve o’clock tangent even during a swing.
const prop=P.prop;
const annulus=Array.from({length:32},(_,i)=>{
 const a=i*PI/16,b=a+PI/16;
 const x=[cos(a),cos(b)],y=[sin(a),sin(b)];
 return [min(...x)* (min(...x)>0?87.2:96.8),min(...y)*(min(...y)>0?87.2:96.8),
         max(...x)*(max(...x)>0?96.8:87.2),max(...y)*(max(...y)>0?96.8:87.2)]
});
P.prop=function(parent,type){
 if(type==='cord'){
  const line=node(parent,'path',{fill:'none','stroke-width':8,'stroke-linecap':'round'}),
   loop=node(parent,'circle',{r:6.6,fill:'none','stroke-width':4.6});
  return o=>{
   if(!o){set(line,{display:'none'});set(loop,{display:'none'});return []}
   const {ink,x,top,eye,clipTop}=o;
   set(line,{display:'',stroke:ink,d:'M'+x+' '+top+'L0 '+(eye-6)});
   set(loop,{display:'',stroke:ink,cx:0,cy:eye});
   return [[min(0,x)-4,max(clipTop,top-4),max(0,x)+4,eye-2],[-9,eye-9,9,eye+9]]
  }
 }
 if(type==='hoop'){
  const draw=prop(parent,'disc');
  return o=>{let b=draw(o);return o&&o.docked?annulus:b}
 }
 return prop(parent,type)
};

// Read line fragments only at reflow. At the leading edge we reveal whole
// lines, and let the shorter blocks take the swing up with them.
function lineStops(box,selector){
 const lines=[];
 for(const el of document.querySelectorAll(selector)){
  const r=box(el);
  if(!r.height)continue;
  if(el.matches('.actions .store,.platform,.soon')){
   lines.push([r.top,r.bottom]);continue
  }
  if(el.matches('h1')){
   const n=r.height>1.5*parseFloat(getComputedStyle(el).lineHeight)?2:1;
   for(let i=0;i<n;i++)lines.push([r.top+i*r.height/n,r.top+(i+1)*r.height/n]);
   continue
  }
  const range=document.createRange(),dy=window.scrollY;range.selectNodeContents(el);
  for(const q of range.getClientRects()){
   if(q.width&&q.height)lines.push([q.top+dy,q.bottom+dy])
  }
 }
 const clean=[];
 for(const [top,bottom] of lines.sort((a,b)=>a[0]-b[0])){
  const prev=clean.at(-1);
  if(prev&&top<prev[1]-.25)prev[1]=max(prev[1],bottom);else clean.push([top,bottom])
 }
 return {lines:clean}
}
const words=['.lift','.moon'].map(q=>$(q+' .words'));
const meal=$('.breakfast .phone'),score=Number($('.dial strong').textContent)/100;
const describe=document.importNode($('.typed').content.querySelector('img'),true);
// The result is always the base. Never cover it with a broken or partial image.
// Only the wide script instantiates this template, so phones request no typed image.
const result=meal.querySelector('.phone-screen');
function mealReady(){
 if(result.complete&&result.naturalWidth&&describe.complete&&describe.naturalWidth)
  describe.classList.add('ready')
}
result.addEventListener('load',mealReady);
describe.onload=mealReady;
describe.onerror=()=>describe.remove();
meal.appendChild(describe);
let readingSince;
// Start the reading interval when the final word is on screen. A quick
// wheel turn can reach the centre earlier. CSS owns the remaining delay
// and the single dissolve, so stopping never needs a running frame loop.
function showMeal(g,f){
 const turn=f.y>=g.mealTurn;
 if(f.y<g.tray.top+.30*g.tray.height-g.H)readingSince=undefined;
 else readingSince??=performance.now();
 if(meal._result===turn)return;
 const delay=turn&&!f.seek&&f.y<=g.tray.top?max(0,1250-(performance.now()-readingSince)):0;
 describe.style.transitionDelay=delay+'ms';
 meal.classList.toggle('result',meal._result=turn)
}
function place(style,y){
 if(style._last!==y){style.transform='translate3d(0,'+y+'px,0)';style._last=y}
}
// Dusk in place of a gray fade: peach, rose, plum, night. Every step has the
// brightness that the plain fade from cream to ink had, so the type keeps its contrast.
const DUSK=[[250,248,245],[246,238,229],[242,228,212],[237,217,196],[233,207,180],[228,197,164],[222,186,154],[216,176,147],[210,165,139],[204,154,132],[198,143,124],[187,134,122],[176,124,121],[165,115,119],[153,106,118],[140,97,115],[127,89,109],[113,81,104],[100,73,99],[86,65,94],[74,57,83],[62,49,70],[50,42,56],[38,34,43],[26,26,30]];
function dusk(t){
 const x=cl(t,0,1)*(DUSK.length-1),i=min(DUSK.length-2,Math.floor(x)),u=x-i;
 return 'rgb('+DUSK[i].map((a,j)=>Math.round(a+(DUSK[i+1][j]-a)*u)).join(',')+')'
}
// The small line above the evening words keeps the amber of the other two. As the sky darkens it is mixed
// with the ink of the text only as far as 4.55:1 against the sky asks for.
const lum=c=>c.reduce((s,v,i)=>{v/=255;return s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0);
function label(sky,ink){
 const s=lum(sky.match(/\d+/g).map(Number)),[from,to]=ink==='white'?[[240,160,64],[255,255,255]]:[[133,79,11],[0,0,0]];
 for(let m=0;;m+=.05){
  const c=from.map((v,i)=>Math.round(v+(to[i]-v)*min(1,m))),l=lum(c);
  if(m>=1||(max(l,s)+.05)/(min(l,s)+.05)>=4.55)return 'rgb('+c.join(',')+')'
 }
}
function light(g,y){
 const f=g.field(y),sky=dusk(f.opacity),st=g.sky.style;
 if(st._sky!==sky){$('.moon').style.setProperty('--label',label(sky,f.ink));st._sky=sky;st.opacity=f.opacity>0?'1':'0';st.backgroundColor=sky}
 for(const q of words)set(q,{'data-ink':f.ink});
 return f
}
// Integral of a velocity ramp from zero to one, tangent at both ends.
function ramp(t,r=20){return t<=-r?0:t>=r?t:(t+r)**2/(4*r)}
function measure(g){
 const {H,box,titles,story,dial}=g, k=dial.width/193.6,
  head=story.top,apron=titles[0].top-head,platform=box('.dawn .actions'),
  opening=(box('.dawn .picture').height-35)/(1.066*193.6),start=96.8*opening+35,
  figure=box('.final-score'),mount=box('.mount'),end=dial.y-figure.top,
  hostY=y=>figure.top-y,home=box('.home-screen'),conversation=box('.coach-screen'),
  lesson=box('.lift .spread-inner'),level=H/2,
  coach=box('.lift .chapter'),reply=box('.fine'),gate=platform.bottom-apron+26,
  food=box('.breakfast .chapter'),bed=box('.moon .words'),
  tray=box(meal),caption=box('.breakfast figcaption'),
  mealTurn=tray.y-.5*H,mealK=min(k,(food.left-48)/323),
  foodClear=caption.bottom-level+110*k+32,shaft=coach.left-dial.x,
  stops=lineStops(box,'.dawn h1,.dawn .dek,.overview,.dawn .actions > *'),
  startNight=bed.y-H/2-min(138,.15*H);
 const arrive=[0,max(mealTurn-.15*H,gate+.20*H),lesson.y-.67*H,bed.y-H/2,dial.y-H/2];
 const leave=[max(108,gate*.66),max(arrive[1]+32,min(arrive[2]-250,mealTurn+.31*H)),
  lesson.y-.31*H,arrive[3]+.26*H,dial.bottom];
 const sleepingUntil=arrive[3]+.14*H;
 function phase(y){
  return E(y,startNight,arrive[3])*(1-E(y,sleepingUntil,leave[3]))
 }
 // Keep the device fully on paper. No image or score is dimmed.
 const lightsDown=max(tray.bottom+12,lesson.bottom+12,startNight-.43*H),
  lightsUp=home.top-H-12,fadeOut=min(sleepingUntil,lightsUp-90);
 function field(y){
  const dim=E(y,lightsDown,startNight)*(1-E(y,fadeOut,lightsUp));
  // Switch between solid black and white at relative luminance .179.
  // Skip two quantisation steps either side to keep 8-bit blends safe.
  const opacity=dim<.589?min(dim,.586):max(dim,.592);
  return {opacity,ink:dim>=.589?'white':dim>.08?'black':'day'}
 }
 return {obstacles:[food,caption,tray,coach,reply,conversation,bed,home],
  k,head,apron,platform,arrive,leave,opening,start,level,end,shaft,gate,mount,hostY,
  phase,field,stops,food,tray,startNight,mealTurn,mealK,foodClear}
}
// Range boxes from separate words on the same line can differ by a fraction
// of a pixel. Choose the union. No feathering or opacity on type.
function edge(g,y,top,target){
 const ceiling=target;
 let lip=ceiling;
 for(const [a,b] of g.stops.lines){
  if(a-y<lip&&b-y>lip)lip=b-y
 }
 return {ceiling,lip:max(0,lip-top)}
}
// theta is measured from the bottom of the circle towards screen right.
function rim(theta,b=0){
 const q=rot(0,92,-theta);
 return grip(q.x,q.y,-theta,'','',b)
}
function pin(p){
 const dy=92-17*p.sy-p.y;
 p=move(p,0,dy);
 p.arms=p.arms.map(q=>q.hand==='grip'?rim(Math.atan2(q.x,q.y)/rad,q.b):q);
 p.seat={x:0,y:92};return p
}
function onRing(name,t,side=1){
 return plated(pin(clip(name,t,{ring:true,side})))
}
function pivot(p,x,y,a){
 if(!a)return p;
 let q=rot(x,y,a);return move(p,x-q.x,y-q.y,a)
}
function hold(p){
 p=pin(p);p.arms=[rim(-83,-14),rim(83,14)];
 return p
}
function wake(f,g){
 const w=E(f.y,0,g.leave[0]*.8),laugh=wave(f.y,0,g.leave[0]);
 let p=onRing('wake',f.clipT);
 if(!w)return p;
 let z=hold(pose('ringSit'));z.h=-8+10*w;z.r=3;z.turn=.22;
 z.look=[1.8,2];z.ears=[-11,12];z.sy=1-.1*laugh;
 z=pin(z);z.arms=[rim(-83,-14),rim(83,14)];
 const holding=p.arms[0].hand==='grip';
 p=mix(p,z,w);p.seat=z.seat;
 if(holding)p.arms[0]=rim(L(-90,-83,w),-12);
 for(let i=holding?1:0;i<2;i++){
  if(w>.995)p.arms[i]=z.arms[i];
  else if(p.arms[i].hand==='grip')p.arms[i].hand='mitt'
 }
 if(w>.14){delete p.lids;p.shut=laugh>.72?'up':null;p.mouth=laugh>.45?'open':'smile';p.mo=laugh}
 p.feet.forEach((v,i)=>{v.y-=laugh*(i?17:10);v.a+=(i?16:-16)*laugh});
 return p
}
function seated(){
 const p=hold(pose('ringSit'));
 p.h=2;p.r=3;p.turn=.22;p.ears=[-11,12];p.look=[1.8,2];return p
}
function rimHand(p,i,a,b){
 const q=p.plate,v=rot(56.4*cos(a),18.8*sin(a),q.a||0);
 p.arms[i]=arm(q.x+v.x,q.y+v.y,b,'dish',a/rad+(q.a||0));
}
function plated(p){
 if(p.plate)rimHand(p,0,PI,16);
 return p
}
function breakfast(u){
 let p=seated();
 const look=E(u,.11,.33),lean=wave(u,.19,.94),swing=wave(u,0,.49);
 p.r=3+18*lean-9*swing;p.turn=.22+.64*look;p.h=2+9*wave(u,.06,.36)-10*lean;
 p.look=[L(1.8,2.6,look),2-3.2*wave(u,.34,.75)];p.ears=[-9*swing,12*lean];
 p.feet[0]=sole(-27-17*swing,92-17*swing,-13-20*swing);
 p.feet[1]=sole(27+5*lean,92-10*lean,13+17*lean);
 p.arms[0]=rim(-83+26*lean,-17);
 p=mix(p,onRing('eat',0),E(u,.87,1));p.seat={x:0,y:92};
 return p
}
function setDown(u){
 const p=onRing('eat',2.6);
 p.turn=.04+.74*wave(u);p.h=3+8*wave(u,0,.56);p.r=14*wave(u,.13,1);
 p.look=[2.5,1.7];p.arms=[rim(-77,-13),rim(77,13)];
 delete p.plate;delete p.toast;
 const t=E(u,.72,1),q=mix(p,slide(0,false),t);
 q.arms=[rim(-77-2*t,-14),rim(77+2*t,14)];
 return q
}
function slide(z,up){
 const a=79-23*wave(z,0,.94)-15*E(z,.62,1),v=E(z,.47,.92),t=wave(z);
 const p=pose('ringSit');p.name=up?'pullUp':'slipThrough';
 p.y=75+103*z;p.x=18*v;p.headSy=1;
 p.r=0;p.h=3*v;p.turn=0;p.sy=1;
 p.look=[0,up?-2:2];p.ears=[7*t,-7*t];p.mouth='smile';
 p.feet=[sole(-27-9*t+1*v,p.y+17-9*t-7*v,-13-19*t-3*v),
         sole(27+9*t+1*v,p.y+17-9*t-19*v,13+19*t+7*v)];
 p.arms=[rim(-a+(a-42)*v,-14-15*t-29*v),rim(a,14+15*t)];
 if(v){
  const h=p.arms[1];
  p.arms[1]=arm(L(h.x,63,v)+10*wave(v),L(h.y,150,v),13);
  p.look[0]=2*v
 }
 if(!z)p.seat={x:0,y:92};else delete p.seat;
 return p
}
// Only the object presently changing hands has a rest. Its centre and the
// short edge beneath it travel as one. The bevel retreats under the object.
function delivery(p,props,g,f,x,flip,k){
 const {s}=f,edge=(flip>0?g.W-x:x)/k;
 const food=s>0&&s<1||s>1&&s<1.33,
  weight=s>1.69&&s<2||s>2&&s<2.28;
 if(!food&&!weight)return;
 const back=food?s>1:s>2,half=food?66:29,reach=food?128:103,
  progress=food?(back?1-E(s,1.236,1.33):E(s,.25,.55)):
    (back?1-E(s,2.175,2.28):E(s,1.69,1.817)),
  raised=food?(back?1-E(s,1.08,1.217):E(s,.59,1)):
    (back?1-E(s,2,2.144):E(s,1.842,2)),
  take=food?(back?1.217:.59):(back?2.144:1.842),
  distance=(s-take)*(back?-1:1),
  cy=food?51:158,
  // On a narrow desktop, reserve the whole dumbbell beyond the wrist.
  free=L(min(edge-half-5,reach+30),reach,progress),
  cx=food?reach+10*(1-progress):free;
 if(progress<.13)return;
 // The shelf follows the wrist in either direction, including partial grabs.
 const drawBack=cl(distance/(back?.035:food?.075:.039));
 if(drawBack<1){
  const w=(half-3)*(1-drawBack**2);
  props[4]={type:'support',x:cx-w,y:cy+(food?24.56:14),w:2*w,width:6,fill:pale,opacity:1}
 }
 if(food){
  const reachIn=back?1-E(s,1.217,1.259):E(s,.30,.56),
   z=p.plate={opacity:1,x:L(cx,back?-17:0,raised),y:L(cy,65,raised)-7*wave(raised),a:0,taken:+back};
  const old=p.arms[1];
  rimHand(p,1,PI*(1-E(raised,.17,.965)),-16);
  if(back){
   const u=E(s,1,1.077),letGo=E(s,1.077,1.123);
   p.toast={opacity:1,x:L(53,z.x+6,u),y:L(33,z.y-11,u)-12*wave(u),a:L(10,5,u),k:L(1,.83,u),bitten:true};
   if(letGo<1){
    const h=p.arms[1];
    p.arms[1]=arm(L(p.toast.x+11,h.x,letGo),L(p.toast.y+8,h.y,letGo)-8*wave(letGo),L(18,-16,letGo),letGo<.4?'toast':'dish')
   }
  }
  const h=p.arms[1];
  if(reachIn<1)p.arms[1]=reachIn?arm(L(old.x,h.x,reachIn),L(old.y,h.y,reachIn)-12*wave(reachIn),-14):old;
  const hold=E(raised,.45,.983);
  if(hold){
   const prev=p.arms[0];rimHand(p,0,PI,16);
   if(hold<1)p.arms[0]=arm(L(prev.x,z.x-56.4,hold),L(prev.y,z.y,hold),16)
  }
  // An interrupted bite keeps its actual wrist and plate. On the return
  // trip the toast reaches the dish before the paw moves to the rim.
  const src=f.exit;
  if(src?.plate&&abs(s-1)<.115&&f.exitAge<.24){
   const u=max(E(abs(s-1),0,.115),E(f.exitAge,0,.24)),start=src.plate;
   z.x=L(start.x,z.x,u);z.y=L(start.y,z.y,u);z.a=L(start.a||0,0,u);
   rimHand(p,0,PI,16);
   const a=src.arms[1],b=p.arms[1],returning=!back&&src.toast;
   if(returning||p.toast){
    const from=src.toast||{x:start.x+6,y:start.y-11,a:5,k:.83},
     to=p.toast||{x:z.x+6,y:z.y-11,a:5,k:.83},v=returning?E(u,0,.63):u;
    if(!returning||v<1){
     z.taken=1;
     p.toast={x:L(from.x,to.x,v),y:L(from.y,to.y,v)-9*wave(v),a:L(from.a,to.a,v),k:L(from.k,to.k,v),bitten:!!from.bitten||back&&v>.5};
    }
   }
   if(returning){
    const v=E(u,.63,1),q=p.toast||{x:z.x+6,y:z.y-11};
    p.arms[1]=arm(L(q.x+11,b.x,v),L(q.y+8,b.y,v)-8*wave(v),L(a.b,b.b,u),v<.5?'toast':'dish')
   }else p.arms[1]=arm(L(a.x,b.x,u),L(a.y,b.y,u)-9*wave(u),L(a.b,b.b,u),u<.5?a.hand:b.hand)
  }
 }else{
  const grasp=back?1-E(s,2.144,2.19):E(s,1.728,1.842);
  const hand=p.arms[1],
   bx=L(cx,hand.x,raised)+8*wave(raised),by=L(cy,hand.y,raised)-9*wave(raised);
  p.arms[1]=arm(L(hand.x,bx,grasp),L(hand.y,by,grasp),L(hand.b,23,grasp*(1-raised)),grasp===1?'bar':'mitt');
  const angle=barAngle(p);
  p.bellAt={opacity:1,x:bx,y:by,a:angle*raised};p.bell=p.bellAt.a
 }
 const rest=props[4],held=p.plate||p.bellAt;
 if(rest&&held){rest.x=held.x-rest.w/2;rest.y=held.y+(food?24.56:14)+min(2,raised*16)}
}
// The end of the quadratic arm has the direction elbow → wrist.
function barAngle(p){
 const j=P.shoulder(p,1),f=p.arms[1],dx=f.x-j.x,dy=f.y-j.y,
  d=Math.hypot(dx,dy)||1;
 return Math.atan2(dy/2-dx*f.b/d,dx/2+dy*f.b/d)/rad+90
}
function lift(t){
 const p=pose('ringHang'),load=E(t,0,.08)*(1-E(t,.08,.22)),
  curl=1-(1-cl(ramp(t-.08,.018)/.26))**3,settle=E(t,.34,.48),
  kick=wave(t,.08,.41)**2,glance=1-E(t,.26,.48);
 p.name=curl>.9?'ringCurl':'ringHang';p.x=18-3*curl;p.y=178+4*load-6*kick;
 p.r=4+2*load-5*curl+2*settle;p.sy=1+.065*load;p.headSy=1;
 p.h=5+4*load-17*curl+10*settle;p.turn=.4*glance+.07*settle;
 p.look=[2.5*glance,1.85-3.6*curl+3.45*settle];
 p.shut=t>=.18&&t<.33?'up':null;
 p.mouth=t<.14?'o':'smile';p.ears=[-12*load-11*kick,13*kick];
 p.arms=[rim(-42,-43+6*kick),arm(82+21*curl+9*kick,154+11*load-78*curl+18*settle,23+9*curl,'bar')];
 p.feet=[sole(-4-12*kick-6*curl,195+5*load-8*kick,-8-9*kick),
         sole(42+13*kick,177+6*load-22*kick-7*curl,29+16*kick)];
 p.bell=barAngle(p);return p
}
function barPose(f,back){
 const caught=f.exit?.bell!=null,normal=back?.48:0;
 if(!caught||f.exitAge>=.24)return lift(normal);
 return mix(lift(f.exitTime),lift(normal),E(f.exitAge,0,.24))
}
function sleep(t,curl=1){
 const p=pose('ringSit'),settle=E(t,0,.83),breath=wave(t,.39,2.11)**2;
 p.name='recline';p.front=true;p.shut='down';p.r=-20-16*curl-4*settle;
 p.x=15;p.y=55;p.h=-6+4*settle+2*breath+6*(1-curl);p.turn=-.08;
 p.ears=[4+9*settle,-3];p.sy=.97-.022*breath;
 p.arms=[arm(-59,66+25*curl+5*settle,20),arm(34-21*curl,46-10*curl+2*breath,-15)];
 p.feet=[sole(-6+18*curl,95+4*settle,-14),sole(47+17*curl,81-24*curl+3*breath,28+20*curl)];
 delete p.seat;return p
}
function crown(t,k,landing=true){
 const p=pose('ringSit'),sy=landing?L(1,P.land(max(0,t-.025)),E(t,0,.025)):1;
 p.name='crown';p.sy=sy;p.headSy=max(.96,sy);p.x=0;
 p.seat={x:p.x,y:-sqrt(92**2-p.x*p.x)};p.y=p.seat.y-17*sy;
 const toe=170,left=rim(-toe),right=rim(toe);
 p.feet=[sole(left.x,left.y,-14),sole(right.x,right.y,14)];
 const apart=2*Math.asin((26+10/k)/184)/rad;
 p.arms=[rim(-toe+apart,30),rim(toe-apart,-32)];
 p.r=2;p.h=4;p.turn=-.1;
 p.look=[1.45*(1-E(t,.16,.48)),1.9-.48*E(t,.24,.52)];
 p.ears=[-7*wave(t,.06,.34),8*wave(t,.06,.36)];
 return p
}
// The suspension unclips and goes up before he pushes the ring down.
// Both hands stay on the circle and take his weight as the knees come over.
function drop(u){
 // A short run-in, even speed under load and a tangent landing.
 return cl((ramp(u-.13,.04)-ramp(u-.95,.05))/.82)
}
function sink(u,k){
 const fall=drop(u),reach=E(u,.02,.47),
  knee=wave(fall)**2,land=crown(0,k,false),p=seated();
 if(!u)return p;
 p.name='rideDown';p.x=land.x*fall;p.y=L(75,land.y,fall)-8*knee;
 p.r=L(3,2,fall)-5*knee;p.h=2-11*wave(u,.01,.58)+2*fall;p.turn=.22-.62*reach+.3*fall;
 p.look=[L(1.8-4.2*reach,1.45,E(u,.44,.95)),L(2-4*reach,1.9,E(u,.4,.88))];
 p.ears=[-11+11*fall+6*knee,12-12*fall-8*knee];
 p.feet=land.feet.map((v,j)=>sole(L(j?27:-27,v.x,fall)+(j?9:-10)*knee,
  L(92,v.y,fall)-(j?33:34)*knee,(j?1:-1)*(13+fall+(j?34:29)*knee)));
 p.arms=[rim(L(-83,-land.arms[0].a,.48*reach+.52*fall),-14+44*fall),
  rim(L(83,-land.arms[1].a,E(u,.18,.93)),14-46*fall)];
 if(fall)delete p.seat;
 if(fall>=1)return land;
 return p
}
function frame(f,g){
 const {W,H,level,start,head,arrive,leave}=g,{y,clipT}=f;
 const s=f.s,i=Math.floor(s),u=s-i,at=u===0,end=i===4;
 const mealScale=E(y,leave[0]*.24,g.gate)*(1-E(s,1.34,1.78)*E(y,g.foodClear,g.foodClear+120)),
  k=L(i===0?g.opening:g.k,g.mealK,mealScale);
 showMeal(g,f);
 const t=at?clipT:0,top=max(0,head-y),
  a=E(s,1.33,1.82),b=E(s,2.28,2.67),hanging=a-b,
  flip=(s<2?hanging>=.44:s<2.67)?-1:1,night=g.phase(y),
  // The two tips part before the last of the curl. The hollow keeps
  // moving with his knees until the loose paw reaches its resting place.
  curl=1,
  inner=L(87.2,80-6*curl,night),offset=(22+8*curl)*night,
  locked=E(s,3,3.36),props=[];
 let stage=level,angle=0;
 if(i===0)angle=2.6*wave(u,0,.38)-5.2*wave(u,.25,.96);
 if(i===1)angle=-3.6*wave(u,0,.37)+4.8*wave(u,.37,.91);
 if(i===2)angle=3.7*wave(u,0,.42)**2-2.05*wave(u,.32,.67)**2;
 // Counter-rotate around the supporting paw with the same scroll parameter.
 const inside=-angle*(1-night)*(1-locked),travel=.6*H,room=max(0,min(52*k,g.shaft-117*k-29));
 // Keep the text on one axis from the conversation through the score.
 // The seat swings out of the centred opening into its reading position.
 const axis=L(W/2,g.dial.x,E(y,g.leave[0]*.25,g.gate+24));
 let x=axis+cl(-travel*sin(angle*rad),-room,room);
 x+=max(0,163*k+13-x)*E(s,1.45,1.685)*(1-E(s,1.85,2));
 if(s<1.65){
  // Counterbalance the actual loaded side before the dish arrives.
  const reach=E(s,.04,.36)*(1-E(s,.61,.96))+E(s,1,1.16)*(1-E(s,1.33,1.63));
  x=L(x,min(x,g.food.left-32-207*k),reach)
 }
 if(i===0)stage=L(start+top+27*k*(wave(y,0,leave[0])**2),level,E(s,.14,.59));
 // The ring yields once just as the shelf lets go. The transfer
 // parameters also run in reverse when the paw returns the load.
 const dip=8*k*wave(s,.59,.91)**2+6*k*wave(s,1.842,2)**2;
 // The spare travel in the chapter belongs to the approach to the dial.
 // Move the hoop under the rider, with the arriving mount's own tangent.
 if(i===3){
  const dest=g.end+g.hostY(arrive[4]),fall=drop(u),
   run=max(0,arrive[4]-y);
  stage=L(level,dest+10-ramp(10-run,10),fall)+8*k*wave(fall)**2;
  x=L(x,axis,locked)
 }
 if(end){x=g.dial.x;stage=g.hostY(y)+g.end;angle=0}
 let p;
 if(at){
  switch(i){
   case 0:p=wake(f,g);break;
   case 1:p=onRing('eat',t);break;
   case 2:p=lift(t);break;
   case 3:p=seated();break;
   case 4:p=crown(t,k);break
  }
 }else if(i===0)p=breakfast(u);
 else if(i===1){
  if(u<.33)p=setDown(u/.33);
  else if(u<.84)p=slide(a,false);
  else {p=mix(slide(1,false),barPose(f,false),E(u,.84,1));delete p.bell;p.arms[0]=rim(-42,-43)}
 }else if(i===2){
  if(u<.28){
   p=mix(barPose(f,true),slide(1,true),E(u,.01,.27));
   p.arms[0]=rim(-42,-43);delete p.bell;
  }else if(u<.67)p=slide(1-b,true);
  else{
   const v=E(u,.67,.735);
   p=mix(slide(0,true),seated(),v);
   p.arms=[rim(-79-4*v,-14),rim(79+4*v,14)]
  }
 }else p=sink(u,k);
 // The carrying side stays below the pelvis as the cutout closes.
 if(night>0){
  // At dawn the wake-up is already in progress. Entering on that
  // edge in reverse must not restart the settling motion underneath it.
  const asleep=sleep(P.duration.doze*E(y,g.startNight,arrive[3]+64),curl);
  p=mix(seated(),asleep,night);
  const px=p.x;
  const outer=sqrt(96.8**2-px**2);
  const hollow=sqrt(inner*inner-(px-offset*cos(-50*rad))**2)+offset*sin(-50*rad);
  const support=(outer+hollow)*.5;
  p=move(p,0,support-17*p.sy-p.y);p.seat={x:px,y:support};
  if(night<1){
   for(let j=0;j<2;j++){
    const h=seated().arms[j],a=asleep.arms[j];
    p.arms[j]=arm(L(h.x,a.x,night)+(j?1:-1)*12*wave(night),L(h.y,a.y,night)+18*wave(night),L(h.b,a.b,night))
   }
  }
  p.shut=night>.23?'down':null
 }
 if(hanging===1){
  const q=p.arms[0];
  p=pivot(p,q.x,q.y,inside*.4*(1-E(s,2.13,2.28)))
 }else if(p.seat&&!end&&s<2.8)p=move(p,0,0,inside*.52+3*wave(s,0,1));
 const tilt=angle*flip;
 if(tilt)p=move(p,0,0,tilt);
 delivery(p,props,g,f,x,flip,k);
 // Reserve the feet's travel on arrival. A curling ankle or a breath
 // must never steer the suspension after the reader has let go.
 const restFoot=118.25+6*(1-curl),
  swingFoot=205+7*E(s,1.82,1.96)*(1-E(s,2.1,2.28)),
  below=s===0?109-10*wave(y,0,leave[0]):hanging===1?swingFoot:night===1?restFoot:
   max(96.8,restFoot*night,...p.feet.map(v=>v.y+17),...p.arms.map(v=>v.y+17),
    p.plate?p.plate.y+28:0,p.bellAt?p.bellAt.y+24:0,
    props[4]?props[4].y+4:0);
 let lip=0;const sky=light(g,y);
 if(y<g.platform.bottom){
   const target=g.apron-2+top+20*E(y,head+5,head+24)*(1-E(y,head+76,head+138)),
    edgeAt=edge(g,y,top,target);
   lip=min(edgeAt.lip,max(0,g.platform.bottom-y-top+1));
   const heading=E(y,head-36,head)*(1-E(y,head+8,head+38));
   stage=min(stage,edgeAt.ceiling-25+cl(g.titles[0].height-80,0,12)*heading-k*below+H*.35*E(y,g.gate-26,g.gate+min(114,.27*(arrive[1]-leave[0]))))
 }
 stage+=dip;
 place(g.shade.style,lip-H);
 if(s<3.09&&stage>75*k){
  const clipTop=(top-stage)/k,withdraw=E(s,3.002,3.09),
   eye=L(-102,min(-102,clipTop-12),withdraw),
   upper=min(eye-6,clipTop-6),lean=(axis-x)*flip/travel;
  if(eye+9>clipTop)props[1]={type:'cord',eye,x:lean*(eye-6-upper),top:upper,
    clipTop,ink:night?gold:pale}
 }
 props[2]={type:'hoop',inner,offset,
  angle:-50+tilt,open:end?'#ECE9E1':night?gold:pale,arc:end?score:0,docked:end};
 if(night>0)props[3]={type:'stars',points:[[65,-66,6*night],[104,-30,4.6*night]]};
 return {x,y:end?stage+y:stage,k,flip:flip<0,pose:p,props,carrier:end?'page':'held',
  score:end,scrub:s>2&&s<4,still:night===1&&y>=arrive[3]+72,lip:top+lip,night,stage,sky,ahead:i===2?-1:1}
}
P.wide=(pause=window.paceOff)=>P.start({pause,version:'C',ways:['reach','throughTheRing','pullUp','rideDown'],measure,frame});
})(window.Pace);
