// Print the scans on individual transparent canvases. The same prints can be
// moved on the desk or composited into a downloadable image.
(() => {
  const edges = {
    "new-york": "0,0 100,0 100,99.3 0,99.3",
    roots: ".6,.3 99.4,1.2 97,98.5 2.7,99.6",
    hands: "3.8,.8 98.3,1 99.7,99.5 .4,97",
    chart: ".5,.4 99.3,2 91,99.4 4,98",
    bird: ".5,.5 99.4,4.5 87.4,97 8,99.5",
    freedom: ".5,.4 99.5,1.6 90,97.7 7.6,99.4",
    "name-tag": ".4,.4 99.4,.8 94.2,95.9 8.9,99.6",
    fragment: "2,25 8,19 10,9 20,6 26,2 32,6 42,7 48,2 62,4 80,5 91,12 95,13 98,22 97,26 87,28 80,31 75,36 77,43 84,47 90,51 97,56 98,64 93,70 84,73 72,80 66,86 55,91 47,99 40,95 30,92 20,87 6,85 2,73 6,69 3,64 5,57 2,51 7,43 2,35 4,31"
  };
  const paper = new Image();
  paper.src = "assets/art/paper.webp";

  function surface(w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = Math.round(h);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    return ctx;
  }

  function texture(ctx, color, opacity = .42) {
    ctx.save();
    ctx.fillStyle = ctx.createPattern(paper, "repeat");
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }

  // Vary the tear on two scales, from the larger rip down to the paper fibres.
  function tear(ctx, points, roughness) {
    let seed = points.length;
    const jitter = () => ((seed = seed * 16807 % 2147483647) / 2147483647 - .5) * roughness;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.forEach(([x, y], i) => {
      const [u, v] = points[(i + 1) % points.length];
      const n = Math.ceil(Math.hypot(u - x, v - y) / 2);
      let drift = 0;
      for (let j = 1; j <= n; j++) {
        drift = drift * .89 + jitter() * .55;
        const noise = drift + jitter();
        ctx.lineTo(x + (u - x) * j / n + noise * (v - y) / (2 * n),
          y + (v - y) * j / n - noise * (u - x) / (2 * n));
      }
    });
    ctx.closePath();
    ctx.clip();
  }


  function print(id, image, filmPrint) {
    const border = filmPrint ? 24 : ["pickup", "dust"].includes(id) ? 17 : 0;
    const w = 960;
    const h = Math.round((w - 2 * border) * image.naturalHeight / image.naturalWidth + 2 * border);
    const ctx = surface(w, h);
    if (edges[id]) {
      const path = edges[id].split(" ").map(pt => {
        const [x, y] = pt.split(",");
        return [x * w / 100, y * h / 100];
      });
      tear(ctx, path, id === "fragment" ? 4 : 1);
    }
    if (border) texture(ctx, "#fff", .74);
    ctx.drawImage(image, border, border, w - 2 * border, h - 2 * border);
    return ctx.canvas;
  }

  window.prints = { ready: paper.decode(), print, paper, surface, tear };
})();
