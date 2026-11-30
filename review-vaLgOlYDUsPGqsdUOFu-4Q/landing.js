const head = document.querySelector('.site-head');
function syncHeader() {
  head.classList.toggle('is-sticky', window.scrollY > 12);
}
syncHeader();
window.addEventListener('scroll', syncHeader, { passive: true });
window.addEventListener('pageshow', syncHeader);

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

// On direct section links, fetch the background only when the first screen comes into view.
if (document.documentElement.classList.contains('section-entry')) {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      document.documentElement.classList.remove('section-entry');
      observer.disconnect();
    }
  });
  observer.observe(document.querySelector('.cover'));
}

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
