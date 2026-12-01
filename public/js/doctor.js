(function () {
  const me = initPage('doctor');
  if (!me) return;

  const view = document.getElementById('view');
  const tabButtons = document.querySelectorAll('[data-tab]');
  const views = { requests: renderRequests, undiagnosed: () => renderConsults('approved'), diagnosed: () => renderConsults('completed'), slots: renderSlots, leave: renderLeave, notices: renderNotices };
  let timer = null;

  const CATEGORIES = [
    { value: 'illness', label: 'Illness' }, { value: 'injury', label: 'Injury' },
    { value: 'post-procedure', label: 'Recovery after a procedure' }, { value: 'other', label: 'Other' },
  ];
  const catLabel = (v) => (CATEGORIES.find((c) => c.value === v) || { label: v }).label;

  function showTab(name) {
    clearInterval(timer);
    tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    view.replaceChildren(h('p', { class: 'muted' }, 'Loading...'));
    views[name]().catch((err) => view.replaceChildren(h('div', { class: 'alert error' }, errText(err))));
  }
  tabButtons.forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));

  const whenText = (a) => (a.slot ? fmtDate(a.slot.date) + ', ' + a.slot.startTime + ' - ' + a.slot.endTime : '-');
  const studentText = (a) => (a.student ? a.student.name + ' (' + (a.student.studentId || '').toUpperCase() + ')' : 'Unknown');
  const slotKey = (a) => (a.slot ? a.slot.date + a.slot.startTime : '');

  // In-page confirmation (works even if the browser blocks pop-up dialogs)
  function confirmBox(message, yesText, onYes) {
    let close;
    const yes = h('button', { class: 'btn', type: 'button', onclick: async () => { yes.disabled = true; close(); await onYes(); } }, yesText);
    const no = h('button', { class: 'btn secondary', type: 'button', onclick: () => close() }, 'Cancel');
    close = openModal('Please confirm', h('div', {}, h('p', {}, message), h('div', { class: 'form-actions' }, no, yes)));
  }

  // ---------- Approve / reject ----------
  function approve(a, reload) {
    confirmBox('Approve the request from ' + studentText(a) + ' for ' + whenText(a) + '?', 'Approve', async () => {
      try {
        await api('/doctor/appointments/' + a.id + '/decision', { method: 'PATCH', body: { decision: 'approve' } });
        toast('Request approved', 'success');
      } catch (err) { toast(errText(err), 'error'); }
      reload();
    });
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

  // ---------- Consultation and bed-rest notice ----------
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
  async function sendNotice(a, notice) {
    const r = await api('/doctor/notices', { method: 'POST', body: Object.assign({ appointmentId: a.id }, notice) });
    toast('Bed-rest notice sent to the coordinator' + (r.notice.emailSent ? ' (email sent)' : '') + (r.notice.studentEmailSent ? '. Student emailed too.' : ''), 'success');
  }
  function consultModal(a, reload) {
    const fields = [
      { name: 'diagnosis', label: 'Diagnosis', hint: 'Required, 3 to 300 characters' },
      { name: 'notes', label: 'Consultation notes (private)', type: 'textarea', maxlength: 2000 },
      { name: 'prescription', label: 'Prescription (optional)' },
      { name: 'bedRest', label: 'Recommend bed rest?', value: 'no',
        options: [{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes - notify the branch coordinator and student' }] },
    ].concat(noticeFields());
    formModal('Consultation: ' + studentText(a), fields, 'Save consultation', async (v) => {
      const wantsRest = v.bedRest === 'yes';
      const notice = wantsRest ? parseNotice(v) : null;
      await api('/doctor/appointments/' + a.id + '/consultation', { method: 'POST', body: { diagnosis: v.diagnosis, notes: v.notes, prescription: v.prescription } });
      toast('Consultation saved', 'success');
      if (wantsRest) {
        try { await sendNotice(a, notice); }
        catch (err) { toast('Consultation saved, but the notice failed: ' + errText(err) + ' Use "Bed-rest notice" under Diagnosed.', 'error'); }
      }
      reload();
    });
  }
  function noticeModal(a, reload) {
    formModal('Bed-rest notice: ' + studentText(a), noticeFields(), 'Send notice', async (v) => {
      await sendNotice(a, parseNotice(v));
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
    const heads = mode === 'requests' ? ['When', 'Student', 'Reason', ''] : ['When', 'Student', 'Reason', 'Status', ''];
    const sorted = list.slice().sort((x, y) => slotKey(x).localeCompare(slotKey(y)));
    return h('table', {},
      h('thead', {}, h('tr', {}, heads.map((t) => h('th', {}, t)))),
      h('tbody', {}, sorted.map((a) => {
        const cells = [h('td', {}, whenText(a)), h('td', {}, studentText(a)), h('td', {}, a.reason)];
        const actions = [];
        if (mode === 'requests') {
          actions.push(h('button', { class: 'btn small', type: 'button', onclick: () => approve(a, reload) }, 'Accept'));
          actions.push(h('button', { class: 'btn danger small', type: 'button', onclick: () => reject(a, reload) }, 'Reject'));
        } else {
          const diagnosed = mode === 'completed';
          cells.push(h('td', {}, h('span', { class: 'badge ' + (diagnosed ? 'ok' : 'warn') }, diagnosed ? 'Diagnosed' : 'Not diagnosed')));
          if (!diagnosed) actions.push(h('button', { class: 'btn small', type: 'button', onclick: () => consultModal(a, reload) }, 'Record consultation'));
          if (diagnosed) actions.push(h('button', { class: 'btn secondary small', type: 'button', onclick: () => noticeModal(a, reload) }, 'Bed-rest notice'));
          if (a.student) actions.push(h('button', { class: 'btn secondary small', type: 'button', onclick: () => showHistory(a) }, 'History'));
        }
        cells.push(h('td', { class: 'actions' }, actions));
        return h('tr', {}, cells);
      }))
    );
  }

  async function renderRequests() {
    const box = h('div', { class: 'table-wrap' });
    async function load() {
      const data = await api('/doctor/appointments?status=pending');
      box.replaceChildren(apptTable(data.appointments, 'requests', load));
    }
    view.replaceChildren(
      h('h2', {}, 'Appointment requests'),
      h('div', { class: 'toolbar' },
        h('p', { class: 'muted' }, 'Pending requests from students. This list refreshes every 30 seconds.'),
        h('button', { class: 'btn secondary small', type: 'button', onclick: () => load().catch((e) => toast(errText(e), 'error')) }, 'Refresh')),
      h('div', { class: 'card' }, box));
    await load();
    timer = setInterval(() => { if (!document.querySelector('.modal-overlay')) load().catch(() => {}); }, 30000);
  }

  async function renderConsults(status) {
    const diagnosed = status === 'completed';
    const reload = () => showTab(diagnosed ? 'diagnosed' : 'undiagnosed');
    const data = await api('/doctor/appointments?status=' + status);
    view.replaceChildren(
      h('h2', {}, diagnosed ? 'Diagnosed' : 'Not diagnosed'),
      h('p', { class: 'muted' }, diagnosed
        ? 'Visits where the consultation is recorded. You can still send a bed-rest notice from here.'
        : 'Booked appointments, sorted by time. After examining the student, record the consultation. Bed rest can be recommended in the same step.'),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, apptTable(data.appointments, status, reload))));
  }

  // ---------- Availability (one day at a time) ----------
  async function renderSlots() {
    const dateIn = h('input', { type: 'date', class: 'input search', value: todayLocal(), min: todayLocal() });
    const box = h('div', { class: 'card' });
    async function load() {
      const data = await api('/doctor/slots/day?date=' + encodeURIComponent(dateIn.value));
      if (!data.slots.length) { box.replaceChildren(h('p', { class: 'muted' }, 'No slots on this day (Sunday, leave, or none created).')); return; }
      const count = (st) => data.slots.filter((s) => s.status === st).length;
      box.replaceChildren(
        h('p', { class: 'muted' }, count('open') + ' open, ' + count('booked') + ' booked'),
        h('table', {},
          h('thead', {}, h('tr', {}, ['Time', 'Status', ''].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.slots.map((s) => h('tr', {},
            h('td', {}, s.startTime + ' - ' + s.endTime),
            h('td', {}, statusBadge(s.status)),
            h('td', { class: 'actions' }, s.status === 'open'
              ? h('button', { class: 'btn secondary small', type: 'button', onclick: () => removeSlot(s, load) }, 'Remove') : null))))));
    }
    function removeSlot(s, reload) {
      confirmBox('Remove the slot at ' + s.startTime + '?', 'Remove', async () => {
        try { await api('/doctor/slots/' + s.id, { method: 'DELETE' }); toast('Slot removed', 'success'); }
        catch (err) { toast(errText(err), 'error'); }
        reload();
      });
    }
    function addSlots() {
      formModal('Add extra availability', [
        { name: 'date', label: 'Date', type: 'date', min: todayLocal() },
        { name: 'startTime', label: 'From', type: 'time', value: '09:00' },
        { name: 'endTime', label: 'To', type: 'time', value: '10:00', hint: 'Cut into slots using the length set by the administrator' },
      ], 'Create slots', async (v) => {
        const r = await api('/doctor/slots', { method: 'POST', body: v });
        toast(r.created + ' slot(s) created' + (r.skipped ? ', ' + r.skipped + ' skipped' : ''), 'success');
        load();
      });
    }
    dateIn.addEventListener('change', () => load().catch((e) => toast(errText(e), 'error')));
    view.replaceChildren(
      h('h2', {}, 'My availability'),
      h('div', { class: 'toolbar' },
        h('div', {}, dateIn),
        h('button', { class: 'btn', type: 'button', onclick: addSlots }, 'Add extra slots')),
      h('p', { class: 'muted' }, 'Slots are created automatically from your working hours for the next 14 days (Sundays off). To stay away on some days, request leave.'),
      box);
    await load();
  }

  // ---------- Leave ----------
  async function renderLeave() {
    const data = await api('/doctor/leaves');
    const reload = () => showTab('leave');
    function request() {
      formModal('Request leave', [
        { name: 'fromDate', label: 'From', type: 'date', min: todayLocal(), value: todayLocal() },
        { name: 'toDate', label: 'To', type: 'date', min: todayLocal(), value: todayLocal() },
        { name: 'reason', label: 'Reason', type: 'textarea', maxlength: 200 },
      ], 'Send for approval', async (v) => {
        await api('/doctor/leaves', { method: 'POST', body: v });
        toast('Leave request sent to the administrator', 'success');
        reload();
      });
    }
    function cancel(l) {
      confirmBox('Cancel this leave request?', 'Cancel request', async () => {
        try { await api('/doctor/leaves/' + l.id + '/cancel', { method: 'PATCH' }); toast('Request cancelled', 'success'); }
        catch (err) { toast(errText(err), 'error'); }
        reload();
      });
    }
    const table = data.leaves.length
      ? h('table', {},
          h('thead', {}, h('tr', {}, ['From', 'To', 'Reason', 'Status', 'Admin remark', ''].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.leaves.map((l) => h('tr', {},
            h('td', {}, fmtDate(l.fromDate)), h('td', {}, fmtDate(l.toDate)), h('td', {}, l.reason),
            h('td', {}, statusBadge(l.status)), h('td', {}, l.adminRemark || '-'),
            h('td', { class: 'actions' }, l.status === 'pending'
              ? h('button', { class: 'btn secondary small', type: 'button', onclick: () => cancel(l) }, 'Cancel') : null)))))
      : h('p', { class: 'muted' }, 'No leave requests yet.');
    view.replaceChildren(
      h('h2', {}, 'Leave'),
      h('div', { class: 'toolbar' },
        h('p', { class: 'muted' }, 'Leave starts only after the administrator approves it. Slots and bookings in that period are then cancelled.'),
        h('button', { class: 'btn', type: 'button', onclick: request }, 'Request leave')),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, table)));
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
            h('td', {}, catLabel(n.reasonCategory)), h('td', {}, n.restDays), h('td', {}, fmtDate(n.startDate)),
            h('td', {}, n.coordinator || '-'),
            h('td', {}, h('span', { class: 'badge ' + (n.status === 'acknowledged' ? 'ok' : 'warn') }, n.status))))))
      : h('p', { class: 'muted' }, 'No notices sent yet.');
    view.replaceChildren(
      h('h2', {}, 'Bed-rest notices sent'),
      h('p', { class: 'muted' }, 'Coordinators see only the student name, ID, branch, reason category, duration and start date.'),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, table)));
  }

  showTab('undiagnosed');
})();



