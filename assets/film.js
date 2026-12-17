(() => {
  const view = document.getElementById("film-view");
  // Keep the uncropped originals before the studio mounts the paper cutouts.
  const photos = Array.from(document.querySelectorAll('.piece[data-kind="film"]'), piece => {
    const image = piece.querySelector("img").cloneNode();
    image.draggable = false;
    return { id: piece.dataset.id, title: piece.dataset.caption, image };
  });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const number = n => String(n).padStart(2, "0");
  const arrow = '<svg viewBox="0 0 36 20" aria-hidden="true"><path d="M1 10H34M25 1l9 9-9 9"/></svg>';
  view.innerHTML = `
    <h1 class="sr-only">Sam Jonker — Film</h1>
    <figure class="film-frame">
      <div class="film-window"><div class="film-track"></div></div>
      <figcaption>
        <span class="film-title"></span>
        <button class="film-step film-prev" aria-label="Previous photograph" aria-keyshortcuts="ArrowLeft">${arrow}</button>
        <span class="film-counter"></span>
        <button class="film-step film-next" aria-label="Next photograph" aria-keyshortcuts="ArrowRight">${arrow}</button>
      </figcaption>
    </figure>
    <span class="sr-only" role="status"></span>`;
  const stage = view.querySelector(".film-window");
  const track = view.querySelector(".film-track");
  let index = 0, transition, pointer;

  function display(direction = 0) {
    transition?.cancel();
    const previous = photos[index].image;
    index = (index + direction + photos.length) % photos.length;
    const { image, title } = photos[index];
    image.removeAttribute("aria-hidden");
    view.querySelector(".film-title").textContent = title;
    view.querySelector(".film-counter").textContent = number(index + 1) + " / " + number(photos.length);
    view.querySelector('[role="status"]').textContent = `${title}, ${index + 1} of ${photos.length}`;
    if (!direction || reduced.matches || previous === image) {
      track.replaceChildren(image);
      return;
    }
    // Only the two neighboring frames move, even at either end of the roll.
    previous.setAttribute("aria-hidden", "true");
    const forward = direction > 0;
    if (forward) track.replaceChildren(previous, image);
    else track.replaceChildren(image, previous);
    const positions = ["translateX(0)", "translateX(calc(-100% - var(--gap)))"];
    const slide = track.animate({ transform: forward ? positions : positions.reverse() },
      { duration: 340, easing: "cubic-bezier(.22,.7,.3,1)", fill: "forwards" });
    transition = slide;
    slide.onfinish = () => {
      if (transition !== slide) return;
      previous.remove();
      slide.cancel();
      transition = null;
    };
  }

  view.querySelector(".film-prev").onclick = () => display(-1);
  view.querySelector(".film-next").onclick = () => display(1);
  function onKey(event) {
    if (event.altKey || event.metaKey || event.ctrlKey || document.querySelector("dialog[open]")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    display(event.key === "ArrowLeft" ? -1 : 1);
  }

  // Swipe across the white margins too. A tap only advances on the image.
  view.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    view.setPointerCapture(event.pointerId);
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, photo: stage.contains(event.target) };
  });
  view.addEventListener("pointercancel", () => { pointer = null; });
  view.addEventListener("pointerup", event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    if (Math.abs(dx) > Math.max(32, Math.abs(dy) * 1.25)) display(dx < 0 ? 1 : -1);
    else if (pointer.photo && Math.hypot(dx, dy) < 10) {
      const bounds = stage.getBoundingClientRect();
      display(event.clientX < bounds.left + bounds.width / 2 ? -1 : 1);
    }
    pointer = null;
  });

  // A trackpad swipe produces many wheel events, including momentum.
  let distance = 0, lastWheel = -Infinity, advanced = false;
  view.addEventListener("wheel", event => {
    if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (event.timeStamp - lastWheel > 160) {
      distance = 0;
      advanced = false;
    }
    lastWheel = event.timeStamp;
    distance += event.deltaX * (event.deltaMode ? 16 : 1);
    if (!advanced && Math.abs(distance) >= 36) {
      advanced = true;
      display(Math.sign(distance));
    }
  }, { passive: false });

  window.film = {
    show(id) {
      const selected = photos.findIndex(photo => photo.id === id);
      if (selected >= 0) index = selected;
      view.hidden = false;
      display();
      document.addEventListener("keydown", onKey);
    },
    hide() {
      view.hidden = true;
      transition?.cancel();
      pointer = null;
      document.removeEventListener("keydown", onKey);
    }
  };
})();
