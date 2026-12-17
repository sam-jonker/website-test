// The collage is printed from the same scans as the index. A cut only defines
// a window on a scan. The unprinted parts can still be clicked through.
(() => {
  const { surface, paper, tear } = window.prints;
  const bird = {
    source: "bird", box: [264, 331, 286, 235], scale: 750 / 1119,
    path: `M276 379 Q280 342 309 336 L330 334 L349 341 Q368 358 411 367
      Q442 370 464 399 L482 434 506 415 Q529 407 543 427 Q550 443 534 457
      L501 490 536 523 Q545 550 520 560 Q505 567 491 550 L464 524
      L421 559 Q390 562 386 537 L376 540 368 496 372 493 375 505 390 495
      L339 486 324 491 316 491 Q305 481 304 424 L311 410 292 392 280 389 Z
      M281 430 Q282 451 290 471 Q302 494 282 494 Q261 493 273 470 Z`
  };
  const mountain = {
    source: "sunset", box: [0, 316, 900, 292], scale: 900 / 1400,
    path: `M0 381 L47 389 71 389 93 386 111 387 140 393 170 390 195 386
      217 385 248 391 Q292 378 318 395 L359 389 387 398 414 392 454 397
      475 388 493 384 Q484 370 499 363 L505 358 515 361 Q535 360 550 374
      L557 390 602 396 660 400 659 384 655 377 659 369 649 364 654 356
      649 358 Q654 332 674 324 L689 321 691 317 704 322 Q744 332 733 363
      L727 376 748 378 760 387 766 411 793 409 829 413 900 418 900 608
      195 608 171 588 163 554 114 520 107 511 47 474 29 451 0 433Z`
  };
  const figures = {
    walkers: window.walkersCut, cliff: window.cliffCut,
    hand: window.handCut, crow: bird, ridge: mountain
  };
  const rand = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const clamp = value => Math.max(0, Math.min(1, value));

  // Offset the two diagonals of the screen so the newsprint dots stay visible
  // in the midtones. Black and blue are separate inks on the same stock.
  function screen(ctx, { low = 16, high = 224, blue = false, dots = 35, opacity = 1, transparent = false } = {}) {
    const {width:w, height:h} = ctx.canvas;
    const noise = rand(30251);
    let pixels;
    try { pixels = ctx.getImageData(0, 0, w, h); }
    catch {
      // Local file previews may allow drawing but restrict reading pixel data.
      const copy = surface(w, h);
      copy.filter = "grayscale(1) contrast(1.3)";
      copy.drawImage(ctx.canvas, 0, 0);
      copy.filter = "none";
      if (blue) {
        copy.globalCompositeOperation = "source-atop";
        copy.fillStyle = "rgba(0, 88, 255, .68)";
        copy.fillRect(0,0,w,h);
      }
      if (transparent) copy.canvas.dataset.overprint = "true";
      copy.canvas.style.clipPath = ctx.canvas.style.clipPath;
      return copy.canvas;
    }
    const data = pixels.data;
    const wave = Float32Array.from({length: w + h}, (_, n) => Math.sin(n * .79));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (!data[i + 3]) continue;
        const grey = .29 * data[i] + .59 * data[i + 1] + .12 * data[i + 2];
        const v = clamp((grey - low) / (high - low));
        const grain = (noise() - .5) * 48 + (wave[y+x] + wave[h+x-y]) * dots * (1 - Math.abs(v - .5) * 1.82);
        const k = clamp(v + grain / 255);
        if (transparent) {
          data[i] = 13;
          data[i+1] = 14;
          data[i+2] = 14;
          data[i+3] *= opacity * (1-k);
        } else {
          data[i] = blue ? 3 + 232 * k ** 1.8 : 10 + 236 * k;
          data[i+1] = blue ? 47 + 197 * k : 12 + 234 * k;
          data[i+2] = blue ? 190 + 58 * k : 13 + 228 * k;
        }
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return ctx.canvas;
  }

  // Use the same SVG path for the canvas mask and its pointer hit area.
  const ns = "http://www.w3.org/2000/svg";
  const defs = document.createElementNS(ns, "svg");
  defs.setAttribute("width", "0");
  defs.setAttribute("height", "0");
  defs.setAttribute("aria-hidden", "true");
  defs.style.position = "absolute";
  document.body.append(defs);

  function cutout(id, image, figure = figures[id]) {
    const { path, box: [x, y, w, h], scale = 1, resolution = 2 } = figure;
    const ctx = surface(Math.round(w * resolution), h * resolution);
    const flip = id === "cliff";
    ctx.scale(resolution, resolution);
    if (flip) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.translate(-x, -y);
    ctx.clip(new Path2D(path), "evenodd");
    ctx.drawImage(image, 0, 0, image.naturalWidth * scale, image.naturalHeight * scale);
    const mask = document.createElementNS(ns, "clipPath");
    mask.id = "mask-" + id;
    mask.setAttribute("clipPathUnits", "objectBoundingBox");
    const shape = document.createElementNS(ns, "path");
    shape.setAttribute("d", path);
    shape.setAttribute("clip-rule", "evenodd");
    shape.setAttribute("transform", `scale(${1/w} ${1/h}) ${flip ? "translate("+w+" 0) scale(-1 1)" : ""} translate(${-x} ${-y})`);
    mask.append(shape);
    defs.append(mask);
    ctx.canvas.style.clipPath = "url(#" + mask.id + ")";
    const levels = { hand:[119,231], cliff:[18,173], walkers:[38,259], crow:[25,208], ridge:[15,68] };
    const [low, high] = figure.levels || levels[id];
    return screen(ctx, { low, high, dots: id === "hand" ? 22 : 33 });
  }

  // A common transparent frame keeps the support point fixed when swapping
  // subjects, even on a rotated or resized piece. Only the silhouette is active.
  function prepareSubject(subject, image) {
    const { box:[x,y,w,h], foot:[fx,fy], bird:[bx,by] } = subject;
    const width = Math.max((fx-x)/.68, (x+w-fx)/.32, (fy-y)/.55, h/.56);
    const height = width*.58;
    const left = fx-width*.68, top = fy-height*.96;
    subject.rest = [(bx-left)/width,(by-top)/height];
    subject.crop = [x-left, y-top, w, h].map(n => n*1100/width);
    subject.canvas = cutout(subject.id, image, {
      ...subject, scale:1200/image.naturalWidth, resolution:1100/width,
      box:[left,top,width,height]
    });
  }

  // Slide the sky behind a fixed circular opening. Keep an overscan on
  // either side so the edge of the photograph never enters the aperture.
  let breeze;
  function moon(image) {
    const sky = surface(1200,1040);
    sky.drawImage(image,462,0,865,489,0,0,1200,1040);
    const clouds = screen(sky,{low:141,high:275,blue:true,dots:41});
    const ctx = surface(1040,1040);
    ctx.beginPath();
    ctx.arc(520,520,519,0,2*Math.PI);
    ctx.clip();
    ctx.canvas.style.clipPath = "circle(50%)";
    let position = 0, last;
    breeze = (dt,wind) => {
      position += ((wind ? 62 : 0)-position)*(1-Math.exp(-dt*(wind ? .98 : .74)));
      const now = Math.round(position);
      if (last === now) return;
      last = now;
      ctx.drawImage(clouds,now-80,0);
    };
    breeze(0,false);
    return ctx.canvas;
  }

  // Keep the thermal texture of the scans visible behind the walkers.
  function horizon(image, statue) {
    const ctx = surface(1280,514);
    ctx.drawImage(image,125,215,1460,586,0,0,1280,514);
    const layer = screen(ctx,{low:20,high:211,dots:10,opacity:statue ? .75 : .48,transparent:true});
    const out = layer.getContext("2d");
    out.globalCompositeOperation = "destination-in";
    for (const fade of [out.createLinearGradient(0,0,0,514),out.createLinearGradient(0,0,1280,0)]) {
      fade.addColorStop(0,"transparent");
      fade.addColorStop(.24,"#000");
      fade.addColorStop(.73,"#000");
      fade.addColorStop(1,"transparent");
      out.fillStyle = fade;
      out.fillRect(0,0,1280,514);
    }
    out.globalCompositeOperation = "source-over";
    return layer;
  }

  // Unroll one strip from the photograph of the light table, retaining the
  // genuine edge numbers and sprocket holes as well as the tiny frames.
  function strip(image) {
    const ctx = surface(1550,268);
    const sx = image.naturalWidth / 750;
    for (let i=0; i<1550; i++) {
      const k = i / 1550;
      const x = 241 + k * 88, y = 111 + k * 415;
      const w = 60 + k * 16;
      ctx.save();
      ctx.beginPath();
      ctx.rect(i,0,1,268);
      ctx.clip();
      ctx.translate(i,0);
      ctx.transform(.79, 268/w, 3.65, -268/w * .212, 0, 0);
      ctx.drawImage(image,-x,-y,image.naturalWidth/sx,image.naturalHeight/sx);
      ctx.restore();
    }
    return screen(ctx,{ low:52, high:218, dots:14 });
  }

  function fair(image) {
    const ctx = surface(1400,733);
    ctx.drawImage(image,0,-25);
    const imageLayer = screen(ctx,{ low:28, high:179, dots:17, opacity:.94, transparent:true });
    if (imageLayer !== ctx.canvas) return imageLayer;
    ctx.globalCompositeOperation = "destination-in";
    const fade = ctx.createLinearGradient(0,0,0,733);
    fade.addColorStop(0, "transparent");
    fade.addColorStop(.24, "#000");
    fade.addColorStop(.77, "#000");
    fade.addColorStop(1, "transparent");
    ctx.fillStyle = fade;
    ctx.fillRect(0,0,1400,733);
    ctx.fillStyle = ctx.createLinearGradient(0,0,1400,0);
    ctx.fillStyle.addColorStop(0, "transparent");
    ctx.fillStyle.addColorStop(.21, "#000");
    ctx.fillStyle.addColorStop(.88, "#000");
    ctx.fillStyle.addColorStop(1, "transparent");
    ctx.fillRect(0,0,1400,733);
    return ctx.canvas;
  }
  function graph(image) {
    const ctx = surface(750,890);
    tear(ctx,[[25,46],[219,42],[234,60],[419,39],[563,63],[690,31],[731,46],
      [738,883],[5,880],[30,652],[14,634],[41,559],[11,266],[27,222]],7);
    ctx.drawImage(image,142,219,700,865,0,0,750,890);
    return screen(ctx,{low:16, high:171, blue:true, dots:28});
  }
  const sections = {
    sunset:["moon",moon], negatives:["strip",strip], tent:["fair",fair], chart:["graph",graph],
    rooftops:["city",img=>horizon(img,false)], hill:["statue",img=>horizon(img,true)]
  };
  let letterpress;
  function layers(id, image) {
    const result = [];
    for (const subject of window.subjects) {
      if (subject.source === id) prepareSubject(subject, image);
    }
    if (id === "fragment") {
      const ctx = surface(715,154);
      ctx.drawImage(image, 164, 173, 715, 154, 0, 0, 715, 154);
      letterpress = screen(ctx,{low:155, high:211, dots:8, transparent:true});
    }
    for (const [name, cut] of Object.entries(figures)) {
      if (cut.source === id) result.push([name,cutout(name,image)]);
    }
    if (sections[id]) {
      const [name, render] = sections[id];
      result.push([name,render(image)]);
    }
    return result;
  }

  function stock() {
    const ctx = surface(870,735);
    ctx.filter = "grayscale(1) contrast(1.5)";
    ctx.drawImage(paper,0,0,870,735);
    ctx.filter = "none";
    ctx.fillStyle = "rgba(239,239,233,.60)";
    ctx.fillRect(0,0,870,735);
    const noise = rand(412);
    for (let i=0; i<86000; i++) {
      const large = noise() ** 18;
      ctx.fillStyle = "rgba(21,24,27," + (noise() ** 5 * .21) + ")";
      ctx.fillRect(noise()*870,noise()*735,1+large*2,.6+large*3);
    }
    return ctx.canvas;
  }
  let texture;
  function background(canvas) {
    texture ??= stock();
    const ctx = canvas.getContext("2d");
    const {width:w,height:h} = canvas;
    ctx.fillStyle = ctx.createPattern(texture,"repeat");
    ctx.fillRect(0,0,w,h);
    const noise = rand(125);
    // Reuse the faint upside-down book text from the burned print.
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = .38;
    ctx.translate(w*.047, h*.185);
    ctx.rotate(Math.PI/2);
    ctx.drawImage(letterpress,0,0,h*.37,h*.08);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = .22;
    ctx.translate(w*.93,h*.25);
    ctx.rotate(Math.PI-.035);
    ctx.drawImage(letterpress,0,0,w*.21,w*.045);
    ctx.restore();
    // Old screen impressions, misregistration, and a ragged scan edge.
    for (const [cx,cy,rx,ry] of [[1,.34,.28,.4],[.33,.07,.23,.12],[.32,.78,.27,.18],[0,.53,.1,.5]]) {
      for (let y=-ry*h; y<ry*h; y+=9) {
        for (let x=-rx*w; x<rx*w; x+=9) {
          const a = 1 - (x/rx/w)**2 - (y/ry/h)**2;
          if (a <= 0) continue;
          ctx.beginPath();
          ctx.arc(cx*w+x,cy*h+y, .4 + a * (1 + noise()*2),0,Math.PI*2);
          ctx.fillStyle = "rgba(24,24,24," + (.12+noise()*.28) + ")";
          ctx.fill();
        }
      }
    }
    ctx.fillStyle = "#161717";
    for (let i=0; i<1450; i++) {
      const x = noise() * w;
      ctx.globalAlpha = .05 + noise()**2 * .22;
      ctx.fillRect(x, h*.334 + Math.sin(x*.014)*.65 + noise()*2, noise()*15, 1.5);
    }
    for (const x of [.015,.989]) {
      for (let i=0; i<285; i++) {
        ctx.globalAlpha = noise()**2 * .6;
        ctx.fillRect(x*w + noise()*2, h*noise(), .6+noise(), noise()*42);
      }
    }
    for (let x = w*.012; x < w*.215; x+= 4+noise()*9) {
      ctx.globalAlpha = .35 + noise()*.6;
      ctx.fillRect(x,0,1+noise()**2*6,h*(.016+noise()*.012));
    }
    for (let i=0; i<10000; i++) {
      ctx.globalAlpha = noise()*.47;
      const size = 1 + noise()**6*5;
      if (i % 2) ctx.fillRect(w*noise(), (i%3 ? 0 : h) + (noise()-.5)*h*.05, size, size);
      else ctx.fillRect((i%3 ? 0 : w) + (noise()-.5)*w*.04, h*noise(), size, size);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.font = "bold " + Math.max(17,w*.009) + "px monospace";
    ctx.translate(w*.976,h*.208);
    ctx.rotate(Math.PI/2);
    ctx.fillStyle = "#151615ce";
    ctx.fillText("SAM JONKER   /   FILM + MIXED MEDIA",0,0);
    ctx.restore();
    for (const [x,y] of [[.023,.165],[.966,.816],[.969,.175],[.625,.945]]) {
      ctx.save();
      ctx.translate(w*x,h*y);
      ctx.beginPath();
      ctx.arc(0,0,8,0,Math.PI*2);
      ctx.moveTo(-17,0);ctx.lineTo(17,0);ctx.moveTo(0,-17);ctx.lineTo(0,17);
      ctx.strokeStyle = "#121212a3";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }
  window.scene = { layers, background, breeze:(dt,wind)=>breeze(dt,wind) };
})();
