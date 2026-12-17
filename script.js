// The masthead remains a regular email link without JavaScript.
const contact = document.querySelector('.contact-link');
const email = contact.href.slice('mailto:'.length);
const postcard = document.createElement('dialog');
postcard.className = 'postcard';
postcard.setAttribute('aria-labelledby', 'contact-title');
postcard.innerHTML = `
  <form method="dialog"><button class="close" aria-label="Close contact">×</button></form>
  <h2 id="contact-title">Say hi!</h2>
  <p>Sam Jonker · San Mateo, CA</p>
  <div class="address">
    <a href="mailto:${email}">${email}</a>
    <button type="button" aria-live="polite">Copy email</button>
  </div>
  <a class="text-link" href="https://linkedin.com/in/sam-jonker" target="_blank" rel="noopener">LinkedIn ↗</a>
`;
document.body.append(postcard);
contact.setAttribute('aria-haspopup', 'dialog');
contact.addEventListener('click', event => {
  event.preventDefault();
  postcard.showModal();
});

const copy = postcard.querySelector('.address button');
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email);
    copy.textContent = 'Copied!';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(postcard.querySelector('.address a'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copy.textContent = 'Select & copy';
  }
  setTimeout(() => { copy.textContent = 'Copy email'; }, 2200);
});

// Keep each article readable at its fragment URL, including without JavaScript.
const projects = document.querySelectorAll('.project');
if (projects.length) {
  const stories = new Map();
  for (const project of projects) {
    const link = project.querySelector('.project-link');
    const story = project.querySelector('.story');
    const dialog = document.createElement('dialog');
    dialog.className = 'project-dialog';
    dialog.setAttribute('aria-labelledby', story.getAttribute('aria-labelledby'));
    dialog.innerHTML = '<form method="dialog"><button class="close" aria-label="Close project">×</button></form>';
    dialog.querySelector('form').prepend(story.querySelector('.dateline'));
    dialog.append(story);
    project.append(dialog);
    link.setAttribute('aria-haspopup', 'dialog');
    stories.set(link.hash, dialog);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.pushState({ fromPosters: true }, '', link.hash);
      followProjectLink();
    });
    dialog.addEventListener('close', () => {
      if (location.hash !== link.hash) return;
      if (history.state?.fromPosters) history.back();
      else history.replaceState(null, '', location.pathname + location.search);
    });
  }
  function followProjectLink() {
    for (const [hash, dialog] of stories) {
      if (hash === location.hash) {
        dialog.showModal();
        dialog.scrollTop = 0;
      }
      else if (dialog.open) dialog.close();
    }
  }
  window.addEventListener('hashchange', followProjectLink);
  followProjectLink();
}

const printPage = document.querySelector('.print-page');
if (printPage) {
  printPage.hidden = false;
  printPage.addEventListener('click', () => window.print());
}

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
});
