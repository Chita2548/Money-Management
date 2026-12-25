/**
 * Local-timezone date helpers (avoids UTC off-by-one bugs with YYYY-MM-DD strings).
 */

export function formatLocalDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayLocalStr() {
  return formatLocalDate(new Date());
}

export function parseLocalDate(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function monthKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function getMonthRange(baseDate = new Date()) {
  const start = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
  const end = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0);
  return { from: formatLocalDate(start), to: formatLocalDate(end) };
}

export function getLastMonthRange(baseDate = new Date()) {
  const start = new Date(baseDate.getFullYear(), baseDate.getMonth() - 1, 1);
  const end = new Date(baseDate.getFullYear(), baseDate.getMonth(), 0);
  return { from: formatLocalDate(start), to: formatLocalDate(end) };
}

export function getLastNDaysRange(days, baseDate = new Date()) {
  const end = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));
  return { from: formatLocalDate(start), to: formatLocalDate(end) };
}

const THAI_SHORT_MONTHS = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

export function formatThaiShortDate(dateStr) {
  const d = parseLocalDate(dateStr);
  if (!d) return dateStr || "-";
  const day = d.getDate();
  const mon = THAI_SHORT_MONTHS[d.getMonth()];
  const beShort = String(d.getFullYear() + 543).slice(-2);
  return `${day} ${mon} ${beShort}`;
}

export function expandFixedCosts(fixedCosts, start, end) {
  if (!start || !end || start > end) return [];
  const rows = [];
  const startMonthCursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const endMonth = monthKey(end);

  for (const fc of fixedCosts) {
    if (fc.active === false) continue;

    const freq = fc.frequency || "monthly";
    const fcStart = fc.startDate ? parseLocalDate(fc.startDate) : null;
    const fcEnd = fc.endDate ? parseLocalDate(fc.endDate) : null;
    if (fcStart) fcStart.setHours(0, 0, 0, 0);
    if (fcEnd) fcEnd.setHours(23, 59, 59, 999);

    const isInFcRange = (date) => {
      if (fcStart && date < fcStart) return false;
      if (fcEnd && date > fcEnd) return false;
      return true;
    };

    if (freq === "monthly") {
      const cursor = new Date(startMonthCursor);
      while (monthKey(cursor) <= endMonth) {
        const maxDay = daysInMonth(cursor.getFullYear(), cursor.getMonth());
        const day = Math.min(Math.max(1, Number(fc.payDay || 1)), maxDay);
        const date = new Date(cursor.getFullYear(), cursor.getMonth(), day);
        if (date >= start && date <= end && isInFcRange(date)) {
          rows.push({
            id: `fix:${fc.id}:${formatLocalDate(date)}`,
            fixedId: fc.id,
            date: formatLocalDate(date),
            type: "expense",
            category: fc.category || "บิลประจำ",
            note: `${fc.name} (Fix · รายเดือน)`,
            amount: Number(fc.amount || 0),
            isFixed: true,
          });
        }
        cursor.setMonth(cursor.getMonth() + 1, 1);
      }
    } else {
      // weekly: weeklyDay 1..7 => JS getDay 1..6,0
      const jsDay = Number(fc.weeklyDay || 1) % 7;
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      while (d.getDay() !== jsDay) d.setDate(d.getDate() + 1);
      while (d <= end) {
        if (isInFcRange(d)) {
          rows.push({
            id: `fix:${fc.id}:${formatLocalDate(d)}`,
            fixedId: fc.id,
            date: formatLocalDate(d),
            type: "expense",
            category: fc.category || "บิลประจำ",
            note: `${fc.name} (Fix · รายสัปดาห์)`,
            amount: Number(fc.amount || 0),
            isFixed: true,
          });
        }
        d.setDate(d.getDate() + 7);
      }
    }
  }
  return rows;
}
