const cover = document.querySelector('#cover');
const story = document.querySelector('#kita');
const storyHash = document.querySelector('.open').hash;
const year = document.querySelector('.year');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function sparkle(element, count, radius) {
  if (reduced.matches) return;
  const box = element.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count - 0.8;
    const star = document.createElement('i');
    star.className = 'glint spark';
    star.style.left = `${box.left + box.width / 2 - 7}px`;
    star.style.top = `${box.top + box.height / 2 - 9}px`;
    document.body.append(star);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const flight = star.animate([
      { transform: `translate(${x * .55}px, ${y * .55}px)`, opacity: 0 },
      { opacity: 1, offset: .3 },
      { transform: `translate(${x}px, ${y}px) rotate(40deg)`, opacity: 0 }
    ], { duration: 620, delay: 25 * i, easing: 'ease-out' });
    flight.onfinish = () => star.remove();
  }
}

const reel = year.querySelector('.reel');
function rollYear(delay) {
  if (year.classList.contains('rolling')) return;
  year.style.setProperty('--delay', delay);
  year.classList.add('rolling');
}
year.addEventListener('click', () => rollYear('0s'));
reel.lastElementChild.addEventListener('animationend', () => {
  year.classList.remove('rolling');
});

const album = document.querySelector('.album');
const pages = album.querySelector('.pages');
const packet = album.querySelector('.packet-front');
const memories = [...pages.querySelectorAll('.memory')];
const photoButtons = story.querySelectorAll('[data-photo]');
const prev = album.querySelector('.prev');
const next = album.querySelector('.next');
const expand = album.querySelector('.expand');
const dialog = document.querySelector('#photo');
const viewer = dialog.querySelector('img');
const photos = Array.from(pages.querySelectorAll('[data-photo]'), button => Number(button.dataset.photo));
// Source 35 is an exact duplicate of 30.
for (let id = 1; id <= 92; id++) {
  if (id !== 35 && !photos.includes(id)) photos.push(id);
}
let page = 0;
let enlarged = 0;

async function setPhoto(img, id) {
  const frame = img.parentElement;
  const path = `assets/foto/${String(id).padStart(2, '0')}.webp`;
  img.dataset.path = path;
  frame.classList.remove('failed');
  frame.classList.add('loading');
  img.onload = () => frame.classList.remove('loading');
  img.onerror = () => {
    frame.classList.remove('loading');
    frame.classList.add('failed');
  };
  if (!window.unlockPhoto) {
    img.src = path;
    return;
  }
  img.removeAttribute('src');
  try {
    const url = await window.unlockPhoto(path);
    // The viewer may have moved on while this photo was downloading.
    if (img.dataset.path === path) img.src = url;
  } catch {
    if (img.dataset.path === path) img.onerror();
  }
}

function fillAlbum() {
  if (photoButtons[0].firstChild) return;
  for (const button of photoButtons) {
    const img = button.querySelector('img') || new Image();
    img.alt = '';
    if (!img.parentElement) button.append(img);
    setPhoto(img, button.dataset.photo);
  }
}

function unpack(memory) {
  const pocket = packet.getBoundingClientRect();
  const frames = memory.querySelectorAll('.print');
  const boxes = Array.from(frames, frame => frame.getBoundingClientRect());
  frames.forEach((frame, i) => {
    const box = boxes[i];
    const x = pocket.left + pocket.width / 2 - box.left - box.width / 2;
    const y = pocket.top + pocket.height * .78 - box.top - box.height / 2;
    const scale = pocket.height * .3 / box.height;
    frame.animate([
      { translate: `${x}px ${y}px`, scale, opacity: 0 },
      { translate: `${x}px ${y - pocket.height * .62}px`, scale: scale * 1.5, opacity: 1, offset: .45 },
      { translate: '0 0', scale: 1, opacity: 1 }
    ], { delay: 240 + i * 85, duration: 820, easing: 'cubic-bezier(.32,.02,.18,1)', fill: 'backwards' });
  });
}

function turn(direction) {
  const opening = page === 0;
  const previous = memories[page - 1];
  const moveFocus = pages.contains(document.activeElement) ||
    (page === 1 && direction < 0 && document.activeElement === prev);
  if (previous) {
    previous.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    previous.inert = true;
  }
  page = opening ? 1 : (page + direction) % (memories.length + 1);
  const memory = memories[page - 1];
  if (memory) memory.inert = false;
  if (opening && !reduced.matches) unpack(memory);
  album.classList.toggle('opened', !!memory);
  packet.inert = !!memory;
  prev.hidden = expand.hidden = !memory;
  next.querySelector('span').hidden = !!memory;
  next.setAttribute('aria-label', !memory ? 'Buka album' :
    page === memories.length ? 'Kembali ke sampul album' : 'Kenangan berikutnya');
  if (moveFocus) next.focus({ preventScroll: true });
  if (opening) {
    const box = pages.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) {
      pages.scrollIntoView({
        block: box.height < innerHeight ? 'center' : 'start',
        behavior: reduced.matches ? 'instant' : 'smooth'
      });
    }
  }
  if (!memory || opening || reduced.matches) return;

  memory.querySelector('.caption').animate([
    { translate: '0 12px' }, { translate: '0 0' }
  ], { duration: 320, easing: 'ease-out' });
  memory.querySelector('.prints').animate([
    { opacity: 0, translate: `${direction * 20}% 0` },
    { opacity: 1, translate: '0 0' }
  ], { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' });
}

function enlarge(button) {
  enlarged = photos.indexOf(Number(button.dataset.photo));
  setPhoto(viewer, photos[enlarged]);
  dialog.showModal();
}
function browse(step) {
  enlarged = (enlarged + step + photos.length) % photos.length;
  setPhoto(viewer, photos[enlarged]);
}

photoButtons.forEach(button => {
  button.addEventListener('click', () => enlarge(button));
});
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

function bindArrows(container, go) {
  container.querySelector('.prev').addEventListener('click', () => go(-1));
  container.querySelector('.next').addEventListener('click', () => go(1));
  container.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') go(-1);
    if (event.key === 'ArrowRight') go(1);
  });
}
bindArrows(album, turn);
bindArrows(dialog, browse);
packet.addEventListener('click', () => turn(1));
expand.addEventListener('click', () => enlarge(memories[page - 1].querySelector('.print')));

function bindSwipe(surface, go) {
  let start;
  let swiped = false;
  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    swiped = false;
    start = event;
    event.target.setPointerCapture(event.pointerId);
  });
  surface.addEventListener('pointercancel', () => { start = null; });
  surface.addEventListener('pointerup', event => {
    if (start?.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    start = null;
    swiped = Math.abs(dx) > Math.max(36, Math.abs(dy));
    if (swiped) go(dx > 0 ? -1 : 1);
  });
  surface.addEventListener('click', event => {
    if (swiped && event.detail) event.stopImmediatePropagation();
  }, true);
}
bindSwipe(pages, turn);
bindSwipe(viewer, browse);

for (const box of story.querySelectorAll('input')) {
  const key = `harapan-2027-${box.value}`;
  try {
    box.checked = localStorage.getItem(key) === 'yes';
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
  }
  box.addEventListener('change', () => {
    if (box.checked) sparkle(box, 3, 26);
    try {
      if (box.checked) localStorage.setItem(key, 'yes');
      else localStorage.removeItem(key);
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
    }
  });
}

const letterToggle = document.querySelector('.letter-toggle');
const sheet = document.querySelector('#letter-sheet');
letterToggle.addEventListener('click', () => {
  const opening = sheet.inert;
  sheet.inert = !opening;
  letterToggle.setAttribute('aria-expanded', String(opening));
  letterToggle.querySelector('span').textContent = opening ? 'Tutup surat' : 'Buka surat';
});

let opening;
function showPage(animate) {
  clearTimeout(opening);
  document.querySelector('dialog[open]')?.close();
  if (location.hash === storyHash) {
    fillAlbum();
    cover.inert = true;
    cover.classList.add('leaving');
    opening = setTimeout(() => {
      cover.hidden = true;
      story.hidden = false;
      window.scrollTo(0, 0);
      story.querySelector('h1').focus({ preventScroll: true });
    }, animate && !reduced.matches ? 450 : 0);
  } else {
    story.hidden = true;
    if (page) turn(-page);
    cover.hidden = false;
    cover.inert = false;
    cover.classList.remove('leaving');
    year.classList.remove('rolling');
    rollYear('1.1s');
  }
}
window.addEventListener('hashchange', () => showPage(true));
showPage(false);
