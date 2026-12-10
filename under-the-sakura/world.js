const waypoints = [
  {x:103,y:221,id:"court",name:"Sakura Courtyard"},
  {x:244,y:121,id:"logic",name:portfolio.projects[0].stop},
  {x:429,y:121,id:"code",name:portfolio.projects[1].stop},
  {x:534,y:285,id:"ev3",name:portfolio.projects[2].stop}
];
const route = [waypoints[0],{x:126,y:173},{x:181,y:121},waypoints[1],{x:344,y:121},waypoints[2],{x:473,y:135},{x:507,y:183},{x:507,y:229},{x:507,y:263},waypoints[3]];
const stopIndices = [0,3,5,10];
const pond = {left:287,right:482,top:151,bottom:320};
const bridge = {left:274,right:515,top:214,bottom:241};
const paths = [route,[{x:73,y:260},waypoints[0]],[{x:249,y:289},{x:249,y:121}],[{x:249,y:227},{x:285,y:227},{x:507,y:227}]];
const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
const segmentDistance = (x,y,a,b) => {
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy),0,1);
  return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
};
const inBox = (x,y,box) => x>box.left && x<box.right && y>box.top && y<box.bottom;
const walkable = (x,y) => {
  if(inBox(x,y,pond) && !inBox(x,y,{...bridge,top:bridge.top+4,bottom:bridge.bottom-3})) return false;
  return paths.some(path=>path.slice(1).some((point,i)=>segmentDistance(x,y,path[i],point)<17));
};
const map = document.createElement("canvas");
map.width=640; map.height=390;
const art=map.getContext("2d");
let seed=7241;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
function oval(ctx,x,y,rx,ry,color){
  for(let row=-ry;row<=ry;row+=2){
    const width=Math.round(rx*Math.sqrt(1-row*row/(ry*ry)));
    rect(ctx,x-width,y+row,2*width,2,color);
  }
}
function polygon(ctx,points,color){
  ctx.fillStyle=color;ctx.beginPath();
  points.forEach(([x,y],i)=> i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();ctx.fill();
}
function line(ctx,points,color,width){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.lineCap="round";ctx.beginPath();
  points.forEach(({x,y},i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));ctx.stroke();
}
function bush(x,y,size){
  oval(art,x+6,y+7,size+3,Math.round(size*.55),"#192733");
  oval(art,x,y,size,Math.round(size*.62),"#30484a");
  oval(art,x-3,y-3,Math.round(size*.69),Math.round(size*.45),"#3c5752");
  for(let i=0;i<10;i++)rect(art,x-size/2+rand()*size,y-7+rand()*13,2,2,i%3?"#54715f":"#bc8293");
}
function stone(x,y,s){oval(art,x+2,y+4,s,s/2,"#22303b");polygon(art,[[x-s,y+2],[x-s+4,y-4],[x+3,y-7],[x+s,y-2],[x+s,y+3]],"#6e7075");rect(art,x-s+4,y-4,s,2,"#a4999c");}
const lights=[];
function lantern(x,y,special=false){
  oval(art,x+3,y+3,9,4,"#27303a");
  rect(art,x-3,y-11,6,13,"#897279");
  rect(art,x-6,y-17,12,8,"#382736");
  rect(art,x-4,y-16,8,6,special?"#624f57":"#f6c471");
  polygon(art,[[x-9,y-17],[x,y-25],[x+9,y-17]],"#35283b");
  lights.push({x,y:y-13,special});
}
rect(art,0,0,640,390,"#314747");
for(let i=0;i<1550;i++)rect(art,rand()*640,rand()*390,1+rand()*5,1+rand()*2,["#395052","#3c5553","#2b4245","#435a54"][i%4]);
for(const path of paths){line(art,path,"#283c41",40);line(art,path,"#877277",34);line(art,path,"#aa8d87",29);}
for(let i=0;i<510;i++){
  const x=rand()*640,y=rand()*390;
  if(paths.some(path=>path.slice(1).some((point,j)=>segmentDistance(x,y,path[j],point)<12)))rect(art,x,y,2+rand()*5,1,i%2?"#c1a098":"#947e7e");
}
polygon(art,[[272,164],[298,148],[462,147],[484,170],[490,297],[474,323],[303,330],[281,307]],"#253b48");
polygon(art,[[281,169],[301,153],[460,153],[479,174],[482,294],[470,316],[307,322],[287,302]],"#45747a");
for(let i=0;i<210;i++){const x=294+rand()*176,y=159+rand()*151;rect(art,x,y,2+rand()*15,1,["#528287","#649093","#38646f","#60838a"][i%4]);}
for(const [x,y] of [[309,179],[344,201],[433,268],[398,294],[463,197],[331,288]]){oval(art,x,y,5,2,"#ffd9b4");rect(art,x-1,y-1,3,2,"#d37c79");rect(art,x+4,y-2,2,2,"#dcaa9d");}
rect(art,276,214,236,27,"#423343");
rect(art,279,217,230,20,"#aa7865");
for(let x=282;x<510;x+=9){rect(art,x,218,2,18,"#694856");rect(art,x+2,219,2,16,"#c49172");}
rect(art,274,213,241,3,"#e1a683");rect(art,274,239,241,3,"#e1a683");
for(let x=277;x<516;x+=24){rect(art,x,209,4,9,"#694856");rect(art,x,237,4,9,"#694856");}
for(let i=0;i<48;i++){const x=rand()*640,y=rand()*390;if(!walkable(x,y)&&!inBox(x,y,pond)&&Math.hypot(x-100,y-173)>57)bush(x,y,7+Math.floor(rand()*13));}
for(let x=0;x<640;x+=25){bush(x,13+rand()*12,18);bush(x,378+rand()*13,22);}
for(const [x,y] of [[294,159],[478,176],[469,304],[306,315],[285,295],[149,217],[62,239],[191,85],[460,145],[560,264]])stone(x,y,8);
oval(art,103,190,63,30,"#7f6871");oval(art,103,183,57,28,"#a08486");
line(art,[{x:65,y:191},{x:93,y:179},{x:106,y:167},{x:105,y:129},{x:84,y:98}],"#453045",16);
line(art,[{x:105,y:167},{x:124,y:181},{x:146,y:186}],"#543b4f",8);
line(art,[{x:101,y:171},{x:110,y:145},{x:131,y:117},{x:156,y:111}],"#67495b",7);
line(art,[{x:105,y:157},{x:106,y:134},{x:91,y:109}],"#a07879",3);
const crowns=[[52,116,28,17],[71,99,31,20],[98,83,34,22],[130,92,36,21],[153,111,32,20],[109,112,42,24],[69,129,29,17]];
for(const [x,y,rx,ry] of crowns){
  oval(art,x,y+5,rx,ry,"#9c577a");oval(art,x-2,y-3,rx-2,ry-2,"#cd7c9d");
  for(let j=0;j<96;j++){const dx=(rand()*2-1)*rx,dy=(rand()*2-1)*ry;if(dx*dx/(rx*rx)+dy*dy/(ry*ry)<.87)rect(art,x+dx,y+dy,2+Math.floor(rand()*5),2+Math.floor(rand()*3),["#e79ab6","#f3aac2","#ffcdcd","#b76991","#d684a8"][j%5]);}
}
rect(art,121,190,30,6,"#94909b");rect(art,123,196,4,6,"#575563");rect(art,145,196,4,6,"#575563");
lantern(68,195,true);lantern(156,204,true);lantern(92,236,true);lantern(121,229,true);
// Lantern walk, pavilion and robotics test track have distinct outlines.
oval(art,244,92,46,24,"#3b3644");
rect(art,217,80,54,25,"#695169");rect(art,221,84,46,15,"#2f2a3b");rect(art,228,89,7,6,"#edc17e");rect(art,250,87,13,8,"#b48986");
lantern(209,110);lantern(279,111);lantern(233,72);lantern(258,72);
oval(art,429,98,49,20,"#294151");
rect(art,395,83,68,21,"#694153");rect(art,400,80,6,27,"#b87a82");rect(art,452,80,6,27,"#b87a82");
polygon(art,[[386,83],[400,70],[456,70],[472,83],[460,86],[397,86]],"#874e6e");
polygon(art,[[397,75],[410,64],[448,64],[459,75]],"#c47991");
rect(art,417,91,26,13,"#45747a");polygon(art,[[424,97],[438,97],[433,101],[428,101]],"#fff2e6");
lantern(473,104);
oval(art,555,303,53,36,"#25363c");oval(art,555,301,47,30,"#89948e");oval(art,555,301,35,18,"#374c4b");
rect(art,568,280,12,8,"#e2d9cb");rect(art,567,281,3,7,"#1c2635");rect(art,578,281,3,7,"#1c2635");rect(art,571,281,5,3,"#7db6bd");
lantern(601,296);lantern(533,314);
for(let i=0;i<105;i++){const x=rand()*640,y=rand()*390;if(!inBox(x,y,pond))rect(art,x,y,2,1,i%2?"#b87991":"#d395a4");}
function avatar(ctx,x,y,direction,time,moving,reduced){
  const bob=reduced||moving?0:(Math.floor(time/650)%2);
  const stride=moving&&!reduced?([-2,0,2,0][Math.floor(time/82)%4]):0;
  x=Math.round(x); y=Math.round(y);
  oval(ctx,x+2,y,8,3,"#594856");
  const p=(dx,dy,w,h,color)=>rect(ctx,x+dx,y+dy-bob,w,h,color);
  p(-5,-8,4,7+stride,"#3b2d46");p(1,-8,4,7-stride,"#3b2d46");
  p(-7,-17,14,10,"#412b49");p(-5,-17,10,9,"#875171");
  const side=direction==="left"?-1:1;
  if(direction==="up"){p(-4,-16,9,8,"#bb8c70");p(-2,-15,5,4,"#e2ad82");}
  if(direction==="left"||direction==="right")p(-side*8-1,-15,5,8,"#bc8869");
  p(-6,-27,12,11,"#9c6d56");p(-7,-25,14,8,"#e3b780");p(-5,-28,10,6,"#f8d69b");
  if(direction!=="up"){p(-4+(direction==="down"?0:side*2),-22,8,6,"#ffd6af");p(direction==="left"?-3:3,-21,1,2,"#503746");if(direction==="down")p(-3,-21,1,2,"#503746");}
  p(4,-26,3,3,"#f7a3bd");p(5,-25,1,1,"#fff2e6");
}
function drawWorld(ctx,player,near,complete,time,reduced,celebrate){
  ctx.drawImage(map,0,0);
  if(!reduced){
    for(let i=0;i<6;i++){
      const ripple=(time/85+i*4)%24;
      rect(ctx,306+i*27-ripple/2,170+i*20,4+ripple,1,"#8db0ad75");
    }
  }
  for(const light of lights){
    if(light.special&&!complete)continue;
    const glow=ctx.createRadialGradient(light.x,light.y,1,light.x,light.y,17);
    glow.addColorStop(0,"#ffc46aa3");glow.addColorStop(1,"#ffc46a00");
    rect(ctx,light.x-17,light.y-17,34,34,glow);
    rect(ctx,light.x-3,light.y-2,6,4,"#ffdd94");
  }
  for(const [i,stop] of waypoints.entries()){
    const x=stop.x+13,y=stop.y-12;
    rect(ctx,x-6,y-6,13,13,near===i?"#734762":"#28303f");
    rect(ctx,x-4,y-4,9,9,near===i?"#ffe1ae":"#b290a2");
    rect(ctx,x-2,y-2,5,5,"#4b374e");
  }
  if(!reduced){
    const number=celebrate?34:7;
    for(let i=0;i<number;i++){
      const x=(i*83+622-time*(celebrate?.045:.01))%640;
      const y=(i*37+time*(celebrate?.065:.024))%390;
      rect(ctx,(x+640)%640,y,3,2,i%2?"#ffc4d1":"#df94b0");
    }
  }
  ctx.save();
  ctx.translate(Math.round(player.x),Math.round(player.y));
  ctx.scale(1.18,1.18);
  avatar(ctx,0,0,player.direction,time,player.moving,reduced);
  ctx.restore();
}
