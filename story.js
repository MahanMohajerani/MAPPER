// Featured drawings follow the scroll in either direction. The vocabulary drawing retains progress.
(() => {
  const select = selector => document.querySelector(selector);
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => { const t = clamp(value); return t*t*(3-2*t); };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stage = select(".coast-stage");
  const invite = select("#invitation");
  const returnButton = select("#return");
  const email = select(".email");
  const status = select(".copy-status");
  const frames = [];
  history.scrollRestoration="manual";
  if(performance.getEntriesByType("navigation")[0]?.type==="reload" && !location.hash) window.scrollTo(0,0);
  let queued = false;
  let unlocked = false;
  let copyTimer;
  const stages = new Map([...document.querySelectorAll(".scroll-scene")].map(section => [section.id, {
    section, panel: section.querySelector(".scroll-stage"), room: section.querySelector(".scroll-room"), art:section.querySelector(".plate"), progress:0
  }]));
  document.documentElement.classList.add("enhanced");

  function draw(selector, anchor, start, end, fade = false, reversible = false) {
    const items = [...document.querySelectorAll(selector)];
    for (const item of items) {
      if (!fade) {
        item.setAttribute("pathLength","1");
        item.style.strokeDasharray = "1 1";
      }
    }
    let high = -1;
    frames.push((height) => {
      const progress = reduced.matches ? 1 : typeof anchor === "string"
        ? clamp((stages.get(anchor).progress-start)/(end-start))
        : clamp((start - anchor.getBoundingClientRect().top / height) / (start-end));
      if (progress === high || (!reversible && progress < high)) return;
      high = progress;
      items.forEach((item, index) => {
        const spread = items.length>1 ? .13 : 0;
        const stagger = spread*index/Math.max(1,items.length-1);
        const local = ease((progress-stagger)/(1-spread));
        if (fade) item.style.opacity = local;
        else item.style.strokeDashoffset = 1-local;
      });
    });
  }
  // The face is immediately recognizable. The compass work resolves as the reader moves.
  draw(".logo-guides circle","welcome",0,1,false,true);
  draw(".contacts circle","welcome",.25,1,true,true);
  draw(".eeg-art .recording-waves path","listening",0,1,false,true);
  draw(".join-upper path,.join-lower path,.join-gap path",select(".join-art"),.96,.44,false,true);
  draw(".join-contact circle",select(".join-art"),.64,.42,true,true);
  const terrainReveal=select("#terrain-reveal rect");
  const routeReveal=select("#route-reveal rect");
  frames.push(()=>{
    const progress=stages.get("expedition").progress;
    terrainReveal.setAttribute("width",780*ease(progress/.88));
    routeReveal.setAttribute("width",1015*ease((progress-.06)/.94));
  });
  draw(".vocabulary-network,.score-rulers",select("#vocabulary .plate"),.94,.45,true);
  const cityStrokes = [...select(".modernity").querySelectorAll("path")];
  cityStrokes.forEach(path => { path.setAttribute("pathLength",1); path.style.strokeDasharray="1 1"; });

  // Carry the actual recording between its drawing and its position over the resting-state text.
  const startSignal=select(".eeg-art .recording-waves");
  const endSignal=select(".signal-band svg");
  const restText=select(".rest p");
  const inviteTitle=select("#invite-title");
  const floatingSignal=endSignal.cloneNode(true);
  floatingSignal.classList.add("travel-signal");
  document.body.append(floatingSignal);
  const sourceWaves=[...startSignal.querySelectorAll("path")];
  const travelingWaves=[...floatingSignal.querySelectorAll("path")];
  travelingWaves.forEach(path=>{
    path.setAttribute("pathLength",1);
    path.style.strokeDasharray="1 1";
  });
  const mapFolds=select(".map-folds");
  const bookFolds=select(".invitation-folds");
  const logoFold=select(".signet .outer-closed-fold");
  const logoInner=select(".signet .inner-closed-fold");
  const floatFolds=bookFolds.ownerSVGElement.cloneNode(true);
  floatFolds.classList.add("travel-folds");
  document.body.append(floatFolds);
  // Place the surveyed contours into the floating fragment's coordinate system.
  // They fade into the original logo contours during the first leg of the trip.
  const fragmentBox=bookFolds.getBBox();
  const terrainBox=mapFolds.getBBox();
  const terrainCopy=mapFolds.cloneNode(true);
  terrainCopy.removeAttribute("class");
  terrainCopy.setAttribute("transform",`translate(${fragmentBox.x} ${fragmentBox.y}) scale(${fragmentBox.width/terrainBox.width} ${fragmentBox.height/terrainBox.height}) translate(${-terrainBox.x} ${-terrainBox.y})`);
  floatFolds.append(terrainCopy);
  const brandCopy=floatFolds.querySelector(".invitation-folds");
  // Finish each handoff just before its destination text reaches the middle of the viewport.
  function arrivalProgress(target,height){
    const bounds=target.getBoundingClientRect();
    const center=bounds.top+bounds.height/2;
    return ease((height*1.08-center)/(height*.52));
  }
  // The map finishes before the invitation's center reaches 94% of the viewport.
  // Leave a short pause, then move the folds as the invitation enters the screen.
  const mapCompleteAt=.94;
  const mapDepartureAt=.86;
  const mapArrivalAt=.56;
  function invitationCenter(){
    const bounds=inviteTitle.getBoundingClientRect();
    return bounds.top+bounds.height/2;
  }
  function bridgeFolds(height) {
    const map=mapFolds.getBoundingClientRect(), book=bookFolds.getBoundingClientRect(), logo=logoFold.getBoundingClientRect();
    const intoHeading=ease((height*mapDepartureAt-invitationCenter())/(height*(mapDepartureAt-mapArrivalAt)));
    const intoSignet=intoHeading===1?ease((height*.1-book.top)/(height*.75)):0;
    const late=intoHeading===1;
    const t=late?intoSignet:intoHeading;
    const show=!reduced.matches && t>0 && t<1;
    floatFolds.style.display=show?"block":"none";
    mapFolds.style.visibility=!reduced.matches && intoHeading>0?"hidden":"";
    bookFolds.style.visibility=!reduced.matches && (intoHeading<1 || intoSignet>0)?"hidden":"";
    logoFold.style.visibility=logoInner.style.visibility=!reduced.matches && intoSignet<1?"hidden":"";
    if(!show)return;
    const a=late?book:map,b=late?logo:book;
    const box=bookFolds.getBBox();
    floatFolds.setAttribute("viewBox",[box.x,box.y,box.width,box.height].join(" "));
    const pos=(key)=>a[key]+(b[key]-a[key])*t+"px";
    Object.assign(floatFolds.style,{left:pos("left"),top:pos("top"),width:pos("width"),height:pos("height")});
    terrainCopy.style.opacity=late?0:1-t;
    brandCopy.style.opacity=late?1:t;
    for (const p of brandCopy.querySelectorAll("path"))p.style.strokeWidth=late?3+t*6:2+t;
  }
  function bridgeSignal(height){
    const from=startSignal.getBoundingClientRect();
    const to=endSignal.querySelector("g").getBoundingClientRect();
    const blend=arrivalProgress(restText,height);
    const moving=!reduced.matches && blend>0 && blend<1 && to.top>from.top;
    floatingSignal.style.display=moving?"block":"none";
    startSignal.style.visibility=!reduced.matches && blend>0?"hidden":"";
    endSignal.style.visibility=!reduced.matches && blend<1?"hidden":"";
    const head=select(".eeg-art");
    head.style.setProperty("--head-x",reduced.matches?"0px":(-320*blend)+"px");
    head.style.setProperty("--head-alpha",reduced.matches?1:1-blend);
    if(!moving)return;
    // Fit the padded viewBox around painted bounds so the line ends meet at both ends.
    const mix=(a,b)=>a+(b-a)*blend;
    const b=endSignal.querySelector("g").getBBox();
    floatingSignal.setAttribute("viewBox",[b.x,b.y,b.width,b.height].join(" "));
    Object.assign(floatingSignal.style,{left:mix(from.left,to.left)+"px",top:mix(from.top,to.top)+"px",width:mix(from.width,to.width)+"px",height:mix(from.height,to.height)+"px"});
    travelingWaves.forEach((path,index)=>{
      path.style.strokeDashoffset=Number(sourceWaves[index].style.strokeDashoffset)*(1-blend);
    });
  }

  function update(){
    queued=false;
    const height=document.documentElement.clientHeight;
    for (const state of stages.values()) {
      let distance = height*.97-state.art.getBoundingClientRect().top;
      let travel = height*.9;
      if(state.section.id==="listening"){
        const bounds=restText.getBoundingClientRect();
        const center=bounds.top+bounds.height/2;
        travel=Math.min(travel,Math.max(1,distance+center-height*1.16));
      }
      if(state.section.id==="expedition"){
        travel=Math.min(travel,Math.max(1,distance+invitationCenter()-height*mapCompleteAt));
      }
      if (state.panel) {
        const pinTop = Math.min(0,height-state.panel.offsetHeight);
        distance = pinTop-state.section.getBoundingClientRect().top;
        travel = state.room.offsetHeight;
        state.panel.style.setProperty("--pin-top",pinTop+"px");
      }
      state.progress = reduced.matches ? 1 : clamp(distance/Math.max(1,travel));
    }
    const progress=stages.get("personality").progress;
    stage.dataset.era=progress>=.998?"city":progress<=.002?"prehistoric":"transition";
    stage.style.setProperty("--dinos",1-ease((progress-.03)/.8));
    stage.style.setProperty("--city",ease((progress-.1)/.9));
    cityStrokes.forEach((path,index)=>{
      const offset=.1+.18*index/cityStrokes.length;
      path.style.strokeDashoffset=1-ease((progress-offset)/(1-offset));
    });
    frames.forEach(frame=>frame(height));
    bridgeSignal(height);
    bridgeFolds(height);
    const gapExit=ease(-select("#translation").getBoundingClientRect().top/(height*.9));
    select(".join-art").style.setProperty("--gap-scale",reduced.matches?1:1+gapExit*.42);
    const bounds=invite.getBoundingClientRect();
    const inView=bounds.top < height*.9 && bounds.bottom>height*.12;
    if(bounds.top < height*.75) unlocked=true;
    returnButton.hidden=!unlocked || inView;
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule);
  window.addEventListener("pageshow",schedule);
  reduced.addEventListener("change",schedule);
  new ResizeObserver(schedule).observe(document.body);
  document.fonts.ready.then(schedule);
  returnButton.addEventListener("click",()=>{
    select("#invite-title").focus({preventScroll:true});
    invite.scrollIntoView({behavior:reduced.matches?"instant":"smooth",block:"start"});
  });
  email.addEventListener("click",async()=>{
    clearTimeout(copyTimer);
    const address=email.textContent.trim();
    let copied=false;
    try { await navigator.clipboard.writeText(address); copied=true; } catch {
      const range=document.createRange(); range.selectNodeContents(email);
      const selection=getSelection(); selection.removeAllRanges();selection.addRange(range);
      try {copied=document.execCommand("copy");}catch{copied=false;}
      if(copied)selection.removeAllRanges();
    }
    status.textContent=copied?"Copied ✓":"Address selected · use Copy";
    copyTimer=setTimeout(()=>{status.textContent="Tap to copy";},2200);
  });
  update();
})();
