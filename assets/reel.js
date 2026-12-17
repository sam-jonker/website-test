(() => {
  // Four full exposures in the 1550 × 268 scan. Each transform follows the
  // top and left edges of that opening. The cut-off frame and rails stay raw.
  const openings = [
    [282, 4, -43, 217, 264, 30],
    [297, 3, -35, 212, 555, 36],
    [317, 2, -30, 208, 864, 40],
    [341, 3, -25, 205, 1192, 44]
  ];

  function frame(x, y) {
    return openings.findIndex(([a,b,c,d,e,f]) => {
      const px = x*1550-e, py = y*268-f;
      const det = a*d-b*c;
      const u = (px*d-py*c)/det, v = (py*a-px*b)/det;
      return u >= 0 && u < 1 && v >= 0 && v < 1;
    });
  }

  // Develop two versions once, with the same grain under both emulsions.
  function print(photo, [width,,,height]) {
    const color = window.prints.surface(width, height);
    const mono = window.prints.surface(width, height);
    color.drawImage(photo, 0, 0, width, height);
    let pixels;
    try {
      pixels = color.getImageData(0,0,width,height);
    } catch {
      // Local file previews sometimes allow drawing but disallow pixel reads.
      mono.filter = "grayscale(1) contrast(.93)";
      mono.drawImage(color.canvas, 0, 0);
      return { mono:mono.canvas, color:color.canvas };
    }
    const data = pixels.data;
    const ink = mono.createImageData(width, height);
    let seed = width;
    for (let y=0; y<height; y++) {
      for (let x=0; x<width; x++) {
        const i = (y*width+x)*4;
        const grey = .29*data[i] + .59*data[i+1] + .12*data[i+2];
        seed = seed * 16807 % 2147483647;
        const grain = (seed / 2147483647 - .5)*40;
        const dots = (Math.sin((x+y)*.79) + Math.sin((x-y)*.79)) * 15;
        const tone = 17 + .87*grey + grain + dots*(1-Math.abs(grey-128)/150);
        ink.data[i] = tone;
        ink.data[i+1] = tone + 1;
        ink.data[i+2] = tone - 1;
        ink.data[i+3] = 255;
        for (let c=i; c<i+3; c++) data[c] = .82*data[c] + .18*tone + .47*grain;
      }
    }
    mono.putImageData(ink,0,0);
    color.putImageData(pixels,0,0);
    return { mono:mono.canvas, color:color.canvas };
  }

  function create(canvas, photos) {
    const ctx = canvas.getContext("2d");
    const prints = photos.map((photo,i) => print(photo, openings[i]));
    const levels = prints.map(() => 0);
    function expose(i) {
      ctx.save();
      ctx.setTransform(...openings[i]);
      ctx.drawImage(prints[i].mono, 0,0,1,1);
      if (levels[i]) {
        ctx.globalAlpha = levels[i];
        ctx.drawImage(prints[i].color, 0,0,1,1);
      }
      ctx.restore();
    }
    for (let i=0; i<prints.length; i++) expose(i);
    function update(dt, index) {
      for (let i=0; i<levels.length; i++) {
        const target = i === index ? 1 : 0;
        if (levels[i] === target) continue;
        levels[i] += (target-levels[i]) * (1-Math.exp(-dt*(target ? 7 : 4)));
        if (Math.abs(target-levels[i]) < .003) levels[i] = target;
        expose(i);
      }
    }
    return { frame, update };
  }
  window.reel = { create };
})();
