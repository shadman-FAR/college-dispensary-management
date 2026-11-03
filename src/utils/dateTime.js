const pad = (n) => String(n).padStart(2, '0');

function localDate(d = new Date()) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
function localTime(d = new Date()) {
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
}
function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return localDate(d);
}
function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}
function isValidTime(s) {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}
function toMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}
function fromMinutes(n) {
  return pad(Math.floor(n / 60)) + ':' + pad(n % 60);
}
// Mongo filter: slot starts in the future (date and time are stored as text)
function upcomingFilter() {
  const today = localDate();
  const now = localTime();
  return { $or: [{ date: { $gt: today } }, { date: today, startTime: { $gt: now } }] };
}

module.exports = { localDate, localTime, addDays, isValidDate, isValidTime, toMinutes, fromMinutes, upcomingFilter };
