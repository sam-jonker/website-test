# Continue the Film collage on the Mac with the full Photos library

## Start a new Codex session

Paste this into Codex on the Mac that has the full library.

> Clone https://github.com/sam-jonker/website-test.git on branch `codex/film-collage` into a fresh folder. Read CONTINUE.md and complete steps 1–4. Search all nested albums in my Apple Photos Film folder and show me numbered previews of potential replacement cutouts in the collage. Keep the previews local and wait for my picks before adding any photos to the repo.

## Task for Codex

Work on the `codex/film-collage` branch of `sam-jonker/website-test`. Check the working tree first and preserve local changes. The original truck was the draggable cutout between the lettering and the hand. Find a wide range of replacements from my real photos. I want to see options and pick which ones can appear at random.

1. Open the website locally. With `python3 -m http.server 5001 --bind 127.0.0.1` from the repo root, Home is at `http://127.0.0.1:5001/`. The static preview requires no Python packages. Use another free port if needed. Review Home, `/#cutouts`, `/#picks`, and `/#film`.
2. Find the **Film folder in Apple Photos** on this Mac. Recursively enumerate every nested folder and album, including **Best of Film** and **Film Printing**. The mini showed only 30 unique photos across 11 albums. Treat this as an incomplete inventory. Report the album count, distinct stills and missing originals here. Work read-only, respect Photos permissions, exclude hidden and deleted items, deduplicate across albums and group similar frames. Use accessible local originals or previews. If only a partial library is available, explain the gap. Keep the library intact.
3. Make numbered contact sheets outside the repo. Review the entire available collection. Shortlist roughly 15–25 visually different subjects if available. Look for expressive silhouettes, groups, instruments, animals, roadside signs, architecture, odd objects and figures that balance well on the hand. Include less obvious choices. Skip the pickup and near-duplicates. Use my photographs for the imagery.
4. Show me a **local** numbered comparison with album names, both the original frames and proposed black-and-white halftone cutouts in context on the collage. Let me pick by number before adding new photos to the public repo. Do not upload the contact sheets, private paths, Photos database, GPS data, originals or unselected photographs.
5. Once I choose, use optimized metadata-free web copies. Extend the existing picker with the selected subjects. Shuffle should choose only enabled favorites, avoid immediate repeats when possible, and work with one favorite. Keep the left print order independent. Retain the print texture, draggable pieces, cutout hit areas, the bird's landing points, stable foreground, grid-work link, separate white Film gallery and JPEG export.
6. Verify the picker, reload, Shuffle, dragging the hand and subject, Undo, Reset, bird flight, and Save on desktop and phone layouts. Keep work local until I request a push.

## Code map

- `index.html` lists the photos. The Film gallery keeps the full frames. `assets/subjects.js` contains the starter subject outlines and contact points in a 1200-pixel-wide coordinate system. Match each source to its image's data-id. New private preview sources can stay separate from the public Film gallery.
- `assets/scene.js` creates the masked canvases and newsprint texture. `assets/studio.js` handles layout, motion attachments, preferences, shuffling and export. `assets/gallery.js` and `assets/gallery.css` contain the Index pickers.
- Preferences and edits in the browser on the mini do not transfer with Git. The committed defaults transfer. The public branch uses only the web assets already in the portfolio.
