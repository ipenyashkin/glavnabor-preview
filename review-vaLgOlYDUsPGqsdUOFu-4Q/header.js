// A nested 404 uses the site root as its base. Keep its skip link on the current URL.
const errorSkip = document.querySelector('.error-page .skip');
if (errorSkip) {
  const target = new URL(location.href);
  target.hash = 'error-main';
  errorSkip.href = target.href;
}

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
  pressedControl = event.target.closest(
    '.small-glass, .nav-trigger, .head-nav a, .menu-sheet nav a, .help-trigger, ' +
    '.feedback-form button:enabled, .guide-footend a, .gm-conditions-note li, ' +
    '.gm-payments-family > li, .gm-warning .gm-tag'
  );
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

async function copyPhoneNumber(event) {
  const phoneButton = event.currentTarget;
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(phoneButton.textContent.trim());
      return;
    } catch {
      // Leave the number selected for manual copying if clipboard access is blocked.
    }
  }
  const range = document.createRange();
  range.selectNodeContents(phoneButton);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}
document.querySelectorAll('.head-phone, .contact-phone').forEach(button => {
  button.addEventListener('click', copyPhoneNumber);
});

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
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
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
