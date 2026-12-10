const $ = selector => document.querySelector(selector);
const canvas=$("#garden"), ctx=canvas.getContext("2d");
const viewport=$("#viewport"), selector=$("#stop-select"), scrollGuide=$("#scroll-guide");
const dialog=$("#game-dialog"), dialogContent=$("#dialog-content"), status=$("#garden-status");
const motion=matchMedia("(prefers-reduced-motion: reduce)");
const query=new URLSearchParams(location.search);
const startingStop=Math.max(0,waypoints.findIndex(stop=>stop.id===query.get("stop")));
const player={...waypoints[startingStop],direction:"down",moving:false};
const held=new Set();
const storageKey="under-the-sakura:stamps";
let stamps=new Set();
try {
  const saved=JSON.parse(localStorage.getItem(storageKey)||"[]");
  if(Array.isArray(saved)) stamps=new Set(saved.filter(id=>portfolio.projects.some(project=>project.id===id)));
} catch {}
let mode="roam", currentStop=startingStop, near=-1, celebration=0;
let progress=stopIndices[startingStop], targetProgress=progress, pendingTravel=false;
let returnFocus, activityToken=0, scrollWrite=null;

selector.innerHTML=waypoints.map((stop,i)=>'<option value="'+i+'">'+stop.name+'</option>').join("");
scrollGuide.innerHTML=waypoints.map(stop=>"<div>"+stop.name+"</div>").join("");
function updateStampCount(){ $("#stamp-count").textContent=stamps.size+"/3"; }
updateStampCount();
function stamp(id){
  if(stamps.has(id))return "";
  stamps.add(id);
  try {localStorage.setItem(storageKey,JSON.stringify([...stamps]));} catch {}
  updateStampCount();
  if(stamps.size===3){
    celebration=performance.now()+4000;
    status.textContent="All three blossoms earned. The courtyard lanterns are lit!";
    return " All three blooms earned. The courtyard lanterns are lit!";
  }
  return " Blossom stamp earned.";
}
function closest(x,y){
  return waypoints.reduce((best,stop,i)=>Math.hypot(x-stop.x,y-stop.y)<Math.hypot(x-waypoints[best].x,y-waypoints[best].y)?i:best,0);
}
function nearestRoute(x,y){
  let best=Infinity, result=0;
  route.slice(1).forEach((end,i)=>{
    const start=route[i],dx=end.x-start.x,dy=end.y-start.y;
    const ratio=clamp(((x-start.x)*dx+(y-start.y)*dy)/(dx*dx+dy*dy),0,1);
    const distance=Math.hypot(x-start.x-ratio*dx,y-start.y-ratio*dy);
    if(distance<best){best=distance;result=i+ratio;}
  });
  return result;
}
function paintLocation(){
  const closestIndex=closest(player.x,player.y), stop=waypoints[closestIndex];
  near=Math.hypot(player.x-stop.x,player.y-stop.y)<=24?closestIndex:-1;
  $("#cue").hidden=mode!=="roam"||near<0;
  $("#touch-interact").disabled=near<0;
  $("#position-label").textContent=mode==="tour"?waypoints[currentStop].name:(near<0?"Garden Path":stop.name);
  const selection=String(mode==="tour"?currentStop:closestIndex);
  if(selector.value!==selection && document.activeElement!==selector) selector.value=selection;
}
function syncTour(){
  const max=scrollGuide.scrollHeight-scrollGuide.clientHeight;
  scrollWrite=Math.round(max*stopIndices[currentStop]/(route.length-1));
  scrollGuide.scrollTop=scrollWrite;
  $("#previous").disabled=currentStop===0;
  $("#next").disabled=currentStop===waypoints.length-1;
  $("#read-stop").textContent="Open this stop";
}
function setMode(nextMode){
  if(mode===nextMode)return;
  mode=nextMode;held.clear();
  $("#roam").setAttribute("aria-pressed",String(mode==="roam"));
  $("#tour").setAttribute("aria-pressed",String(mode==="tour"));
  $("#roam-panel").hidden=mode!=="roam";
  $("#tour-panel").hidden=mode!=="tour";
  if(mode==="tour"){
    currentStop=closest(player.x,player.y);
    progress=nearestRoute(player.x,player.y);
    targetProgress=progress;
    pendingTravel=false;
    syncTour();
  }
  paintLocation();
}
function setTourStop(index){
  currentStop=clamp(index,0,waypoints.length-1);
  targetProgress=stopIndices[currentStop];
  pendingTravel=true;
  syncTour();paintLocation();
}
$("#roam").addEventListener("click",()=>setMode("roam"));
$("#tour").addEventListener("click",()=>setMode("tour"));
$("#next").addEventListener("click",()=>setTourStop(currentStop+1));
$("#previous").addEventListener("click",()=>setTourStop(currentStop-1));
selector.addEventListener("change",()=>{
  const index=Number(selector.value);
  if(mode==="roam")setMode("tour");
  setTourStop(index);
});
scrollGuide.addEventListener("scroll",()=>{
  if(mode!=="tour")return;
  if(scrollWrite!==null && Math.abs(scrollGuide.scrollTop-scrollWrite)<2){scrollWrite=null;return;}
  scrollWrite=null;
  const max=scrollGuide.scrollHeight-scrollGuide.clientHeight;
  if(max<=0)return;
  targetProgress=(scrollGuide.scrollTop/max)*(route.length-1);
  pendingTravel=true;
  currentStop=stopIndices.reduce((best,stop,i)=>Math.abs(stop-targetProgress)<Math.abs(stopIndices[best]-targetProgress)?i:best,0);
  $("#previous").disabled=currentStop===0;$("#next").disabled=currentStop===waypoints.length-1;
  paintLocation();
});
const directions={arrowup:"up",w:"up",arrowdown:"down",s:"down",arrowleft:"left",a:"left",arrowright:"right",d:"right"};
document.addEventListener("keydown",event=>{
  if(dialog.open||mode!=="roam"||event.altKey||event.ctrlKey||event.metaKey||event.target.closest("button,select,a,input,textarea"))return;
  const key=event.key.toLowerCase();
  if(directions[key]){event.preventDefault();held.add(directions[key]);}
  if(key==="enter"&&near>=0&&!event.repeat){event.preventDefault();openStop(near,document.activeElement===document.body?viewport:document.activeElement);}
});
document.addEventListener("keyup",event=>held.delete(directions[event.key.toLowerCase()]));
window.addEventListener("blur",()=>held.clear());
document.querySelectorAll("[data-dir]").forEach(button=>{
  const direction=button.dataset.dir;
  button.addEventListener("pointerdown",event=>{button.setPointerCapture(event.pointerId);held.add(direction);});
  ["pointerup","pointercancel","lostpointercapture"].forEach(name=>button.addEventListener(name,()=>held.delete(direction)));
  button.addEventListener("click",event=>{if(event.detail===0)walk(direction==="right"?12:direction==="left"?-12:0,direction==="down"?12:direction==="up"?-12:0);});
});
$("#cue").addEventListener("click",event=>{if(near>=0)openStop(near,event.currentTarget);});
$("#touch-interact").addEventListener("click",event=>{if(near>=0)openStop(near,event.currentTarget);});
$("#read-stop").addEventListener("click",event=>openStop(currentStop,event.currentTarget));
$("#journal").addEventListener("click",event=>{
  openDialog(event.currentTarget,'<p class="eyebrow">✿ BLOSSOM STAMPS</p><h2 id="dialog-title">Garden Journal</h2><p>Complete each activity to earn its blossom.</p><ul class="stamp-list">'+portfolio.projects.map(project=>'<li class="'+(stamps.has(project.id)?"earned":"")+'"><span aria-hidden="true">'+(stamps.has(project.id)?"✿":"○")+'</span>'+project.title+' · '+(stamps.has(project.id)?"Earned":"Open")+'</li>').join("")+'</ul><a class="text-link" href="projects.html">Browse all projects →</a>');
});
$("#close-dialog").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{if(dialog.open)return;activityToken++;(returnFocus?.isConnected&&!returnFocus.hidden&&!returnFocus.disabled?returnFocus:viewport).focus();});
function openDialog(opener,markup){
  held.clear();returnFocus=opener;activityToken++;
  dialogContent.innerHTML=markup;dialog.showModal();$("#close-dialog").focus();
}
function openStop(index,opener){
  const stop=waypoints[index];
  const heading='<p class="eyebrow">✿ GARDEN STOP</p><h2 id="dialog-title">'+stop.name+'</h2>';
  if(index===0){openDialog(opener,heading+aboutText()+'<a class="text-link" href="about.html">About Durru →</a>');return;}
  const project=portfolio.projects[index-1];
  openDialog(opener,heading+'<p>'+project.summary+'</p>'+videoSection(project)+'<section class="activity" aria-label="Garden activity"></section>'+'<div class="details">'+projectDetails(project)+'</div>'+picture(project)+projectGallery(project)+'<div class="project-actions"><a class="button ghost" href="'+projectURL(project)+'">View full project ↗</a>'+'</div>');
  [logicActivity,boatActivity,robotActivity][index-1]($(".activity"));
}
function logicActivity(container){
  const inputs=[0,0], tried=new Set([0]);
  container.innerHTML='<h3>Light the lantern</h3><p>Try all four input combinations. The AND gate passes a 1 only when both inputs are 1.</p><div class="switches"><button aria-pressed="false">A · 0</button><button aria-pressed="false">B · 0</button><span aria-hidden="true">→</span><span class="gate">AND</span><span aria-hidden="true">→</span><output class="lamp" aria-live="polite">OFF · 0</output></div><p class="activity-result" role="status">1 of 4 combinations tried.</p>';
  const output=container.querySelector("output"), result=container.querySelector(".activity-result");
  container.querySelectorAll("button").forEach((button,i)=>button.addEventListener("click",()=>{
    inputs[i]=1-inputs[i];
    button.textContent=(i===0?"A":"B")+" · "+inputs[i];
    button.setAttribute("aria-pressed",String(Boolean(inputs[i])));
    const on=Boolean(inputs[0]&&inputs[1]);
    output.value=on?"ON · 1":"OFF · 0";
    output.classList.toggle("on",on);
    tried.add(inputs[0]*2+inputs[1]);
    result.textContent=tried.size+" of 4 combinations tried."+(tried.size===4?stamp("logic"):"");
  }));
}
function boatActivity(container){
  const canal=[[0,2],[1,2],[1,1],[2,1],[3,1]], sequence=[];
  const commands={right:[1,0,"East"],up:[0,-1,"North"],down:[0,1,"South"],left:[-1,0,"West"]};
  container.innerHTML='<h3>Send the paper boat</h3><p>Choose up to four commands to reach the golden dock. Use Tab and Enter or tap the controls.</p><div class="canal" aria-hidden="true"></div><p>Canal from launch to dock goes one square east, one north, then two east.</p><div class="commands"><button data-command="up">↑ North</button><button data-command="left">← West</button><button data-command="right">→ East</button><button data-command="down">↓ South</button></div><p id="boat-sequence" aria-live="polite"></p><div class="track-actions"><button id="undo-boat">Undo last</button><button id="run-boat">Run sequence</button><button id="reset-boat">Reset</button></div><p class="activity-result" role="status"></p>';
  const boatResult=container.querySelector(".activity-result");
  const commandButtons=container.querySelectorAll("[data-command]");
  const undo=$("#undo-boat"), run=$("#run-boat");
  function drawBoat(bx,by){
    container.querySelector(".canal").innerHTML=Array.from({length:12},(_,i)=>{
      const x=i%4,y=Math.floor(i/4), water=canal.some(([cx,cy])=>cx===x&&cy===y);
      return '<span class="'+(x===3&&y===1?"goal":water?"water":"")+'">'+(x===bx&&y===by?"⛵":x===3&&y===1?"✦":"")+'</span>';
    }).join("");
  }
  function renderSequence(){
    $("#boat-sequence").textContent=sequence.length ? sequence.map(key=>commands[key][2]).join(" → ") : "Sequence is empty.";
    commandButtons.forEach(button=>button.setAttribute("aria-disabled",String(sequence.length===4)));
    undo.disabled=run.disabled=sequence.length===0;
  }
  commandButtons.forEach(button=>button.addEventListener("click",()=>{if(sequence.length<4){sequence.push(button.dataset.command);renderSequence();}}));
  undo.addEventListener("click",()=>{sequence.pop();if(sequence.length===0)commandButtons[0].focus();renderSequence();});
  $("#reset-boat").addEventListener("click",()=>{sequence.length=0;drawBoat(0,2);renderSequence();boatResult.textContent="Boat returned to the launch.";});
  run.addEventListener("click",()=>{
    let x=0,y=2;
    for(const [i,key] of sequence.entries()){
      const [dx,dy]=commands[key];x+=dx;y+=dy;
      if(!canal.some(([cx,cy])=>cx===x&&cy===y)){drawBoat(x-dx,y-dy);boatResult.textContent="Command "+(i+1)+" reached the bank. Edit the sequence and try again.";return;}
    }
    drawBoat(x,y);
    boatResult.textContent=x===3&&y===1?"The boat reached the dock!"+stamp("code"):"The boat is still in the canal. Add or change commands.";
  });
  drawBoat(0,2);renderSequence();
}
function robotActivity(container){
  container.innerHTML='<h3>Run the test track</h3><p>Start the robot and watch it follow the line back to its starting position.</p><div class="track"><canvas width="420" height="130" aria-hidden="true"></canvas></div><div class="track-actions"><button id="start-robot">Start</button><button id="reset-robot">Reset</button><progress id="robot-progress" value="0" max="100" aria-label="Robot track progress"></progress></div><p class="activity-result" role="status">Ready to start.</p>';
  const drawing=container.querySelector("canvas").getContext("2d");
  const result=container.querySelector(".activity-result"), start=$("#start-robot"), bar=$("#robot-progress");
  const corners=[[55,40],[364,40],[364,95],[55,95],[55,40]];
  let runNumber=0;
  function draw(percent){
    rect(drawing,0,0,420,130,"#232d3b");
    rect(drawing,25,19,370,96,"#526664");
    line(drawing,corners.map(([x,y])=>({x,y})),"#f5d8a9",4);
    for(let x=44;x<384;x+=9)rect(drawing,x,66,4,2,"#82908b");
    const distance=percent*7.28;
    const segment=distance<309?0:distance<364?1:distance<673?2:3;
    const remaining=distance-[0,309,364,673][segment];
    const [sx,sy]=corners[segment], [ex,ey]=corners[segment+1];
    const x=sx+Math.sign(ex-sx)*remaining,y=sy+Math.sign(ey-sy)*remaining;
    rect(drawing,x-13,y-8,26,16,"#20202c");
    rect(drawing,x-9,y-10,18,20,"#ede6d9");
    rect(drawing,x-6,y-6,12,8,"#70a6b4");
    rect(drawing,x-2,y+5,4,3,"#b9616b");
    bar.value=Math.floor(percent);
  }
  function reset(){
    runNumber++;start.setAttribute("aria-disabled","false");draw(0);result.textContent="Ready to start.";
  }
  $("#reset-robot").addEventListener("click",reset);
  start.addEventListener("click",()=>{
    if(start.getAttribute("aria-disabled")==="true")return;
    const token=activityToken, runID=++runNumber, beginning=performance.now();
    start.setAttribute("aria-disabled","true");result.textContent="Following the track…";
    function frame(time){
      if(token!==activityToken||runID!==runNumber||!dialog.open)return;
      const percent=motion.matches?100:clamp((time-beginning)/40,0,100);
      draw(percent);
      if(percent<100){requestAnimationFrame(frame);return;}
      start.setAttribute("aria-disabled","false");
      result.textContent="Test run complete."+stamp("ev3");
    }
    requestAnimationFrame(frame);
  });
  reset();
}
function walk(dx,dy){
  if(dx||dy)player.direction=Math.abs(dx)>Math.abs(dy)?(dx<0?"left":"right"):(dy<0?"up":"down");
  const x=player.x,y=player.y;
  if(walkable(x+dx,y))player.x+=dx;
  if(walkable(player.x,y+dy))player.y+=dy;
  player.moving=x!==player.x||y!==player.y;
}
function tourMove(dt){
  if(!pendingTravel)return;
  const increment=motion.matches?Infinity:dt*.0035;
  const difference=targetProgress-progress;
  progress=Math.abs(difference)<=increment?targetProgress:progress+Math.sign(difference)*increment;
  const index=Math.min(Math.floor(progress),route.length-2), ratio=progress-index;
  const a=route[index],b=route[index+1];
  const x=a.x+(b.x-a.x)*ratio,y=a.y+(b.y-a.y)*ratio;
  const dx=x-player.x,dy=y-player.y;
  if(dx||dy)player.direction=Math.abs(dx)>Math.abs(dy)?(dx<0?"left":"right"):(dy<0?"up":"down");
  player.x=x;player.y=y;
  player.moving=progress!==targetProgress;
  pendingTravel=player.moving;
}
let last=performance.now();
function loop(now){
  const dt=clamp(now-last,0,30);last=now;
  player.moving=false;
  if(!dialog.open){
    if(mode==="tour")tourMove(dt);
    else {
      const x=Number(held.has("right"))-Number(held.has("left")),y=Number(held.has("down"))-Number(held.has("up"));
      const scale=x&&y?.707:1;
      walk(x*dt*.105*scale,y*dt*.105*scale);
    }
    paintLocation();
  }
  drawWorld(ctx,player,near,stamps.size===3,now,motion.matches,now<celebration);
  requestAnimationFrame(loop);
}
if(query.get("mode")==="tour")setMode("tour");
paintLocation();
requestAnimationFrame(loop);
