const head = document.querySelector('.site-head');
function syncHeader() {
  head.classList.toggle('is-sticky', window.scrollY > 12);
}
syncHeader();
window.addEventListener('scroll', syncHeader, { passive: true });
window.addEventListener('pageshow', syncHeader);

// Touch browsers can defer :active until the finger is lifted.
let pressedControl = null;
let pressedPointerId = null;
function clearTouchPress() {
  pressedControl?.classList.remove('is-pressed');
  pressedControl = null;
  pressedPointerId = null;
}
document.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse' || !event.isPrimary || event.button !== 0) return;
  clearTouchPress();
  pressedControl = event.target.closest('.small-glass, .nav-trigger, .head-nav a, .menu-sheet nav a, .help-trigger, .feedback-form button:enabled, .guide-footend a');
  if (pressedControl) {
    pressedPointerId = event.pointerId;
    pressedControl.classList.add('is-pressed');
  }
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  document.addEventListener(type, event => {
    if (event.pointerId === pressedPointerId) clearTouchPress();
  });
}
window.addEventListener('blur', clearTouchPress);

function focusSectionHeading() {
  const section = document.getElementById(location.hash.slice(1));
  if (!section?.matches('main > section')) return;
  const heading = section.querySelector('h1, h2');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}
window.addEventListener('hashchange', focusSectionHeading);

document.querySelectorAll('a[data-home]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.pathname !== location.pathname || link.search !== location.search) return;

    event.preventDefault();
    if (location.hash) history.replaceState(history.state, '', link.href);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    location.reload();
  });
});

const menu = document.querySelector('#mobile-navigation');
const menuButton = document.querySelector('.nav-trigger');
menuButton.addEventListener('click', () => {
  if (menu.open) return;
  menuButton.focus({ preventScroll: true });
  menu.showModal();
  // Commit the offscreen position before starting the slide.
  menu.getBoundingClientRect();
  menu.classList.add('is-visible');
  menuButton.setAttribute('aria-expanded', 'true');
});

async function closeMenu(destination) {
  if (!menu.open || !menu.classList.contains('is-visible')) return;
  menu.classList.remove('is-visible');
  const slide = menu.getAnimations().find(animation => animation.transitionProperty === 'transform');
  if (slide) await slide.finished.catch(() => {});
  menu.close();
  if (destination) {
    const sameSection = destination === location.href;
    location.assign(destination);
    if (sameSection) requestAnimationFrame(focusSectionHeading);
  }
}

menu.addEventListener('close', () => menuButton.setAttribute('aria-expanded', String(menu.open)));
menu.addEventListener('cancel', event => {
  event.preventDefault();
  closeMenu();
});
menu.querySelector('[data-dismiss]').addEventListener('click', () => closeMenu());
menu.querySelector('nav').addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  closeMenu(link.href);
});
menu.addEventListener('click', event => {
  if (event.target !== menu) return;
  const rect = menu.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeMenu();
});
new ResizeObserver(() => {
  if (menu.open && !menuButton.getClientRects().length) closeMenu();
}).observe(menuButton);

const help = document.querySelector('.quick-help');
const helpButton = help.querySelector('.help-trigger');
const contactDrawer = document.getElementById('contact-drawer');
function setHelp(open) {
  contactDrawer.inert = !open;
  contactDrawer.setAttribute('aria-hidden', String(!open));
  helpButton.setAttribute('aria-expanded', String(open));
  helpButton.setAttribute('aria-label', open ? 'Закрыть контакты' : 'Открыть контакты');
  helpButton.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-message');
}
helpButton.addEventListener('click', () => setHelp(contactDrawer.inert));
document.addEventListener('click', event => {
  if (!contactDrawer.inert && (!help.contains(event.target) || event.target.closest('a[href="#feedback"]'))) setHelp(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !contactDrawer.inert) {
    setHelp(false);
    helpButton.focus({ preventScroll: true });
  }
});
help.addEventListener('focusout', event => {
  if (event.relatedTarget && !help.contains(event.relatedTarget)) setHelp(false);
});

const cover = document.querySelector('.cover');
const film = cover.querySelector('.cover-film');
const playback = cover.querySelector('.film-toggle');
const pauseIcon = playback.firstElementChild;
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
function prefersAutoplay() {
  return !motion.matches && !navigator.connection?.saveData;
}
let wantsPlayback = prefersAutoplay();
let coverInView = false;

function showPlaybackState() {
  const paused = film.paused;
  playback.hidden = !!film.error;
  playback.dataset.paused = String(paused);
  playback.setAttribute('aria-label', paused ? 'Включить фоновое видео' : 'Приостановить фоновое видео');
  playback.replaceChildren(paused ? 'Включить видео' : pauseIcon);
}

function updatePlayback() {
  if (!coverInView || document.hidden || !wantsPlayback) {
    film.pause();
    return;
  }
  if (!film.hasAttribute('src')) film.src = film.dataset.src;
  if (film.paused && !film.error) {
    film.play().catch(showPlaybackState);
  }
}

function syncCover() {
  const bounds = cover.getBoundingClientRect();
  coverInView = bounds.bottom > head.offsetHeight + 1 && bounds.top < window.innerHeight;
  if (coverInView) document.documentElement.classList.remove('section-entry');
  updatePlayback();
}

film.addEventListener('play', showPlaybackState);
film.addEventListener('playing', () => film.classList.add('has-frame'));
film.addEventListener('pause', showPlaybackState);
film.addEventListener('error', () => {
  film.classList.remove('has-frame');
  playback.hidden = true;
});
playback.addEventListener('click', () => {
  wantsPlayback = film.paused;
  syncCover();
});
motion.addEventListener('change', () => {
  wantsPlayback = prefersAutoplay();
  updatePlayback();
});
document.addEventListener('visibilitychange', syncCover);
window.addEventListener('pageshow', event => {
  if (event.persisted) syncCover();
});
function watchCover() {
  const observer = new IntersectionObserver(syncCover, {threshold: [0, 0.25, 1]});
  observer.observe(cover);
  showPlaybackState();
}
if (document.readyState === 'complete') watchCover();
else window.addEventListener('load', watchCover, {once: true});

const feedback = document.getElementById('feedback');
const sendButton = feedback.querySelector('[type="submit"]');
const feedbackStatus = feedback.querySelector('[role="status"]');
const phoneField = feedback.elements.phone;
const nameField = feedback.elements.full_name;
const messengerField = feedback.elements.messenger;
const timeField = feedback.elements.callback_time;

function formatCallTime() {
  const value = timeField.value.trim();
  timeField.setCustomValidity('');
  if (!value) {
    timeField.value = '';
    return;
  }
  const match = /^(\d{1,2}):?(\d{2})$/.exec(value);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) {
    timeField.setCustomValidity('Введите время в формате ЧЧ:ММ, например 14:35.');
    return;
  }
  timeField.value = match[1].padStart(2, '0') + ':' + match[2];
}

timeField.addEventListener('input', () => timeField.setCustomValidity(''));
timeField.addEventListener('blur', formatCallTime);

function validateFeedback() {
  nameField.setCustomValidity(nameField.value.trim() ? '' : 'Введите ФИО.');
  const phone = phoneField.value.trim();
  const digits = phone.replace(/\D/g, '');
  if (!phone && !messengerField.value.trim()) {
    phoneField.setCustomValidity('Укажите телефон или контакт в мессенджере.');
  } else if (phone && (!/^\+?[0-9 ().-]+$/.test(phone) || digits.length < 7 || digits.length > 15)) {
    phoneField.setCustomValidity('Проверьте номер телефона, включая код страны.');
  } else {
    phoneField.setCustomValidity('');
  }
}

feedback.addEventListener('input', () => {
  validateFeedback();
  feedbackStatus.textContent = '';
});
feedback.addEventListener('submit', event => {
  event.preventDefault();
  validateFeedback();
  formatCallTime();
  if (!feedback.reportValidity()) return;

  feedbackStatus.textContent = 'Отправка пока не подключена. Заявка осталась в форме.';
});
feedback.noValidate = true;
sendButton.disabled = false;
