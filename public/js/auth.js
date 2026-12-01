(function () {
  // Already logged in? Go straight to the right dashboard.
  const existing = Store.user;
  if (Store.token && existing && ROLE_HOME[existing.role]) {
    location.replace(ROLE_HOME[existing.role]);
    return;
  }

  // Wellness thoughts (original wording, no attributions)
  const QUOTES = [
    'Rest is not a reward for finishing the work. It is part of the work.',
    'Small, steady habits protect your health more than occasional big efforts.',
    'Listening to your body early is easier than repairing it later.',
    'Drink water, take a walk, sleep well. Simple things count.',
    'A healthy mind and a healthy body support each other.',
    'Asking for help is a sign of strength, not weakness.',
    'Good health is the foundation of every other goal.',
  ];
  const quoteEl = document.getElementById('quoteText');
  let qi = Math.floor(Math.random() * QUOTES.length);
  function showQuote() {
    quoteEl.textContent = QUOTES[qi];
    qi = (qi + 1) % QUOTES.length;
  }
  showQuote();
  setInterval(showQuote, 9000);

  // Student ID pattern comes from the server (.env), so it is configurable
  let idRegex = /^20\d{2}[a-z]{2,5}\d{3}$/;
  fetch('/api/config')
    .then((r) => r.json())
    .then((c) => {
      try { if (c.studentIdPattern) idRegex = new RegExp(c.studentIdPattern); } catch (e) { /* keep default */ }
      if (c.clinicName) document.getElementById('brandName').textContent = c.clinicName;
      if (c.emergencyContact) {
        document.getElementById('emergencyText').textContent = ' Emergency contact: ' + c.emergencyContact + '.';
      }
    })
    .catch(() => { /* defaults are fine */ });

  const tabs = { signin: document.getElementById('tabSignin'), signup: document.getElementById('tabSignup') };
  const forms = { signin: document.getElementById('signinForm'), signup: document.getElementById('signupForm') };
  const alertBox = document.getElementById('alert');

  function showAlert(msg) { alertBox.textContent = msg; alertBox.classList.remove('hidden'); }
  function hideAlert() { alertBox.classList.add('hidden'); }
  function showTab(name) {
    for (const key of Object.keys(tabs)) {
      tabs[key].classList.toggle('active', key === name);
      forms[key].classList.toggle('hidden', key !== name);
    }
    hideAlert();
  }
  tabs.signin.addEventListener('click', () => showTab('signin'));
  tabs.signup.addEventListener('click', () => showTab('signup'));

  const val = (id) => document.getElementById(id).value.trim();
  function setErr(inputId, msg) {
    const wrap = document.getElementById(inputId).closest('.field');
    wrap.classList.toggle('invalid', !!msg);
    wrap.querySelector('.error-text').textContent = msg || '';
    return !msg; // true when the field is OK
  }
  const passOk = (p) => p.length >= 8 && p.length <= 72 && /[A-Za-z]/.test(p) && /\d/.test(p);

  async function run(button, call) {
    button.disabled = true;
    hideAlert();
    try {
      const data = await call();
      Store.save(data.token, data.user);
      location.href = ROLE_HOME[data.user.role] || '/index.html';
    } catch (err) {
      showAlert(errText(err));
      button.disabled = false;
    }
  }

  forms.signin.addEventListener('submit', (e) => {
    e.preventDefault();
    const identifier = val('siId');
    const password = document.getElementById('siPass').value;
    let ok = true;
    ok = setErr('siId', identifier ? '' : 'Enter your student ID or email') && ok;
    ok = setErr('siPass', password ? '' : 'Enter your password') && ok;
    if (!ok) return;
    run(document.getElementById('siBtn'), () =>
      api('/auth/login', { method: 'POST', body: { identifier, password } }));
  });

  forms.signup.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = val('suName');
    const studentId = val('suId').toLowerCase();
    const password = document.getElementById('suPass').value;
    const password2 = document.getElementById('suPass2').value;
    const email = val('suEmail').toLowerCase();
    let ok = true;
    ok = setErr('suName', name.length >= 2 && name.length <= 100 ? '' : 'Enter your full name (2 to 100 characters)') && ok;
    ok = setErr('suId', idRegex.test(studentId) ? '' : 'Enter a valid student ID, for example 2023bit018') && ok;
    ok = setErr('suPass', passOk(password) ? '' : 'Use 8 to 72 characters with at least one letter and one number') && ok;
    ok = setErr('suPass2', password2 && password2 === password ? '' : 'Passwords do not match') && ok;
    ok = setErr('suEmail', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Enter a valid email address') && ok;
    if (!ok) return;
    run(document.getElementById('suBtn'), () =>
      api('/auth/signup', { method: 'POST', body: { name, studentId, password, email } }));
  });
})();



