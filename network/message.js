(()=>{
const $=q=>document.querySelector(q), canvas=$('#orb'),c=canvas.getContext('2d'),TAU=Math.PI*2;
const panel=$('#message'),page=$('#portfolio'),drawer=$('#checkout');
const script=[[0,'I’ve spent five years figuring out what works for me.'],[4.3,'I’m turning those lessons into ten apps.'],[7.5,'Two are ready. The first one’s free.'],[10.8,'Want to help me build the rest?'],[13.8,'Pay twenty dollars once.'],[16,'You get both apps today,'],[18.3,'and the next eight as I release them.'],[21.5,'Your price stays the same.']];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw(t,e){
 c.clearRect(0,0,800,800);c.save();c.translate(400,400);c.globalCompositeOperation='lighter';
 function glow(r,color){let g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2)}
 glow(360,'#08436e88');
 for(let i=0;i<52;i++){
 c.beginPath();
 for(let j=0;j<=240;j++){
 let a=j/240*TAU,k=i/52,r=144+66*k+(14+e*52)*Math.sin(3*a+t+3*k)+17*Math.cos(5*a-t*.6-5*k)+9*Math.sin(9*a+7*k+t);
 c.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
 c.closePath();c.strokeStyle=i%9?'#63ccff40':'#ffbc644f';c.lineWidth=i%9?1:2;c.stroke();
 }
 for(let i=0;i<80;i++){let a=i*2.4+t*.06,r=225+99*Math.sin(i*754+t*.19);c.fillStyle=i%5?'#97e3ff99':'#ffd69c';c.beginPath();c.arc(r*Math.cos(a),r*Math.sin(a),1+i%3,0,TAU);c.fill()}
 glow(118+65*e,'#ff9528');glow(55+30*e,'#ffda82');glow(25+12*e,'white');c.restore()
}
let elapsed=0,last=0,paused=false,started=false,previous='',frame;
function tick(now){
 if(panel.hidden)return;
 if(!paused&&!drawer.open&&!document.hidden)elapsed+=Math.max(0,now-last)/1000;
 last=now;
 if(elapsed>=24)return finish();
 const text=script.filter(([seconds])=>seconds<=elapsed).at(-1)[1];
 if(previous!==text){
   previous=text;
   $('#caption').textContent=text;
   if(!reduced)$('#caption').animate([{opacity:0},{opacity:1}],{duration:240});
 }
 if(!paused&&!drawer.open){
   const e=.5+.25*Math.sin(elapsed*13)+.24*Math.cos(elapsed*19);
   draw(reduced?0:elapsed*.6,reduced?0:e);
   $('progress').value=elapsed;
   $('#timer').textContent='0:'+String(Math.floor(elapsed)).padStart(2,'0')+' / 0:24';
 }
 frame=requestAnimationFrame(tick);
}
function finish(){
 if(panel.hidden)return;
 cancelAnimationFrame(frame);
 panel.hidden=true;
 page.inert=false;
 if(!drawer.open)$('#free').focus({preventScroll:true});
}
function begin(){
 if(started||$('#offers').hidden)return;
 started=true;
 page.inert=true;
 panel.hidden=false;
 last=performance.now();
 tick(last);
 panel.tabIndex=-1; panel.focus({preventScroll:true});
}
$('#pause').onclick=()=>{paused=!paused;$('#pause').textContent=paused?'Resume':'Pause'};
$('#buy').onclick=()=>drawer.showModal();
$('#explore').onclick=finish;
document.addEventListener('visibilitychange',()=>last=performance.now());
window.addEventListener('bravovic:demo-purchase',finish);
window.addEventListener('keydown',e=>{if(!drawer.open&&e.key==='Escape')finish()});
if(window===parent)begin();
else window.addEventListener('message',e=>{
 if(e.origin===location.origin&&e.source===parent&&e.data==='bravovic:arrived')begin();
});
})();
