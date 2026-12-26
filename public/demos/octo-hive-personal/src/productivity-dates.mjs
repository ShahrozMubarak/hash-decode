// Gemini Pro date helpers, reviewed and scoped to explicit local task creation. Original source SHA256 a3bdcb2d…
/**
 * Local-first productivity date, routine occurrence, and calendar grid utilities.
 * Pure functions only. All dates are local civil calendar strings in YYYY-MM-DD format.
 * Zero UTC conversion for date-only math or display.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Returns true if the given integer year is a Gregorian leap year.
 * @param {number} year
 * @returns {boolean}
 */
export function isLeapYear(year) {
  return Number.isInteger(year) && ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0);
}

/**
 * Returns the number of days in a month (1-based: 1 = Jan, 12 = Dec).
 * @param {number} year
 * @param {number} month
 * @returns {number}
 */
export function daysInMonth(year, month) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid year/month: ${year}-${month}`);
  }
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/**
 * Strictly validates a civil date string (YYYY-MM-DD) including leap years and month lengths.
 * @param {unknown} dateStr
 * @returns {boolean}
 */
export function isValidDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const match = DATE_RE.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12) return false;
  return day >= 1 && day <= daysInMonth(year, month);
}

/**
 * Parses a validated YYYY-MM-DD string into integer parts.
 * @param {string} dateStr
 * @returns {{ year: number, month: number, day: number }}
 */
export function parseDate(dateStr) {
  if (!isValidDate(dateStr)) {
    throw new TypeError(`Invalid civil date string: ${String(dateStr)}`);
  }
  return {
    year: Number(dateStr.slice(0, 4)),
    month: Number(dateStr.slice(5, 7)),
    day: Number(dateStr.slice(8, 10)),
  };
}

/**
 * Formats integer year, month (1-12), and day (1-31) as YYYY-MM-DD.
 * @param {number} year
 * @param {number} month
 * @param {number} day
 * @returns {string}
 */
export function formatDate(year, month, day) {
  const str = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  if (!isValidDate(str)) {
    throw new RangeError(`Invalid date components: ${str}`);
  }
  return str;
}

/**
 * Converts a local Date instance to a civil YYYY-MM-DD string using local getters only.
 * @param {Date} date
 * @returns {string}
 */
export function toLocalDateString(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('Expected a valid Date instance');
  }
  return formatDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/**
 * Converts a civil date to an integer epoch day count using pure integer Gregorian math.
 * @param {string} dateStr
 * @returns {number}
 */
function toEpochDay(dateStr) {
  const { year, month, day } = parseDate(dateStr);
  const adjY = month <= 2 ? year - 1 : year;
  const era = Math.floor(adjY / 400);
  const yoe = adjY - era * 400;
  const adjM = month > 2 ? month - 3 : month + 9;
  const doy = Math.floor((153 * adjM + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/**
 * Converts an integer epoch day count back to YYYY-MM-DD.
 * @param {number} epochDay
 * @returns {string}
 */
function fromEpochDay(epochDay) {
  const z = epochDay + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const year = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  return formatDate(month <= 2 ? year + 1 : year, month, day);
}

/**
 * Adds a signed integer number of days to a civil date string.
 * @param {string} dateStr
 * @param {number} days
 * @returns {string}
 */
export function addDays(dateStr, days) {
  if (!Number.isInteger(days)) {
    throw new TypeError(`days must be an integer, got ${days}`);
  }
  return fromEpochDay(toEpochDay(dateStr) + days);
}

/**
 * Compares two YYYY-MM-DD strings lexicographically (-1, 0, or 1).
 * @param {string} a
 * @param {string} b
 * @returns {-1 | 0 | 1}
 */
export function compareDates(a, b) {
  parseDate(a);
  parseDate(b);
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Returns the ISO weekday (1 = Monday, ..., 7 = Sunday) for a civil date string.
 * @param {string} dateStr
 * @returns {1 | 2 | 3 | 4 | 5 | 6 | 7}
 */
export function getWeekdayISO(dateStr) {
  const epochDay = toEpochDay(dateStr);
  // 1970-01-01 (epochDay 0) was Thursday (4)
  return (((epochDay + 3) % 7) + 7) % 7 + 1;
}

/**
 * Builds a deterministic, stable occurrence ID for a routine template and civil date.
 * @param {string} routineId
 * @param {string} dateStr
 * @returns {string}
 */
export function makeOccurrenceId(routineId, dateStr) {
  if (typeof routineId !== 'string' || routineId.trim() === '') {
    throw new TypeError('routineId must be a non-empty string');
  }
  parseDate(dateStr);
  return `${routineId.trim()}::${dateStr}`;
}

/**
 * Normalizes and validates a weekly routine template's ISO weekdays (1=Mon..7=Sun).
 * @param {number[]} weekdays
 * @returns {number[]} Sorted unique array of ISO weekdays.
 */
export function normalizeWeekdays(weekdays) {
  if (!Array.isArray(weekdays) || weekdays.length === 0) {
    throw new TypeError('weekdays must be a non-empty array of ISO integers (1..7)');
  }
  const unique = new Set();
  for (const d of weekdays) {
    if (!Number.isInteger(d) || d < 1 || d > 7) {
      throw new RangeError(`Invalid ISO weekday: ${d} (expected 1..7)`);
    }
    unique.add(d);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

/**
 * Generates a Monday-first calendar month grid (whole weeks; padded to at least five full weeks)
 * populated directly from existing tasks' `dueDate` fields (no separate event store).
 *
 * @typedef {Object} CalendarCell
 * @property {string} date - Civil YYYY-MM-DD
 * @property {number} day - Day of month (1..31)
 * @property {boolean} inCurrentMonth
 * @property {boolean} isToday
 * @property {1 | 2 | 3 | 4 | 5 | 6 | 7} weekdayISO - 1=Mon..7=Sun
 * @property {Array<{ id: string, dueDate: string, [key: string]: any }>} tasks
 *
 * @param {number} year - Full year (e.g. 2026)
 * @param {number} month - 1-based month (1 = Jan, 12 = Dec)
 * @param {Array<{ id: string, dueDate: string }>} [tasks=[]]
 * @param {string | null} [today=null] - Optional civil YYYY-MM-DD to flag `isToday`.
 * @returns {CalendarCell[][]} Array of weeks, each containing 7 Monday-first cells.
 */
export function buildMonthGrid(year, month, tasks = [], today = null) {
  const dim = daysInMonth(year, month);
  if (today !== null) parseDate(today);

  const tasksByDate = new Map();
  for (const task of tasks) {
    if (!task || !isValidDate(task.dueDate)) continue;
    let bucket = tasksByDate.get(task.dueDate);
    if (!bucket) {
      bucket = [];
      tasksByDate.set(task.dueDate, bucket);
    }
    bucket.push(task);
  }

  const firstOfMonth = formatDate(year, month, 1);
  const firstWeekdayISO = getWeekdayISO(firstOfMonth); // 1=Mon..7=Sun
  const leadingDays = firstWeekdayISO - 1;
  const totalCells = Math.max(35, Math.ceil((leadingDays + dim) / 7) * 7);
  const gridStart = addDays(firstOfMonth, -leadingDays);

  const weeks = [];
  for (let i = 0; i < totalCells; i += 7) {
    const week = [];
    for (let j = 0; j < 7; j++) {
      const date = addDays(gridStart, i + j);
      const parts = parseDate(date);
      week.push({
        date,
        day: parts.day,
        inCurrentMonth: parts.year === year && parts.month === month,
        isToday: today !== null && date === today,
        weekdayISO: /** @type {1|2|3|4|5|6|7} */ (j + 1),
        tasks: tasksByDate.get(date) ?? [],
      });
    }
    weeks.push(week);
  }

  return weeks;
}
