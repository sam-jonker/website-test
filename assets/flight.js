// A short flight is a temporary pose of the same draggable print. Only
// landing changes its support, so a rearrangement can interrupt it safely.
(() => {
  const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
  const mix = (a,b,t) => a+(b-a)*t;
  const ease = t => t*t*(3-2*t);
  function create({ bird, getRoute, place, land, enabled, tower }) {
    const sheet = window.wings.create(bird.firstChild);
    sheet.canvas.className = "wingbeat";
    sheet.canvas.setAttribute("aria-hidden","true");
    bird.append(sheet.canvas);
    let path, pose, hover, ripple = 0;
    function depart() {
      clearTimeout(hover);
      if (!enabled() || path) return false;
      const { from, to, ratio, z } = getRoute();
      if (!to) return false;
      const dx = to.x - from.x, dy = (to.y-from.y)/ratio;
      const length = Math.hypot(dx,dy);
      const clearance = (from.y+to.y)/2 - Math.max(from.w,to.w)*ratio*1.12;
      const rise = Math.min(Math.max(2,clearance), clamp(length*.28,7,16)*ratio);
      path = { from, to, z, rise, ratio, time:0, facing:dx>0 ? 1 : -1,
        duration:clamp(.94 + length*.018,1.31,2.1), lastBeat:-1 };
      bird.getAnimations().forEach(a=>a.cancel());
      bird.classList.add("flying");
      update(0);
      return true;
    }
    function clear() {
      clearTimeout(hover);
      if (path) {
        place(path.from,path.z);
        path = pose = null;
        bird.classList.remove("flying");
      }
      if (ripple) tower.print(0);
      ripple = 0;
    }
    function update(dt) {
      if (ripple) {
        ripple = Math.max(0,ripple-dt);
        const t = 1.5-ripple;
        tower.print(ripple ? 19*Math.sin(11*t)*Math.exp(-2.9*t) : 0);
      }
      if (!path) return;
      path.time += dt;
      const { from, to, rise, facing, ratio, duration, time } = path;
      const t = Math.min(1,time/duration);
      if (t === 1) {
        clear();
        land(to);
        if (to.on === "pylon") ripple = 1.5;
        return;
      }
      const u = ease(t);
      const arc = Math.sin(Math.PI*t);
      // A few quick strokes, a held glide and a braking stroke on approach.
      const cycles = Math.round(duration*2.5);
      const phase = cycles*(t + .072*Math.sin(2*Math.PI*t));
      const beat = Math.floor(time*24);
      if (path.lastBeat !== beat) {
        sheet.draw(t,phase);
        path.lastBeat = beat;
      }
      const bank = Math.sin(phase*2*Math.PI)*.29*arc;
      const yaw = facing < 0 ? 1 : 1-2*ease(clamp(Math.min(t,1-t)*12,0,1));
      sheet.canvas.style.scale = yaw+" 1";
      pose = {
        id:"crow", x:mix(from.x,to.x,u),
        y:mix(from.y,to.y,u)-rise*arc+bank*ratio,
        w:mix(from.w,to.w,u)*(1-arc*.14),
        r:mix(from.r,to.r,u)+facing*(-17*Math.sin(2*Math.PI*t)+bank*9)
      };
      place(pose,350);
    }
    function draw(ctx,w,h) {
      ctx.scale(parseFloat(sheet.canvas.style.scale),1);
      ctx.drawImage(sheet.canvas,-1.5*w,-1.5*h,3*w,3*h);
    }
    // Leave enough time for an immediate click or drag to win over hover.
    bird.addEventListener("pointerenter",e=>{
      if (e.pointerType === "mouse" && !e.buttons && !path && enabled() && !bird.classList.contains("picked")) {
        clearTimeout(hover);
        hover = setTimeout(depart,175);
      }
    });
    for (const type of ["pointerleave","pointerdown","pointercancel"]) {
      bird.addEventListener(type,()=>clearTimeout(hover));
    }
    return { update, clear, depart, draw, get pose(){return pose;} };
  }
  window.flight = {create};
})();
