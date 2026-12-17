// Fixed cut lines keep the cat, bird and rear wheel on their perches as the type changes.
(() => {
  const { surface, paper, tear } = window.prints;
  const width = 1532, height = 796;
  const faces = ["caprasimo", "anton", "ultra", "dm-serif-display-italic", "alfa-slab-one", "rye"];
  const ready = Promise.allSettled([
    document.fonts.load('128px "Archivo Black"'),
    ...faces.map(async name => {
      const face = new FontFace(name, 'url(assets/fonts/' + name + '.woff2)');
      document.fonts.add(await face.load());
    })
  ]);
  const black = "#101113", news = "#e2e0d8", white = "#fcfaf1", blue = "#91caff";
  // Letter, font, paper, left, top, width, height, angle and margin.
  // The two rows sit close together, like type cut from different headlines.
  const letters = [
    ["S", "caprasimo", null,  14,  17, 337, 388, -4, 0],
    ["a", "Archivo Black", black, 342, 99, 313, 318, 2.5, 23],
    ["m", "ultra", white, 659, 94, 423, 313, -2, 14],
    ["J", "rye", news,  14, 405, 237, 378, 2, 12],
    ["o", "anton", null, 257, 462, 233, 312, -5, 1],
    ["n", "alfa-slab-one", blue, 490, 474, 267, 306, 2, 16],
    ["k", "dm-serif-display-italic", white, 750, 408, 277, 368, -3, 12],
    ["e", "Georgia", black, 1022, 467, 254, 311, 3, 18],
    ["r", "Arial", null, 1283, 486, 242, 292, 0, 0]
  ];
  const display = ['Archivo Black','ultra','caprasimo','anton','dm-serif-display-italic','alfa-slab-one'];
  const alternates = letters.map(([, face], i) => {
    const options = display.filter(name => name !== face);
    return [options[i % options.length], options[(i + 2) % options.length]];
  });
  const font = name => (name === "Georgia" || name === "Arial" ? "bold " : "") + '360px "' + name + '", "Archivo Black", sans-serif';

  // A single sheet of ink flecks sits still under all of the type changes.
  function distress() {
    const ctx = surface(width,height);
    let seed = 218;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 36000; i++) {
      ctx.fillStyle = random() < .5 ? "#f9f8f3" : "#100f10";
      ctx.globalAlpha = .1 + random()**4*.7;
      ctx.fillRect(random()*width,random()*height,1+random()**5*5,.8+random()*3);
    }
    ctx.fillStyle = "#fbfbf7";
    for (const y of [173, 288, 290, 618, 621, 717]) {
      for (let x = 0; x < width; x += 3) {
        ctx.globalAlpha = random() * .7;
        ctx.fillRect(x, y + Math.sin(x/109)*2, random()*8, random()*4);
      }
    }
    return ctx.canvas;
  }

  function letter(ctx, [char, face, stock, x, y, w, h, turn, pad], alternate) {
    ctx.save();
    ctx.translate(x+w/2,y+h/2);
    ctx.rotate(turn*Math.PI/180);
    ctx.translate(-w/2,-h/2);
    if (stock) {
      tear(ctx, [[1,4],[w-5,1],[w-1,h-7],[6,h-1]], 3);
      ctx.fillStyle = stock;
      ctx.fillRect(-8,-8,w+16,h+16);
      ctx.globalAlpha = stock === black ? .055 : .18;
      ctx.drawImage(paper,0,0,w,h);
      ctx.globalAlpha = 1;
    }
    ctx.font = font(alternate || face);
    const m = ctx.measureText(char);
    ctx.translate(pad, pad);
    ctx.scale((w-pad*2)/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),
              (h-pad*2)/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
    ctx.fillStyle = stock === black ? white : black;
    ctx.fillText(char, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    ctx.restore();
  }

  function create(reduced) {
    const ctx = surface(width,height);
    ctx.canvas.style.clipPath = "polygon(0 0,71% 0,71% 51%,100% 51%,100% 100%,0 100%)";
    let grain = distress();
    function draw(time) {
      ctx.clearRect(0,0,width,height);
      letters.forEach((item,i) => {
        // Each piece changes type only twice, then holds its final face.
        const elapsed = time - .085*i;
        const alternate = elapsed < .2 ? alternates[i][0] :
          elapsed < .46 ? alternates[i][1] : null;
        letter(ctx, item, alternate);
      });
      ctx.globalCompositeOperation = "source-atop";
      ctx.drawImage(grain,0,0);
      ctx.globalCompositeOperation = "source-over";
    }
    let time = 0;
    const changes = letters.flatMap((_,i) => [.2+i*.085,.46+i*.085]).sort((a,b)=>a-b);
    function finish() {
      if (!grain) return;
      draw(Infinity);
      grain = null;
    }
    function update(dt) {
      if (!grain) return;
      time += dt;
      if (time < changes[0]) return;
      while (changes.length && time >= changes[0]) changes.shift();
      if (changes.length) draw(time);
      else finish();
    }
    if (reduced) finish();
    else draw(0);
    return { canvas:ctx.canvas, update, finish };
  }
  window.lettering = { ready, create };
})();
