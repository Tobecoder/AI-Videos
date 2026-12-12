const {createCanvas,loadImage,Path2D,ImageData}=require('@napi-rs/canvas'),fs=require('fs')
const W=1122,H=1402,N=W*H, clamp=(f,a=0,b=1)=>Math.min(Math.max(f,a),b)
function mask(path){
 let ctx=createCanvas(W,H).getContext('2d')
 ctx.fill(new Path2D(path),'nonzero')
 let data=ctx.getImageData(0,0,W,H).data, bit=new Uint8Array(N)
 for(let k=0;k<N;k++) bit[k]=data[k*4+3]
 return bit
}
function lerpEye(a,b,k){return a+(b-a)*k}function skyClip(x,y,l,r,g,b){return ((x>791&&x<845&&y>295&&y<330&&x<794+1.34*(y-291)+5)||(x>830&&x<865&&y>=365&&y<402&&x<833+(y-365)*1.25))&&l>173&&r>g-15}
function localMax(L,xr){
 const temp=new Uint8Array(N),out=new Uint8Array(N)
 for(let i=0;i<N;i++){
 let a=0;for(let j=-xr;j<=xr;j++)if(a<L[i+j])a=L[i+j]
 temp[i]=a}
 for(let i=0;i<N;i++){let a=0;for(let j=-xr;j<=xr;j++)if(a<temp[i+j*W])a=temp[i+j*W];out[i]=a}
 return out
}
async function generate(){
 const img=await loadImage('./Mint.png'),c=createCanvas(W,H),ctx=c.getContext('2d')
 ctx.drawImage(img,0,0);const orig=ctx.getImageData(0,0,W,H).data
 let L=new Uint8Array(N)
 for(let i=0;i<N;i++)L[i]=(orig[4*i]*3+orig[4*i+1]*5+orig[4*i+2]*2)/10
 let high=localMax(L,4)
 let eyes=mask('M374 642 Q404 549 485 580 Q518 601 510 649 Q476 659 444 678 Q408 686 374 653 Z M667 539 Q689 485 751 505 Q788 521 794 549 Q774 604 740 596 L690 600Z')
 let iris=mask('M416 603 Q456 560 505 599 Q523 621 508 650 L455 677 Q406 671 416 603Z M670 529 Q710 489 755 516 Q773 564 751 596 L690 601 Q661 578 670 529Z')
 let star=mask('M722 363 L800 286 L860 358 L807 398 L744 396Z M759 423 L837 361 L897 425 L834 455 L767 443Z')
 let mouth=mask('M572 741 Q620 714 679 710 Q691 717 681 768 C659 832 593 801 572 741Z')
 let body=mask('M0 1402 L0 905 L160 842 L282 805 L338 805 Q480 820 546 918 L592 987 Q773 1123 776 1018 L720 959 L742 887 L873 880 L1122 914 L1122 1402Z')
 let cords=mask('M523 1402 L589 1132 Q561 1082 604 1071 Q648 1078 631 1135 L571 1402Z M791 1402 L770 1181 Q746 1169 773 1138 Q821 1106 812 1176 L830 1402Z')
 let skin=mask('M337 464 L403 335 L592 265 L809 490 L873 532 L933 597 L879 696 L816 715 L755 815 L719 954 L783 1026 L710 1066 L572 990 L540 918 L562 849 L329 787Z')
 let ink=Buffer.alloc(N*4),flat=Buffer.alloc(N*4),shade=Buffer.alloc(N*4),detail=Buffer.alloc(N*4),zones=Buffer.alloc(N)
 let palette=[[255,255,255],[255,230,211],[85,191,188],[255,220,135],[255,213,76],[255,163,149],[187,110,58],[255,252,252],[255,247,231],[250,249,255],[255,255,255]]
 for(let i=0;i<N;i++){
 const x=i%W,y=i/W|0,k=i*4,r=orig[k],g=orig[k+1],b=orig[k+2],l=L[i],mx=high[i],d=mx-l
 let z=0,a=0,h=0,del=0
 let sparkle=(x<215&&y<250)||(x>964&&y<314)||(x>973&&y>799&&y<883)
 if(sparkle){z=10}
 else if(eyes[i])z=iris[i]?6:7
 else if(mouth[i])z=5
 else if(star[i]&&r>g*.95&&(r>b*1.12||r>216))z=4
 else if(cords[i] && (r-b<65||l<100))z=8
 else if((body[i]||y>1063)&&r>b+45&&g>b+19&&r>g*.98)z=3
 else if((body[i]||y>1052)&&x>597&&x<845&&y>1002&&y<1188&&b>r-11)z=9
 else if(skin[i]&&r>g+6&&r>b+5)z=1
 else if(l<247||Math.max(r,g,b)-Math.min(r,g,b)>16)z=2
 if(!sparkle && (z===2||z===1) && l>244 && Math.max(r,g,b)-Math.min(r,g,b)<16)z=0
 if(z===2&&l>135&&y>350&&y<668&&x>354&&x<811&&r>=g-34&&r>b-26)z=1
 if(z===2&&l>140&&x>410&&x<520&&y>550&&y<666&&r>g-28)z=7
 if(z===0&&x>300&&x<817&&y>145&&y<800)z=skin[i]?1:2
 if(z===2&&skyClip(x,y,l,r,g,b))z=4
 if(z===2&&y>817&&x>513&&x<759&&l>191&&r>g)z=1
 if(z===2&&y>879&&l>126&&r>g-5&&g>b-8)z=3
 if(z===2&&r>g+9&&r>b+11&&(x<326||x>950||y<310||y>810))z=2
 if(z===2&&y>882&&r>g&&g>b+6)z=3
 if(z===2&&y>935&&l>215&&g<b)z=0
 if(!sparkle){
 let dark=clamp((92-l)/54),edge=clamp((d-17)/(Math.max(53,mx*.70)-17))
 a=Math.max(dark,edge*clamp((177-l)/80))
 if(g>r+5||b>r+15){
 a=Math.max(clamp((59-g)/32),clamp((d-5)/(Math.max(26,mx*.69)-5))*clamp((151-l)/65))
 }
 if(z===1||z===5||z===3||z===4||z===8||z===9)a=Math.max(clamp((126-l)/55),clamp((d-27)/119)*clamp((205-l)/90))
 if(z===6||z===7)a=Math.max(clamp((87-l)/48),clamp((d-35)/118)*clamp((146-l)/60))
 if(z===6&&((x-470)**2/144+(y-619)**2/240<1||(x-711)**2/144+(y-551)**2/250<1))a=1
 if(z===0)a=0
 if(z===6){
 let el=x<580?((x-464)/50)**2+((y-626)/48)**2:((x-715)/46)**2+((y-554)/50)**2
 let pup=x<580?((x-470)/12)**2+((y-619)/15)**2:((x-711)/12)**2+((y-551)/16)**2
 if(el<.74 && pup>1.05&& l>53)a*=.07
 if(pup<1)a=1
 if(el>.62)a=Math.max(a,.78*(iris[i-2]===0||iris[i+2]===0||iris[i-2*W]===0||iris[i+2*W]===0))}
 if(z===3||z===1||z===2)a=clamp((a-.11)/.89)
 }
 zones[i]=z
 if(z===2){h=Math.max(clamp((l-168)/34),clamp((r-103)/56));del=clamp((l-132)/90)*.4}
 if(z===1){h=clamp((r-246)/8)*clamp((g-237)/18);del=clamp((234-g)/75)*.42}
 if(z===3)h=clamp((g-226)/15)
 if(z===4||z===8||z===9)h=clamp((l-227)/25)
 if(z===6||z===7){h=Math.max(clamp((l-186)/53),clamp((r-205)/41));del=.27;if(z===7)h=0}
 if(z===5)h=clamp((l-176)/34)
 if(z===10){h=1;del=1}
 for(let j=0;j<3;j++){
 const p=palette[z][j],s=orig[k+j],inkC=[51,35,53][j]
 ink[k+j]=Math.round(255*(1-a)+inkC*a)
 flat[k+j]=Math.round(p*(1-a)+inkC*a)
 let dull=flat[k+j]
 if(z===2)dull=[64,177,175][j]
 if(z===6){
 let bot=clamp(((x<580?y-581:y-513))/80)
 dull=lerpEye([99,49,38][j],[230,140,54][j],bot)
 if((x-462)**2+(y-593)**2<262||(x-708)**2+(y-524)**2<235)h=Math.max(h,clamp((l-66)/58))
 }
 shade[k+j]=Math.round(s*(1-h)*(1-del)+dull*(h+(1-h)*del))
 detail[k+j]=Math.round(s*(1-h)+dull*h)
 }
 ink[k+3]=flat[k+3]=shade[k+3]=detail[k+3]=255
 }
 // suppress fringe colors in the animation mattes at thin, anti-aliased boundaries
 for(let i=2*W;i<N-2*W;i++){
 let z=zones[i], k=4*i
 if(z!==2||L[i]<125)continue
 let hits=0,bodyHits=0
 for(let j of [i-2*W,i+2*W,i-2,i+2,i-W-1,i-W+1,i+W+1,i+W-1]){if(zones[j]===0)hits++;if(zones[j]===3)bodyHits++}
 if(hits>1&&L[i]>169||bodyHits>1&&i>W*890){
 zones[i]=hits>1?0:3
 for(let j=0;j<3;j++){
 flat[k+j]=Math.round(palette[zones[i]][j]*ink[k+j]/255)
 shade[k+j]=detail[k+j]=orig[k+j]
 }
 }
 }
 const maps={ink,flat,shade,detail,orig:Buffer.from(orig),zones}
 for(let [key,data] of Object.entries(maps)){
 fs.writeFileSync(key+'.raw',data)
 if(key==='zones'||key==='orig')continue
 ctx.putImageData(new ImageData(new Uint8ClampedArray(data),W,H),0,0)
 let out=createCanvas(720,900)
 out.getContext('2d').drawImage(c,0,0,720,900)
 fs.writeFileSync(key+'.png',out.toBuffer('image/png'))
 }
}
generate()
