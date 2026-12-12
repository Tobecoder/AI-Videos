const fs=require('fs'),{svgPathProperties}=require('svg-path-properties')
const W=1122,H=1402,N=W*H,FPS=30,clamp=(v,m=0,M=1)=>Math.max(m,Math.min(M,v)), lerp=(a,b,t)=>a+(b-a)*t
let seed=12143
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
const paths={}
for(const f of ['lines','paint']){
 let name
 for(let l of fs.readFileSync(f+'.txt','utf8').trim().split(/\r?\n/)){
 l=l.trim();if(!l)continue
 if(l.startsWith('#')){name=l.slice(1);paths[name]=[];continue}
 let path=new svgPathProperties('M'+l), len=path.getTotalLength(),n=Math.ceil(len/2), pts=[]
 for(let i=0;i<=n;i++){
 const {x,y}=path.getPointAtLength(len*i/n)
 pts.push([x,y])
 }
 paths[name].push({pts,len})
 }
}
let t=.45,steps=[],cameras=[],strokes=[],sEvents=[],markers={}
let full=[561,701,.955,0],prev=full
function cam(p,d=.32){
 if(p){
 let vh=701/p[2],vw=561/p[2]
 p[1]=clamp(p[1],.88*vh,1402-.88*vh)
 p[0]=clamp(p[0],.89*vw,1122-.89*vw)
 cameras.push({a:t,b:t+d,prev,next:p});t+=d+.055;prev=p}
}
function add(key,duration,pos=null,stage=0,r=5,z=[],turn=.32){
 cam(pos,turn)
 let start=t,raw=paths[key],ws=raw.map(({len})=>(12+len**.77)*(.85+rnd()*.3)),tot=ws.reduce((a,b)=>a+b,0),group=[]
 for(let i=0;i<raw.length;i++){
 let {pts,len}=raw[i],span=duration*ws[i]/tot, gap=Math.min(span*.215,.034),a=t,b=t+span-gap
 if(stage<0){
 let amount=stage===-2?7:4
 let ph=rnd()*9,ph2=rnd()*10
 pts=pts.map(([x,y],j)=>[x+amount*(.56*Math.sin(ph+j*.031)+.08*Math.sin(j*.18)+.52*Math.cos(ph2)),y+amount*(.56*Math.sin(ph2+j*.04)+.1*Math.cos(j*.2)+.51*Math.sin(ph))])
 }
 let item={pts,len,a,b,key,r,stage,id:i}
 group.push(item);strokes.push(item)
 t+=span
 }
 steps.push({key,start,end:t,stage,r,z,group})
 markers[key]=[start,t]
 t+=.039
}
add('guide',2.64,null,-2)
add('rough',5.15,[561,698,.954,-2],-1,4,[],.23)
t+=.36;let fade=t;t+=.26
add('jaw',1.36,[625,698,1.87,11])
add('left',2.04,[475,598,2.48,14])
add('right',1.74,[683,544,2.65,14],0,5,[],.23)
add('mouth',.85,[627,654,2.24,-6])
add('fringe',2.51,[535,393,1.59,-12])
add('hairL',2.5,[306,509,1.46,-18])
add('templeL',1.76,[344,654,1.83,7])
add('top',1.17,[554,338,1.22,-6])
add('hairR',1.7,[772,464,1.4,15])
add('templeR',2.04,[870,646,1.9,-13])
add('clips',1.31,[803,380,2.66,16])
add('hood',2.38,[557,838,1.022,5])
add('cloth',1.56,[560,874,.995,-1.5])
add('strings',1.02,[681,1187,1.61,-9])
let clean=t
cam(full,.4);t+=.62
add('skin',1.85,[619,668,1.37,2],1,82,[1])
add('tealL',1.66,[526,477,1.01,-4],1,72,[2])
add('tealR',2.01,null,1,72,[2])
add('gold',2.13,[557,1053,1.01,0],1,87,[3])
add('extras',.8,[694,1150,1.48,7],1,34,[8,9])
add('badge',.74,[805,385,2.14,-6],1,28,[4])
add('lips',.43,[599,637,1.71,10],1,32,[5])
add('irises',.89,null,1,36,[6,7])
cam(full);t+=.46
add('skinSh',2.12,[614,672,1.5,10],2,66,[1])
add('fabricSh',2.84,[561,839,1.005,-2],2,60,[3])
add('stringsSh',1.05,[675,1131,1.48,7],2,43,[8,9])
add('hairShL',2.06,[313,535,1.43,-15],2,52,[2])
add('hairShC',2.18,[472,391,1.41,4],2,57,[2])
add('hairShR',2.7,[785,468,1.27,14],2,58,[2])
add('badgeSh',.83,[818,386,2.42,-5],2,19,[4])
add('blush',1.72,[595,672,1.95,12],2,39,[1,5])
add('eyeL',1.32,[460,609,2.96,14],2,26,[6,7])
add('glintL',1.13,null,4,12,[6,7])
add('eyeR',1.26,[709,547,2.86,14],2,26,[6,7],.25)
add('glintR',1.04,null,4,12,[6,7])
add('faceLight',1.08,[633,704,1.71,1],4,22,[1,5])
cam(full,.41);t+=.27
add('clothLight',1.71,[556,1088,1.02,1],4,43,[3,8,9])
add('rimL',2.14,[367,436,1.18,-14],4,38,[2])
add('rimR',1.8,[749,424,1.27,9],4,39,[2,4])
add('bands',1.85,[537,323,1.62,13],4,22,[2])
cam(full,.42);t+=.35
add('spark',1.42,null,4,7,[10])
let finish=t
t+=.38;cam([561,701,1.001,0],.5);t+=2.65
let frames=Math.ceil(t*FPS)
function camera(time){
 let p=full
 for(let c of cameras){
 if(time<c.a)return p
 if(time<c.b){
 let v=(time-c.a)/(c.b-c.a);v=v*v*v*(10+v*(-15+6*v))
 return c.prev.map((x,j)=>lerp(x,c.next[j],v))
 }
 p=c.next
 }
 return p
}
function ease(u){return .6*u+.4*(3-2*u)*u*u}
function at(s,u){
 let a=ease(clamp(u))*(s.pts.length-1),j=Math.min(a|0,s.pts.length-2),p=s.pts[j],q=s.pts[j+1]
 return [lerp(p[0],q[0],a-j),lerp(p[1],q[1],a-j)]
}
module.exports={W,H,N,FPS,clamp,lerp,rnd,camera,at,steps,markers,frames,finish,strokes,fade,clean,ease}
if(require.main===module){
console.log(frames,'frames',frames/FPS,'sec',strokes.length,'strokes')
for(let s of steps)console.log(s.key,s.start.toFixed(2),s.end.toFixed(2))
}
