(function () {
  const me = initPage('student');
  if (!me) return;

  const view = document.getElementById('view');
  const tabButtons = document.querySelectorAll('[data-tab]');
  const views = { availability: renderAvailability, mine: renderMine, history: renderHistory, notices: renderNotices };

  const CAT = { illness: 'Illness', injury: 'Injury', 'post-procedure': 'Recovery after a procedure', other: 'Other' };
  async function renderNotices() {
    const data = await api('/student/notices');
    const table = data.notices.length
      ? h('table', {},
          h('thead', {}, h('tr', {}, ['Sent', 'Reason', 'Rest', 'From', 'Sent to', 'Status'].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.notices.map((n) => h('tr', {},
            h('td', {}, new Date(n.sentAt).toLocaleDateString()),
            h('td', {}, CAT[n.reasonCategory] || n.reasonCategory),
            h('td', {}, n.restDays + (n.restDays === 1 ? ' day' : ' days')),
            h('td', {}, fmtDate(n.startDate)),
            h('td', {}, n.coordinator || '-'),
            h('td', {}, h('span', { class: 'badge ' + (n.status === 'acknowledged' ? 'ok' : 'warn') }, n.status))
          ))))
      : h('p', { class: 'muted' }, 'No bed-rest notices. You do not need to inform your teachers yourself: the doctor sends the notice for you.');
    view.replaceChildren(
      h('h2', {}, 'Rest notices'),
      h('p', { class: 'muted' }, 'These notices were sent to your branch coordinator. They contain your name, ID, branch, reason category and rest dates only. Your diagnosis and notes are never shared.'),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, table))
    );
  }

  function showTab(name) {
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    view.replaceChildren(h('p', { class: 'muted' }, 'Loading...'));
    views[name]().catch((err) => view.replaceChildren(h('div', { class: 'alert error' }, errText(err))));
  }
  tabButtons.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));

  // ---------- Availability and booking ----------
  function book(slot) {
    const who = slot.doctor ? slot.doctor.name : 'the doctor';
    formModal('Request ' + fmtDate(slot.date) + ', ' + slot.startTime, [
      { name: 'reason', label: 'Reason for visit (with ' + who + ')', type: 'textarea', hint: 'Keep it short. Share only what the doctor needs to plan the visit.' },
    ], 'Send request', async (v) => {
      try {
        await api('/student/appointments', { method: 'POST', body: { slotId: slot.id, reason: v.reason } });
      } catch (err) {
        if (err.status === 409) showTab('availability'); // refresh the list behind the dialog
        throw err;
      }
      toast('Request sent. Track it under My appointments.', 'success');
      showTab('mine');
    });
  }

  function slotTable(slots) {
    if (!slots.length) return h('p', { class: 'muted' }, 'No open slots in the next 14 days. Please check again later.');
    return h('table', {},
      h('thead', {}, h('tr', {}, ['Date', 'Time', 'Doctor', ''].map((t) => h('th', {}, t)))),
      h('tbody', {}, slots.map((s) => h('tr', {},
        h('td', {}, fmtDate(s.date)),
        h('td', {}, s.startTime + ' - ' + s.endTime),
        h('td', {}, s.doctor ? s.doctor.name + (s.doctor.specialization ? ' (' + s.doctor.specialization + ')' : '') : '-'),
        h('td', { class: 'actions' }, h('button', { class: 'btn small', type: 'button', onclick: () => book(s) }, 'Request'))
      )))
    );
  }

  async function renderAvailability() {
    const docs = (await api('/student/doctors')).doctors;
    const select = h('select', { class: 'input search' },
      h('option', { value: '' }, 'All doctors'),
      docs.map((d) => h('option', { value: d.id }, d.name + (d.specialization ? ' - ' + d.specialization : '') + ' (' + d.openSlots + ' open)')));
    const box = h('div', { class: 'table-wrap' });
    async function load() {
      const data = await api('/student/slots' + (select.value ? '?doctor=' + encodeURIComponent(select.value) : ''));
      box.replaceChildren(slotTable(data.slots));
    }
    select.addEventListener('change', () => load().catch((e) => toast(errText(e), 'error')));
    view.replaceChildren(
      h('h2', {}, 'Doctor availability'),
      h('p', { class: 'muted' }, 'Open slots in the next 14 days. A request is only confirmed after the doctor approves it.'),
      h('div', { class: 'toolbar' }, select),
      h('div', { class: 'card' }, box)
    );
    await load();
  }

  // ---------- My appointments ----------
  async function cancelAppt(a) {
    if (!confirm('Cancel this appointment request?')) return;
    try {
      await api('/student/appointments/' + a.id + '/cancel', { method: 'PATCH' });
      toast('Appointment cancelled', 'success');
    } catch (err) { toast(errText(err), 'error'); }
    showTab('mine');
  }

  async function renderMine() {
    const data = await api('/student/appointments');
    const table = data.appointments.length
      ? h('table', {},
          h('thead', {}, h('tr', {}, ['When', 'Doctor', 'Reason', 'Status', 'Doctor message', ''].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.appointments.map((a) => h('tr', {},
            h('td', {}, a.slot ? fmtDate(a.slot.date) + ', ' + a.slot.startTime : '-'),
            h('td', {}, a.doctor ? a.doctor.name : '-'),
            h('td', {}, a.reason),
            h('td', {}, statusBadge(a.status)),
            h('td', {}, a.doctorRemark || '-'),
            h('td', { class: 'actions' }, a.status === 'pending' || a.status === 'approved'
              ? h('button', { class: 'btn secondary small', type: 'button', onclick: () => cancelAppt(a) }, 'Cancel')
              : null)
          ))))
      : h('p', { class: 'muted' }, 'You have no appointments yet. Pick a slot under Doctor availability.');

    view.replaceChildren(
      h('h2', {}, 'My appointments'),
      h('p', { class: 'muted' }, 'Pending = waiting for the doctor. Approved = please come to the dispensary at the time shown.'),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, table))
    );
  }

  // ---------- Medical history ----------
  async function renderHistory() {
    const data = await api('/student/history');
    const cards = data.records.length
      ? data.records.map((r) => h('div', { class: 'card' },
          h('div', { class: 'toolbar' },
            h('strong', {}, new Date(r.visitDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })),
            h('span', { class: 'muted' }, r.doctor || '')),
          h('p', {}, h('strong', {}, 'Diagnosis: '), r.diagnosis),
          r.notes ? h('p', {}, h('strong', {}, 'Notes: '), r.notes) : null,
          r.prescription ? h('p', {}, h('strong', {}, 'Prescription: '), r.prescription) : null))
      : [h('p', { class: 'muted' }, 'No visits are recorded yet.')];

    view.replaceChildren(
      h('h2', {}, 'My medical history'),
      h('p', { class: 'muted' }, 'Only you can see this page. Administrators cannot open medical records.'),
      ...cards
    );
  }

  showTab('availability');
})();

