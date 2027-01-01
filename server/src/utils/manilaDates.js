const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const VALID_PERIODS = ["day", "week", "month", "year", "date"];

export function manilaDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function parseCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

function manilaMidnight(date) {
  return new Date(date.getTime() - MANILA_OFFSET_MS);
}

export function getManilaReportRange(period, dateValue) {
  if (!VALID_PERIODS.includes(period)) return { error: "Period must be day, week, month, year or date." };
  const selectedDate = parseCalendarDate(dateValue);
  if (!selectedDate) return { error: "Date must be a valid YYYY-MM-DD calendar date." };

  let startDate;
  let endDate;
  const year = selectedDate.getUTCFullYear();
  const month = selectedDate.getUTCMonth();
  const day = selectedDate.getUTCDate();

  if (period === "week") {
    const mondayOffset = (selectedDate.getUTCDay() + 6) % 7;
    startDate = new Date(Date.UTC(year, month, day - mondayOffset));
    endDate = new Date(startDate.getTime() + 7 * DAY_MS);
  } else if (period === "month") {
    startDate = new Date(Date.UTC(year, month, 1));
    endDate = new Date(Date.UTC(year, month + 1, 1));
  } else if (period === "year") {
    startDate = new Date(Date.UTC(year, 0, 1));
    endDate = new Date(Date.UTC(year + 1, 0, 1));
  } else {
    startDate = selectedDate;
    endDate = new Date(startDate.getTime() + DAY_MS);
  }

  return {
    start: manilaMidnight(startDate),
    end: manilaMidnight(endDate),
  };
}
