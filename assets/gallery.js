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
      <p class="picker-hint" hidden>Choose in order. Shuffle cycles through these prints on Home.</p>
      <button class="gallery-close" type="button" aria-label="Close" autofocus>
        <span>Close</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4 21 20M20 3 4 21"/></svg>
      </button>
    </div>
    <div class="gallery-sheet"></div>
    <div class="picker-actions" hidden>
      <button type="button" class="picker-cancel">Cancel</button>
      <button type="button" class="picker-clear">Clear</button>
      <p><span class="picker-count" role="status"></span> <span>Saved in this browser</span></p>
      <button type="button" class="picker-apply">Apply</button>
    </div>`;
  gallery.querySelector(".gallery-close").addEventListener("click", () => gallery.close());
  const sheet = gallery.querySelector(".gallery-sheet");
  const controls = gallery.querySelector(".picker-actions");
  const apply = controls.querySelector(".picker-apply");
  const clear = controls.querySelector(".picker-clear");
  const choose = document.createElement("button");
  choose.type = "button";
  choose.className = "gallery-choose";
  choose.textContent = "Choose left prints";
  choose.addEventListener("click", openPicker);

  // Only Apply commits this session's changes. The numbers always reflect
  // selection order, even when a print in the middle is removed.
  const filmThumbs = new Map();
  let draft, fromIndex;
  function updateSelection() {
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
    if (draft) {
      controls.querySelector(".picker-count").textContent = `${draft.length} selected`;
      apply.disabled = clear.disabled = !draft.length;
    }
  }

  clear.addEventListener("click", () => {
    draft = [];
    updateSelection();
    sheet.scrollTop = 0;
    sheet.querySelector("section > button").focus({ preventScroll: true });
  });
  controls.querySelector(".picker-cancel").addEventListener("click", () => {
    if (fromIndex) openIndex();
    else gallery.close();
  });
  apply.addEventListener("click", () => {
    gallery.close();
    window.studio.setLeftPrints(draft);
  });

  function thumbnail(piece, number) {
    const thumb = document.createElement(piece.gridLink ? "a" : "button");
    thumb.setAttribute("aria-description", piece.alt);
    thumb.innerHTML = '<span class="gallery-print"><img alt="" draggable="false"></span><span class="gallery-number"></span><span class="gallery-title"></span>';
    const image = thumb.querySelector("img");
    image.dataset.id = piece.id;
    image.src = piece.src;
    thumb.querySelector(".gallery-number").textContent = String(number).padStart(2, "0");
    const title = thumb.querySelector(".gallery-title");
    title.textContent = piece.caption;
    if (piece.gridLink) {
      thumb.href = piece.gridLink;
      const linkText = document.createElement("span");
      linkText.className = "gallery-link";
      linkText.textContent = "Grid work ↗";
      title.append(linkText);
    } else {
      thumb.type = "button";
      thumb.setAttribute("aria-label", `Place ${piece.caption} on the collage`);
      if (piece.section === "prints" || piece.section === "film") filmThumbs.set(piece, thumb);
      thumb.addEventListener("click", () => {
        if (draft) {
          const index = draft.indexOf(piece.id);
          if (index < 0) draft.push(piece.id);
          else draft.splice(index, 1);
          updateSelection();
          return;
        }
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
        row.append(heading, choose);
        section.append(row);
      } else section.append(heading);
      pieces.forEach((piece, i) => {
        if (piece.section === kind) section.append(thumbnail(piece, i + 1));
      });
      sheet.append(section);
    }
    document.body.append(gallery);
  }

  function show(picking) {
    if (!gallery.isConnected) buildSheet();
    gallery.classList.toggle("picking", picking);
    gallery.setAttribute("aria-label", picking ? "Choose left prints" : "Scrapbook index");
    gallery.querySelector("h2").firstChild.textContent = picking ? "Left prints" : "Index";
    gallery.querySelector(".index-hint").hidden = choose.hidden = picking;
    gallery.querySelector(".picker-hint").hidden = controls.hidden = !picking;
    for (const section of sheet.children) {
      section.hidden = picking && !["prints", "film"].includes(section.dataset.kind);
    }
    draft = picking ? [...window.studio.getLeftPrints()] : null;
    updateSelection();
    if (!gallery.open) gallery.showModal();
    else if (picking) sheet.querySelector("section > button").focus({ preventScroll: true });
    else choose.focus({ preventScroll: true });
    sheet.scrollTop = 0;
  }

  function openPicker() {
    fromIndex = gallery.open;
    show(true);
  }
  function openIndex() {
    show(false);
  }

  window.gallery = { openIndex, openPicker };
})();
