// Frame 54. Keep the scan's soft, uneven ink and the gaps in the truss.
(() => {
  const { surface } = window.prints;
  const w = 968, h = 858;
  function create(image) {
    const cut = surface(w,h);
    cut.save();
    cut.clip(new Path2D("M178 58L278 52 298 21 340 34 586 111 632 166 781 422 674 438 644 417 689 855 499 855 493 501 326 519 319 439 487 440 487 294 173 98Z"));
    cut.drawImage(image,0,-590);
    cut.restore();
    try {
      const pixels = cut.getImageData(0,0,w,h);
      const ink = pixels.data;
      for(let i=0;i<ink.length;i+=4) {
        const y = Math.floor(i/(4*w));
        const v = ink[i];
        // Below the skyline the ironwork is printed over a darker field.
        const field = Math.max(0,Math.min(1,(y-572)/37));
        const alpha = Math.max(0,Math.min(1,(170-93*field-v)/(128-74*field)));
        ink[i+3] *= alpha * Math.min(1,(h-y)/85);
        ink[i] = 12+v*.27;
        ink[i+1] = 13+v*.27;
        ink[i+2] = 15+v*.27;
      }
      cut.putImageData(pixels,0,0);
    } catch { cut.canvas.dataset.overprint="true"; }
    const ctx = surface(w,h);
    const fade=ctx.createLinearGradient(0,0,w,0);
    fade.addColorStop(0,"#16171a00");
    fade.addColorStop(.25,"#16171aaf");
    fade.addColorStop(.85,"#16171aaf");
    fade.addColorStop(1,"#16171a00");
    ctx.strokeStyle=fade;
    ctx.lineWidth=2;
    function print(sway) {
      ctx.clearRect(0,0,w,h);
      for (const [x,y] of [[208,89],[344,471],[754,404]]) {
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.quadraticCurveTo(x*.48,y+88+sway,0,y+48);
        ctx.moveTo(x,y);
        ctx.quadraticCurveTo((x+w)/2,y+102-sway,w,y+14);
        ctx.stroke();
      }
      ctx.drawImage(cut.canvas,0,0);
    }
    print(0);
    return {canvas:ctx.canvas,print};
  }
  window.pylon = { create, rest:[.274,.075] };
})();
