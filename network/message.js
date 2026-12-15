(()=>{
const $=q=>document.querySelector(q), canvas=$('#wave'),c=canvas.getContext('2d');
const panel=$('#message'),page=$('#portfolio'),drawer=$('#checkout');
const script=[[0,'I’ve spent five years figuring out what works for me.'],[4.3,'I’m turning those lessons into ten apps.'],[7.5,'Two are ready. The first one’s free.'],[10.8,'Want to help me build the rest?'],[13.8,'Pay twenty dollars once.'],[16,'You get both apps today,'],[18.3,'and the next eight as I release them.'],[21.5,'Your price stays the same.']];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw(time){
 c.clearRect(0,0,400,72);
 c.lineWidth=5;
 c.lineCap='round';
 for(let i=0;i<50;i++){
   const phase=i*.54-time*8;
   const level=Math.abs(Math.sin(phase)*.64+Math.sin(phase*.43+time)*.36);
   const h=1+30*level*Math.sin(Math.PI*(i+.5)/50)**.5;
   c.strokeStyle=i/50<elapsed/24?'#ffbf65':'#9ddcff';
   c.beginPath();c.moveTo(i*8+4,36-h);c.lineTo(i*8+4,36+h);c.stroke();
 }
}
let elapsed=0,last=0,paused=false,started=false,previous='',frame;
function tick(now){
 if(panel.hidden)return;
 const playing=!paused&&!drawer.open&&!page.classList.contains('is-focused')&&!document.hidden;
 if(playing)elapsed+=Math.max(0,now-last)/1000;
 last=now;
 if(elapsed>=24)return finish();
 const text=script.filter(([seconds])=>seconds<=elapsed).at(-1)[1];
 if(previous!==text){
   previous=text;
   $('#caption').textContent=text;
   if(!reduced)$('#caption').animate([{opacity:0},{opacity:1}],{duration:240});
 }
 if(playing){
   draw(reduced?0:elapsed);
   const seconds=Math.ceil(24-elapsed);
   if(canvas.getAttribute('aria-valuenow')!==String(24-seconds)){
     canvas.setAttribute('aria-valuenow',24-seconds);
     $('#timer').textContent='0:'+String(seconds).padStart(2,'0');
   }
 }
 frame=requestAnimationFrame(tick);
}
function finish(){
 if(panel.hidden)return;
 cancelAnimationFrame(frame);
 panel.hidden=true;


}
function begin(){
 if(started||$('#offers').hidden)return;
 started=true;

 panel.hidden=false;
 last=performance.now();
 tick(last);

}
$('#pause').onclick=()=>{
 paused=!paused;
 $('#pause').setAttribute('aria-label',paused?'Resume captions':'Pause captions');
};
$('#hide-note').onclick=finish;
drawer.querySelector('details').addEventListener('toggle',event=>{
 if(event.target.open)drawer.scrollTo({top:drawer.scrollHeight,behavior:reduced?'instant':'smooth'});
});
document.addEventListener('visibilitychange',()=>last=performance.now());
window.addEventListener('bravovic:demo-purchase',finish);

if(window===parent)begin();
else window.addEventListener('message',e=>{
 if(e.origin===location.origin&&e.source===parent&&e.data==='bravovic:arrived')begin();
});
})();
