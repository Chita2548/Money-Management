import { supabase } from "../lib/supabase";
import { DEFAULT_CATEGORIES } from "./storage";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ensureUuid(id) {
  return typeof id === "string" && UUID_REGEX.test(id) ? id : crypto.randomUUID();
}

function mapTxFromDb(row) {
  return {
    id: row.id,
    date: row.date,
    type: row.type,
    category: row.category,
    amount: Number(row.amount || 0),
    note: row.note || "",
  };
}

function mapFixedFromDb(row) {
  return {
    id: row.id,
    name: row.name,
    amount: Number(row.amount || 0),
    frequency: row.frequency || "monthly",
    payDay: Number(row.pay_day || 1),
    weeklyDay: Number(row.weekly_day || 1),
    category: row.category || "บิลประจำ",
    active: row.active !== false,
  };
}

export async function fetchCloudData(userId) {
  const [txRes, fcRes, settingsRes] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, date, type, category, amount, note")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("fixed_costs")
      .select("id, name, amount, frequency, pay_day, weekly_day, category, active")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("user_settings")
      .select("categories")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  if (txRes.error) throw txRes.error;
  if (fcRes.error) throw fcRes.error;
  if (settingsRes.error) throw settingsRes.error;

  const categories =
    settingsRes.data?.categories?.length > 0
      ? settingsRes.data.categories
      : [...DEFAULT_CATEGORIES];

  // Create default settings row lazily on first sign-in
  if (!settingsRes.data) {
    await supabase.from("user_settings").upsert({
      user_id: userId,
      categories,
    });
  }

  return {
    transactions: (txRes.data || []).map(mapTxFromDb),
    fixedCosts: (fcRes.data || []).map(mapFixedFromDb),
    categories,
  };
}

export async function insertCloudTransaction(userId, tx) {
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      id: ensureUuid(tx.id),
      user_id: userId,
      date: tx.date,
      type: tx.type,
      category: tx.category,
      amount: Number(tx.amount),
      note: tx.note || "",
    })
    .select("id, date, type, category, amount, note")
    .single();
  if (error) throw error;
  return mapTxFromDb(data);
}

export async function updateCloudTransaction(userId, id, changes) {
  const payload = {};
  if (changes.date !== undefined) payload.date = changes.date;
  if (changes.type !== undefined) payload.type = changes.type;
  if (changes.category !== undefined) payload.category = changes.category;
  if (changes.amount !== undefined) payload.amount = Number(changes.amount);
  if (changes.note !== undefined) payload.note = changes.note || "";

  const { error } = await supabase
    .from("transactions")
    .update(payload)
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteCloudTransaction(userId, id) {
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function insertCloudFixedCost(userId, fc) {
  const { data, error } = await supabase
    .from("fixed_costs")
    .insert({
      id: ensureUuid(fc.id),
      user_id: userId,
      name: fc.name.trim(),
      amount: Number(fc.amount),
      frequency: fc.frequency || "monthly",
      pay_day: Number(fc.payDay || 1),
      weekly_day: Number(fc.weeklyDay || 1),
      category: fc.category || "บิลประจำ",
      active: fc.active !== false,
    })
    .select("id, name, amount, frequency, pay_day, weekly_day, category, active")
    .single();
  if (error) throw error;
  return mapFixedFromDb(data);
}

export async function updateCloudFixedCost(userId, id, changes) {
  const payload = {};
  if (changes.name !== undefined) payload.name = String(changes.name).trim();
  if (changes.amount !== undefined) payload.amount = Number(changes.amount);
  if (changes.frequency !== undefined) payload.frequency = changes.frequency;
  if (changes.payDay !== undefined) payload.pay_day = Number(changes.payDay);
  if (changes.weeklyDay !== undefined) payload.weekly_day = Number(changes.weeklyDay);
  if (changes.category !== undefined) payload.category = changes.category;
  if (changes.active !== undefined) payload.active = Boolean(changes.active);

  const { error } = await supabase
    .from("fixed_costs")
    .update(payload)
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteCloudFixedCost(userId, id) {
  const { error } = await supabase
    .from("fixed_costs")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function saveCloudCategories(userId, categories, renameMap = {}) {
  const { error: settingsErr } = await supabase.from("user_settings").upsert({
    user_id: userId,
    categories,
  });
  if (settingsErr) throw settingsErr;

  for (const [oldName, newName] of Object.entries(renameMap)) {
    const [txErr, fcErr] = await Promise.all([
      supabase
        .from("transactions")
        .update({ category: newName })
        .eq("user_id", userId)
        .eq("category", oldName),
      supabase
        .from("fixed_costs")
        .update({ category: newName })
        .eq("user_id", userId)
        .eq("category", oldName),
    ]);
    if (txErr.error) throw txErr.error;
    if (fcErr.error) throw fcErr.error;
  }
}

export async function clearAllCloudData(userId) {
  const [txRes, fcRes, settingsRes] = await Promise.all([
    supabase.from("transactions").delete().eq("user_id", userId),
    supabase.from("fixed_costs").delete().eq("user_id", userId),
    supabase.from("user_settings").upsert({
      user_id: userId,
      categories: [...DEFAULT_CATEGORIES],
    }),
  ]);
  if (txRes.error) throw txRes.error;
  if (fcRes.error) throw fcRes.error;
  if (settingsRes.error) throw settingsRes.error;
}

export async function replaceAllCloudData(userId, data) {
  // Wipe existing user rows first
  const [delTx, delFc] = await Promise.all([
    supabase.from("transactions").delete().eq("user_id", userId),
    supabase.from("fixed_costs").delete().eq("user_id", userId),
  ]);
  if (delTx.error) throw delTx.error;
  if (delFc.error) throw delFc.error;

  const txRows = (data.transactions || []).map((tx) => ({
    id: ensureUuid(tx.id),
    user_id: userId,
    date: tx.date,
    type: tx.type === "income" ? "income" : "expense",
    category: tx.category || "ทั่วไป",
    amount: Math.max(0.01, Number(tx.amount || 0)),
    note: tx.note || "",
  }));

  const fcRows = (data.fixedCosts || []).map((fc) => ({
    id: ensureUuid(fc.id),
    user_id: userId,
    name: String(fc.name || "รายจ่ายประจำ").trim(),
    amount: Math.max(0.01, Number(fc.amount || 0)),
    frequency: fc.frequency === "weekly" ? "weekly" : "monthly",
    pay_day: Math.min(31, Math.max(1, Number(fc.payDay || 1))),
    weekly_day: Math.min(7, Math.max(1, Number(fc.weeklyDay || 1))),
    category: fc.category || "บิลประจำ",
    active: fc.active !== false,
  }));

  const categories =
    data.categories?.length > 0 ? data.categories : [...DEFAULT_CATEGORIES];

  if (txRows.length > 0) {
    const { error } = await supabase.from("transactions").insert(txRows);
    if (error) throw error;
  }
  if (fcRows.length > 0) {
    const { error } = await supabase.from("fixed_costs").insert(fcRows);
    if (error) throw error;
  }
  const { error: settingsErr } = await supabase.from("user_settings").upsert({
    user_id: userId,
    categories,
  });
  if (settingsErr) throw settingsErr;

  return fetchCloudData(userId);
}
