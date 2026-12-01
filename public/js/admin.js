(function () {
  const me = initPage('admin');
  if (!me) return;

  const view = document.getElementById('view');
  const tabButtons = document.querySelectorAll('[data-tab]');
  const views = {
    overview: renderOverview,
    students: () => renderUsers('student'),
    doctors: () => renderUsers('doctor'),
    departments: renderDepartments,
    settings: renderSettings,
    leaves: renderLeaves,
  };

  function showTab(name) {
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    view.replaceChildren(h('p', { class: 'muted' }, 'Loading...'));
    views[name]().catch((err) => view.replaceChildren(h('div', { class: 'alert error' }, errText(err))));
  }
  tabButtons.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));

  // ---------- Generic form in a modal ----------
  function formModal(title, fields, submitText, onSubmit) {
    const inputs = {};
    const alertBox = h('div', { class: 'alert error hidden' });
    const form = h('form', { novalidate: true });
    form.append(alertBox);
    fields.forEach((f) => {
      const id = 'f_' + f.name;
      const control = f.options
        ? h('select', { id }, f.options.map((o) => h('option', { value: o.value, selected: String(o.value) === String(f.value) }, o.label)))
        : h('input', { id, type: f.type || 'text', value: f.value == null ? '' : f.value, readonly: !!f.readonly, autocomplete: 'off' });
      inputs[f.name] = control;
      form.append(field(f.label, control, f.hint));
    });
    const cancel = h('button', { class: 'btn secondary', type: 'button' }, 'Cancel');
    const submit = h('button', { class: 'btn', type: 'submit' }, submitText);
    form.append(h('div', { class: 'form-actions' }, cancel, submit));
    const close = openModal(title, form);
    cancel.addEventListener('click', close);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      alertBox.classList.add('hidden');
      const values = {};
      fields.forEach((f) => { values[f.name] = inputs[f.name].value; });
      submit.disabled = true;
      try {
        await onSubmit(values);
        close();
      } catch (err) {
        alertBox.textContent = errText(err);
        alertBox.classList.remove('hidden');
        submit.disabled = false;
      }
    });
  }

  // ---------- Overview ----------
  async function renderOverview() {
    const s = await api('/admin/stats');
    const stat = (label, num) => h('div', { class: 'card stat' }, h('div', { class: 'num' }, num), h('div', { class: 'muted' }, label));
    view.replaceChildren(
      h('h2', {}, 'Overview'),
      h('div', { class: 'grid' },
        stat('Students', s.students), stat('Active students', s.activeStudents),
        stat('Doctors', s.doctors), stat('Active coordinators', s.coordinators)),
      h('div', { class: 'card' },
        h('h3', {}, 'Privacy note'),
        h('p', { class: 'muted' }, 'Administrators manage accounts and settings only. Medical records and consultation notes are not available on this dashboard.'))
    );
  }

  // ---------- Students and doctors ----------
  async function renderUsers(role) {
    const isStudent = role === 'student';
    const search = h('input', { type: 'search', class: 'input search', placeholder: isStudent ? 'Search name or student ID' : 'Search name or email' });
    const box = h('div', { class: 'table-wrap' });
    const toolbar = h('div', { class: 'toolbar' }, search);

    async function load() {
      const data = await api('/admin/users?role=' + role + '&q=' + encodeURIComponent(search.value.trim()));
      box.replaceChildren(userTable(data.users, load));
    }
    if (!isStudent) {
      toolbar.append(h('button', { class: 'btn', type: 'button', onclick: () => addDoctor(load) }, 'Add doctor'));
    }
    let timer;
    search.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => load().catch((e) => toast(errText(e), 'error')), 300);
    });

    view.replaceChildren(h('h2', {}, isStudent ? 'Students' : 'Doctors'), toolbar, h('div', { class: 'card' }, box));
    await load();
  }

  function userTable(users, reload) {
    if (!users.length) return h('p', { class: 'muted' }, 'No accounts found.');
    return h('table', {},
      h('thead', {}, h('tr', {}, ['Name', 'ID / Email', 'Branch / Specialization', 'Status', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, users.map((u) => h('tr', {},
        h('td', {}, u.name),
        h('td', {}, u.studentId || u.email),
        h('td', {}, u.role === 'student' ? (u.branchCode || '').toUpperCase() : (u.specialization || '-')),
        h('td', {}, h('span', { class: 'badge ' + (u.isActive ? 'ok' : 'off') }, u.isActive ? 'Active' : 'Inactive')),
        h('td', { class: 'actions' },
          h('button', { class: 'btn secondary small', type: 'button', onclick: () => editUser(u, reload) }, 'Edit'),
          h('button', { class: 'btn small ' + (u.isActive ? 'danger' : ''), type: 'button', onclick: () => toggleActive(u, reload) }, u.isActive ? 'Deactivate' : 'Activate'))
      )))
    );
  }

  async function toggleActive(u, reload) {
    const verb = u.isActive ? 'deactivate' : 'activate';
    if (!confirm('Do you want to ' + verb + ' ' + u.name + '?')) return;
    try {
      await api('/admin/users/' + u.id, { method: 'PATCH', body: { isActive: !u.isActive } });
      toast('Account updated', 'success');
      await reload();
    } catch (err) { toast(errText(err), 'error'); }
  }

  function editUser(u, reload) {
    const fields = [
      { name: 'name', label: 'Full name', value: u.name },
      { name: 'phone', label: 'Phone', value: u.phone || '' },
    ];
    if (u.role === 'student') {
      fields.push({ name: 'branchCode', label: 'Branch code', value: u.branchCode || '', hint: 'Must match a coordinator branch, for example bit' });
      fields.push({ name: 'contactEmail', label: 'Student email (for notices)', type: 'email', value: u.contactEmail || '' });
    } else {
      fields.push({ name: 'email', label: 'Email', type: 'email', value: u.email || '' });
      fields.push({ name: 'specialization', label: 'Specialization', value: u.specialization || '' });
    }
    fields.push({ name: 'password', label: 'Reset password (optional)', type: 'password', hint: 'Leave blank to keep the current password' });
    formModal('Edit ' + (u.studentId || u.email), fields, 'Save changes', async (v) => {
      const body = { name: v.name, phone: v.phone };
      if (u.role === 'student') { body.branchCode = v.branchCode; body.contactEmail = v.contactEmail; }
      else { body.email = v.email; body.specialization = v.specialization; }
      if (v.password) body.password = v.password;
      await api('/admin/users/' + u.id, { method: 'PATCH', body });
      toast('Account updated', 'success');
      await reload();
    });
  }

  function addDoctor(reload) {
    formModal('Add doctor', [
      { name: 'name', label: 'Full name' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'specialization', label: 'Specialization (optional)' },
      { name: 'phone', label: 'Phone (optional)' },
      { name: 'password', label: 'Temporary password', type: 'password', hint: '8+ characters with a letter and a number. Ask the doctor to keep it private.' },
    ], 'Create doctor', async (v) => {
      await api('/admin/users', { method: 'POST', body: v });
      toast('Doctor created', 'success');
      await reload();
    });
  }

  // ---------- Departments and coordinators ----------
  async function renderDepartments() {
    const data = await api('/admin/coordinators');
    const reload = () => showTab('departments');
    const table = data.coordinators.length
      ? h('table', {},
          h('thead', {}, h('tr', {}, ['Branch', 'Department', 'Coordinator', 'Contact', 'Students', 'Status', ''].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.coordinators.map((c) => h('tr', {},
            h('td', {}, c.branchCode.toUpperCase()),
            h('td', {}, c.department),
            h('td', {}, c.name),
            h('td', {}, c.email + (c.phone ? ' / ' + c.phone : '')),
            h('td', {}, c.studentCount),
            h('td', {}, h('span', { class: 'badge ' + (c.isActive ? 'ok' : 'off') }, c.isActive ? 'Active' : 'Inactive')),
            h('td', { class: 'actions' }, h('button', { class: 'btn secondary small', type: 'button', onclick: () => editCoordinator(c, reload) }, 'Edit'))
          ))))
      : h('p', { class: 'muted' }, 'No coordinators yet.');

    view.replaceChildren(
      h('h2', {}, 'Departments and coordinators'),
      h('div', { class: 'toolbar' },
        h('p', { class: 'muted' }, 'Bed-rest notices go to the coordinator whose branch matches the student.'),
        h('button', { class: 'btn', type: 'button', onclick: () => addCoordinator(reload) }, 'Add coordinator')),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, table))
    );
  }

  function addCoordinator(reload) {
    formModal('Add coordinator', [
      { name: 'branchCode', label: 'Branch code', hint: '2 to 5 letters, same as in student IDs (for example bit)' },
      { name: 'department', label: 'Department' },
      { name: 'name', label: 'Coordinator name' },
      { name: 'email', label: 'Coordinator email', type: 'email' },
      { name: 'phone', label: 'Phone (optional)' },
    ], 'Add coordinator', async (v) => {
      await api('/admin/coordinators', { method: 'POST', body: v });
      toast('Coordinator added', 'success');
      reload();
    });
  }

  function editCoordinator(c, reload) {
    formModal('Edit coordinator (' + c.branchCode.toUpperCase() + ')', [
      { name: 'branchCode', label: 'Branch code', value: c.branchCode, readonly: true, hint: 'Cannot be changed' },
      { name: 'department', label: 'Department', value: c.department },
      { name: 'name', label: 'Coordinator name', value: c.name },
      { name: 'email', label: 'Coordinator email', type: 'email', value: c.email },
      { name: 'phone', label: 'Phone', value: c.phone || '' },
      { name: 'isActive', label: 'Status', value: String(c.isActive), options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }] },
    ], 'Save changes', async (v) => {
      await api('/admin/coordinators/' + c.id, { method: 'PATCH', body: {
        department: v.department, name: v.name, email: v.email, phone: v.phone, isActive: v.isActive === 'true',
      } });
      toast('Coordinator updated', 'success');
      reload();
    });
  }

  // ---------- Settings ----------
  async function renderSettings() {
    const data = await api('/admin/settings');
    const s = data.settings;
    const clinic = h('input', { id: 's_clinic', value: s.clinicName });
    const slot = h('select', { id: 's_slot' },
      [5, 10, 15, 20, 30, 45, 60].map((n) => h('option', { value: n, selected: n === Number(s.slotMinutes) }, n + ' minutes')));
    const emergency = h('input', { id: 's_emerg', value: s.emergencyContact || '', placeholder: 'Phone number or extension' });

    const form = h('form', { novalidate: true },
      field('Clinic name', clinic),
      field('Default appointment slot length', slot),
      field('Emergency contact (shown on the login page)', emergency),
      h('button', { class: 'btn', type: 'submit' }, 'Save settings'));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/admin/settings/clinicName', { method: 'PUT', body: { value: clinic.value } });
        await api('/admin/settings/slotMinutes', { method: 'PUT', body: { value: Number(slot.value) } });
        await api('/admin/settings/emergencyContact', { method: 'PUT', body: { value: emergency.value } });
        toast('Settings saved', 'success');
      } catch (err) { toast(errText(err), 'error'); }
    });

    view.replaceChildren(
      h('h2', {}, 'System settings'),
      h('div', { class: 'card' }, form),
      h('div', { class: 'card' },
        h('h3', {}, 'Student ID format'),
        h('p', { class: 'muted' }, 'Set in the server .env file (STUDENT_ID_REGEX) and checked on both the page and the server.'),
        h('p', {}, h('code', {}, data.studentIdFormat || '(default pattern)')))
    );
  }

  // ---------- Doctor leave requests ----------
  async function renderLeaves() {
    const data = await api('/admin/leaves');
    function decide(l, decision) {
      formModal((decision === 'approve' ? 'Approve' : 'Reject') + ' leave: ' + l.doctor.name,
        [{ name: 'remark', label: 'Remark (optional)' }], 'Confirm', async (v) => {
          const r = await api('/admin/leaves/' + l.id + '/decision', { method: 'PATCH', body: { decision, remark: v.remark } });
          toast(decision === 'approve' ? 'Leave approved. ' + r.cancelledAppointments + ' appointment(s) cancelled.' : 'Leave rejected', 'success');
          showTab('leaves');
        });
    }
    const table = data.leaves.length
      ? h('table', {},
          h('thead', {}, h('tr', {}, ['Doctor', 'From', 'To', 'Reason', 'Status', 'Remark', ''].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.leaves.map((l) => h('tr', {},
            h('td', {}, l.doctor ? l.doctor.name : '-'), h('td', {}, fmtDate(l.fromDate)), h('td', {}, fmtDate(l.toDate)),
            h('td', {}, l.reason), h('td', {}, statusBadge(l.status)), h('td', {}, l.adminRemark || '-'),
            h('td', { class: 'actions' }, l.status === 'pending' ? [
              h('button', { class: 'btn small', type: 'button', onclick: () => decide(l, 'approve') }, 'Approve'),
              h('button', { class: 'btn danger small', type: 'button', onclick: () => decide(l, 'reject') }, 'Reject')] : null)))))
      : h('p', { class: 'muted' }, 'No leave requests.');
    view.replaceChildren(
      h('h2', {}, 'Doctor leave requests'),
      h('p', { class: 'muted' }, 'Approving a leave cancels that doctor\'s appointments and removes their slots in the period.'),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, table)));
  }

  showTab('overview');
})();




