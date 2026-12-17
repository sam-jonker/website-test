(() => {
  const tau = Math.PI * 2;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  // Pivots and cutting lines are measured on the 840 x 336 parasol cutout.
  // The first leg is the far leg. Each segment includes a little paper beyond
  // its pivot, so the original trousers and shoes can overlap at bent joints.
  const cast = [
    {
      x: 81, y: 209, ankle: 16, length: 84, offset: 0, phase: .54,
      body: "M30 37H120V232H102L98 220 56 213 36 230Z",
      legs: [
        [[83,209],[92,252],[98,297], "M76 195H101L108 250 99 261 87 261 78 225Z",
          "M86 243H103L110 300H91Z", "M88 290H109L137 320H89Z"],
        [[75,209],[74,248],[28,285], "M53 198H86L85 249Q80 264 65 251Z",
          "M65 238Q84 243 81 254L34 294 18 280Z", "M32 274L45 286 18 332 0 287Z", -1.38]
      ]
    },
    {
      x: 246, y: 218, ankle: 14, length: 88, offset: .232, phase: .03,
      body: "M183 25H296V212L263 231 202 224 184 192Z",
      legs: [
        [[253,218],[274,253],[288,303], "M231 199H292L298 251Q285 276 259 263Z",
          "M254 250Q272 229 294 246L301 307 279 308Z", "M275 299L300 293 335 309 328 325H275Z", .12],
        [[229,218],[214,253],[189,305], "M206 186L258 209 230 259Q211 277 193 255Z",
          "M196 247Q216 235 234 256L196 309 169 303Z", "M172 301L198 301 224 328H161Z", -.32]
      ]
    },
    {
      x: 473, y: 174, ankle: 16, length: 91, offset: .48, phase: .24,
      body: "M416 11H548V201L511 198Q507 224 481 200L477 184 431 174Z",
      legs: [
        [[485,174],[502,221],[519,262], "M466 158H507L517 223Q506 238 495 224Z",
          "M490 217Q502 207 514 213L532 259 510 273Z", "M504 252L527 245 569 268 551 289 517 286Z", .24],
        [[459,174],[452,220],[442,275], "M440 158L477 165 463 222 455 232 439 228Z",
          "M439 217Q453 207 461 216L450 282 428 282Z", "M427 269L451 268 478 303H419Z"]
      ]
    },
    {
      x: 749, y: 158, ankle: 14, length: 87, offset: .746, phase: .76,
      body: "M636 0H840V149L788 152 772 170 720 169 694 161 634 154Z",
      legs: [
        [[757,158],[782,204],[798,250], "M738 147H789L791 207Q785 219 772 211Z",
          "M770 199Q780 188 790 196L812 248 789 258Z", "M784 245L803 239 837 268 785 275Z", .1],
        [[738,158],[719,203],[697,260], "M721 145L754 162 730 209Q715 222 709 201Z",
          "M711 198Q723 191 729 206L708 261 682 260Z", "M691 249L708 253 727 278 687 281Z", -.2]
      ],
      // A second, more distant walker is partly concealed by the parasol.
      behind: [
        [[710,148],[721,190],[738,229], "M690 128H719L732 189Q725 205 710 194Z",
          "M712 185Q723 180 733 185L747 227 733 236Z", "M732 226L746 222 773 250H731Z"],
        [[703,148],[705,192],[690,231], "M686 136H717L714 194Q702 204 697 193Z",
          "M698 187Q706 183 713 193L696 237 681 232Z", "M684 224L697 230 694 262H664Z", -1.17]
      ]
    }
  ];

  function makePuppets(image) {
    let left = 0;
    function cut(path) {
      const ctx = window.prints.surface(244*image.width/840, image.height);
      ctx.scale(image.width / 840, image.height / 336);
      ctx.translate(-left,0);
      ctx.clip(new Path2D(path));
      ctx.drawImage(image, 0, 0, 840, 336);
      return ctx.canvas;
    }
    function leg([hip, knee, heel, thigh, calf, shoe, sole = 0]) {
      const angle = (a,b) => Math.atan2(b[0]-a[0],b[1]-a[1]);
      const length = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
      return {
        hip, knee, heel, sole, thigh:cut(thigh), calf:cut(calf), shoe:cut(shoe),
        upperLength:length(hip,knee), lowerLength:length(knee,heel),
        upperAngle:angle(hip,knee), lowerAngle:angle(knee,heel)
      };
    }
    return cast.map(actor => {
      left = actor.x - 122;
      return { ...actor, left, body:cut(actor.body), legs:actor.legs.map(leg), behind:actor.behind?.map(leg) };
    });
  }

  // Hold each planted shoe in world space, then roll off the toe and pass
  // the other foot. Solve the knee from hip and ankle rather than tweening
  // the whole silhouette. Distance is measured along the moving film edge.
  function stride(ctx, person, leg, phase, rear) {
    const a = person.length;
    const stance = .57;
    const swing = clamp((phase-stance)/(1-stance), 0, 1);
    const dx = a * (stance - 2*phase + 2*swing*swing*(3-2*swing));
    const lift = Math.sin(Math.PI*swing) * (1.3-swing) * 23;
    const roll = Math.sin(Math.PI*clamp((phase-.44)/.41, 0, 1));
    const heel = Math.max(0, 1-phase/.13) + Math.max(0,(phase-.91)/.09);
    const footAngle = roll*.8 - heel*.19;
    const [x, y] = leg.hip;
    const height = person.height - (rear ? 10 : 0);
    const dy = height - lift - roll*9;
    const distance = Math.max(1, Math.hypot(dx,dy));
    const bend = Math.acos(clamp(distance/(rear ? 93 : person.span),0,1));
    const line = Math.atan2(dx,dy);
    const length = distance/(2*Math.cos(bend));
    const kneeX = x + Math.sin(line+bend)*length;
    const kneeY = y + Math.cos(line+bend)*length;
    // Align the printed joint centres to the solved pose, preserving width.
    function limb(part, origin, tx, ty, angle, target = 0, originalLength) {
      ctx.save();
      ctx.translate(tx,ty);
      if (originalLength) {
        ctx.rotate(-target);
        ctx.scale(1,length/originalLength);
      }
      ctx.rotate(angle);
      ctx.drawImage(part,person.left-origin[0],-origin[1],244,336);
      ctx.restore();
    }
    limb(leg.thigh,leg.hip,x,y,leg.upperAngle,line+bend,leg.upperLength);
    limb(leg.calf,leg.knee,kneeX,kneeY,leg.lowerAngle,line-bend,leg.lowerLength);
    limb(leg.shoe,leg.heel,x+dx,y+dy,footAngle+leg.sole);
  }

  let paintWalkers;
  function procession(source) {
    const puppets = makePuppets(source);
    const ctx = window.prints.surface(1540,358);
    const path = 1340;
    const ground = 340;
    const speed = 91;
    const hitAreas = [];
    // Enlarge the hit regions slightly for touch. Leave the gaps clickable.
    const ns = "http://www.w3.org/2000/svg";
    const mask = document.getElementById("mask-walkers");
    mask.replaceChildren();
    for (const person of puppets) {
      const rect = document.createElementNS(ns,"rect");
      rect.setAttribute("width",person.behind ? .136 : .106);
      rect.setAttribute("height",.91);
      mask.append(rect);
      hitAreas.push(rect);
    }
    ctx.canvas.style.clipPath = "url(#mask-walkers)";
    paintWalkers = time => {
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      puppets.forEach((p,i) => {
        const distance = time * speed;
        const t = (p.offset+.113 + distance/path) % 1;
        const x = 100 + t*path;
        const phase = (p.phase+distance/(p.length*2))%1;
        const other = (phase+.5)%1;
        p.span = [92,94,105,103][i];
        p.height = p.span - 7 - 4.5*Math.cos((phase-.03)*tau*2);
        const y = ground - p.ankle - p.height;
        hitAreas[i].setAttribute("x", x/1540 - (p.behind ? .069 : .053));
        hitAreas[i].setAttribute("y", (y-p.y + (i===2 ? 15 : 0))/358);
        ctx.save();
        ctx.globalAlpha = Math.min(1,t*16,(1-t)*16);
        ctx.translate(x-p.x,y-p.y);
        if (p.behind) p.behind.forEach((leg,n) => stride(ctx,p,leg,(phase+.18+.5*n)%1,true));
        stride(ctx,p,p.legs[0],phase);
        stride(ctx,p,p.legs[1],other);
        ctx.translate(p.x,p.y);
        ctx.rotate(Math.sin(tau*phase)*.035);
        ctx.drawImage(p.body,p.left-p.x,-p.y,244,336);
        ctx.restore();
      });
    };
    paintWalkers(0);
    return ctx.canvas;
  }

  function start({ board, pieces, calm, state, advance, clear }) {
    const toggle = document.getElementById("motion");
    let playing = !calm.matches;
    let pointerX = 0, pointerY = 0, x = 0, y = 0;
    let clock = 0, last = 0, pose = 0, frame = 0;
    // Parallax belongs to the scenery. Fractional shifts resample the fine
    // halftone on the cutouts and walkers, making the foreground shimmer.
    const depth = { moon:-16, graph:-10, fair:-6, city:-6, statue:-6 };
    const layers = Object.keys(depth).map(id => [pieces.get(id),depth[id]]);

    function offset(id) {
      const d = depth[id];
      return d ? [x*d,y*d*.72] : [0,0];
    }
    function translate() {
      for (const [element,d] of layers) {
        element.style.translate = (x*d).toFixed(2)+"px "+(y*d*.72).toFixed(2)+"px";
      }
    }
    function tick(now) {
      frame = 0;
      const { active, editing, attached } = state();
      if (!playing || !active || document.hidden) { last = 0; return; }
      const dt = last ? Math.min(.06,(now-last)/1000) : 0;
      last = now;
      if (!editing && !document.querySelector("dialog[open]")) {
        const ease = 1 - Math.exp(-dt*6);
        if (Math.abs(x-pointerX)+Math.abs(y-pointerY) > .0005) {
          x += (pointerX-x)*ease;
          y += (pointerY-y)*ease;
          translate();
        }
        advance(dt);
        if (attached) {
          clock += dt;
          const next = Math.floor(clock*18);
          if (next !== pose) {
            pose = next;
            paintWalkers(pose/18);
          }
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      const { active } = state();
      toggle.hidden = !active;
      const label = playing ? "Pause motion" : "Play motion";
      toggle.title = label;
      toggle.setAttribute("aria-label", label);
      // SVG elements do not consistently expose the HTML hidden property.
      toggle.querySelector(".play").toggleAttribute("hidden", playing);
      toggle.querySelector(".pause").toggleAttribute("hidden", !playing);
      if (active && playing && !document.hidden && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    }
    toggle.addEventListener("click", () => { playing = !playing; sync(); });
    calm.addEventListener("change", () => {
      playing = !calm.matches;
      if (!playing) {
        clear();
        pointerX = pointerY = x = y = 0;
        translate();
      }
      sync();
    });
    window.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" || event.buttons || !playing || !state().active) return;
      const amount = Math.min(1,board.clientWidth/1050);
      pointerX = amount * (event.clientX/board.clientWidth*2-1);
      pointerY = amount * (event.clientY/board.clientHeight*2-1);
    }, { passive:true });
    document.documentElement.addEventListener("pointerleave", () => { pointerX = pointerY = 0; });
    document.addEventListener("visibilitychange", sync);
    return { sync, offset, get playing() { return playing; } };
  }
  window.motion = { procession, start };
})();
