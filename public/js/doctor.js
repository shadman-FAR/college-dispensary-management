(function () {
  const me = initPage('doctor');
  if (!me) return;

  const view = document.getElementById('view');
  const tabButtons = document.querySelectorAll('[data-tab]');
  const views = { requests: renderRequests, consult: renderConsult, all: renderAll, slots: renderSlots, notices: renderNotices };

  const CATEGORIES = [
    { value: 'illness', label: 'Illness' },
    { value: 'injury', label: 'Injury' },
    { value: 'post-procedure', label: 'Recovery after a procedure' },
    { value: 'other', label: 'Other' },
  ];
  const catLabel = (v) => (CATEGORIES.find((c) => c.value === v) || { label: v }).label;

  function showTab(name) {
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    view.replaceChildren(h('p', { class: 'muted' }, 'Loading...'));
    views[name]().catch((err) => view.replaceChildren(h('div', { class: 'alert error' }, errText(err))));
  }
  tabButtons.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));

  const whenText = (a) => (a.slot ? fmtDate(a.slot.date) + ', ' + a.slot.startTime + ' - ' + a.slot.endTime : '-');
  const studentText = (a) => (a.student ? a.student.name + ' (' + (a.student.studentId || '').toUpperCase() + ')' : 'Unknown');

  // ---------- Approve / reject ----------
  async function approve(a, reload) {
    if (!confirm('Approve the request from ' + (a.student ? a.student.name : 'this student') + '?')) return;
    try {
      await api('/doctor/appointments/' + a.id + '/decision', { method: 'PATCH', body: { decision: 'approve' } });
      toast('Request approved', 'success');
    } catch (err) { toast(errText(err), 'error'); }
    reload();
  }

  function reject(a, reload) {
    formModal('Reject request', [
      { name: 'remark', label: 'Message to the student (optional)', type: 'textarea', hint: 'For example: please book a later slot' },
    ], 'Reject request', async (v) => {
      await api('/doctor/appointments/' + a.id + '/decision', { method: 'PATCH', body: { decision: 'reject', remark: v.remark } });
      toast('Request rejected', 'success');
      reload();
    });
  }

  // ---------- Consultation, history, bed-rest notice ----------
  function noticeFields() {
    return [
      { name: 'reasonCategory', label: 'Reason category (shared with the coordinator)', value: 'illness', options: CATEGORIES,
        hint: 'Only this category, the duration and the start date are sent. Diagnosis and notes are never shared.' },
      { name: 'restDays', label: 'Rest duration (days)', type: 'number', value: '1', min: 1 },
      { name: 'startDate', label: 'Rest starts on', type: 'date', value: todayLocal(), min: todayLocal() },
    ];
  }

  function parseNotice(v) {
    const days = Number(v.restDays);
    if (!Number.isInteger(days) || days < 1 || days > 30) throw new Error('Rest duration must be a whole number from 1 to 30 days');
    if (!v.startDate) throw new Error('Choose the rest start date');
    return { reasonCategory: v.reasonCategory, restDays: days, startDate: v.startDate };
  }

  function consultModal(a, reload) {
    const fields = [
      { name: 'diagnosis', label: 'Diagnosis', hint: 'Required, 3 to 300 characters' },
      { name: 'notes', label: 'Consultation notes (private)', type: 'textarea', maxlength: 2000 },
      { name: 'prescription', label: 'Prescription (optional)' },
      { name: 'bedRest', label: 'Recommend bed rest?', value: 'no',
        options: [{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes - notify the branch coordinator' }] },
    ].concat(noticeFields());

    formModal('Consultation: ' + studentText(a), fields, 'Save consultation', async (v) => {
      const wantsRest = v.bedRest === 'yes';
      const notice = wantsRest ? parseNotice(v) : null; // validate before saving anything
      await api('/doctor/appointments/' + a.id + '/consultation', {
        method: 'POST', body: { diagnosis: v.diagnosis, notes: v.notes, prescription: v.prescription },
      });
      toast('Consultation saved', 'success');
      if (wantsRest) {
        try {
          await api('/doctor/notices', { method: 'POST', body: Object.assign({ appointmentId: a.id }, notice) });
          toast('Bed-rest notice sent to the branch coordinator', 'success');
        } catch (err) {
          toast('Consultation saved, but the notice failed: ' + errText(err) + ' Use "Bed-rest notice" under All appointments.', 'error');
        }
      }
      reload();
    });
  }

  function noticeModal(a, reload) {
    formModal('Bed-rest notice: ' + studentText(a), noticeFields(), 'Send notice', async (v) => {
      await api('/doctor/notices', { method: 'POST', body: Object.assign({ appointmentId: a.id }, parseNotice(v)) });
      toast('Bed-rest notice sent to the branch coordinator', 'success');
      reload();
    });
  }

  async function showHistory(a) {
    try {
      const data = await api('/doctor/students/' + a.student.id + '/history');
      const items = data.records.length
        ? data.records.map((r) => h('div', { class: 'card' },
            h('strong', {}, new Date(r.visitDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) + (r.doctor ? ' - ' + r.doctor : '')),
            h('p', {}, h('strong', {}, 'Diagnosis: '), r.diagnosis),
            r.notes ? h('p', {}, h('strong', {}, 'Notes: '), r.notes) : null,
            r.prescription ? h('p', {}, h('strong', {}, 'Prescription: '), r.prescription) : null))
        : [h('p', { class: 'muted' }, 'No records yet.')];
      openModal('Medical history: ' + a.student.name, h('div', { class: 'stack' }, items));
    } catch (err) { toast(errText(err), 'error'); }
  }

  // ---------- Tables ----------
  function apptTable(list, mode, reload) {
    if (!list.length) return h('p', { class: 'muted' }, 'Nothing to show.');
    const heads = mode === 'all' ? ['When', 'Student', 'Reason', 'Status', 'Your remark', ''] : ['When', 'Student', 'Reason', ''];
    return h('table', {},
      h('thead', {}, h('tr', {}, heads.map((t) => h('th', {}, t)))),
      h('tbody', {}, list.map((a) => {
        const cells = [h('td', {}, whenText(a)), h('td', {}, studentText(a)), h('td', {}, a.reason)];
        if (mode === 'all') cells.push(h('td', {}, statusBadge(a.status)), h('td', {}, a.doctorRemark || '-'));
        const actions = [];
        if (mode === 'requests') {
          actions.push(h('button', { class: 'btn small', type: 'button', onclick: () => approve(a, reload) }, 'Approve'));
          actions.push(h('button', { class: 'btn danger small', type: 'button', onclick: () => reject(a, reload) }, 'Reject'));
        }
        if (mode === 'consult') {
          actions.push(h('button', { class: 'btn small', type: 'button', onclick: () => consultModal(a, reload) }, 'Record consultation'));
        }
        if (mode === 'all' && a.status === 'completed') {
          actions.push(h('button', { class: 'btn secondary small', type: 'button', onclick: () => noticeModal(a, reload) }, 'Bed-rest notice'));
        }
        if (mode !== 'requests' && a.student) {
          actions.push(h('button', { class: 'btn secondary small', type: 'button', onclick: () => showHistory(a) }, 'History'));
        }
        cells.push(h('td', { class: 'actions' }, actions));
        return h('tr', {}, cells);
      }))
    );
  }

  async function renderRequests() {
    const reload = () => showTab('requests');
    const data = await api('/doctor/appointments?status=pending');
    view.replaceChildren(
      h('h2', {}, 'Appointment requests'),
      h('p', { class: 'muted' }, 'Pending requests from students. Approving confirms the slot; rejecting frees it again.'),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, apptTable(data.appointments, 'requests', reload)))
    );
  }

  async function renderConsult() {
    const reload = () => showTab('consult');
    const data = await api('/doctor/appointments?status=approved');
    view.replaceChildren(
      h('h2', {}, 'Students to consult'),
      h('p', { class: 'muted' }, 'Approved appointments. After examining the student, record the consultation here. You can recommend bed rest in the same step.'),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, apptTable(data.appointments, 'consult', reload)))
    );
  }

  async function renderAll() {
    const select = h('select', { class: 'input search' },
      [['', 'All statuses'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['completed', 'Completed'], ['cancelled', 'Cancelled']]
        .map(([v, t]) => h('option', { value: v }, t)));
    const box = h('div', { class: 'table-wrap' });
    async function load() {
      const data = await api('/doctor/appointments' + (select.value ? '?status=' + select.value : ''));
      box.replaceChildren(apptTable(data.appointments, 'all', load));
    }
    select.addEventListener('change', () => load().catch((e) => toast(errText(e), 'error')));
    view.replaceChildren(h('h2', {}, 'All appointments'), h('div', { class: 'toolbar' }, select), h('div', { class: 'card' }, box));
    await load();
  }

  // ---------- Notices sent ----------
  async function renderNotices() {
    const data = await api('/doctor/notices');
    const table = data.notices.length
      ? h('table', {},
          h('thead', {}, h('tr', {}, ['Sent', 'Student', 'Reason', 'Days', 'From', 'Coordinator', 'Status'].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.notices.map((n) => h('tr', {},
            h('td', {}, new Date(n.sentAt).toLocaleDateString()),
            h('td', {}, n.studentName + ' (' + n.studentId.toUpperCase() + ')'),
            h('td', {}, catLabel(n.reasonCategory)),
            h('td', {}, n.restDays),
            h('td', {}, fmtDate(n.startDate)),
            h('td', {}, n.coordinator || '-'),
            h('td', {}, h('span', { class: 'badge ' + (n.status === 'acknowledged' ? 'ok' : 'warn') }, n.status))
          ))))
      : h('p', { class: 'muted' }, 'No notices sent yet.');
    view.replaceChildren(
      h('h2', {}, 'Bed-rest notices sent'),
      h('p', { class: 'muted' }, 'Coordinators see only the student name, ID, branch, reason category, duration and start date.'),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, table))
    );
  }

  // ---------- Availability ----------
  async function removeSlot(s, reload) {
    if (!confirm('Remove the slot on ' + fmtDate(s.date) + ' at ' + s.startTime + '?')) return;
    try {
      await api('/doctor/slots/' + s.id, { method: 'DELETE' });
      toast('Slot removed', 'success');
    } catch (err) { toast(errText(err), 'error'); }
    reload();
  }

  function addSlots(reload) {
    formModal('Add availability', [
      { name: 'date', label: 'Date', type: 'date', min: todayLocal() },
      { name: 'startTime', label: 'From', type: 'time', value: '09:00' },
      { name: 'endTime', label: 'To', type: 'time', value: '12:00', hint: 'The window is cut into slots using the length set by the administrator' },
    ], 'Create slots', async (v) => {
      const r = await api('/doctor/slots', { method: 'POST', body: v });
      toast(r.created + ' slot(s) created' + (r.skipped ? ', ' + r.skipped + ' skipped (overlap or already passed)' : ''), 'success');
      reload();
    });
  }

  async function renderSlots() {
    const reload = () => showTab('slots');
    const data = await api('/doctor/slots');
    const table = data.slots.length
      ? h('table', {},
          h('thead', {}, h('tr', {}, ['Date', 'Time', 'Status', ''].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.slots.map((s) => h('tr', {},
            h('td', {}, fmtDate(s.date)),
            h('td', {}, s.startTime + ' - ' + s.endTime),
            h('td', {}, statusBadge(s.status)),
            h('td', { class: 'actions' }, s.status === 'open'
              ? h('button', { class: 'btn secondary small', type: 'button', onclick: () => removeSlot(s, reload) }, 'Remove')
              : null)
          ))))
      : h('p', { class: 'muted' }, 'No upcoming slots. Add your availability so students can request appointments.');

    view.replaceChildren(
      h('h2', {}, 'My availability'),
      h('div', { class: 'toolbar' },
        h('p', { class: 'muted' }, 'Open = free, Held = a student has requested it, Booked = approved.'),
        h('button', { class: 'btn', type: 'button', onclick: () => addSlots(reload) }, 'Add availability')),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, table))
    );
  }

  showTab('requests');
})();
