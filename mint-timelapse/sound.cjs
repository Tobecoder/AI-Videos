const {strokes,frames,FPS,rnd}=require('./timeline.cjs'),fs=require('fs')
const rate=48000,N=rate*frames/FPS,pcm=new Float32Array(N*2)
function noise(){return rnd()*2-1}
function panAdd(i,v,bal){pcm[2*i]+=v*(1-bal);pcm[2*i+1]+=v*(1+bal)}
function pen(s){
 let start=Math.floor(s.a*rate),len=Math.floor(rate*(s.b-s.a)),p=s.pts,fade=s.stage<0?1.23:s.stage===0?.86:.64
 let kHz=1400+rnd()*900,h=2*Math.sin(Math.PI*kHz/rate),low=0,band=0,low2=0,band2=0
 let strength=(.62+.51*rnd())*fade,grain=0
 let f0=148+rnd()*80,f1=394+rnd()*111,f2=920+rnd()*150,vel=(.5+rnd()*.45)*strength
 for(let i=0;i<len;i++){
 let pos=i/len,stage=pos*(p.length-1)|0,bal=(p[stage][0]/1122-.5)*.48
 let a=noise()
 low+=h*band;band+=h*(a-low-.63*band)
 low2+=.104*band2;band2+=.104*(a-low2-.84*band2)
 grain+=.005*(noise()-grain)
 let env=Math.min(i/225,(len-i)/495,1)*(.35+.65*Math.sin(Math.PI*pos)**.48)
 let grit=(band*.026+band2*.035+(a-low)*.006)*env*strength*Math.min(1.6,1+grain*5)
 panAdd(start+i,grit,bal)
 }
 for(let i=0;i<2800;i++){
 let t=i/rate,phase=t*Math.PI*2
 let tone=(.065*Math.sin(phase*f0)*Math.exp(-t*92)+.048*Math.sin(phase*f1)*Math.exp(-t*156)+.042*Math.sin(phase*f2)*Math.exp(-t*240)+.037*noise()*Math.exp(-t*840))*vel
 panAdd(start+i,tone,(p[0][0]/1122-.5)*.45)
 }
}
for(let s of strokes)pen(s)
let last=0
for(let i=0;i<N;i++){
 last+=.052*(noise()-last)
 panAdd(i,last*.002*Math.min(i/18000,(N-i)/48000,1),0)
}
for(let i=0;i<pcm.length;i++)pcm[i]=Math.tanh(pcm[i]*2.1)
fs.writeFileSync('sound.f32',Buffer.from(pcm.buffer))
