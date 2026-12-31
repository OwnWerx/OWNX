/* A local, conceptual economy. Coordinates live in 3D; time drives orbits,
   signed-proof routes, settlement routes and append-only memory geometry. */
const root = document.getElementById("science-universe");
if (root) (() => {
  const stage = root.querySelector(".universe-stage");
  const overlay = document.getElementById("universe-labels");
  const labels = overlay.getContext("2d");
  const motion = document.getElementById("universe-motion");
  const eventText = document.getElementById("universe-event");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const TAU = Math.PI * 2;
  const cyan = [0.16,0.78,1], blue = [0.12,0.49,0.9], white = [0.96,0.97,0.99];
  const slate = [0.19,0.36,0.54];
  const rng = (() => { let s=938135; return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;}; })();
  const between = (a,b)=>a+(b-a)*rng();
  const groups = [
    {name:["RESEARCHERS","& UNIVERSITIES"], pos:[-.64,-.52,.12], angle:.12},
    {name:["PUBLISHERS","& REVIEWERS"],pos:[.56,-.59,-.16],angle:1.18},
    {name:["INDEPENDENT","REPOSITORIES"],pos:[.73,.30,.18],angle:2.6},
    {name:["SCIENCE","FUNDERS"],pos:[.02,.64,-.14],angle:3.8},
    {name:["GOVERNMENT","& INDUSTRY"],pos:[-.75,.30,-.13],angle:4.7},
  ].map((g,i)=>({...g,i,satellites:Array.from({length:18},(_,j)=>({a:TAU*j/18+between(-.28,.28),r:between(.075,.24),z:between(-.16,.16),speed:between(.065,.15),tilt:between(-.8,.8),size:between(1.7,4.2)}))}));
  // These represent activities, not financial transactions or a live oracle.
  const routes = [
    {a:0,b:1,k:0,caption:"A researcher shares a signed Proof of Contribution (ProCont) with independent reviewers."},
    {a:1,b:2,k:0,caption:"An attestation and its provenance become part of the scientific record."},
    {a:3,b:0,k:1,caption:"A funded programme may release OWNX against eligible verified work."},
    {a:4,b:0,k:1,caption:"Government and industry commission research through separately funded programmes."},
    {a:0,b:2,k:0,caption:"A repository preserves a research fingerprint and its contribution history."},
    {a:1,b:0,k:0,caption:"A correction adds a new signed record; the previous record remains."},
    {a:3,b:2,k:1,caption:"A funder may support independent preservation through a qualified settlement module."},
    {a:4,b:1,k:0,caption:"Commissioned scientific evidence can be checked by independent reviewers."},
    {a:0,b:3,k:0,caption:"Verified milestones give funders evidence of incremental scientific progress."},
    {a:1,b:3,k:0,caption:"Independent attestations inform funding eligibility without a central gatekeeper."}
  ].map((r,i)=>({...r,i,bend:between(-.25,.25),z:between(-.45,.45)}));
  const stars = Array.from({length:155},()=>({p:[between(-1.42,1.42),between(-1.15,1.15),between(-1.55,.8)],s:between(.8,2.2),a:between(.10,.55)}));
  const institutions = routes.flatMap((r,k)=>Array.from({length:3},(_,j)=>({r,u:.17+j*.31+between(-.035,.035),shift:[between(-.13,.13),between(-.12,.12),between(-.34,.34)],phase:between(0,TAU),k})));
  const records = [];
  let aggregated=0;
  let nextRecord = 0, sequence = -1, lastEvent = -1;
  let width=1,height=1,dpr=1,elapsed=0,frame=0,last=0,visible=true,paused=reduce.matches,manual=false,mouse=[0,0],camera=[0,0],renderer;
  let lines=[],points=[],screenGroups=[];

  function webgl(canvas) {
    const gl=canvas.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:"low-power"});
    if(!gl) return null;
    const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error("WebGL shader");return s;};
    const vs="attribute vec2 p;attribute vec4 c;attribute float s;attribute float k;varying vec4 color;varying float shape;void main(){gl_Position=vec4(p,0.,1.);gl_PointSize=s;color=c;shape=k;}";
    const fsLine="precision mediump float;varying vec4 color;void main(){gl_FragColor=color;}";
    const fsPoint="precision mediump float;varying vec4 color;varying float shape;void main(){vec2 p=2.*gl_PointCoord-1.;float d=length(p);float a=0.;if(shape>2.5){float q=abs(p.x)+abs(p.y);a=(1.-smoothstep(.72,.97,q))*.82+exp(-q*q*5.)*.2;}else if(shape>1.5){a=exp(-pow((d-.64)*13.,2.))*.9+exp(-d*d*5.)*.26;}else if(shape>.5){a=exp(-d*d*4.)*.33+exp(-d*d*27.)*.87;}else{a=exp(-d*d*4.)*.75;}a*=1.-smoothstep(.90,1.,d);gl_FragColor=vec4(color.rgb,color.a*a);}";
    function program(src){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,src));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error("WebGL program");return p;}
    const lp=program(fsLine), pp=program(fsPoint),buffer=gl.createBuffer();
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const draw=(program,items,mode)=>{if(!items.length)return;const arr=new Float32Array(items.length*8);items.forEach((v,i)=>{const x=i*8;arr[x]=v.x/width*2-1;arr[x+1]=1-v.y/height*2;arr.set(v.c,x+2);arr[x+6]=(v.s||1)*dpr;arr[x+7]=v.k||0;});gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.DYNAMIC_DRAW);for(const [name,size,offset] of [["p",2,0],["c",4,8],["s",1,24],["k",1,28]]){const loc=gl.getAttribLocation(program,name);if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,32,offset);}}gl.drawArrays(mode,0,items.length);};
    return {kind:"webgl",draw(){gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);draw(lp,lines,gl.LINES);draw(pp,points,gl.POINTS);}};
  }
  function canvasRenderer(canvas) {
    const ctx=canvas.getContext("2d");if(!ctx)return null;
    const rgba=c=>`rgba(${Math.round(c[0]*255)},${Math.round(c[1]*255)},${Math.round(c[2]*255)},${c[3]})`;
    return {kind:"canvas",draw(){
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);ctx.globalCompositeOperation="lighter";ctx.lineWidth=.75;
      for(let i=0;i<lines.length;i+=2){const a=lines[i],b=lines[i+1];ctx.strokeStyle=rgba(a.c);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
      for(const p of points){const r=p.s/2;if(p.k===3){ctx.beginPath();ctx.moveTo(p.x,p.y-r*.8);ctx.lineTo(p.x+r*.8,p.y);ctx.lineTo(p.x,p.y+r*.8);ctx.lineTo(p.x-r*.8,p.y);ctx.closePath();ctx.fillStyle=rgba(p.c);ctx.fill();continue;} if(p.k===2){ctx.strokeStyle=rgba(p.c);ctx.beginPath();ctx.arc(p.x,p.y,r*.65,0,TAU);ctx.stroke();}
        const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,rgba(p.c));g.addColorStop(.20,rgba([...p.c.slice(0,3),p.c[3]*.64]));g.addColorStop(1,rgba([...p.c.slice(0,3),0]));ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
      } ctx.globalCompositeOperation="source-over";
    }};
  }
  let canvas=document.getElementById("universe-render"), booted=false;
  function fallback() {const newCanvas=canvas.cloneNode(false);canvas.replaceWith(newCanvas);canvas=newCanvas;renderer=canvasRenderer(canvas);if(renderer){if(booted)resize();root.dataset.renderer=renderer.kind;}else{document.getElementById("universe-fallback").hidden=false;motion.hidden=true;} }
  try {renderer=webgl(canvas);}catch{}
  if(!renderer)fallback();
  if(!renderer||!labels)return;
  root.dataset.renderer=renderer.kind;
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();fallback();});
  document.getElementById("universe-fallback").hidden=true;

  function project(p,t) {
    // A slowly drifting camera, plus pointer-controlled parallax; no central hub.
    const yaw=Math.sin(t*.067)*.31+camera[0]*.22,pitch=Math.cos(t*.079)*.15+camera[1]*.16;
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
    const x=p[0]*cy+p[2]*sy,z=-p[0]*sy+p[2]*cy,y=p[1]*cx-z*sx,zz=p[1]*sx+z*cx;
    const depth=3.8/(3.8-zz), scale=Math.min(width*.47,height*.48);
    return {x:width*.5+x*scale*depth,y:height*.48+y*scale*depth,z:zz,d:depth};
  }
  const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
  const curve=(r,u)=>{const a=groups[r.a].pos,b=groups[r.b].pos,m=mix(a,b,.5),dx=b[0]-a[0],dy=b[1]-a[1];m[0]-=dy*r.bend;m[1]+=dx*r.bend;m[2]+=r.z;return a.map((v,i)=>(1-u)*(1-u)*v+2*(1-u)*u*m[i]+u*u*b[i]);};
  const pt=(p,c,size,alpha,kind=1)=>points.push({...p,c:[...c,alpha],s:size,k:kind});
  const line=(a,b,c,alpha)=>lines.push({...a,c:[...c,alpha]},{...b,c:[...c,alpha]});
  const poly=(world,c,alpha,t)=>{let prev=project(world[0],t);for(let i=1;i<world.length;i++){const v=project(world[i],t);line(prev,v,c,alpha);prev=v;}};
  const ring=(center,r,tilt,phase,t,c,a)=>{const w=[];for(let i=0;i<=40;i++){const q=i*TAU/40+phase;w.push([center[0]+r*Math.cos(q),center[1]+r*Math.sin(q)*Math.cos(tilt),center[2]+r*Math.sin(q)*Math.sin(tilt)]);}poly(w,c,a,t);};
  function appendMemory(r) {
    if(records.length>=96){ // Aggregate visual density without deleting existing record geometry.
      const record=records[aggregated++ % records.length];record.count=(record.count||1)+1;return;
    }
    const u=.28+((records.length*0.217)% .48);
    const p=curve(r,u);p[2]+=(records.length%3-.9)*.025;
    records.push({p,r,correction:r.i===5,age:elapsed,serial:records.length});
  }
  // Existing records establish the visual continuity before the visitor arrives.
  for(let i=0;i<18;i++)appendMemory(routes[i%routes.length]);
  function update(t) {
    const idx=Math.floor(t/5.6);
    if(idx!==sequence) {
      sequence=idx;
      // One new proof record per interval. No erasure or implied price/supply growth.
      if(t>0.1)appendMemory(routes[idx%routes.length]);
    }
    if(t>=nextRecord){nextRecord=t+8.2;if(t>1)appendMemory(routes[(idx+4)%routes.length]);}
    if(lastEvent!==idx){lastEvent=idx;eventText.textContent=routes[idx%routes.length].caption;}
  }
  function scene(t) {
    lines=[];points=[];screenGroups=[];
    const active=sequence<0?0:sequence%routes.length;
    // Deep field: dim stars of differing depth; no enclosing planet or single centre.
    for(const s of stars){const p=project(s.p,t);pt(p,slate,s.s*p.d,s.a*.82,0);}
    // Very faint geometric routes plus a few continuing volumetric strands.
    for(const r of routes){
      const color=r.k?blue:cyan;
      let p=project(curve(r,0),t);
      for(let j=1;j<=26;j++){const u=j/26,q=project(curve(r,u),t);line(p,q,color,r.i===active?.60:.20);p=q;}
      const progress=(t*(r.k?.22:.29)+r.i*.217)%1;
      // A brighter packet and a tapered trail on each route distinguish proof from settlement.
      for(let j=0;j<12;j++){
        const u=progress-j*.011;if(u<0)continue;const q=project(curve(r,u),t);
        pt(q,color,(r.k?8:5)*q.d*(1-j/18),(.75-j*.052)*(r.i===active?1.35:.9),r.k?2:1);
      }
      const head=project(curve(r,progress),t);pt(head,color,(r.k?35:27)*head.d,.65,1);pt(head,color,(r.k?55:42)*head.d,.14,1);pt(head,r.k?blue:white,(r.k?11:5)*head.d,.98,r.k?2:1);
    }
    // Smaller institutes and project teams occupy the space between the major
    // stakeholder constellations; they are peers, not a central settlement hub.
    const interstitial=institutions.map(n=>{
      const q=curve(n.r,n.u), a=t*.16+n.phase;
      return project(q.map((v,k)=>v+n.shift[k]*(.83+.17*Math.cos(a+k))),t);
    });
    for(let i=0;i<interstitial.length;i++){
      const n=institutions[i],p=interstitial[i],q=project(curve(n.r,n.u),t);
      line(p,q,blue,.26);
      if(i%3!==2)line(p,interstitial[i+1],cyan,.19);
      const other=(i+8)%interstitial.length;
      if(i%2===0&&Math.hypot(p.x-interstitial[other].x,p.y-interstitial[other].y)<width*.26)line(p,interstitial[other],slate,.25);
      pt(p,blue,22*p.d,.20,1);pt(p,cyan,6*p.d,.75,1);
      if(i%5===0)pt(p,white,4*p.d,.65,3);
    }
    // Every constellation has a comparable footprint and luminous weight.
    for(const g of groups){
      const hub=project(g.pos,t);screenGroups.push(hub);
      const involved=routes[active].a===g.i||routes[active].b===g.i;
      const nodes=g.satellites.map((n,j)=>{const a=n.a+t*n.speed;return [g.pos[0]+Math.cos(a)*n.r,g.pos[1]+Math.sin(a)*n.r*.83,g.pos[2]+n.z*Math.sin(a+n.tilt)];});
      const ps=nodes.map(v=>project(v,t));
      ring(g.pos,.255,.65+g.angle*.10,g.angle,t,cyan,.28);
      ring(g.pos,.218,-.85+g.angle*.08,g.angle+1,t,blue,.38);
      ring(g.pos,.15,1.20,g.angle+.03*t,t,cyan,.28);
      for(let j=0;j<ps.length;j++){
        const a=ps[j],b=ps[(j+3)%ps.length];line(a,b,cyan,.32);if(j%3===0)line(a,hub,blue,.31);
        if(j%4===0)line(a,ps[(j+7)%ps.length],slate,.32);
        pt(a,j%4===0?white:cyan,g.satellites[j].size*2.7*a.d,.84,1);
      }
      pt(hub,blue,142*hub.d,.17,1);pt(hub,blue,89*hub.d,.40,1);pt(hub,cyan,47*hub.d,.38,1);
      pt(hub,cyan,23*hub.d,involved?.95:.6,2);pt(hub,white,8*hub.d,.92,1);
      if(involved){const pulse=(t*.7)%1;pt(hub,cyan,(25+32*pulse)*hub.d,.44*(1-pulse),2);}
    }
    // Append-only, ordered record lattice. Corrections link to existing evidence.
    for(const r of records){
      const p=project(r.p,t);
      const fade=Math.min(1,.35+Math.max(0,t-r.age)*.65);
      const prev=records.findLast?.(e=>e.serial<r.serial&&e.r.b===r.r.b);
      if(prev){const q=project(prev.p,t);line(p,q,white,.24*fade);}
      if(r.correction){const q=project(groups[r.r.a].pos,t);line(p,q,white,.35*fade);}
      pt(p,white,(7+Math.min(4,Math.log2(r.count||1)))*p.d,.79*fade,3);pt(p,cyan,17*p.d,.20*fade,1);
    }
    renderer.draw();
    labelScene(active,t);
  }
  function labelScene(active,t) {
    labels.setTransform(dpr,0,0,dpr,0,0);labels.clearRect(0,0,width,height);
    const font=width<410?9:11;
    const offset=width<410?16:24;
    labels.textBaseline="middle";labels.font=`700 ${font}px Montserrat, sans-serif`;
    for(const [i,g] of groups.entries()){
      const p=screenGroups[i],on=routes[active].a===i||routes[active].b===i;
      const a=i===0||i===1?-1:1;const by=p.y+a*(offset+13*p.d);
      const max=Math.max(...g.name.map(l=>labels.measureText(l).width));
      const x=Math.max(max/2+8,Math.min(width-max/2-8,p.x));
      let y=Math.max(14,Math.min(height-27,by));
      labels.strokeStyle=on?"#29c7ffb8":"#29c7ff46";labels.lineWidth=.8;
      labels.beginPath();labels.moveTo(p.x,p.y+a*8);labels.lineTo(x,y-a*9);labels.stroke();
      labels.fillStyle="rgba(5,12,26,.76)";labels.beginPath();if(labels.roundRect)labels.roundRect(x-max/2-6,y-font*.7,max+12,font*2.35,4);else labels.rect(x-max/2-6,y-font*.7,max+12,font*2.35);labels.fill();
      labels.fillStyle=on?"#f5f8fc":"#a8c5dc";labels.textAlign="center";
      g.name.forEach((l,j)=>labels.fillText(l,x,y+j*(font+2)));
    }
  }
  function resize(){
    const r=stage.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);
    dpr=Math.min(devicePixelRatio||1,1.65,Math.sqrt(1250000/(width*height)));
    for(const c of [canvas,overlay]){c.width=Math.round(width*dpr);c.height=Math.round(height*dpr);}
    if(renderer&&labels)scene(elapsed);
  }
  function allowed(){return !!renderer&&!paused&&visible&&!document.hidden&&!document.getElementById("launch-dialog")?.open;}
  function loop(now){frame=0;if(!allowed()){last=0;return;}if(!last)last=now;const dt=now-last;if(dt>=1000/(width<430?30:45)){elapsed+=Math.min(dt,70)/1000;last=now;camera[0]+=(mouse[0]-camera[0])*.045;camera[1]+=(mouse[1]-camera[1])*.045;update(elapsed);scene(elapsed);}frame=requestAnimationFrame(loop);}
  function schedule(){if(allowed()&&!frame){last=0;frame=requestAnimationFrame(loop);}else if(!allowed()&&frame){cancelAnimationFrame(frame);frame=0;last=0;}}
  function toggleLabel(){motion.setAttribute("aria-label",paused?"Play scientific economy animation":"Pause scientific economy animation");motion.querySelector("span:first-child").textContent=paused?"▶":"Ⅱ";motion.querySelector(".universe-motion-text").textContent=paused?"Play":"Pause";}
  motion.hidden=false;toggleLabel();
  motion.addEventListener("click",()=>{manual=true;paused=!paused;toggleLabel();schedule();});
  reduce.addEventListener?.("change",()=>{if(!manual){paused=reduce.matches;toggleLabel();schedule();}});
  stage.addEventListener("pointermove",e=>{if(e.pointerType==="touch"||paused)return;const r=stage.getBoundingClientRect();mouse=[(e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1];});
  stage.addEventListener("pointerleave",()=>{mouse=[0,0];});
  const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();},{threshold:.06});io.observe(root);
  new ResizeObserver(resize).observe(stage);document.addEventListener("visibilitychange",schedule);
  const dlg=document.getElementById("launch-dialog");if(dlg)new MutationObserver(schedule).observe(dlg,{attributes:true,attributeFilter:["open"]});
  booted=true;update(0);resize();schedule();
})();
