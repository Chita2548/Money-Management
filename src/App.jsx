import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import AddTransactionForm from "./components/AddTransactionForm.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import Charts from "./components/Charts.jsx";
import TransactionTable from "./components/TransactionTable.jsx";
import CategoryManager from "./components/CategoryManager.jsx";
import AuthGate from "./components/AuthGate.jsx";
import { ThemeProvider } from "./contexts/ThemeContext";
import ThemeSwitcher from "./contexts/ThemeSwitcher.jsx";
import DarkModeToggle from "./contexts/DarkModeToggle.jsx";
import { isSupabaseConfigured, supabase } from "./lib/supabase.js";
import {
  clearAllCloudData,
  deleteCloudFixedCost,
  deleteCloudTransaction,
  fetchCloudData,
  insertCloudFixedCost,
  insertCloudTransaction,
  replaceAllCloudData,
  saveCloudCategories,
  updateCloudFixedCost,
  updateCloudTransaction,
} from "./utils/cloudStorage.js";
import {
  expandFixedCosts,
  formatThaiShortDate,
  getMonthRange,
  parseLocalDate,
} from "./utils/date.js";
import { exportTransactionsToCSV } from "./utils/format.js";
import {
  createEmptyData,
  loadAppData,
  normalizeAppData,
  saveAppData,
  validateImportPayload,
} from "./utils/storage.js";
import {
  showConfirmModal,
  showErrorModal,
  toastError,
  toastSuccess,
} from "./utils/alerts.js";

function AppContent() {
  // Auth state
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [session, setSession] = useState(null);
  const [useOfflineMode, setUseOfflineMode] = useState(!isSupabaseConfigured);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const user = session?.user ?? null;
  const isCloudMode = Boolean(isSupabaseConfigured && user && !useOfflineMode);

  // Lazy init avoids overwriting localStorage with empty state on first render
  const [data, setData] = useState(() => loadAppData());
  const [localBackupCount, setLocalBackupCount] = useState(0);

  const [filters, setFilters] = useState(() => {
    const { from, to } = getMonthRange();
    return { from, to, type: "all", category: "all", keyword: "" };
  });
  const [editingFixedId, setEditingFixedId] = useState(null);
  const [openCatManager, setOpenCatManager] = useState(false);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const dataMenuRef = useRef(null);
  const fileInputRef = useRef(null);

  // Restore persistent Supabase session (survives browser restarts indefinitely)
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!active) return;
      setSession(s);
      if (s?.user) setUseOfflineMode(false);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (nextSession?.user) {
        setUseOfflineMode(false);
      }
      setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load data from Supabase whenever user signs in
  const reloadCloud = useCallback(async (userId) => {
    setCloudLoading(true);
    try {
      const cloudData = await fetchCloudData(userId);
      setData(cloudData);
      const local = loadAppData();
      const count = local.transactions.length + local.fixedCosts.length;
      setLocalBackupCount(count);
    } catch (err) {
      console.error("Failed to fetch Supabase data:", err);
      toastError("โหลดข้อมูลจาก Cloud ไม่สำเร็จ");
    } finally {
      setCloudLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isCloudMode && user?.id) {
      reloadCloud(user.id);
    }
  }, [isCloudMode, user?.id, reloadCloud]);

  // Persist to localStorage only when in offline/local mode
  useEffect(() => {
    if (!isCloudMode) {
      saveAppData(data);
    }
  }, [data, isCloudMode]);

  // Close header data menu when clicking outside
  useEffect(() => {
    if (!dataMenuOpen) return;
    const handleClick = (e) => {
      if (dataMenuRef.current && !dataMenuRef.current.contains(e.target)) {
        setDataMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [dataMenuOpen]);

  const dateRange = useMemo(() => {
    const today = new Date();
    const defaultStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const defaultEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    let start = filters.from ? parseLocalDate(filters.from) : null;
    let end = filters.to ? parseLocalDate(filters.to) : null;

    if (!start && !end) {
      start = defaultStart;
      end = defaultEnd;
      for (const tx of data.transactions) {
        const d = parseLocalDate(tx.date);
        if (d && d < start) start = d;
        if (d && d > end) end = d;
      }
    } else {
      start = start || defaultStart;
      end = end || defaultEnd;
    }

    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    return { startDate: start, endDate: end };
  }, [filters.from, filters.to, data.transactions]);

  const fixedRows = useMemo(
    () => expandFixedCosts(data.fixedCosts, dateRange.startDate, dateRange.endDate),
    [data.fixedCosts, dateRange]
  );

  const allCategories = useMemo(() => {
    const set = new Set(data.categories);
    for (const tx of data.transactions) {
      if (tx.category) set.add(tx.category);
    }
    for (const fc of data.fixedCosts) {
      if (fc.category) set.add(fc.category);
    }
    return Array.from(set);
  }, [data.categories, data.transactions, data.fixedCosts]);

  const allItems = useMemo(() => {
    const tx = data.transactions.map((t) => ({ ...t, isFixed: false }));
    return [...tx, ...fixedRows];
  }, [data.transactions, fixedRows]);

  const filteredItems = useMemo(() => {
    const kw = filters.keyword.trim().toLowerCase();
    return allItems.filter((t) => {
      if (filters.type !== "all" && t.type !== filters.type) return false;
      if (filters.category !== "all" && t.category !== filters.category) return false;
      if (filters.from && t.date < filters.from) return false;
      if (filters.to && t.date > filters.to) return false;
      if (kw && !`${t.note || ""} ${t.category}`.toLowerCase().includes(kw)) return false;
      return true;
    });
  }, [allItems, filters]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of filteredItems) {
      if (t.type === "income") income += Number(t.amount || 0);
      else expense += Number(t.amount || 0);
    }
    const balance = income - expense;
    const savingsRate = income > 0 ? (balance / income) * 100 : null;
    return { income, expenseWithFix: expense, balance, savingsRate };
  }, [filteredItems]);

  const chartData = useMemo(() => {
    const map = new Map();
    for (const t of filteredItems) {
      if (!map.has(t.date)) map.set(t.date, { date: t.date, income: 0, expense: 0 });
      const row = map.get(t.date);
      if (t.type === "income") row.income += Number(t.amount || 0);
      else row.expense += Number(t.amount || 0);
    }
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredItems]);

  const categoryExpenseData = useMemo(() => {
    const map = new Map();
    for (const t of filteredItems) {
      if (t.type !== "expense") continue;
      const key = t.category || "ไม่ระบุ";
      map.set(key, (map.get(key) || 0) + Number(t.amount || 0));
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredItems]);

  const periodLabel = useMemo(() => {
    if (!filters.from && !filters.to) return "ทั้งหมด";
    if (filters.from && filters.to) {
      return `${formatThaiShortDate(filters.from)} – ${formatThaiShortDate(filters.to)}`;
    }
    if (filters.from) return `ตั้งแต่ ${formatThaiShortDate(filters.from)}`;
    return `ถึง ${formatThaiShortDate(filters.to)}`;
  }, [filters.from, filters.to]);

  const itemsForTable = useMemo(() => {
    return [...filteredItems].sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredItems]);

  const monthlyFixedEstimate = useMemo(() => {
    return data.fixedCosts.reduce((sum, fc) => {
      if (fc.active === false) return sum;
      const amt = Number(fc.amount || 0);
      return sum + ((fc.frequency || "monthly") === "weekly" ? (amt * 52) / 12 : amt);
    }, 0);
  }, [data.fixedCosts]);

  const fixedRowsSum = useMemo(
    () => fixedRows.reduce((s, r) => s + Number(r.amount || 0), 0),
    [fixedRows]
  );

  // Helper to run cloud writes with rollback on failure
  const runCloudWrite = async (fn, rollback) => {
    setSyncing(true);
    try {
      await fn();
    } catch (err) {
      console.error("Cloud sync error:", err);
      rollback?.();
      toastError("ซิงค์ข้อมูลกับ Cloud ไม่สำเร็จ");
    } finally {
      setSyncing(false);
    }
  };

  // CRUD handlers
  const addTransaction = (t) => {
    const tx = { id: crypto.randomUUID(), ...t, amount: Number(t.amount) };
    const prevSnapshot = data.transactions;
    setData((prev) => ({ ...prev, transactions: [tx, ...prev.transactions] }));

    if (isCloudMode) {
      runCloudWrite(
        () => insertCloudTransaction(user.id, tx),
        () => setData((prev) => ({ ...prev, transactions: prevSnapshot }))
      );
    }
  };

  const updateTransaction = (id, changes) => {
    const prevSnapshot = data.transactions;
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.map((tx) =>
        tx.id === id
          ? { ...tx, ...changes, amount: Number(changes.amount ?? tx.amount) }
          : tx
      ),
    }));

    if (isCloudMode) {
      runCloudWrite(
        () => updateCloudTransaction(user.id, id, changes),
        () => setData((prev) => ({ ...prev, transactions: prevSnapshot }))
      );
    }
  };

  const removeTransaction = (id) => {
    const prevSnapshot = data.transactions;
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));

    if (isCloudMode) {
      runCloudWrite(
        () => deleteCloudTransaction(user.id, id),
        () => setData((prev) => ({ ...prev, transactions: prevSnapshot }))
      );
    }
  };

  const addFixedCost = (f) => {
    const fc = {
      id: crypto.randomUUID(),
      name: f.name.trim(),
      amount: Number(f.amount),
      frequency: f.frequency || "monthly",
      payDay: Number(f.payDay || 1),
      weeklyDay: Number(f.weeklyDay || 1),
      category: f.category || "บิลประจำ",
      active: true,
    };
    const prevSnapshot = data.fixedCosts;
    setData((prev) => ({ ...prev, fixedCosts: [fc, ...prev.fixedCosts] }));

    if (isCloudMode) {
      runCloudWrite(
        () => insertCloudFixedCost(user.id, fc),
        () => setData((prev) => ({ ...prev, fixedCosts: prevSnapshot }))
      );
    }
  };

  const updateFixedCost = (id, changes) => {
    const prevSnapshot = data.fixedCosts;
    setData((prev) => ({
      ...prev,
      fixedCosts: prev.fixedCosts.map((fc) =>
        fc.id === id
          ? {
              ...fc,
              ...changes,
              name: (changes.name ?? fc.name).trim(),
              amount: Number(changes.amount ?? fc.amount),
              payDay: Number(changes.payDay ?? fc.payDay),
              weeklyDay: Number(changes.weeklyDay ?? fc.weeklyDay),
              frequency: changes.frequency || fc.frequency || "monthly",
              active: changes.active ?? fc.active !== false,
            }
          : fc
      ),
    }));

    if (isCloudMode) {
      runCloudWrite(
        () => updateCloudFixedCost(user.id, id, changes),
        () => setData((prev) => ({ ...prev, fixedCosts: prevSnapshot }))
      );
    }
  };

  const toggleFixedCostActive = (id) => {
    const target = data.fixedCosts.find((fc) => fc.id === id);
    if (!target) return;
    const nextActive = target.active === false;
    updateFixedCost(id, { active: nextActive });
  };

  const removeFixedCost = (id) => {
    const prevSnapshot = data.fixedCosts;
    setData((prev) => ({
      ...prev,
      fixedCosts: prev.fixedCosts.filter((fc) => fc.id !== id),
    }));

    if (isCloudMode) {
      runCloudWrite(
        () => deleteCloudFixedCost(user.id, id),
        () => setData((prev) => ({ ...prev, fixedCosts: prevSnapshot }))
      );
    }
  };

  const saveCategories = (cats, renameMap = {}) => {
    const prevSnapshot = data;
    setData((prev) => {
      const hasRenames = Object.keys(renameMap).length > 0;
      const transactions = hasRenames
        ? prev.transactions.map((tx) =>
            renameMap[tx.category] ? { ...tx, category: renameMap[tx.category] } : tx
          )
        : prev.transactions;
      const fixedCosts = hasRenames
        ? prev.fixedCosts.map((fc) =>
            renameMap[fc.category] ? { ...fc, category: renameMap[fc.category] } : fc
          )
        : prev.fixedCosts;
      return { ...prev, categories: cats, transactions, fixedCosts };
    });
    if (filters.category !== "all" && renameMap[filters.category]) {
      setFilters((v) => ({ ...v, category: renameMap[v.category] }));
    }

    if (isCloudMode) {
      runCloudWrite(
        async () => {
          await saveCloudCategories(user.id, cats, renameMap);
          toastSuccess("บันทึกหมวดหมู่เรียบร้อย");
        },
        () => setData(prevSnapshot)
      );
    } else {
      toastSuccess("บันทึกหมวดหมู่เรียบร้อย");
    }
  };

  // Migrate pre-login localStorage data to cloud
  const migrateLocalToCloud = async () => {
    const local = loadAppData();
    const res = await showConfirmModal({
      title: "ย้ายข้อมูลจากเครื่องนี้ขึ้น Cloud?",
      html: `<div style="text-align:left; font-size:0.9rem;">
        พบ <b>${local.transactions.length}</b> รายการ และ <b>${local.fixedCosts.length}</b> Fix cost ในเครื่องนี้<br/>
        ข้อมูลบน Cloud ปัจจุบันจะถูกแทนที่ด้วยข้อมูลชุดนี้
      </div>`,
      confirmText: "ย้ายขึ้น Cloud",
      cancelText: "ยกเลิก",
      icon: "question",
    });
    if (!res.isConfirmed) return;

    setSyncing(true);
    try {
      const updated = await replaceAllCloudData(user.id, local);
      setData(updated);
      setLocalBackupCount(0);
      toastSuccess("ย้ายข้อมูลขึ้น Cloud เรียบร้อย");
    } catch (err) {
      console.error("Migration error:", err);
      toastError("ย้ายข้อมูลขึ้น Cloud ไม่สำเร็จ");
    } finally {
      setSyncing(false);
    }
  };

  // Export / Import / Reset / Auth
  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `money-data-${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDataMenuOpen(false);
    toastSuccess("ส่งออกไฟล์ JSON แล้ว");
  };

  const exportCSV = () => {
    exportTransactionsToCSV(itemsForTable, `money-data-${filters.from || "all"}.csv`);
    setDataMenuOpen(false);
    toastSuccess("ส่งออกไฟล์ CSV แล้ว");
  };

  const onImportJSON = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDataMenuOpen(false);
    try {
      const text = await file.text();
      const obj = JSON.parse(text);
      if (!validateImportPayload(obj)) {
        await showErrorModal("ไฟล์ไม่ถูกต้อง", "โครงสร้าง JSON ต้องมี transactions และ fixedCosts");
        return;
      }
      const normalized = normalizeAppData(obj);
      const res = await showConfirmModal({
        title: "ยืนยันการนำเข้าข้อมูล",
        html: `<div style="text-align:left; font-size:0.9rem;">
          พบ <b>${normalized.transactions.length}</b> รายการ และ <b>${normalized.fixedCosts.length}</b> Fix cost<br/>
          การนำเข้าจะ<b>แทนที่ข้อมูลปัจจุบันทั้งหมด</b>
        </div>`,
        confirmText: "นำเข้าข้อมูล",
        cancelText: "ยกเลิก",
        icon: "question",
      });
      if (!res.isConfirmed) return;

      if (isCloudMode) {
        setSyncing(true);
        try {
          const updated = await replaceAllCloudData(user.id, normalized);
          setData(updated);
          toastSuccess("นำเข้าข้อมูลขึ้น Cloud สำเร็จ");
        } finally {
          setSyncing(false);
        }
      } else {
        setData(normalized);
        toastSuccess("นำเข้าข้อมูลสำเร็จ");
      }
    } catch {
      toastError("อ่านไฟล์ JSON ไม่สำเร็จ");
    } finally {
      e.target.value = "";
    }
  };

  const resetAll = async () => {
    setDataMenuOpen(false);
    const res = await showConfirmModal({
      title: "ยืนยันล้างข้อมูลทั้งหมด?",
      html: `<div style="text-align:left; font-size:0.9rem;">
        ข้อมูลรายการและ Fix cost ทั้งหมด${isCloudMode ? "บนบัญชี Cloud ของคุณ" : "ในเบราว์เซอร์นี้"}จะถูกลบถาวร<br/>
        <span style="opacity:0.8">แนะนำให้กด <b>Export JSON</b> สำรองไว้ก่อนครับ</span>
      </div>`,
      confirmText: "ล้างข้อมูลทั้งหมด",
      cancelText: "ยกเลิก",
      isDanger: true,
    });
    if (!res.isConfirmed) return;

    if (isCloudMode) {
      setSyncing(true);
      try {
        await clearAllCloudData(user.id);
        setData(createEmptyData());
        toastSuccess("ล้างข้อมูลบน Cloud แล้ว");
      } catch (err) {
        console.error("Reset cloud error:", err);
        toastError("ล้างข้อมูลไม่สำเร็จ");
      } finally {
        setSyncing(false);
      }
    } else {
      setData(createEmptyData());
      toastSuccess("ล้างข้อมูลทั้งหมดแล้ว");
    }
  };

  const handleSignOut = async () => {
    setDataMenuOpen(false);
    const res = await showConfirmModal({
      title: "ออกจากระบบ?",
      html: `<div style="text-align:left; font-size:0.9rem;">ข้อมูลของคุณยังปลอดภัยบน Cloud และจะกลับมาเมื่อเข้าสู่ระบบอีกครั้ง</div>`,
      confirmText: "ออกจากระบบ",
      cancelText: "ยกเลิก",
      icon: "question",
    });
    if (!res.isConfirmed) return;
    await supabase?.auth.signOut();
    setData(loadAppData());
    setUseOfflineMode(false);
    toastSuccess("ออกจากระบบแล้ว");
  };

  // Loading auth session check
  if (!authReady) {
    return (
      <div className="min-h-screen bg-background text-text-primary flex items-center justify-center">
        <p className="muted">กำลังตรวจสอบสถานะการเข้าสู่ระบบ...</p>
      </div>
    );
  }

  // Show Login gate if Supabase is configured and user is not signed in (unless offline chosen)
  if (isSupabaseConfigured && !user && !useOfflineMode) {
    return <AuthGate onUseOffline={() => setUseOfflineMode(true)} />;
  }

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="sticky top-0 z-20 bg-surface/90 backdrop-blur border-b border-border-color">
        <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-primary truncate">
              รายรับ-รายจ่ายส่วนบุคคล
            </h1>
            {isCloudMode ? (
              <span className="badge hidden sm:inline-flex">
                {syncing ? "กำลังซิงค์..." : "Cloud Sync · Supabase"}
              </span>
            ) : (
              <span className="badge hidden sm:inline-flex">LocalStorage · Offline</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <DarkModeToggle />
            <ThemeSwitcher />

            <div className="relative" ref={dataMenuRef}>
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => setDataMenuOpen((v) => !v)}
                aria-expanded={dataMenuOpen}
              >
                จัดการข้อมูล ▾
              </button>
              {dataMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-surface border border-border-color shadow-lg py-1.5 z-30">
                  {isCloudMode && user?.email && (
                    <>
                      <div className="px-3.5 py-2 text-xs text-text-secondary truncate border-b border-border-color mb-1">
                        {user.email}
                      </div>
                      <button
                        type="button"
                        className="w-full text-left px-3.5 py-2 text-sm text-text-primary hover:bg-primary-light transition-colors"
                        onClick={() => {
                          setDataMenuOpen(false);
                          reloadCloud(user.id);
                        }}
                      >
                        รีเฟรชข้อมูลจาก Cloud
                      </button>
                    </>
                  )}
                  {!isCloudMode && isSupabaseConfigured && (
                    <button
                      type="button"
                      className="w-full text-left px-3.5 py-2 text-sm text-primary font-medium hover:bg-primary-light transition-colors"
                      onClick={() => {
                        setDataMenuOpen(false);
                        setUseOfflineMode(false);
                      }}
                    >
                      เข้าสู่ระบบเพื่อซิงค์ Cloud
                    </button>
                  )}
                  <button
                    type="button"
                    className="w-full text-left px-3.5 py-2 text-sm text-text-primary hover:bg-primary-light transition-colors"
                    onClick={exportJSON}
                  >
                    Export JSON (สำรอง)
                  </button>
                  <button
                    type="button"
                    className="w-full text-left px-3.5 py-2 text-sm text-text-primary hover:bg-primary-light transition-colors"
                    onClick={exportCSV}
                  >
                    Export CSV (Excel)
                  </button>
                  <button
                    type="button"
                    className="w-full text-left px-3.5 py-2 text-sm text-text-primary hover:bg-primary-light transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Import JSON (กู้คืน)
                  </button>
                  <div className="my-1 border-t border-border-color" />
                  <button
                    type="button"
                    className="w-full text-left px-3.5 py-2 text-sm text-error hover:bg-error/10 transition-colors"
                    onClick={resetAll}
                  >
                    Reset ข้อมูลทั้งหมด
                  </button>
                  {isCloudMode && (
                    <button
                      type="button"
                      className="w-full text-left px-3.5 py-2 text-sm text-text-secondary hover:bg-primary-light transition-colors"
                      onClick={handleSignOut}
                    >
                      ออกจากระบบ
                    </button>
                  )}
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={onImportJSON}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 space-y-6">
        {isCloudMode &&
          !cloudLoading &&
          data.transactions.length === 0 &&
          data.fixedCosts.length === 0 &&
          localBackupCount > 0 && (
            <div className="rounded-xl border border-primary/40 bg-primary-light/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-text-primary text-left">
                พบข้อมูลเก่าในเครื่องนี้ ({localBackupCount} รายการ) ต้องการย้ายขึ้น Cloud หรือไม่?
              </div>
              <button
                type="button"
                className="btn bg-primary hover:bg-primary-hover text-white text-xs"
                onClick={migrateLocalToCloud}
                disabled={syncing}
              >
                ย้ายขึ้น Cloud ทันที
              </button>
            </div>
          )}

        {cloudLoading ? (
          <div className="card py-16 text-center muted">
            กำลังโหลดข้อมูลจาก Supabase...
          </div>
        ) : (
          <>
            <div className="grid lg:grid-cols-5 gap-6 items-start">
              <section className="card lg:col-span-2">
                <AddTransactionForm
                  categories={data.categories}
                  onAddTransaction={addTransaction}
                  onAddFixedCost={addFixedCost}
                  onUpdateFixedCost={updateFixedCost}
                  onToggleFixedCostActive={toggleFixedCostActive}
                  onRemoveFixedCost={removeFixedCost}
                  fixedCostSum={fixedRowsSum}
                  monthlyFixedEstimate={monthlyFixedEstimate}
                  fixedCosts={data.fixedCosts}
                  editingFixedId={editingFixedId}
                  onClearEditing={() => setEditingFixedId(null)}
                  onManageCategories={() => setOpenCatManager(true)}
                />
              </section>

              <section className="lg:col-span-3 space-y-6">
                <div className="card">
                  <SummaryCards
                    totals={totals}
                    count={itemsForTable.length}
                    periodLabel={periodLabel}
                  />
                </div>
                <div className="card">
                  <Charts
                    chartData={chartData}
                    categoryExpenseData={categoryExpenseData}
                    filters={filters}
                    setFilters={setFilters}
                    categories={allCategories}
                  />
                </div>
              </section>
            </div>

            <section className="card">
              <TransactionTable
                items={itemsForTable}
                categories={allCategories}
                onDeleteTransaction={removeTransaction}
                onUpdateTransaction={updateTransaction}
                onEditFixedCost={(fixedId) => setEditingFixedId(fixedId)}
                onDeleteFixedCost={removeFixedCost}
              />
              <p className="muted mt-3 text-center">
                {isCloudMode
                  ? "ข้อมูลซิงค์อัตโนมัติบน Supabase · สำรองเป็น JSON/CSV ได้จากเมนู “จัดการข้อมูล”"
                  : "ข้อมูลเก็บใน LocalStorage · เข้าสู่ระบบหรือสำรอง JSON/CSV ได้จากเมนู “จัดการข้อมูล”"}
              </p>
            </section>
          </>
        )}
      </main>

      <CategoryManager
        open={openCatManager}
        categories={data.categories}
        onSave={saveCategories}
        onClose={() => setOpenCatManager(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
