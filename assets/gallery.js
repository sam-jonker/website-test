(() => {
  // Capture the originals before the board replaces each image with a canvas.
  const pieces = Array.from(document.querySelectorAll(".piece[data-id]"), piece => {
    const image = piece.querySelector("img");
    return {
      id: piece.dataset.id,
      section: piece.hasAttribute("data-print") ? "prints" : piece.dataset.kind,
      caption: piece.dataset.caption,
      src: image.src,
      alt: image.alt,
      gridLink: piece.dataset.id === "tower" && piece.getAttribute("href")
    };
  });
  const sections = { prints: "Film Printing", film: "Film", "mixed-media": "Mixed media", scans: "Receipt scans" };

  const gallery = document.createElement("dialog");
  gallery.className = "gallery";
  gallery.setAttribute("aria-label", "Scrapbook index");
  gallery.innerHTML = `
    <div class="gallery-bar">
      <h2>Index<span>.</span></h2>
      <p class="index-hint"><span class="gallery-count">${pieces.length} pieces · </span>Pick a piece for the collage</p>
      <p class="picker-hint" hidden></p>
      <button class="gallery-close" type="button" aria-label="Close" autofocus>
        <span>Close</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4 21 20M20 3 4 21"/></svg>
      </button>
    </div>
    <div class="gallery-sheet"></div>
    <div class="picker-actions" hidden>
      <button type="button" class="picker-cancel">Cancel</button>
      <button type="button" class="picker-all" hidden>All</button>
      <button type="button" class="picker-clear">Clear</button>
      <p><span class="picker-count" role="status"></span> <span>Saved in this browser</span></p>
      <button type="button" class="picker-apply">Apply</button>
    </div>`;
  gallery.querySelector(".gallery-close").addEventListener("click", () => gallery.close());
  const sheet = gallery.querySelector(".gallery-sheet");
  const controls = gallery.querySelector(".picker-actions");
  const apply = controls.querySelector(".picker-apply");
  const all = controls.querySelector(".picker-all");
  const clear = controls.querySelector(".picker-clear");
  function pickerButton(label, open) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gallery-choose";
    button.textContent = label;
    button.addEventListener("click", open);
    return button;
  }
  const choose = pickerButton("Choose left prints", openPicker);
  const chooseCutouts = pickerButton("Choose cutouts", openCutouts);

  // Only Apply commits a selection. Prints have an order, cutouts are a pool.
  const filmThumbs = new Map();
  const cutoutThumbs = new Map();
  let draft, returnTo, pickingCutouts;
  function updatePrints() {
    for (const [piece, thumb] of filmThumbs) {
      const print = thumb.querySelector(".gallery-print");
      const order = draft ? draft.indexOf(piece.id) + 1 : 0;
      if (order) print.dataset.order = order;
      else delete print.dataset.order;
      if (draft) thumb.setAttribute("aria-pressed", String(order > 0));
      else thumb.removeAttribute("aria-pressed");
      thumb.setAttribute("aria-label", draft ? piece.caption : `Place ${piece.caption} on the collage`);
      thumb.setAttribute("aria-description", order ? `Position ${order}. ${piece.alt}` : piece.alt);
    }
  }
  function updateSelection() {
    if (pickingCutouts) {
      for (const [id, thumb] of cutoutThumbs) {
        thumb.setAttribute("aria-pressed", String(draft.includes(id)));
      }
      all.disabled = draft.length === cutoutThumbs.size;
    } else updatePrints();
    if (!draft) return;
    controls.querySelector(".picker-count").textContent = `${draft.length} selected`;
    apply.disabled = clear.disabled = !draft.length;
  }
  function toggle(id) {
    const index = draft.indexOf(id);
    if (index < 0) draft.push(id);
    else draft.splice(index, 1);
    updateSelection();
  }

  function focusFirst() {
    sheet.scrollTop = 0;
    sheet.querySelector("section:not([hidden]) > button")?.focus({ preventScroll: true });
  }
  all.addEventListener("click", () => {
    draft = [...cutoutThumbs.keys()];
    updateSelection();
    focusFirst();
  });
  clear.addEventListener("click", () => {
    draft = [];
    updateSelection();
    focusFirst();
  });
  controls.querySelector(".picker-cancel").addEventListener("click", () => {
    if (returnTo) openIndex();
    else gallery.close();
  });
  apply.addEventListener("click", () => {
    gallery.close();
    if (pickingCutouts) window.studio.setFavorites(draft);
    else window.studio.setLeftPrints(draft);
  });

  function tile(tag, number, caption) {
    const thumb = document.createElement(tag);
    if (tag === "button") thumb.type = "button";
    thumb.innerHTML = '<span class="gallery-print"></span><span class="gallery-number"></span><span class="gallery-title"></span>';
    thumb.querySelector(".gallery-number").textContent = String(number).padStart(2, "0");
    thumb.querySelector(".gallery-title").textContent = caption;
    return thumb;
  }

  // Copy the transparent art once, without removing any canvases from Home.
  function buildCutouts() {
    const section = document.createElement("section");
    section.dataset.kind = "cutouts";
    section.setAttribute("aria-label", "Favorite cutouts");
    for (const { id, caption, canvas, crop } of window.studio.getCutouts()) {
      const thumb = tile("button", cutoutThumbs.size + 1, caption);
      const copy = document.createElement("canvas");
      copy.width = Math.round(crop[2]);
      copy.height = Math.round(crop[3]);
      copy.setAttribute("aria-hidden", "true");
      copy.getContext("2d").drawImage(canvas, ...crop, 0, 0, copy.width, copy.height);
      thumb.querySelector(".gallery-print").append(copy);
      thumb.addEventListener("click", () => toggle(id));
      cutoutThumbs.set(id, thumb);
      section.append(thumb);
    }
    sheet.append(section);
  }

  function thumbnail(piece, number) {
    const thumb = tile(piece.gridLink ? "a" : "button", number, piece.caption);
    thumb.setAttribute("aria-description", piece.alt);
    const image = document.createElement("img");
    image.alt = "";
    image.draggable = false;
    image.dataset.id = piece.id;
    image.src = piece.src;
    thumb.querySelector(".gallery-print").append(image);
    if (piece.gridLink) {
      thumb.href = piece.gridLink;
      const linkText = document.createElement("span");
      linkText.className = "gallery-link";
      linkText.textContent = "Grid work ↗";
      thumb.querySelector(".gallery-title").append(linkText);
    } else {
      thumb.setAttribute("aria-label", `Place ${piece.caption} on the collage`);
      if (piece.section === "prints" || piece.section === "film") filmThumbs.set(piece, thumb);
      thumb.addEventListener("click", () => {
        if (draft) return toggle(piece.id);
        // Restore focus to the board before selecting its newly placed piece.
        gallery.close();
        window.studio.placeOnTop(piece.id);
      });
    }
    return thumb;
  }

  function buildSheet() {
    for (const [kind, name] of Object.entries(sections)) {
      const section = document.createElement("section");
      section.dataset.kind = kind;
      const heading = document.createElement("h3");
      heading.textContent = name;
      if (kind === "prints") {
        const row = document.createElement("div");
        row.className = "gallery-heading";
        row.append(heading, chooseCutouts, choose);
        section.append(row);
      } else section.append(heading);
      pieces.forEach((piece, i) => {
        if (piece.section === kind) section.append(thumbnail(piece, i + 1));
      });
      sheet.append(section);
    }
    document.body.append(gallery);
  }

  function show({ title, trigger, hint, choices, visible }) {
    if (!gallery.isConnected) buildSheet();
    const picking = !!trigger;
    if (picking) returnTo = gallery.open ? trigger : null;
    pickingCutouts = trigger === chooseCutouts;
    if (pickingCutouts && !cutoutThumbs.size) buildCutouts();
    gallery.classList.toggle("picking", picking);
    gallery.classList.toggle("picking-cutouts", pickingCutouts);
    gallery.setAttribute("aria-label", trigger?.textContent || "Scrapbook index");
    gallery.querySelector("h2").firstChild.textContent = title;
    gallery.querySelector(".index-hint").hidden = choose.hidden = chooseCutouts.hidden = picking;
    const instructions = gallery.querySelector(".picker-hint");
    instructions.hidden = controls.hidden = !picking;
    instructions.textContent = hint || "";
    all.hidden = !pickingCutouts;
    for (const section of sheet.children) {
      section.hidden = !visible.includes(section.dataset.kind);
    }
    draft = picking ? [...choices] : null;
    updateSelection();
    if (!gallery.open) gallery.showModal();
    else if (picking) focusFirst();
    else returnTo?.focus({ preventScroll: true });
    sheet.scrollTop = 0;
  }

  function openCutouts() {
    show({
      title: "Cutouts", trigger: chooseCutouts, visible: ["cutouts"],
      hint: "Pick your favorites. Shuffle chooses one at random on Home.",
      choices: window.studio.getFavorites()
    });
  }
  function openPicker() {
    show({
      title: "Left prints", trigger: choose, visible: ["prints", "film"],
      hint: "Choose in order. Shuffle cycles through these prints on Home.",
      choices: window.studio.getLeftPrints()
    });
  }
  function openIndex() {
    show({ title: "Index", visible: Object.keys(sections) });
  }

  window.gallery = { openIndex, openPicker, openCutouts };
})();
