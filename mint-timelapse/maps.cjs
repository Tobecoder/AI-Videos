const {W,H,N,FPS,steps,markers,clamp,finish}=require('./timeline.cjs'),fs=require('fs')
const zones=fs.readFileSync('zones.raw')
function build(stage){
 let times=new Uint16Array(N),score=new Float32Array(N).fill(1e7)
 let events=steps.filter(e=>e.stage===stage)
 for(let step of events){
 let {r,z}=step,allow=Array.from({length:11},(_,j)=>stage===0||z.includes(j)),m=stage===0?28:Math.ceil(1.25*r+16)
 for(let path of step.group){
 let {pts,a,b}=path,inc=stage===0?1:Math.max(1,r/13|0)
 for(let p=0;p<pts.length+inc-1;p+=inc){
 let i=Math.min(p,pts.length-1),[x,y]=pts[i],v=i/(pts.length-1),u=v
 for(let j=0;j<6;j++)u+=(v-.6*u-.4*(3-2*u)*u*u)/1.16
 let t=a+u*(b-a),fr=Math.round(t*FPS)
 let rr=r*(.82+.19*Math.sin(Math.PI*v)+.033*Math.sin(i*.19))
 let left=Math.max(0,Math.floor(x-m)),right=Math.min(W-1,x+m|0),top=Math.max(0,Math.floor(y-m)),bottom=Math.min(H-1,y+m|0)
 for(let yy=top;yy<=bottom;yy++){
 let dy=(yy-y)**2,off=yy*W
 for(let xx=left;xx<=right;xx++){
 let k=off+xx,zone=zones[k]
 if(!allow[zone]||score[k]<0)continue
 let ds=(xx-x)**2+dy
 let dist=stage===0?ds-105:ds-rr*rr
 if(dist>=score[k])continue
 times[k]=fr
 score[k]=dist
 }
 }
 }
 }
 }
 // Complete narrow gaps from the closest adjacent stroke in the same color group
 for(let n=0;n<3;n++){
 for(let dir of [1,-1]){
 for(let k=dir===1?0:N-1;k>=0&&k<N;k+=dir){
 if(score[k]<1e5)continue
 for(let j of [k-dir,k-W*dir]){
 if((stage===0||zones[k]===zones[j])&&times[j]&&(!times[k]||score[k]>Math.max(1e5,score[j])+1)){
 score[k]=Math.max(1e5,score[j])+1;times[k]=times[j]
 }
 }
 }
 }
 }
 for(let k=0;k<N;k++){
 let zone=zones[k]
 if(!times[k]){
 let e=events.find(s=>s.z.includes(zone))
 if(e)times[k]=Math.round(e.end*FPS)
 }
 }
 return times
}
const maps=[0,1,2,4].map(build)
for(let i=0;i<N;i++){
 const z=zones[i]
 if(z===10){maps[0][i]=maps[1][i]=maps[2][i]=maps[3][i];continue}
 if(!z){maps[0][i]=maps[1][i]=maps[2][i]=maps[3][i]=Math.round(markers.skin[0]*FPS);continue}
 for(let j=1;j<4;j++)maps[j][i]=Math.max(maps[j][i],maps[j-1][i])
}
for(let i=0;i<4;i++)fs.writeFileSync('map'+i+'.raw',Buffer.from(maps[i].buffer))
