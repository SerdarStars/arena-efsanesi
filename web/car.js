// 3D araç: gövde, x boyunca kesitlerden örülür. window.makeCar(kutu, seçenekler) çağrılır.
window.makeCar=(host,{onPick}={})=>{
const T=THREE,PI=Math.PI,cl=(v,a,b)=>Math.min(b,Math.max(a,v));
const rnd=new T.WebGLRenderer({antialias:true,alpha:true});rnd.setPixelRatio(Math.min(devicePixelRatio||1,2));rnd.outputEncoding=T.sRGBEncoding;rnd.toneMapping=T.ACESFilmicToneMapping;rnd.toneMappingExposure=1.05;
rnd.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';host.prepend(rnd.domElement);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,60);
// Stüdyo ışığı: yansımalar için küçük bir oda
const room=new T.Scene(),bx=(w,h,d,x,y,z,c,k)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);room.add(m)};
bx(30,14,30,0,5,0,'#8fa3c4',.42);bx(30,.2,30,0,-1.6,0,'#3a3038',.5);bx(12,.1,1.6,0,9,-2.5,'#fff',9);bx(12,.1,1.2,0,8.5,3,'#fff',7);bx(.1,2.2,9,13,3.5,0,'#ffb27a',5);bx(.1,2.2,9,-13,3.5,0,'#ff7ab0',3.5);bx(14,1.1,.1,0,2.6,13,'#fff',3.2);bx(14,1.1,.1,0,2.6,-13,'#bfe3ff',3);
const pm=new T.PMREMGenerator(rnd);sc.environment=pm.fromScene(room,.02).texture;
const sun=new T.DirectionalLight('#fff1e0',1.1);sun.position.set(3,6,5);sc.add(sun);
const lin=c=>new T.Color(c).convertSRGBToLinear();
const M=(c,r,m,x)=>new T.MeshStandardMaterial({color:lin(c),roughness:r,metalness:m,side:T.DoubleSide,...x});
const paint=new T.MeshPhysicalMaterial({color:'#c9252b',roughness:.38,metalness:.35,clearcoat:1,clearcoatRoughness:.04,side:T.DoubleSide});
const glass=new T.MeshPhysicalMaterial({color:lin('#0b1118'),roughness:.04,metalness:.2,clearcoat:1,side:T.DoubleSide});
const black=M('#0c0d10',.55,.1),gloss=M('#0a0b0d',.15,.4),seam=M('#050506',.8,0,{transparent:true,opacity:.75}),chrome=M('#e4e8ee',.14,1),rubber=M('#111214',.85,0),alloy=M('#eef1f5',.28,.55),disc=M('#8b9098',.35,1);
const lampW=M('#f4f8ff',.12,.2,{emissive:'#fff3d6',emissiveIntensity:.25}),lampR=M('#a30010',.2,.1,{emissive:'#ff1022',emissiveIntensity:.35}),amber=M('#ff8a1a',.3,0,{emissive:'#ff7a00',emissiveIntensity:.3});
const shell=[paint,glass,black,gloss,seam,chrome,lampW,lampR,amber];
const S={
 sedan:{L:2.3,W:.9,y0:.2,R:.325,ax:[1.42,-1.36],h:[[-2.3,.62],[-2.22,.9],[-2,.99],[-1.5,1.01],[-.5,.96],[.8,.93],[1.5,.85],[2,.74],[2.2,.64],[2.3,.46]],c:[[-1.82,.99],[-1.35,1.2],[-.8,1.39],[-.3,1.45],[.15,1.44],[.5,1.31],[1.12,.9]],roof:[-.88,.24],b:-.22,q:-1.02},
 hatch:{L:2.05,W:.89,y0:.2,R:.325,ax:[1.27,-1.24],h:[[-2.05,.62],[-1.99,.92],[-1.8,1.01],[-1,1],[0,.97],[.7,.95],[1.3,.88],[1.75,.76],[1.95,.65],[2.05,.46]],c:[[-1.99,.95],[-1.86,1.18],[-1.6,1.4],[-1,1.49],[-.3,1.51],[.1,1.48],[.45,1.35],[1.08,.92]],roof:[-1.6,.2],b:-.35,q:-1.18},
 suv:{L:2.25,W:.95,y0:.3,R:.385,ax:[1.4,-1.36],h:[[-2.25,.76],[-2.2,1.05],[-2,1.14],[-1,1.13],[0,1.1],[.8,1.08],[1.5,1.02],[1.95,.92],[2.15,.8],[2.25,.6]],c:[[-2.18,1.08],[-2.06,1.38],[-1.82,1.62],[-1.1,1.72],[-.3,1.74],[.1,1.71],[.5,1.55],[1.15,1.05]],roof:[-1.84,.2],b:-.35,q:-1.28,rail:1},
 pickup:{L:2.6,W:.95,y0:.34,R:.4,ax:[1.7,-1.55],h:[[-2.6,.84],[-2.56,1.1],[-2.4,1.15],[-1,1.14],[0,1.11],[1,1.1],[1.75,1.05],[2.25,.96],[2.48,.84],[2.6,.62]],c:[[-.84,1.1],[-.78,1.45],[-.6,1.66],[-.2,1.74],[.35,1.74],[.65,1.68],[.95,1.48],[1.45,1.08]],roof:[-.62,.7],b:.28,q:-.55,bed:[-2.42,-.95]}};
// Monoton kübik geçiş
const spl=p=>{const n=p.length,d=[],m=[];for(let i=0;i<n-1;i++)d[i]=(p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]);m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
 return x=>{x=cl(x,p[0][0],p[n-1][0]);let i=0;while(i<n-2&&x>p[i+1][0])i++;const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h,a=t*t,b=a*t;return(2*b-3*a+1)*p[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*p[i+1][1]+(b-a)*h*m[i+1]}};
const grid=(nx,nv,f,cls)=>{const P=[],G={};for(let i=0;i<=nx;i++)for(let j=0;j<=nv;j++)P.push(...f(i/nx,j/nv,i,j));
 for(let i=0;i<nx;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1,k=cls?cls(i,j):0;if(k<0)continue;(G[k]??=[]).push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));let I=[];for(const k in G){g.addGroup(I.length,G[k].length,+k);I=I.concat(G[k])}g.setIndex(I);g.computeVertexNormals();return g};
const add=(g,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);g.add(m);return m};
const box=(a,b,c)=>new T.BoxGeometry(a,b,c),cyl=(a,b,h,n=28)=>new T.CylinderGeometry(a,b,h,n);
const pcv=document.createElement('canvas');pcv.width=512;pcv.height=112;const ptx=new T.CanvasTexture(pcv);ptx.encoding=T.sRGBEncoding;ptx.anisotropy=8;const plateM=new T.MeshStandardMaterial({map:ptx,roughness:.45,side:T.DoubleSide});shell.push(plateM);
function plate(t){const c=pcv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,512,112);c.fillStyle='#1450c8';c.fillRect(0,0,56,112);c.fillStyle='#fff';c.font='700 32px "Barlow Semi Condensed",Arial';c.textAlign='center';c.fillText('TR',28,98);c.fillStyle='#111';c.font='700 88px "Barlow Semi Condensed","Arial Narrow",Arial';c.fillText(t,284,88,440);c.strokeStyle='#111';c.lineWidth=6;c.strokeRect(3,3,506,106);ptx.needsUpdate=true}

let tune={},extras=null;const rimM=alloy;const treeM=M('#0c7a43',.8,0),bagM=M('#1b1e24',.6,.1),stripeM=M('#ffffff',.35,.1),wood=M('#ffd9a0',.5,0);shell.push(stripeM);
let car=null,ins=null,wheels=[],parts={},spec=S.sedan;const pMat={};
for(const k of['yag','aku','filtre','fren','lastik','silecek'])pMat[k]=M('#888',.35,.3,{emissive:'#000'});
function build(type){
 if(car){sc.remove(car);car.traverse(o=>o.geometry&&o.geometry.dispose())}
 const s=spec=S[type]||S.sedan,{L,W,y0,R}=s;car=new T.Group();wheels=[];parts={};
 const h=spl(s.h),w=x=>{const u=Math.abs(x)/L;let v=W*Math.pow(Math.max(0,1-Math.pow(u,7)),1/3.2);for(const a of s.ax)v+=.022*Math.exp(-(((x-a)/.42)**2))*(1-Math.pow(u,12));return v*(1-.05*Math.pow(Math.max(0,x/L),2))};
 const ts=.86,ps=.965,pr=t=>t<ts?.93+.07*Math.sin(cl(t/.62,0,1)*PI/2)-(t>.62?.035*((t-.62)/(ts-.62))**2:0):ps-.13*(1-Math.sqrt(Math.max(0,1-((t-ts)/(1-ts))**2)));
 const AR=R+.075,bot=x=>{let b=y0+.05*Math.pow(Math.abs(x)/L,6);for(const a of s.ax){const d=AR*AR-(x-a)**2;if(d>0)b=Math.max(b,R+Math.sqrt(d))}return b};
 const half=(x,y)=>{const H=h(x);return y>H?0:w(x)*pr(cl((y-y0)/(H-y0),0,1))};
 // x istasyonları: uçlarda ve tekerlek kemerlerinde sık
 const X=[];for(let i=0;i<=220;i++){const a=-PI/2+PI*i/220;X.push(L*.99995*Math.sin(a))}for(const a of s.ax)for(let i=0;i<=30;i++)X.push(a-AR*Math.cos(PI*i/30));X.sort((a,b)=>a-b);
 const NV=26,sec=(x,j)=>{const H=h(x),b=Math.min(bot(x),H-.04);let y,z;if(j<=18){const t0=(b-y0)/(H-y0),t=j<=10?t0+(ts-t0)*j/10:ts+(1-ts)*Math.sin((j-10)/8*PI/2);y=y0+(H-y0)*t;z=w(x)*pr(t)}else{const e=(j-18)/8,z1=w(x)*pr(1);z=z1*(1-e);y=H+.035*(1-(1-e)**2)*Math.min(1,w(x)/W)}return[x,y,z]};
 for(const sd of[1,-1])add(car,grid(X.length-1,NV,(u,v,i,j)=>{const p=sec(X[i],j);p[2]*=sd;return p},s.bed?(i,j)=>j>=19&&X[i]>s.bed[0]&&X[i]<s.bed[1]?-1:0:null),[paint]);
 // Kabin: tek yüzey, bölgelere göre cam veya boya
 const r=spl(s.c),c0=s.c[0][0],c1=s.c.at(-1)[0],rMax=Math.max(...s.c.map(p=>p[1])),CX=[];for(let i=0;i<=130;i++)CX.push(c0+(c1-c0)*(.5-.5*Math.cos(PI*i/130)));
 for(const e of[...s.roof,s.b-.045,s.b+.045,s.q,s.q-.1]){let k=0;CX.forEach((x,i)=>{if(Math.abs(x-e)<Math.abs(CX[k]-e))k=i});CX[k]=e}
 const cs=(x,j)=>{const bl=h(x)-.03,top=Math.max(r(x),bl+.004),k=cl((top-bl)/(rMax-bl),0,1),zb=Math.min(w(x)*.885,W*.89)*(1-.10*cl((x-.3)/(c1-.3),0,1)**2)*(1-.12*cl((s.roof[0]-x)/(s.roof[0]-c0),0,1)**2),zt=zb-.21*k,rr=Math.min(.09,(top-bl)*.5);let y,z;
  if(j<=9){const t=j/9;y=bl+(top-rr-bl)*t;z=zb+(zt-zb)*t+.02*Math.sin(t*PI)*k}else if(j<=16){const a=(j-9)/7*PI/2;y=top-rr+rr*Math.sin(a);z=zt-rr*(1-Math.cos(a))}else{const e=(j-16)/10;z=(zt-rr)*(1-e);y=top+.045*(1-(1-e)**2)*(.35+.65*k)}return[x,y,z]};
 for(const sd of[1,-1])add(car,grid(CX.length-1,26,(u,v,i,j)=>{const p=cs(CX[i],j);p[2]*=sd;return p},(i,j)=>{const x=(CX[i]+CX[i+1])/2;
  if(j>=10&&j<17)return 0;if(j>=17)return x>s.roof[0]&&x<s.roof[1]?0:1;if(j<1)return 2;if(Math.abs(x-s.b)<.045||x<s.q&&x>s.q-.1)return 2;return x<s.q-.1-(s.rail?.55:.32)?0:1}),[paint,glass,gloss]);
 // Yüzeye oturan parçalar
 const sideP=(x,y,o=.006)=>[x,y,half(x,y)+o];
 const strip=(pts,wd,mat,sd)=>{const n=pts.length-1;add(car,grid(n,1,(u,v,i,j)=>{const p=pts[i],q=pts[Math.min(n,i+1)],o=pts[Math.max(0,i-1)],dx=q[0]-o[0],dy=q[1]-o[1],l=Math.hypot(dx,dy)||1,k=(j-.5)*wd,a=sideP(p[0]-dy/l*k,p[1]+dx/l*k);a[2]*=sd;return a}),mat)};
 const frontX=(y,z,dir)=>{let a=dir*.9,b=dir*L;z=Math.abs(z);for(let i=0;i<26;i++){const m=(a+b)/2;half(m,y)>=z?a=m:b=m}return(a+b)/2};
 const face=(dir,f,mat,nu=18,nv=5,o=.008)=>{for(const sd of[1,-1])add(car,grid(nu,nv,(u,v)=>{const[z,y]=f(u,v);return[frontX(y,z,dir)+dir*o,y,z*sd]}),mat)};
 const line=(a,b,n=14)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
 const belt=x=>y0+(h(x)-y0)*.93,fr=s.ax[0]-AR-.07,bk=s.ax[1]+AR+.02,low=y0+.1;
 for(const sd of[1,-1]){
  strip([[c1-.16,belt(c1-.16)],[fr-.02,.75+y0*.3],[fr,low]].flatMap((p,i,a)=>i?line(a[i-1],p,8):[]),.012,seam,sd);
  strip(line([s.b,belt(s.b)],[s.b-.01,low],16),.012,seam,sd);
  if(!s.bed||1)strip([[s.q+.02,belt(s.q)],[s.q+.05,.8+y0*.3],[Math.max(bk,s.q)+.06,low]].flatMap((p,i,a)=>i?line(a[i-1],p,8):[]),.012,seam,sd);
  strip(line([fr,low],[bk+.04,low],30),.012,seam,sd);strip(line([s.ax[0]-AR-.01,y0+.05],[s.ax[1]+AR+.01,y0+.05],40),.09,s.rail||s.bed?black:gloss,sd);
  strip(line([s.ax[0]-AR,y0+.17],[s.ax[1]+AR,y0+.17],40),.014,chrome,sd);
  if(s.rail||s.bed)for(const a of s.ax)strip(Array.from({length:31},(_,i)=>{const q=PI*i/30;return[a-(AR+.03)*Math.cos(q),R+(AR+.03)*Math.sin(q)]}),.065,black,sd);
  for(const x of[s.b+.17,s.q+.22]){const y=belt(x)-.1,p=sideP(x,y,.018);const g=cyl(.014,.014,.16,10);add(car,g,chrome,p[0],p[1],p[2]*sd,0,0,PI/2)}
  const mx=c1-.36,mz=w(mx)*.885,my=h(mx)+.09;const mr=new T.SphereGeometry(.1,20,14);const m=add(car,mr,paint,mx,my,(mz+.13)*sd);m.scale.set(.62,.72,1.05);add(car,box(.05,.03,.14),gloss,mx,my-.05,(mz+.02)*sd);const g2=add(car,new T.CircleGeometry(.075,20),chrome,mx-.055,my,(mz+.13)*sd,0,-PI/2,0);g2.scale.set(1.15,.72,1);
  if(s.rail){const pts=[-1.7,-1.5,-.8,-.1,.12].map((x,i)=>new T.Vector3(x,cs(x,16)[1]+(i%4?.05:0),(cs(x,16)[2]-.01)*sd));add(car,new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.016,8),chrome)}
 }
 const H1=h(L*.93),ly=y0+(H1-y0)*(s.rail||s.bed?.80:.80),lh=s.rail||s.bed?.085:.07;
 face(1,(u,v)=>{const z=W*(.42+.47*u);return[z,ly-lh*.55+u*.035+lh*v*(.62+.38*u)]},lampW);
 face(1,(u,v)=>[W*(.42+.47*u),ly-lh*.55-.022+u*.035+.016*v],gloss);
 face(1,(u,v)=>[W*.40*u,ly-.115-.02+(.115+.02)*v*(1-.1*u*u)+.0],gloss,14,5,.006);
 for(let k=0;k<4;k++)face(1,(u,v)=>[W*.38*u,ly-.115+k*.03+.007*v],chrome,12,1,.014);
 face(1,(u,v)=>[W*.62*u,y0+.055+.1*v*(1-.35*u*u)],black,16,4);face(1,(u,v)=>[W*(.68+.16*u),y0+.09+.075*v*(1-.4*u)],gloss,8,3);face(1,(u,v)=>[W*(.70+.12*u),y0+.145+.012*v],lampW,8,1,.014);
 const H2=h(-L*.965),ry=y0+(H2-y0)*.80;face(-1,(u,v)=>[W*(.46+.45*u),ry-.055+.1*v*(1-.25*u)],lampR);face(-1,(u,v)=>[W*.46*u,ry-.005+.018*v],lampR,10,1);face(-1,(u,v)=>[W*(.62+.2*u),ry-.047+.018*v],amber,8,1,.013);
 face(-1,(u,v)=>[W*.6*u,y0+.05+.1*v],black,14,3);for(const z of[.5,-.5])add(car,cyl(.035,.035,.1,18),chrome,-L*.985,y0+.07,z*W,0,0,PI/2);
 const py=(f,y)=>add(car,new T.PlaneGeometry(.52,.114),plateM,frontX(y,.1,f)+f*.022,y,0,0,f*PI/2,0);py(1,y0+.17);py(-1,ry-.17);
 add(car,new T.ConeGeometry(.035,.11,4),gloss,s.roof[0]+.18,r(s.roof[0]+.18)+.07,0,0,PI/4,.35).scale.set(1.9,1,.35);
 if(s.bed){const[b0,b1]=s.bed,l=b1-b0,by=.74;add(car,box(l,.02,1.5),black,(b0+b1)/2,by,0);for(const d of[1,-1])add(car,box(l,.4,.02),black,(b0+b1)/2,by+.2,.76*d);for(const x of[b0,b1])add(car,box(.02,.4,1.52),black,x,by+.2,0)}
 // Alt gövde ve davlumbazlar
 const under=[];const uy=y0+.02;add(car,box(L*1.7,.05,W*1.5),black,0,uy+.02,0);
 for(const a of s.ax){const arch=new T.CylinderGeometry(AR+.004,AR+.004,W*1.84,30,1,true,PI/2,PI);add(car,arch,black,a,R,0,PI/2,0,0).visible=true}
 // Silecekler
 const wx=c1-.1,wr=x=>cs(x,20)[1]+.02;parts.silecek=[wx-.1,wr(wx-.1)+.03,.2];
 for(const z of[-.42,.2]){const a=new T.Vector3(wx-.03,wr(wx-.03)+.0,z),b=new T.Vector3(wx-.2,wr(wx-.2)+.012,z+.42);add(car,new T.TubeGeometry(new T.LineCurve3(a,b),1,.009,6),pMat.silecek)}
 // Tekerlekler
 const lt=[[.62,-.1],[.80,-.112],[.93,-.1],[.985,-.075],[1,-.04],[1,.04],[.985,.075],[.93,.1],[.80,.112],[.62,.1]].map(p=>new T.Vector2(p[0]*R,p[1]));const tire=new T.LatheGeometry(lt,48),lip=new T.TorusGeometry(R*.665,.013,10,48),barrel=new T.CylinderGeometry(R*.65,R*.65,.19,40,1,true),dg=cyl(R*.47,R*.47,.022,36);
 const sp=new T.Shape();sp.moveTo(-.03,.02);sp.lineTo(-.018,R*.66);sp.lineTo(.018,R*.66);sp.lineTo(.03,.02);const spoke=new T.ExtrudeGeometry(sp,{depth:.022,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2});
 for(const a of s.ax)for(const d of[1,-1]){const g=new T.Group();g.position.set(a,R,(W-.105)*d);car.add(g);const t=new T.Group();g.add(t);if(d<0)t.rotation.y=PI;
  add(t,tire,pMat.lastik.tire??=M('#121316',.82,0,{emissive:'#000'}),0,0,0,PI/2);add(t,barrel,gloss,0,0,0,PI/2);add(t,lip,chrome,0,0,.098);add(t,dg,pMat.fren.disc??=M('#8b9098',.35,1,{emissive:'#000'}),0,0,.02,PI/2);
  const cp=add(t,new T.TorusGeometry(R*.44,.032,8,16,1),pMat.fren.cal??=M('#e0301e',.4,.1),0,0,.035,0,0,a>0?PI*.8:-.2);
  const rim=new T.Group();t.add(rim);if(tune.rim==='ince')for(let k=0;k<12;k++){const q=add(rim,spoke,alloy,0,0,.062,0,0,k*PI/6);q.scale.x=.55}else if(tune.rim==='disk'){add(rim,cyl(R*.63,R*.63,.03,40),alloy,0,0,.07,PI/2);for(let k=0;k<8;k++)add(rim,cyl(.022,.022,.034,12),gloss,Math.cos(k*PI/4)*R*.45,Math.sin(k*PI/4)*R*.45,.071,PI/2)}else if(tune.rim==='yildiz')for(let k=0;k<5;k++){const q=add(rim,spoke,alloy,0,0,.062,0,0,k*PI*.4);q.scale.x=2.3}else for(let k=0;k<5;k++)for(const o of[-.13,.13])add(rim,spoke,alloy,0,0,.062,0,0,k*PI*.4+o);add(rim,cyl(.045,.05,.03,20),alloy,0,0,.086,PI/2);wheels.push([rim,d])}
 // İç aksam: röntgende görünür
 ins=new T.Group();car.add(ins);const f=s.ax[0],st=M('#aeb6c2',.35,.8),dk=M('#4b5564',.6,.2),seat=M('#7a4632',.7,0),e0=y0+.12;
 add(ins,box(.46,.3,.42),st,f-.05,e0+.2,0);for(let i=0;i<4;i++)add(ins,cyl(.045,.045,.1,16),dk,f-.2+i*.1,e0+.4,0);add(ins,box(.44,.07,.4),pMat.yag,f-.05,e0+.02,0);add(ins,cyl(.045,.045,.13,18),pMat.yag,f+.1,e0+.12,.27);parts.yag=[f,e0+.1,.3];
 add(ins,box(.24,.18,.17),pMat.aku,f-.28,e0+.36,.5);for(const z of[-.05,.05])add(ins,cyl(.016,.016,.04,10),chrome,f-.28,e0+.47,.5+z);parts.aku=[f-.28,e0+.46,.5];
 add(ins,box(.24,.12,.26),pMat.filtre,f-.12,e0+.38,-.46);parts.filtre=[f-.12,e0+.46,-.46];add(ins,box(.05,.34,1),dk,f+.42,e0+.2,0);
 add(ins,cyl(.055,.055,.5,16),st,f-.55,e0+.05,0,0,0,PI/2);const ex=[[f-.3,e0,.1],[.3,y0+.09,.16],[-.8,y0+.09,.16],[s.ax[1]-.1,y0+.16,.3],[-L*.95,y0+.09,.45]].map(p=>new T.Vector3(...p));add(ins,new T.TubeGeometry(new T.CatmullRomCurve3(ex),50,.03,10),st);add(ins,cyl(.09,.09,.42,20),st,s.ax[1]-.42,y0+.12,.25,0,0,PI/2);
 add(ins,box(.45,.16,.8),dk,s.ax[1]+.55,y0+.14,-.2);for(const a of s.ax)add(ins,cyl(.022,.022,W*1.7,12),st,a,R,0,PI/2);
 const floor=y0+.22,seatAt=(x,z,wd)=>{add(ins,box(.46,.14,wd),seat,x,floor+.14,z);add(ins,box(.12,.56,wd),seat,x-.24,floor+.42,z,0,0,.2);add(ins,box(.08,.15,wd*.5),seat,x-.34,floor+.76,z)};seatAt(s.b+.28,.36,.44);seatAt(s.b+.28,-.36,.44);seatAt(s.q+(s.bed?.3:.18),0,1.1);
 add(ins,new T.TorusGeometry(.17,.016,10,30),dk,s.b+.78,floor+.52,.36,0,PI/2,0);add(ins,box(.2,.2,1.25),dk,c1-.42,floor+.42,0);
 parts.fren=[s.ax[0],R,W+.02];parts.lastik=[s.ax[1],R*1.75,W];
 // Şerit, spoyler, tavan
 const roofY=(x,z)=>{const p=cs(x,16),e=1-Math.abs(z)/p[2];return cs(x,17)[1]+(cs(x,26)[1]-cs(x,17)[1])*(1-(1-e)**2)};
 if(tune.stripe&&tune.stripe!=='yok'){stripeM.color.copy(lin(tune.stripe));const hoodY=(x,z)=>{const z1=w(x)*pr(1),e=cl(1-Math.abs(z)/z1,0,1);return h(x)+.035*(1-(1-e)**2)*Math.min(1,w(x)/W)};
  for(const sd of[1,-1])for(const[a,b,f]of[[c1-.05,L*.955,hoodY],[s.roof[0]+.03,s.roof[1]-.02,roofY],...(s.bed||type==='hatch'||type==='suv'?[]:[[-L*.95,c0+.02,hoodY]])])add(car,grid(24,3,(u,v)=>{const x=a+(b-a)*u,z=(.07+.2*v)*sd;return[x,f(x,z)+.009,z]}),stripeM)}
 if(tune.wing){const top=type==='sedan'||type==='pickup',x=top?-L*.93:c0+.2,y=top?h(-L*.93)+.2:r(s.roof[0])+.03;add(car,box(.26,.025,W*1.62),gloss,x,y,0,0,0,.12);for(const d of[1,-1]){if(top)add(car,box(.09,.2,.025),gloss,x+.03,y-.1,W*.5*d);add(car,box(.28,.1,.02),paint,x,y+.01,W*.81*d)}}
 const mid=(s.roof[0]+s.roof[1])/2,ry0=roofY(mid,0);if(tune.roof&&tune.roof!=='yok'){for(const x of[s.roof[0]+.18,s.roof[1]-.14])add(car,cyl(.018,.018,W*1.3,10),gloss,x,roofY(x,0)+.07,0,PI/2);
  if(tune.roof==='bagaj'){const b=add(car,new T.SphereGeometry(.5,28,16),bagM,mid,ry0+.24,0);b.scale.set(1.35,.32,.72);add(car,box(1.2,.012,.6),chrome,mid,ry0+.24,0)}
  if(tune.roof==='sorf'){const b=add(car,new T.SphereGeometry(.5,32,12),wood,mid,ry0+.12,0);b.scale.set(2.15,.07,.5);const q=add(car,new T.SphereGeometry(.5,24,10),lampR,mid,ry0+.128,0);q.scale.set(2.05,.07,.08)}
  if(tune.roof==='cam'){for(let i=0;i<4;i++)add(car,new T.ConeGeometry(.34-i*.075,.46,18),treeM,mid-.62+i*.36,ry0+.34,0,0,0,-PI/2);add(car,cyl(.05,.05,.3,10),M('#6b3f22',.9,0),mid-.95,ry0+.34,0,0,0,PI/2);for(let i=0;i<22;i++){const a=i*2.4,k=i/22;add(car,new T.SphereGeometry(.026,8,6),[lampR,amber,lampW][i%3],mid-.78+k*1.35,ry0+.34+Math.sin(a)*(.32-k*.27),Math.cos(a)*(.32-k*.27))}}}
 car.position.y=0;sc.add(car);setX(xray);wake();
}
// Zemin: gölge ve dönen platform
const sh=document.createElement('canvas');sh.width=sh.height=256;{const c=sh.getContext('2d'),g=c.createRadialGradient(128,128,10,128,128,126);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.55,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,256,256)}
const base=new T.Group();sc.add(base);const discM=M('#3a4150',.3,.5);add(base,cyl(2.8,2.86,.12,90),discM,0,-.065,0);const ring=new T.MeshBasicMaterial({color:'#ffb800'});add(base,new T.TorusGeometry(2.82,.024,8,120),ring,0,-.03,0,PI/2);
const shadow=add(sc,new T.PlaneGeometry(5.6,2.9),new T.MeshBasicMaterial({map:new T.CanvasTexture(sh),transparent:true,depthWrite:false}),0,.004,0,-PI/2);
const glowC=document.createElement('canvas');glowC.width=glowC.height=128;{const c=glowC.getContext('2d'),g=c.createRadialGradient(64,64,18,64,64,63);g.addColorStop(0,'#fff');g.addColorStop(.5,'#888');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,128,128)}const neonM=new T.MeshBasicMaterial({map:new T.CanvasTexture(glowC),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}),neon=add(sc,new T.CircleGeometry(2.78,60).scale(1,.8,1),neonM,0,.012,0,-PI/2);neon.visible=false;
// Kar
const SN=260,snG=new T.BufferGeometry(),snP=new Float32Array(SN*3);for(let i=0;i<SN;i++){snP[i*3]=(Math.random()-.5)*11;snP[i*3+1]=Math.random()*5;snP[i*3+2]=(Math.random()-.5)*11}snG.setAttribute('position',new T.BufferAttribute(snP,3));const snow=new T.Points(snG,new T.PointsMaterial({color:'#fff',size:.055,transparent:true,opacity:.9,depthWrite:false}));snow.visible=false;snow.frustumCulled=false;sc.add(snow);
const beamM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:0}},vertexShader:'varying float a;void main(){a=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;uniform float k;void main(){gl_FragColor=vec4(1.,.93,.72,k*pow(a,2.2)*.42);}'});
const beams=new T.Group();sc.add(beams);for(const z of[.6,-.6]){const m=add(beams,new T.ConeGeometry(.55,2.4,32,1,true),beamM,0,0,z);m.rotation.z=PI/2}

let yaw=.62,pitch=.2,ty=null,tp=null,vel=0,zoom=1,tz=1,auto=false,tx=0,ttx=0,xray=false,lit=false,raf=0,drag=null,spin=1,last=0,still=matchMedia('(prefers-reduced-motion:reduce)').matches,cb=null,ready=false;
function setX(v){xray=v;for(const m of shell){m.transparent=v||m===seam;m.opacity=v?(m===paint?.16:m===glass?.1:.14):m===seam?.75:1;m.depthWrite=!v;m.needsUpdate=true}if(ins)ins.visible=v;wake()}
function setL(v){lit=v;lampW.emissiveIntensity=v?2.6:.25;lampR.emissiveIntensity=v?1.7:.35;beamM.uniforms.k.value=v?1:0;wake()}
const v3=new T.Vector3();
function frame(t){raf=0;const dt=Math.min(.05,(t-last)/1000||.016);last=t;let mv=false;
 if(snow.visible&&!still){for(let i=0;i<SN;i++){snP[i*3+1]-=dt*(.5+i%5*.13);snP[i*3]+=Math.sin(t/900+i)*dt*.2;if(snP[i*3+1]<0)snP[i*3+1]=5}snG.attributes.position.needsUpdate=true;mv=true}
 if(spin>0&&!still){spin=Math.max(0,spin-dt/1.6);yaw=.62+spin*spin*spin*4.2;mv=true}
 if(!drag&&Math.abs(vel)>.002){yaw+=vel;vel*=.93;mv=true}
 const ez=(a,b)=>{const d=b-a;if(Math.abs(d)>.002){mv=true;return a+d*(still?1:1-Math.exp(-dt*6))}return b};
 if(ty!=null){yaw=ez(yaw,ty);if(yaw===ty)ty=null}if(tp!=null){pitch=ez(pitch,tp);if(pitch===tp)tp=null}zoom=ez(zoom,tz);tx=ez(tx,ttx);
 const W=host.clientWidth,Hh=host.clientHeight;if(!W||!Hh||document.hidden)return;if(auto&&!drag&&!still){yaw+=dt*.5;mv=true}const as=W/Hh,D=Math.max(7.1,10.9/as)*zoom*(spec.L>2.5?1.1:1);
 cam.position.set(D*Math.sin(yaw)*Math.cos(pitch)+tx,.62+D*Math.sin(pitch),D*Math.cos(yaw)*Math.cos(pitch));cam.lookAt(tx*.9,.62,0);
 beams.position.set(spec.L+1.1,spec.R+.34,0);for(const[r,d]of wheels)r.rotation.z=(yaw-.62)*-1.5*d;
 rnd.render(sc,cam);cam.updateMatrixWorld();
 if(cb)cb(Object.entries(parts).map(([k,p])=>{v3.set(...p);const dir=v3.clone().sub(cam.position);v3.project(cam);const s=k==='fren'||k==='lastik'?Math.cos(yaw)>.12:true;return{k,x:(v3.x+1)/2*W,y:(1-v3.y)/2*Hh,on:s}}));
 if(mv||drag)wake()}
function wake(){if(!raf)raf=requestAnimationFrame(frame)}
const el=rnd.domElement;document.addEventListener('visibilitychange',()=>document.hidden||wake());
el.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,m:0};spin=0;ty=tp=null;el.style.cursor='grabbing';el.setPointerCapture(e.pointerId);wake()});
el.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;yaw-=dx*.0085;vel=-dx*.0085*.6;if(e.pointerType==='mouse')pitch=cl(pitch+(e.clientY-drag.y)*.005,.04,1.1);drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)});
for(const n of['pointerup','pointercancel'])el.addEventListener(n,()=>{drag=null;el.style.cursor='grab';wake()});
el.addEventListener('webglcontextrestored',wake);
const rs=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;rnd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();wake()});rs.observe(host);
const near=a=>{a=(a-yaw)%(2*PI);if(a>PI)a-=2*PI;if(a<-PI)a+=2*PI;return yaw+a};
const FOC={yag:[.95,.3,.68],aku:[.8,.55,.62],filtre:[2.4,.55,.62],fren:[.35,.1,.6],lastik:[-.35,.1,.6],silecek:[1.1,.42,.66]};
let cur={};
return{set(o){const u=o.tune||{},key=[o.body,u.rim,u.stripe,u.wing,u.roof].join();if(key!==cur.key){tune=u;build(o.body)}o={...o,key};alloy.color.copy(lin(u.rimC||'#eef1f5'));const fi=u.finish||'parlak';paint.clearcoat=fi==='mat'?0:1;paint.roughness=fi==='mat'?.72:fi==='krom'?.06:fi==='metalik'?.24:.38;paint.metalness=fi==='mat'?.05:fi==='krom'?1:fi==='metalik'?.75:.35;neon.visible=!!u.neon&&u.neon!=='yok';if(neon.visible){neonM.color.set(u.neon);ring.color.set(u.neon)}else ring.color.set('#ffb800');snow.visible=!!u.snow;if(o.color!==cur.color){paint.color.set(o.color).convertSRGBToLinear();const l=o.color==='#30343a';paint.color.multiplyScalar(l?.35:1)}if(o.plate!==cur.plate){plate(o.plate);document.fonts?.load('700 88px "Barlow Semi Condensed"').then(()=>{plate(cur.plate);wake()},()=>{})}cur={...o};wake()},
 status(m){for(const k in m){const c=m[k];pMat[k].color.set(c||'#8a94a3').convertSRGBToLinear();pMat[k].emissive.set(c||'#000').convertSRGBToLinear();pMat[k].emissiveIntensity=k==='silecek'?0:.35;if(k==='silecek')pMat[k].color.set('#0a0a0a')}wake()},
 xray:setX,lights:setL,ring(c){ring.color.set(c);wake()},onFrame(f){cb=f;wake()},
 focus(k){spin=0;vel=0;const f=FOC[k];if(f){ty=near(f[0]);tp=f[1];tz=f[2];ttx=parts[k][0]*.75}else{ty=near(.62);tp=.2;tz=1;ttx=0}wake()},
 turn(){spin=0;vel=0;ty=(ty??yaw)+PI/2;wake()},auto(v){auto=v;if(v)spin=0;wake()},attach(h){rs.unobserve(host);host=h;host.prepend(el);rs.observe(host);wake()},
 shot(w,h,name){const old=cur.plate,pr=rnd.getPixelRatio(),x=xray;if(x)setX(false);if(name)plate(name);const bv=beams.visible;beams.visible=false;rnd.setPixelRatio(1);rnd.setSize(w,h,false);cam.aspect=w/h;const D=Math.max(7.1,10.9/(w/h));cam.position.set(D*Math.sin(.62)*Math.cos(.2),.62+D*Math.sin(.2),D*Math.cos(.62)*Math.cos(.2));cam.lookAt(0,.62,0);cam.updateProjectionMatrix();rnd.render(sc,cam);const o=document.createElement('canvas');o.width=w;o.height=h;o.getContext('2d').drawImage(el,0,0);beams.visible=bv;rnd.setPixelRatio(pr);const W=host.clientWidth||300,H=host.clientHeight||300;rnd.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();if(name)plate(old);if(x)setX(true);wake();return o},
 get state(){return{xray,lit}},_v(y,p){spin=0;yaw=y;pitch=p;wake()},destroy(){rs.disconnect();rnd.dispose();el.remove()}}
};
