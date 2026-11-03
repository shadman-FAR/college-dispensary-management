const ROLE_HOME = { student: '/student.html', doctor: '/doctor.html', admin: '/admin.html' };

// Token is kept in sessionStorage: it disappears when the tab is closed.
const Store = {
  get token() { return sessionStorage.getItem('token'); },
  get user() {
    try { return JSON.parse(sessionStorage.getItem('user')); } catch (e) { return null; }
  },
  save(token, user) {
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('user', JSON.stringify(user));
  },
  clear() {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
  },
};

class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || [];
  }
}

function errText(err) {
  return err && err.errors && err.errors.length ? err.errors.join(' ') : (err && err.message) || 'Something went wrong';
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (Store.token) headers.Authorization = 'Bearer ' + Store.token;
  let res;
  try {
    res = await fetch('/api' + path, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch (e) {
    throw new ApiError('Cannot reach the server. Check that it is running.', 0);
  }
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty body */ }
  if (res.status === 401 && Store.token && !path.startsWith('/auth/login')) {
    Store.clear();
    location.replace('/index.html');
    throw new ApiError('Session expired. Please log in again.', 401);
  }
  if (!res.ok) throw new ApiError(data.message || 'Request failed', res.status, data.errors);
  return data;
}

// Safe element builder: text is added with textContent-style nodes, never as HTML.
function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) node.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

function field(label, control, hint) {
  return h('div', { class: 'field' },
    h('label', { for: control.id }, label),
    control,
    hint ? h('p', { class: 'hint' }, hint) : null);
}

function toast(message, type = 'info') {
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = h('div', { class: 'toast-stack', 'aria-live': 'polite' });
    document.body.append(stack);
  }
  const t = h('div', { class: 'toast ' + type }, message);
  stack.append(t);
  setTimeout(() => t.remove(), 4000);
}

function openModal(title, content) {
  const overlay = h('div', { class: 'modal-overlay' });
  const close = () => overlay.remove();
  overlay.append(h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'modal-head' },
      h('h3', {}, title),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: close }, 'x')),
    content));
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  document.body.append(overlay);
  return close;
}

function logout() {
  Store.clear();
  location.replace('/index.html');
}

// Every dashboard calls this first. Wrong role or no login -> back to the login page.
function initPage(role) {
  const user = Store.user;
  if (!Store.token || !user || user.role !== role) {
    location.replace('/index.html');
    return null;
  }
  document.getElementById('userName').textContent = user.name;
  document.getElementById('logoutBtn').addEventListener('click', logout);
  api('/auth/me').catch(() => {}); // a 401 here sends the user back to login
  return user;
}
