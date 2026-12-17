// The bird stays at its original size in the middle ninth of this sheet.
// Two hinged paper cuts let the long flight feathers trail the wrist.
(() => {
  const wrist = 190;
  const primaries = [
    [-59,-279], [-26,-366], [29,-389], [86,-368], [146,-321],
    [186,-259], [202,-217], [214,-201], [220,-176], [226,-151]
  ];

  function wing(source) {
    const { surface } = window.prints;
    const grain = surface(96, 136);
    grain.drawImage(source, 154, 116, 96, 136, 0, 0, 96, 136);
    // Cut the feathers from the ink just above the bandage, rotating each
    // impression with its quill so the halftone crosses the neighbouring one.
    const fan = surface(360, 452);
    fan.translate(109, 402);
    fan.fillStyle = fan.createPattern(grain.canvas, "repeat");
    const feather = new Path2D(`M-19 0 Q-41 -145 -22 -284
      Q-12 -312 -12 -356 Q-13 -392 0 -400 Q21 -368 18 -295
      Q43 -161 34 -22 L29 0Z`);
    fan.strokeStyle = "rgba(220,220,205,.22)";
    fan.lineWidth = 3;
    for (let i=primaries.length-1; i>=0; i--) {
      const [x,y] = primaries[i];
      const root = i*11;
      const length = Math.hypot(x-root, y-30);
      fan.save();
      fan.translate(root, 30);
      fan.rotate(Math.atan2(x-root,30-y));
      fan.scale(i < 5 ? 1.17 : 1.42, length/400);
      fan.fill(feather);
      fan.stroke(feather);
      fan.restore();
    }
    const arm = surface(282, 252);
    arm.translate(51, 236);
    arm.fillStyle = arm.createPattern(grain.canvas,"repeat");
    const coverts = new Path2D("M-5 0 Q-26 -16 -28 -51 L-41 -179 Q-45 -226 2 -227 Q75 -225 148 -215 L211 -187 Q224 -142 212 -120 L202 -119 Q210 -93 195 -75 L186 -77 Q190 -51 158 -40 L157 -46 Q120 -18 106 -27 Q71 1 60 -7 Q31 10 -5 0Z");
    arm.fill(coverts);
    arm.strokeStyle = "rgba(230,229,214,.26)";
    arm.lineWidth = 4;
    arm.stroke(coverts);
    return [arm.canvas, fan.canvas];
  }

  function create(source) {
    const { width:w, height:h } = source;
    const ctx = window.prints.surface(3*w, 3*h);
    const [arm, fan] = wing(source);
    function draw(progress, phase) {
      ctx.clearRect(0,0,w*3,h*3);
      const t = phase * 2 * Math.PI;
      const u = Math.min(1, progress*7, (1-progress)*7);
      const open = u*u*(3-2*u);
      function flap(far) {
        if (!open) return;
        const bend = Math.cos(t+.18);
        const tip = Math.cos(t-.42);
        const side = far ? -.42 : .31;
        const rise = bend * .81 + .13;
        const reach = tip * .87 + .06;
        const sweep = side + .20 * Math.sin(t) + (1-open)*.62;
        ctx.save();
        ctx.translate(w+(far ? 188 : 212), h+(far ? 135 : 158));
        const scale = (far ? .78 : 1) * open;
        ctx.scale(scale, scale);
        ctx.globalAlpha = open * (far ? .89 : 1);
        // Fade the paper's edge as the tips pass through the viewing plane.
        if (Math.abs(reach) > .025) {
          ctx.save();
          ctx.globalAlpha *= Math.min(1, Math.abs(reach)*6);
          ctx.translate(wrist*sweep, -wrist*rise);
          ctx.transform(1,0, -sweep-.17, reach,0,0);
          ctx.drawImage(fan, -109,-402);
          ctx.restore();
        }
        ctx.transform(1,0, -sweep, rise,0,0);
        ctx.drawImage(arm,-51,-236);
        ctx.restore();
      }
      flap(true);
      ctx.drawImage(source,w,h);
      flap(false);
    }
    return {canvas:ctx.canvas, draw};
  }
  window.wings = {create};
})();
