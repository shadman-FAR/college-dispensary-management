(function () {
  const me = initPage('coordinator');
  if (!me) return;

  const view = document.getElementById('view');
  const CAT = { illness: 'Illness', injury: 'Injury', 'post-procedure': 'Recovery after a procedure', other: 'Other' };

  async function ack(n) {
    try {
      await api('/coordinator/notices/' + n.id + '/acknowledge', { method: 'PATCH' });
      toast('Marked as acknowledged', 'success');
    } catch (err) { toast(errText(err), 'error'); }
    load();
  }

  async function load() {
    const data = await api('/coordinator/notices');
    const table = data.notices.length
      ? h('table', {},
          h('thead', {}, h('tr', {}, ['Received', 'Student', 'Branch', 'Reason', 'Rest', 'From', 'Status', ''].map((t) => h('th', {}, t)))),
          h('tbody', {}, data.notices.map((n) => h('tr', {},
            h('td', {}, new Date(n.sentAt).toLocaleDateString()),
            h('td', {}, n.studentName + ' (' + n.studentId.toUpperCase() + ')'),
            h('td', {}, n.branchCode.toUpperCase()),
            h('td', {}, CAT[n.reasonCategory] || n.reasonCategory),
            h('td', {}, n.restDays + (n.restDays === 1 ? ' day' : ' days')),
            h('td', {}, fmtDate(n.startDate)),
            h('td', {}, h('span', { class: 'badge ' + (n.status === 'acknowledged' ? 'ok' : 'warn') }, n.status)),
            h('td', { class: 'actions' }, n.status === 'sent'
              ? h('button', { class: 'btn small', type: 'button', onclick: () => ack(n) }, 'Acknowledge')
              : null)
          ))))
      : h('p', { class: 'muted' }, 'No notices yet.');

    view.replaceChildren(
      h('h2', {}, 'Bed-rest notices for your branch'),
      h('p', { class: 'muted' }, 'A doctor has advised these students to rest. Please treat this as confidential and use it only to excuse their absence.'),
      h('div', { class: 'card' }, h('div', { class: 'table-wrap' }, table))
    );
  }

  load().catch((err) => view.replaceChildren(h('div', { class: 'alert error' }, errText(err))));
})();
