const {W,H,N,FPS,steps,markers,frames,fade,clean,strokes,camera,clamp,at,lerp,ease,finish}=require('./timeline.cjs')
const {createCanvas,ImageData}=require('@napi-rs/canvas'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events')
const test=process.argv[2]==='test',sw=test?360:1080,sh=sw*1.25
function layer(){
 let c=createCanvas(W,H);return c.getContext('2d')
}
const source=layer(),guides=layer(),rough=layer(),paper=layer()
let pixels=new ImageData(W,H),pix=new Uint32Array(pixels.data.buffer)
pix.fill(0xffffffff)
let stepsByFrame=Array.from({length:frames},()=>[]),nEv=0
for(let j=0;j<4;j++){
 let data=new Uint32Array(fs.readFileSync(['ink','flat','shade','orig'][j]+'.raw').buffer)
 let tm=new Uint16Array(fs.readFileSync('map'+j+'.raw').buffer)
 let prev=j?new Uint32Array(fs.readFileSync(['ink','flat','shade'][j-1]+'.raw').buffer):null
 for(let k=0;k<N;k++){
 if((prev?prev[k]:0xffffffff)===data[k])continue
 stepsByFrame[tm[k]].push(k,data[k]|0);nEv++
 }
}
console.error('changes',nEv)
let output=createCanvas(sw,sh),ctx=output.getContext('2d')
function pencil(g,s,time){
 let {a,b,pts,id,stage}=s,progress=ease(clamp((time-a)/(b-a))),n=Math.floor(progress*(pts.length-1))
 if(n<1)return
 const guide=stage===-2
 for(let j=0;j<(guide?2:3);j++){
 g.strokeStyle=guide?'#6480a1':'#394963'
 g.globalAlpha=j===0?(guide?.54:.8):.3
 g.lineCap='round';g.lineJoin='round'
 let start=j?Math.floor((pts.length-1)*(.06+.04*j)):0
 if(start>=n)continue
 g.beginPath()
 for(let i=start;i<=n;i++){
 let [x,y]=pts[i],off=j===0?0:j===1?1:-1
 x+=off*(1.9+2.7*Math.cos(.036*i+id*2.3+j)+.3*Math.sin(2*i))+.18*Math.sin(i*31)
 y+=off*(1.8+2.7*Math.cos(.043*i+id+j)+.32*Math.cos(2.4*i))+.2*Math.cos(i*4.5)
 if(i===start)g.moveTo(x,y);else g.lineTo(x,y)
 }
 g.lineWidth=(j===0?(guide?1.68:2.05):1.17)
 g.stroke()
 }
 g.globalAlpha=1
}
function cursor(time,cx,cy,zoom,angle){
 let s=strokes.find(p=>p.b>=time)
 if(!s||time<s.a-.034)return
 let u=clamp((time-s.a)/(s.b-s.a)),[x,y]=at(s,u)
 let dx=x-cx,dy=y-cy
 let px=sw/2+zoom*(dx*Math.cos(angle)-dy*Math.sin(angle)),py=sh/2+zoom*(dx*Math.sin(angle)+dy*Math.cos(angle))
 let sc=sw/1080
 let radius=s.stage<=0?sc*9.3:Math.max(9.3*sc,s.r*zoom*(.82+.19*Math.sin(Math.PI*u)))
 ctx.save();ctx.translate(px,py);ctx.globalAlpha=s.stage>0?.68:.90
 ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2)
 ctx.strokeStyle='rgba(255,255,255,.83)';ctx.lineWidth=sc*3.8;ctx.stroke()
 ctx.strokeStyle='rgba(27,26,37,.88)';ctx.lineWidth=sc*1.75;ctx.stroke()
 ctx.beginPath();ctx.arc(0,0,sc*1.7,0,Math.PI*2);ctx.fillStyle='#343441';ctx.fill()
 ctx.restore()
}
let last=-1
function draw(f){
 let time=f/FPS
 let delta=false
 for(let q=last+1;q<=f;q++){
 let arr=stepsByFrame[q]
 if(arr.length)delta=true
 for(let i=0;i<arr.length;i+=2)pix[arr[i]]=arr[i+1]
 }
 if(delta||last<0)source.putImageData(pixels,0,0)
 last=f
 let display=source.canvas
 if(time<clean+.24){
 if(time<=fade||!roughDone){
 guides.clearRect(0,0,W,H);rough.clearRect(0,0,W,H)
 for(let s of strokes){if(s.stage>=0||s.a>=time)break
 pencil(s.stage===-2?guides:rough,s,time)
 }
 if(time>fade)roughDone=true
 }
 paper.drawImage(source.canvas,0,0)
 paper.globalAlpha=.84*(1-clamp((time-3.1)/.34)*.49)*(1-clamp((time-fade)/.22))
 if(paper.globalAlpha>.001)paper.drawImage(guides.canvas,0,0)
 paper.globalAlpha=(1-.64*clamp((time-fade)/.22))*(1-clamp((time-clean)/.24))
 paper.drawImage(rough.canvas,0,0);paper.globalAlpha=1
 display=paper.canvas
 }
 let [cx,cy,mag,deg]=camera(time),zoom=sw/W*mag,ang=deg*Math.PI/180
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,sw,sh)
 ctx.save();ctx.translate(sw/2,sh/2);ctx.rotate(ang);ctx.scale(zoom,zoom);ctx.translate(-cx,-cy)
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=test?'medium':'low'
 ctx.drawImage(display,0,0)
 ctx.restore()
 cursor(time,cx,cy,zoom,ang)
}
let roughDone=false
async function run(){
 if(test){
 const times=process.argv.slice(3).map(Number)
 let grid=createCanvas(4*sw,Math.ceil(times.length/4)*sh),g=grid.getContext('2d')
 for(let [idx,tm] of times.entries()){
 draw(Math.round(tm*FPS))
 g.drawImage(output,sw*(idx%4),sh*(idx>>2))
 }
 fs.writeFileSync('test.png',grid.toBuffer('image/png'));return
 }
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',sw+'x'+sh,'-framerate','30','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','veryfast','-crf','15','-threads','8','-movflags','+faststart','video.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 let now=Date.now()
 for(let f=0;f<frames;f++){
 draw(f)
 let buf=output.data()
 if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
 if(f%150===0)console.error(f,(Date.now()-now)/1000,Math.round(process.memoryUsage().rss/1e6))
 }
 ff.stdin.end();const [code]=await once(ff,'close');if(code!==0)throw new Error('Video encoding failed')
}
run()
