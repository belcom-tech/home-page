function shortReference() {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code;
  do {
    const bytes = crypto.getRandomValues(new Uint8Array(5));
    code = Array.from(bytes, byte => alphabet[byte & 31]).join('');
  } while (!/[A-Z]/.test(code) || !/[0-9]/.test(code));
  return code;
}
const dialog=document.querySelector('dialog'),kind=document.querySelector('#kind'),statusText=document.querySelector('#status');
document.querySelectorAll('.brief,[data-kind]').forEach(button=>button.onclick=()=>{if(button.dataset.kind)kind.value=button.dataset.kind;dialog.showModal()});
document.querySelector('.close').onclick=()=>dialog.close();
const form = document.querySelector('#form');
const goal = document.querySelector('#goal');

function briefText() {
  goal.value = goal.value.trim();
  if (!goal.reportValidity()) return '';
  return 'Здравствуйте, Belcom Tech!\n\nПродукт: ' + kind.value + '\n\nЗадача: ' + goal.value;
}
document.querySelector('#download').onclick = () => {
  const body = briefText();
  if (!body) return;
  const url = URL.createObjectURL(new Blob([body], {type: 'text/plain;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Belcom-Tech-brief.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const submitButton = form.querySelector('[type=submit]');
const reserveButton = document.querySelector('#retry-channel');
const controls = [kind, goal, form.elements.email];
let busy = false;
let submission = null;

async function postApplication(endpoint, fields, isFormspree = false) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Accept: 'application/json'},
      body: JSON.stringify(fields),
      signal: controller.signal
    });
    if (response.status >= 400 && response.status < 500) return 'rejected';
    const result = await response.json();
    if (isFormspree && response.ok && result && typeof result === 'object' && result.ok !== false && result.success !== false && !result.error && !result.errors?.length) return 'accepted';
    if (response.ok && (result.success === true || result.success === 'true')) return 'accepted';
    if (result.success === false || result.success === 'false' || (response.status >= 400 && response.status < 500)) return 'rejected';
    return 'unknown';
  } catch {
    return 'unknown';
  } finally {
    clearTimeout(timeout);
  }
}

function sendChannel(channel, data) {
  const subject = 'Belcom Tech — заявка ' + data.id;
  const fields = {email: data.email, 'Продукт': data.kind, 'Задача': data.goal, 'Номер заявки': data.id};
  if (channel === 'web3') {
    return postApplication('https://api.web3forms.com/submit', {
      ...fields, access_key: form.dataset.web3formsKey, subject, replyto: data.email
    });
  }
  if (channel === 'formspree') {
    return postApplication('https://formspree.io/f/xrpqvnzv', {...fields, _subject: subject}, true);
  }
  return postApplication('https://formsubmit.co/ajax/belcom.work@gmail.com', {
    ...fields, _subject: subject, _replyto: data.email
  });
}

const receipt = document.querySelector('#receipt');
document.querySelector('#receipt-close').onclick = () => receipt.close();
const channels = ['web3', 'formspree', 'formsubmit'];
let nextChannel = 0;
async function deliver(start = 0) {
  if (busy) return;
  goal.value = goal.value.trim();
  if (!form.reportValidity() || form.elements._honey.value) return;
  if (location.protocol === 'file:' || !navigator.onLine) {
    statusText.textContent = location.protocol === 'file:' ? 'Откройте сайт по HTTPS для отправки. Бриф можно скачать здесь.' : 'Нет подключения. Текст остался в форме. После восстановления связи повторите отправку.';
    return;
  }
  const data = {email: form.elements.email.value.trim(), kind: kind.value, goal: goal.value};
  const signature = JSON.stringify(data);
  if (submission?.signature !== signature) submission = {signature, id: shortReference(), accepted: false};
  if (submission.accepted) { statusText.textContent = 'Сервис уже принял эту заявку. Номер: ' + submission.id; submitButton.disabled = true; return; }
  data.id = submission.id;
  busy = true;
  controls.forEach(control => control.disabled = true);
  submitButton.disabled = true;
  reserveButton.hidden = true;
  form.setAttribute('aria-busy','true');
  let index = start;
  try {
    let outcome = 'unknown';
    for (; index < channels.length; index++) {
      statusText.textContent = index === 0 ? 'Отправляем заявку…' : 'Отправляем через резервный канал…';
      outcome = await sendChannel(channels[index], data);
      if (outcome !== 'rejected') break;
    }
    submission.accepted = outcome === 'accepted';
    if (submission.accepted) {
      document.querySelector('#receipt-email').textContent = data.email;
      document.querySelector('#receipt-id').textContent = data.id;
      statusText.textContent = '';
      dialog.close();
      form.reset();
      receipt.showModal();
    } else if (outcome === 'unknown') {
      nextChannel = index + 1;
      reserveButton.hidden = nextChannel >= channels.length;
      statusText.textContent = 'Нет подтверждения приёма. Повторная попытка может создать копию с тем же номером. Текст заявки сохранён в форме.';
    } else {
      statusText.textContent = 'Сервис отклонил заявку. Повторите позже или скачайте бриф и отправьте его на belcom.work@gmail.com.';
    }
  } finally {
    controls.forEach(control => control.disabled = false);
    submitButton.disabled = false;
    form.removeAttribute('aria-busy');
    busy = false;
  }
}

form.onsubmit = event => { event.preventDefault(); deliver(); };
reserveButton.onclick = () => deliver(nextChannel);
function clearResult() {
  if (busy) return;
  statusText.textContent = '';
  reserveButton.hidden = true;
  submitButton.disabled = false;
}
form.addEventListener('input', clearResult);
document.querySelectorAll('[data-kind]').forEach(button => button.addEventListener('click', clearResult));

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('revealed');
      observer.unobserve(entry.target);
    }
  }, {threshold: .12});
  document.querySelectorAll('.cards article, .steps > div, footer').forEach(el => observer.observe(el));
}
