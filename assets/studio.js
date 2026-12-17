(() => {
  const $ = selector => document.querySelector(selector);
  const board = $("#board");
  const ink = $("#ink");
  const pieces = new Map([...board.querySelectorAll("[data-id]")].map(el => [el.dataset.id, el]));
  const exposures = [...board.querySelectorAll("[data-print]:not([data-print=alternate]) img")];
  const filmIds = [...pieces].filter(([, el]) => el.dataset.kind === "film").map(([id]) => id);
  const upperPrints = ["living-room", "point-reyes", "overlook-ii"];
  const defaultLeft = ["overlook", "ski-trail", "living-room"];
  const storageKey = "sam-jonker.left-prints";

  function readSelection(key, allowed, defaults) {
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(stored)) {
        const selection = stored.filter(id => allowed.includes(id));
        if (selection.length) return selection;
      }
    } catch { /* The site also works with browser storage disabled. */ }
    return defaults;
  }
  let leftPrints = readSelection(storageKey, filmIds, defaultLeft);
  const subjects = new Map(window.subjects.map(subject => [subject.id, subject]));
  const options = [...subjects.keys()];
  const favoriteKey = "sam-jonker.favorite-cutouts";
  let favorites = readSelection(favoriteKey, options, options);

  function randomSubject(current) {
    const choices = favorites.filter(id => id !== current);
    return choices.length ? choices[Math.floor(Math.random()*choices.length)] : favorites[0];
  }

  function setFavorites(ids) {
    const selected = [...new Set(ids.filter(id => subjects.has(id)))];
    if (!selected.length) return;
    favorites = selected;
    try {
      if (favorites.join() === options.join()) localStorage.removeItem(favoriteKey);
      else localStorage.setItem(favoriteKey, JSON.stringify(favorites));
    } catch {
      notify("These cutouts are selected for this visit. Browser storage is unavailable.");
    }
    for (const d of desks.values()) {
      d.subject = favorites[0];
      for (const step of d.undo) {
        if (!favorites.includes(step.subject)) step.subject = d.subject;
      }
    }
    render(false);
  }
  function featured(edition, index) {
    const lower = leftPrints[index % leftPrints.length];
    const upper = upperPrints[edition];
    return [lower, upper === lower ? upperPrints[(edition+1) % upperPrints.length] : upper];
  }
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  // All points in a scene use the width of the page as their common unit.
  // Shared anchors keep the hand, wheels, feet and type touching on resize.
  function composition(edition = 0, perch, index = 0) {
    const h = 100 / ratio;
    const items = [];
    function pin(id, x, y, w, ax = .5, ay = .5, r = 0, slot) {
      const canvas = pieces.get(id).firstChild;
      const a = r * Math.PI / 180;
      const dx = (.5-ax)*w, dy = (.5-ay)*w*canvas.height/canvas.width;
      items.push({ id, slot, x: x + dx*Math.cos(a) - dy*Math.sin(a), y: (y + dy*Math.cos(a) + dx*Math.sin(a))*ratio, w, r });
    }

    // The cutout balances on the fingertip or on the last letters of the name.
    const short = Math.min(1, h / 50);
    const width = portrait ? Math.min(83,h*.55) : 44 * short;
    const left = portrait ? 6.5 : 5.7;
    const baseline = portrait ? Math.max(h*.267, width*.32 + h*.115) : h*.413;
    const ledge = portrait ? h*.824 : h*.825;
    const titleEnd = left + width*.952;
    const subjectWidth = portrait ? Math.min(42,h*.28) : 26.2 * short;
    const palm = portrait ? 40 : titleEnd + subjectWidth * .595;
    const contact = portrait ? h*.567 : baseline;
    const reach = portrait ? Math.min(49,h*.367) : clamp(h*.565,29,36);
    const angle = portrait ? -4 : -2;
    const stripWidth = portrait ? 93 : 56.5;
    const rail = portrait ? 7 : 9;
    const feet = x => ledge + (x-rail) * Math.tan(angle * Math.PI / 180);
    function procession() {
      const span = portrait ? 60 : clamp(h*.81, 46, 53) * short;
      const center = portrait ? 42 : 37;
      pin("walkers", center, feet(center), span, .5, 340/358, angle);
    }

    // Loose prints sit in front of the sky, tucked behind the cutouts.
    // The left selection cycles independently of the three arrangements.
    function displayPrints() {
      const [lower, upper] = featured(edition, index);
      if (portrait) {
        const w = Math.min(47, h*.235);
        const belowTitle = baseline + width*.20 + w*.19;
        pin(upper, 97-w/2, Math.max(h*.412, belowTitle), w, .5, .5, 6, "upper");
        pin(lower, 4+w/2, h*.672, w+2, .5, .5, -6, "left");
      } else {
        pin(upper, 84.3, h*.266, Math.min(25, h*.39), .5, .5, 6, "upper");
        pin(lower, 19.7, h*.699, Math.min(29, h*.425), .5, .5, -5, "left");
      }
    }

    if (edition === 0) pin("fair", portrait ? 32 : 56, ledge+3, portrait ? 95 : 60, .5, .87);
    if (edition === 1) pin("city", portrait ? 52 : 40, ledge, portrait ? 112 : 77, .5, .86);
    if (edition === 2) pin("statue", portrait ? 32 : 27, ledge, portrait ? 77 : 48, .5, .86);
    pin("graph", 103, contact + reach*1.17, portrait ? 43 : 26, 1, 1, -9);
    if (edition === 1) {
      pin("moon", portrait ? 33 : 26, portrait ? contact - 3 : baseline+7, portrait ? 69 : 40);
      displayPrints();
      pin("signature", left, baseline, width, 0, .61);
      pin("cliff", rail, ledge, portrait ? 53 : 34, .36, .56);
      pin("strip", rail, ledge, stripWidth, 0, 0, angle);
      pin("hand", palm, contact, reach*.34, .875, .006, -43);
      procession();
      pin("subject", palm, contact, subjectWidth, .68,.96);
    } else if (edition === 2) {
      pin("moon", 74, contact - 1, portrait ? 55 : 39);
      displayPrints();
      pin("cliff", 82, contact-2, portrait ? 53 : 36, .36, .56);
      pin("signature", left, baseline, width, 0, .61);
      pin("strip", -4, feet(-4), portrait ? 105 : 69, 0, 0, angle);
      procession();
      const hand = portrait ? 51 : titleEnd+9;
      pin("hand", hand, contact+7, reach*.34, .875, .006, -43);
      pin("subject", left+width*.884, baseline, width*.33, .68, .96);
    } else {
      pin("moon", portrait ? 42 : 62, contact - (portrait ? 11 : 2), portrait ? Math.min(72,h*.38) : clamp(h*.53,32,43)*short);
      displayPrints();
      pin("signature", left, baseline, width, 0, .61);
      pin("strip", rail, ledge, stripWidth, 0, 0, angle);
      pin("cliff", rail, ledge, portrait ? 63 : h*.548, .36, .56);
      procession();
      pin("hand", palm, contact, reach*.34, .875, .006, -43);
      pin("subject", palm, contact, subjectWidth, .68,.96);
    }
    const ridgeY = Math.min(contact + reach*.705 + (edition === 2 ? 6 : 0), portrait ? ledge-8 : ledge+2);
    const mastWidth = portrait ? Math.min(52,h*.26) : clamp(h*.52,23,39);
    if (portrait) {
      if (edition === 2) pin("pylon", 26, h*.604, mastWidth, .59, .99);
      else pin("pylon", 89, h*.721, mastWidth, .59, .99);
    } else {
      // Keep the link clear of the mountain silhouettes on square screens.
      const size = edition === 2 ? mastWidth*.82 : mastWidth;
      const base = Math.min(edition === 2 ? ledge+8 : ledge, ridgeY + size*.16);
      pin("pylon", edition === 2 ? 86 : 90, base, size, .59, .99);
    }
    // The tabby sits on the type, across from the tower.
    const catWidth = Math.min(width*.103,(baseline-width*.252-h*.108)*.64);
    pin("tabby",left+width*.323,baseline-width*.252,catWidth,.445,.989);
    if (portrait && edition === 2) pin("ridge", 78, ridgeY, 76, .5, .26);
    else pin("ridge", portrait ? 83 : 85, ridgeY, portrait ? 68 : 44, .5, .26);
    // A passenger can be picked up independently, or move with its support.
    const supports = { subject:edition === 2 ? "signature" : "hand", walkers:"strip", tabby:"signature" };
    for (const item of items) item.on = supports[item.id];
    const initialPerch = portrait && h < 150 && edition === 0 ? "signature" : routes[edition][0];
    items.push(perched(items,perch || initialPerch));
    return items;
  }

  const routes = [
    ["subject","pylon","signature"],
    ["signature","pylon","subject"],
    ["hand","pylon","subject"]
  ];
  // Rotate the measured support point and the foot around their own centres.
  function perched(items,id) {
    const support = items.find(p=>p.id===id);
    const canvas = pieces.get(id).firstChild;
    const spots = {
      subject:subjects.get(desk.subject).rest, hand:[.875,.006],
      pylon:window.pylon.rest,
      signature:portrait ? [.948,.61] : [.636,.125]
    };
    const [u,v] = spots[id];
    const a = support.r*Math.PI/180;
    const dx = (u-.5)*support.w, dy = (v-.5)*support.w*canvas.height/canvas.width;
    const r = support.r + (id==="hand" ? 43 : 0);
    const b = r*Math.PI/180;
    const w = portrait ? (id==="hand" ? 18 : 13) :
      Math.min(1,2/ratio)*(id==="hand" ? 10 : 6.65);
    const fx = .09*w, fy = -.39*w*235/286;
    return { id:"crow", on:id, w, r,
      x:support.x+dx*Math.cos(a)-dy*Math.sin(a)+fx*Math.cos(b)-fy*Math.sin(b),
      y:support.y+ratio*(dx*Math.sin(a)+dy*Math.cos(a)+fx*Math.sin(b)+fy*Math.cos(b))
    };
  }

  function getRoute() {
    const from = desk.items.find(p=>p.id==="crow");
    const route = routes[desk.edition];
    const i = route.indexOf(from.on);
    const to = route.map((_,n)=>perched(desk.items,route[(i+n+1)%route.length]))
      .find(p=>p.on!==from.on && p.x>p.w*.42 && p.x<100-p.w*.42 && p.y>6 && p.y<93);
    return { from, to, ratio, z:desk.items.indexOf(from) };
  }

  function land(to) {
    desk.perch = to.on;
    desk.items = desk.items.filter(p=>p.id!=="crow");
    desk.items.push(to);
    place(to,desk.items.length-1);
  }

  const desks = new Map();
  let desk, portrait, ratio, gesture, suppressClick, motion, flight, reel, tower, cat, lettering;
  let viewingFilm = false;
  let frame = -1, looking = false, drift = false;
  let color = $(".inks [aria-pressed=true]").style.getPropertyValue("--color");
  const layout = () => composition(desk.edition, desk.perch, desk.printIndex);

  function place(p, z, animate = false) {
    const el = pieces.get(p.id);
    const start = animate && !el.hidden && !calm.matches ? getComputedStyle(el) : null;
    const from = start && { left: start.left, top: start.top, width: start.width, transform: start.transform };
    el.hidden = false;
    el.style.setProperty("--x", p.x+"%");
    el.style.setProperty("--y", p.y+"%");
    el.style.setProperty("--w", p.w+"%");
    el.style.setProperty("--r", p.r+"deg");
    el.style.zIndex = z+1;
    if (from) el.animate([from, {}], { duration: 470, easing: "cubic-bezier(.21,.8,.22,1)" });
    else if (animate && !calm.matches) {
      const tilt = z % 2 ? 3 : -3;
      el.animate([
        { transform: `translate(-50%, -56%) rotate(${p.r + tilt}deg) scale(1.07)` },
        {}
      ], { duration: 270, delay: z * 8, easing: "ease-out", fill: "backwards" });
    }
  }

  function render(animate = true) {
    flight.clear();
    const subject = subjects.get(desk.subject);
    const holder = pieces.get("subject");
    if (holder.firstChild !== subject.canvas) {
      holder.firstChild.replaceWith(subject.canvas);
      holder.setAttribute("aria-label", subject.caption);
    }
    const bird = desk.items.find(item => item.id === "crow");
    if (bird.on === "subject") Object.assign(bird, perched(desk.items, "subject"));
    frame = -1;
    looking = drift = false;
    cat.update(3,false);
    window.scene.breeze(8,false);
    reel.update(3,-1);
    pick(null);
    const background = $("#stock");
    const key = String(ratio);
    if (background.dataset.view !== key) {
      background.width = Math.round(Math.min(2300, 2300 * ratio));
      background.height = Math.round(background.width / ratio);
      window.scene.background(background);
      background.dataset.view = key;
    }
    for (const [id, el] of pieces) {
      if (!desk.items.some(p => p.id === id)) el.hidden = true;
    }
    desk.items.forEach((p, z) => place(p, z, animate));
    $("#undo").hidden = !desk.undo.length;
    motion.sync();
    repaint();
  }

  function showPage() {
    gesture?.el?.classList.remove("dragging");
    gesture = null;
    $("dialog[open]")?.close();
    drawMode(false);
    viewingFilm = location.hash === "#film";
    document.body.classList.toggle("viewing-film", viewingFilm);
    board.hidden = viewingFilm;
    $(".bottom-bar").hidden = viewingFilm;
    document.title = viewingFilm ? "Film — Sam Jonker" : "Sam Jonker — Film & Mixed Media";
    $('meta[name="theme-color"]').content = viewingFilm ? "#ffffff" : "#efefea";
    document.querySelectorAll(".topbar nav a").forEach(el => {
      if (el.hash === (viewingFilm ? "#film" : "#all")) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    if (viewingFilm) {
      flight?.clear();
      motion?.sync();
      window.film.show();
      return;
    }
    window.film.hide();
    if (!motion) return;
    resize();
    if (location.hash === "#picks" || location.hash === "#cutouts") {
      const cutouts = location.hash === "#cutouts";
      history.replaceState(null, "", "#all");
      if (cutouts) window.gallery.openCutouts();
      else window.gallery.openPicker();
    }
  }

  function resize() {
    if (viewingFilm || !motion) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    ink.width = board.clientWidth * scale;
    ink.height = board.clientHeight * scale;
    ratio = board.clientWidth / board.clientHeight;
    portrait = ratio < .94;
    if (!desks.has(portrait)) {
      desks.set(portrait, { strokes: [], undo: [], edition: 0, subject: desk?.subject || favorites[0], printIndex: 0, modified: false });
    }
    desk = desks.get(portrait);
    const first = !desk.items;
    if (!desk.modified) desk.items = layout();
    render(first);
  }

  // A choice in the Index applies to the whole desk, including existing
  // undo steps. Undo can still restore a position without reverting the list.
  function replacePrints(layoutState) {
    layoutState.printIndex = 0;
    const [lower, upper] = featured(layoutState.edition, 0);
    layoutState.items = layoutState.items.filter(item =>
      item.slot || (item.id !== lower && item.id !== upper)
    );
    for (const item of layoutState.items) {
      if (item.slot === "left") item.id = lower;
      if (item.slot === "upper") item.id = upper;
    }
  }

  function setLeftPrints(ids) {
    const selection = [...new Set(ids.filter(id => filmIds.includes(id)))];
    if (!selection.length) return;
    leftPrints = selection;
    try {
      if (selection.join() === defaultLeft.join()) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(selection));
    } catch {
      notify("These prints are selected for this visit. Browser storage is unavailable.");
    }
    for (const d of desks.values()) {
      replacePrints(d);
      d.undo.forEach(replacePrints);
    }
    if (!viewingFilm) render();
  }

  function remember() {
    desk.undo.push({ edition: desk.edition, subject: desk.subject, printIndex: desk.printIndex, perch:desk.perch, modified: desk.modified, items: desk.items.map(p => ({ ...p })), strokes: desk.strokes.slice() });
    if (desk.undo.length > 50) desk.undo.shift();
    $("#undo").hidden = false;
  }

  function undo() {
    if (!desk.undo.length || gesture) return;
    Object.assign(desk, desk.undo.pop());
    if (!desk.modified) desk.items = layout();
    render();
  }

  function shuffle() {
    remember();
    desk.edition = (desk.edition + 1) % 3;
    desk.subject = randomSubject(desk.subject);
    desk.printIndex = (desk.printIndex + 1) % leftPrints.length;
    desk.perch = null;
    desk.modified = false;
    desk.items = layout();
    render();
  }

  function lift(p) {
    flight.clear();
    remember();
    desk.modified = true;
    p.on = null;
    const group = new Set([p.id]);
    for (const item of desk.items) {
      if (group.has(item.on)) group.add(item.id);
    }
    desk.items.sort((a,b) => Number(group.has(a.id)) - Number(group.has(b.id)));
    desk.items.forEach((item, i) => {
      pieces.get(item.id).getAnimations().forEach(animation => animation.cancel());
      place(item, i);
    });
  }

  function moveGroup(p, before) {
    const angle = (p.r - before.r) * Math.PI / 180;
    const scale = p.w / before.w;
    const z = desk.items.indexOf(p);
    place(p, z);
    // lift() has brought this group to the top, in its original stacking order.
    for (let i = z+1; i < desk.items.length; i++) {
      const child = desk.items[i];
      const x = child.x - before.x;
      const y = (child.y - before.y) / ratio;
      child.x = p.x + scale * (x * Math.cos(angle) - y * Math.sin(angle));
      child.y = p.y + ratio * scale * (x * Math.sin(angle) + y * Math.cos(angle));
      child.w *= scale;
      child.r += p.r - before.r;
      place(child, i);
    }
  }
  function placeOnTop(id) {
    const el = pieces.get(id);
    drawMode(false);
    remember();
    desk.modified = true;
    const vertical = el.firstChild.height > el.firstChild.width;
    const slot = desk.items.find(item => item.id === id)?.slot;
    desk.items = desk.items.filter(item => item.id !== id);
    desk.items.push({ id, slot, x: 50, y: 50, w: portrait ? (vertical ? 58 : 77) : (vertical ? 23 : 39), r: 4 });
    render();
    pick(el);
    el.focus({ preventScroll: true });
  }

  function pick(el) {
    board.querySelector(".picked")?.classList.remove("picked");
    el?.classList.add("picked");
  }
  function move(p, x, y) {
    p.x = clamp(x, 1, 99);
    p.y = clamp(y, 1, 99);
  }

  function startMove(event, el) {
    const p = desk.items.find(item => item.id === el.dataset.id);
    const { clientX:x, clientY:y, pointerId } = event;
    el.setPointerCapture(pointerId);
    gesture = {
      pointerId, el, p, x, y, original: { ...p },
      scale: event.target.classList.contains("handle"),
      cx: p.x * board.clientWidth / 100, cy: p.y * board.clientHeight / 100
    };
  }
  function drag(event, g) {
    const { clientX:x, clientY:y } = event;
    const { p, original, cx, cy } = g;
    if (!g.moving) {
      if (Math.hypot(x - g.x, y - g.y) < 5) return;
      g.moving = true;
      g.el.getAnimations().forEach(a => a.cancel());
      g.el.classList.add("dragging");
      lift(p);
    }
    const before = { ...p };
    if (g.scale) {
      const turn = Math.atan2(y - cy, x - cx) - Math.atan2(g.y - cy, g.x - cx);
      p.r = original.r + turn * 180 / Math.PI;
      p.w = clamp(original.w * Math.hypot(x - cx, y - cy) / Math.hypot(g.x - cx, g.y - cy), 7, 100);
    } else {
      move(p, original.x + (x - g.x) / board.clientWidth * 100, original.y + (y - g.y) / board.clientHeight * 100);
    }
    moveGroup(p, before);
  }

  // Store the pen paths in desk coordinates, so they stay sharp at export size.
  function strokeLine(ctx, stroke, i) {
    const {width, height} = ctx.canvas;
    const before = stroke.points[Math.max(0, i - 1)];
    const now = stroke.points[i];
    ctx.strokeStyle = stroke.color;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.min(width, height) * .008;
    ctx.beginPath();
    ctx.moveTo(before[0] * width, before[1] * height);
    ctx.lineTo(now[0] * width, now[1] * height);
    ctx.stroke();
  }
  function repaint() {
    const ctx = ink.getContext("2d");
    ctx.clearRect(0, 0, ink.width, ink.height);
    for (const s of desk.strokes) s.points.forEach((_, i) => strokeLine(ctx, s, i));
  }
  function mark(event) {
    const stroke = gesture.stroke;
    stroke.points.push([event.clientX / board.clientWidth, event.clientY / board.clientHeight]);
    strokeLine(ink.getContext("2d"), stroke, stroke.points.length - 1);
  }
  function drawMode(enabled) {
    document.body.classList.toggle("drawing", enabled);
    $("#draw").setAttribute("aria-pressed", String(enabled));
    $(".inks").hidden = !enabled;
  }

  // Undo the strip's translation and rotation before choosing an exposure.
  function exposure(event) {
    const el = pieces.get("strip");
    const bounds = el.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width/2;
    const y = event.clientY - bounds.top - bounds.height/2;
    const a = desk.items.find(p=>p.id==="strip").r*Math.PI/180;
    return reel.frame(.5+(x*Math.cos(a)+y*Math.sin(a))/el.offsetWidth,
      .5+(y*Math.cos(a)-x*Math.sin(a))/el.offsetHeight);
  }

  board.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || gesture) return;
    suppressClick = false;
    pick(null);
    if (event.target === ink) {
      remember();
      const stroke = { color, points: [] };
      desk.strokes.push(stroke);
      ink.setPointerCapture(event.pointerId);
      gesture = { pointerId: event.pointerId, stroke };
      mark(event);
    } else {
      const el = event.target.closest("[data-id]");
      if (el) startMove(event, el);
    }
  });
  board.addEventListener("pointermove", event => {
    if (event.pointerId !== gesture?.pointerId) return;
    if (gesture.stroke) mark(event);
    else drag(event, gesture);
  });
  function release(event) {
    if (event.pointerId !== gesture?.pointerId) return;
    suppressClick = gesture.moving || gesture.scale;
    gesture.el?.classList.remove("dragging");
    if (gesture.moving) pick(gesture.el);
    gesture = null;
  }
  board.addEventListener("lostpointercapture", release);
  board.addEventListener("pointerup", release);
  board.addEventListener("pointercancel", release);
  board.addEventListener("dragstart", e => e.preventDefault());
  board.addEventListener("click", event => {
    const el = event.target.closest("[data-id]");
    if (!el) return;
    // A drag may still produce a click, including on the tower link.
    if (suppressClick && event.detail) return event.preventDefault();
    if (el.matches("a")) return;
    if (el.dataset.id === "crow" && flight.depart()) return;
    if (el.id === "signature") $("#postcard").showModal();
    else pick(el);
  });

  document.addEventListener("keydown", event => {
    if (viewingFilm || $("dialog[open]") || gesture) return;
    if ((event.metaKey || event.ctrlKey) && event.key === "z") {
      event.preventDefault();
      undo();
      return;
    }
    if (event.key === "Escape") drawMode(false);
    const p = desk.items.find(item => item.id === event.target.dataset.id);
    if (!p || event.metaKey || event.ctrlKey || event.altKey) return;
    const step = event.shiftKey ? 5 : 1;
    const transforms = {
      ArrowLeft: () => move(p, p.x - step, p.y), ArrowRight: () => move(p, p.x + step, p.y),
      ArrowUp: () => move(p, p.x, p.y - step), ArrowDown: () => move(p, p.x, p.y + step),
      "[": () => p.r -= step, "]": () => p.r += step,
      "+": () => p.w = clamp(p.w + step, 7, 100), "-": () => p.w = clamp(p.w - step, 7, 100)
    };
    if (!Object.hasOwn(transforms, event.key)) return;
    event.preventDefault();
    if (!event.repeat) lift(p);
    const before = { ...p };
    transforms[event.key]();
    moveGroup(p, before);
  });

  let noticeTimer;
  function notify(text) {
    clearTimeout(noticeTimer);
    $("#status").textContent = text;
    noticeTimer = setTimeout(() => $("#status").textContent = "", 2600);
  }

  function save() {
    lettering.finish();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(Math.min(2400, 2400 * ratio));
    canvas.height = Math.round(canvas.width / ratio);
    const ctx = canvas.getContext("2d");
    ctx.drawImage($("#stock"), 0, 0, canvas.width, canvas.height);
    const scale = canvas.width / board.clientWidth;
    const layers = flight.pose ? [...desk.items.filter(p=>p.id!=="crow"),flight.pose] : desk.items;
    for (const p of layers) {
      const img = pieces.get(p.id).firstChild;
      const width = p.w * canvas.width / 100;
      const height = width * img.height / img.width;
      ctx.save();
      const [dx,dy] = motion.offset(p.id);
      ctx.translate(p.x * canvas.width / 100 + dx*scale, p.y * canvas.height / 100 + dy*scale);
      ctx.rotate(p.r * Math.PI / 180);
      if (pieces.get(p.id).dataset.kind) {
        ctx.shadowColor = "#15151450";
        ctx.shadowBlur = 5 * scale;
        ctx.shadowOffsetY = 3 * scale;
      }
      if (p === flight.pose) flight.draw(ctx,width,height);
      else ctx.drawImage(img, -width / 2, -height / 2, width, height);
      ctx.restore();
    }
    ctx.drawImage(ink, 0, 0, canvas.width, canvas.height);
    try {
      canvas.toBlob(blob => {
        if (!blob) return notify("Couldn’t save this collage. Please try again.");
        const link = document.createElement("a");
        link.download = "sam-jonker-collage.jpg";
        link.href = URL.createObjectURL(blob);
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      }, "image/jpeg", .94);
    } catch {
      notify(location.protocol === "file:" ? "Open the web preview to save a JPEG." : "Couldn’t save this collage. Please try again.");
    }
  }

  $("#index").onclick = () => window.gallery.openIndex();
  $("#contact").onclick = event => {
    event.preventDefault();
    $("#postcard").showModal();
  };
  $("#postcard").onclick = event => {
    if (event.target === $("#postcard") && !event.target.matches(":hover")) event.target.close();
  };
  $("#copy").onclick = async () => {
    const link = $(".email a");
    try {
      await navigator.clipboard.writeText(link.textContent);
      $("#copy").textContent = "Copied!";
      setTimeout(() => $("#copy").textContent = "Copy", 1600);
    } catch {
      window.getSelection().selectAllChildren(link);
    }
  };
  $("#draw").onclick = () => drawMode($(".inks").hidden);
  $("#done").onclick = () => drawMode(false);
  $(".inks").querySelectorAll("[style]").forEach(button => {
    button.onclick = () => {
      $(".inks [aria-pressed=true]").setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      color = button.style.getPropertyValue("--color");
    };
  });
  $("#shuffle").onclick = shuffle;
  $("#reset").onclick = () => {
    remember();
    drawMode(false);
    desk.edition = 0;
    desk.subject = favorites[0];
    desk.perch = null;
    desk.modified = false;
    desk.printIndex = 0;
    desk.items = layout();
    desk.strokes = [];
    render();
  };
  $("#undo").onclick = undo;
  $("#save").onclick = save;

  async function prepare(id, element) {
    if (id === "signature") {
      await window.lettering.ready;
      lettering = window.lettering.create(calm.matches);
      mount(element, lettering.canvas);
      return;
    }
    const image = element.querySelector("img");
    await image.decode();
    const print = window.prints.print(id, image, element.hasAttribute("data-print"));
    const layers = window.scene.layers(id, image);
    if (id==="tower") {
      tower = window.pylon.create(image);
      layers.push(["pylon",tower.canvas]);
    }
    if (id==="cat") {
      cat = window.cat.create(image);
      layers.push(["tabby",cat.canvas]);
    }
    for (const [layer, canvas] of layers) {
      const cutout = document.createElement(element.href ? "a" : "button");
      cutout.className = "piece cut";
      if (element.href) cutout.href = element.href;
      cutout.dataset.id = layer;
      const label = {
        moon:"Sky", ridge:"Mountain silhouettes", city:"Skyline", statue:"Hilltop silhouette",
        crow:"Send the bird to another perch", strip:"Film Printing filmstrip", tabby:"Tabby cat",
        cliff:"Pacific coast cliff", walkers:"People walking with an umbrella"
      }[layer];
      cutout.setAttribute("aria-label", label || element.dataset.caption);
      mount(cutout, layer === "walkers" ? window.motion.procession(canvas) : canvas);
      board.insertBefore(cutout, ink);
      pieces.set(layer, cutout);
    }
    if (element.dataset.caption) {
      element.setAttribute("aria-label", element.dataset.caption);
      element.setAttribute("aria-description", image.alt);
    }
    mount(element, print);
  }

  function mount(element, print) {
    element.draggable = false;
    const handle = document.createElement("span");
    handle.className = "handle";
    handle.title = "Drag to rotate and resize";
    handle.textContent = "⤢";
    handle.setAttribute("aria-hidden", "true");
    element.replaceChildren(print, handle);
    if (element.href) {
      element.setAttribute("aria-label", "Transmission tower — electric grid work in Experience");
      const label = document.createElement("span");
      label.className = "grid-label";
      label.textContent = "grid work ↗";
      element.append(label);
    }
  }

  async function init() {
    // Film uses the original photographs and can open while Home's cutouts
    // and type are still being prepared.
    window.addEventListener("hashchange", showPage);
    if (location.hash === "#film") showPage();
    await window.prints.ready;
    await Promise.all(Array.from(pieces, ([id, el]) => prepare(id, el)));
    const holder = document.createElement("button");
    holder.className = "piece cut";
    holder.dataset.id = "subject";
    const first = subjects.get(favorites[0]);
    holder.setAttribute("aria-label", first.caption);
    mount(holder, first.canvas);
    board.insertBefore(holder, ink);
    pieces.set("subject",holder);

    const strip = pieces.get("strip");
    reel = window.reel.create(strip.firstChild, exposures);
    strip.addEventListener("pointermove",event=>{
      if (!gesture && event.pointerType!=="touch") frame = exposure(event);
    });
    strip.addEventListener("pointerleave",()=>frame=-1);
    pieces.get("moon").addEventListener("pointerenter",()=>drift=true);
    pieces.get("moon").addEventListener("pointerleave",()=>drift=false);
    pieces.get("tabby").addEventListener("pointerenter",()=>looking=true);
    pieces.get("tabby").addEventListener("pointerleave",()=>looking=false);
    flight = window.flight.create({
      bird:pieces.get("crow"), tower, place, land, getRoute,
      enabled:()=>motion?.playing && !viewingFilm && !gesture &&
        $(".inks").hidden && !$("dialog[open]") && !document.hidden
    });
    motion = window.motion.start({
      advance(dt) {
        lettering.update(dt);
        flight.update(dt);
        cat.update(dt,looking || !!flight.pose);
        window.scene.breeze(dt,drift || !!flight.pose);
        reel.update(dt,frame);
      },
      clear() {
        lettering.finish();
        flight.clear();
        window.scene.breeze(8,false);
        cat.update(3,false);
        reel.update(3,-1);
      },
      board, pieces, calm, state: () => ({
        active: !viewingFilm,
        editing: !!gesture || !$(".inks").hidden,
        attached: desk?.items.some(p => p.id === "walkers" && p.on === "strip")
      })
    });
    $("#motion").addEventListener("click", lettering.finish);
    document.body.classList.add("studio");
    document.documentElement.classList.remove("preparing", "loading-film");
    for (const el of pieces.values()) el.hidden = true;
    window.studio = {
      placeOnTop, getLeftPrints: () => [...leftPrints], setLeftPrints,
      getCutouts: () => window.subjects, getFavorites: () => [...favorites], setFavorites
    };
    if (!viewingFilm) showPage();
    window.addEventListener("resize", resize);
  }
  init().catch(error => {
    document.documentElement.classList.remove("preparing", "loading-film");
    document.body.classList.remove("studio");
    console.error(error);
    notify("Showing individual prints. Reload to try the collage again.");
  });
})();
