(function () {
  const me = initPage('doctor');
  if (!me) return;

  const view = document.getElementById('view');
  const tabButtons = document.querySelectorAll('[data-tab]');
  const views = { requests: renderRequests, all: renderAll, slots: renderSlots };

  function showTab(name) {
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    view.replaceChildren(h('p', { class: 'muted' }, 'Loading...'));
    views[name]().catch((err) => view.replaceChildren(h('div', { class: 'alert error' }, errText(err))));
  }
  tabButtons.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));

  const whenText = (a) => (a.slot ? fmtDate(a.slot.date) + ', ' + a.slot.startTime + ' - ' + a.slot.endTime : '-');
  const studentText = (a) => (a.student ? a.student.name + ' (' + (a.student.studentId || '').toUpperCase() + ')' : 'Unknown');

  // ---------- Requests ----------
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

  function apptTable(list, mode, reload) {
    if (!list.length) return h('p', { class: 'muted' }, 'Nothing to show.');
    const heads = mode === 'requests' ? ['When', 'Student', 'Reason', ''] : ['When', 'Student', 'Reason', 'Status', 'Your remark'];
    return h('table', {},
      h('thead', {}, h('tr', {}, heads.map((t) => h('th', {}, t)))),
      h('tbody', {}, list.map((a) => h('tr', {},
        h('td', {}, whenText(a)),
        h('td', {}, studentText(a)),
        h('td', {}, a.reason),
        mode === 'requests'
          ? h('td', { class: 'actions' },
              h('button', { class: 'btn small', type: 'button', onclick: () => approve(a, reload) }, 'Approve'),
              h('button', { class: 'btn danger small', type: 'button', onclick: () => reject(a, reload) }, 'Reject'))
          : [h('td', {}, statusBadge(a.status)), h('td', {}, a.doctorRemark || '-')]
      )))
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
