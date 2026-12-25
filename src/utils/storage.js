export const STORAGE_KEY = "mm-data-v1";

export const DEFAULT_CATEGORIES = [
  "ทั่วไป",
  "อาหาร",
  "เดินทาง",
  "บิลจ่าย",
  "บิลประจำ",
  "สุขภาพ",
  "บันเทิง",
  "ช้อปปิ้ง",
  "งาน/รายได้",
];

export function createEmptyData() {
  return {
    transactions: [],
    fixedCosts: [],
    categories: [...DEFAULT_CATEGORIES],
  };
}

export function normalizeAppData(obj) {
  if (!obj || typeof obj !== "object") return createEmptyData();
  const transactions = Array.isArray(obj.transactions) ? obj.transactions : [];
  const fixedCosts = Array.isArray(obj.fixedCosts)
    ? obj.fixedCosts.map((fc) => ({
        ...fc,
        frequency: fc.frequency || "monthly",
        payDay: Number(fc.payDay || 1),
        weeklyDay: Number(fc.weeklyDay || 1),
        amount: Number(fc.amount || 0),
        category: fc.category || "บิลประจำ",
        active: fc.active !== false,
      }))
    : [];

  const categories =
    Array.isArray(obj.categories) && obj.categories.length > 0
      ? obj.categories.map((c) => String(c).trim()).filter(Boolean)
      : [...DEFAULT_CATEGORIES];

  return { transactions, fixedCosts, categories };
}

/**
 * Storage adapter boundary.
 * Currently backed by localStorage; swap these functions with Supabase/API calls
 * when enabling cloud sync across devices.
 */
export function loadAppData() {
  if (typeof window === "undefined") return createEmptyData();
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return createEmptyData();
  try {
    const parsed = JSON.parse(raw);
    return normalizeAppData(parsed);
  } catch (err) {
    console.warn("Failed to parse saved app data from localStorage:", err);
    return createEmptyData();
  }
}

export function saveAppData(data) {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    console.warn("Failed to save app data to localStorage:", err);
    return false;
  }
}

export function validateImportPayload(obj) {
  if (!obj || typeof obj !== "object") return false;
  return Array.isArray(obj.transactions) && Array.isArray(obj.fixedCosts);
}
