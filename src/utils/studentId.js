const DEFAULT_PATTERN = '^20\\d{2}[a-z]{2,5}\\d{3}$';

function getPattern() {
  try {
    return new RegExp(process.env.STUDENT_ID_REGEX || DEFAULT_PATTERN);
  } catch (err) {
    return new RegExp(DEFAULT_PATTERN);
  }
}

// Returns { valid, message } or { valid, studentId, admissionYear, branchCode, roll }
function validateStudentId(raw) {
  const msg = 'Student ID must look like 2023bit018 (year + branch + roll number)';
  if (typeof raw !== 'string') return { valid: false, message: msg };

  const id = raw.trim().toLowerCase();
  if (!getPattern().test(id)) return { valid: false, message: msg };

  const parts = id.match(/^(\d{4})([a-z]+)(\d+)$/);
  if (!parts) return { valid: false, message: msg };

  const admissionYear = Number(parts[1]);
  const currentYear = new Date().getFullYear();
  if (admissionYear < 2000 || admissionYear > currentYear) {
    return { valid: false, message: 'Admission year in the ID is not valid' };
  }

  return { valid: true, studentId: id, admissionYear, branchCode: parts[2], roll: parts[3] };
}

module.exports = { validateStudentId };
