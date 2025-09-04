import { useEffect, useMemo, useState } from "react";
import "./App.css";
import AddTransactionForm from "./components/AddTransactionForm.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import Charts from "./components/Charts.jsx";
import TransactionTable from "./components/TransactionTable.jsx";
import { ThemeProvider } from './contexts/ThemeContext';
import ThemeSwitcher from './contexts/ThemeSwitcher.jsx';
import CategoryManager from "./components/CategoryManager.jsx";
import DarkModeToggle from  "./contexts/DarkModeToggle.jsx"

const DEFAULT_CATEGORIES = [
  "ทั่วไป", "อาหาร", "เดินทาง", "บิลจ่าย", "สุขภาพ", "บันเทิง", "ช้อปปิ้ง", "งาน/รายได้"
];

const STORAGE_KEY = "mm-data-v1";

// Helpers
function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function daysInMonth(y, mIndex) {
  return new Date(y, mIndex + 1, 0).getDate();
}
function monthKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function expandFixedCosts(fixedCosts, start, end) {
  const rows = [];
  const startMonthCursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const endMonth = monthKey(end);

  for (const fc of fixedCosts) {
    const freq = fc.frequency || "monthly";

    if (freq === "monthly") {
      const cursor = new Date(startMonthCursor);
      while (monthKey(cursor) <= endMonth) {
        const maxDay = daysInMonth(cursor.getFullYear(), cursor.getMonth());
        const day = Math.min(Number(fc.payDay || 1), maxDay);
        const date = new Date(cursor.getFullYear(), cursor.getMonth(), day);
        if (date >= start && date <= end) {
          rows.push({
            id: `fix:${fc.id}:${formatDate(date)}`,
            fixedId: fc.id,
            date: formatDate(date),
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
      const jsDay = (Number(fc.weeklyDay || 1) % 7); // 1=Mon..6=Sat, 0=Sun
      const d = new Date(start);
      d.setHours(0,0,0,0);
      // find first desired weekday >= start
      while (d.getDay() !== jsDay) d.setDate(d.getDate() + 1);
      while (d <= end) {
        rows.push({
          id: `fix:${fc.id}:${formatDate(d)}`,
          fixedId: fc.id,
          date: formatDate(d),
          type: "expense",
          category: fc.category || "บิลประจำ",
          note: `${fc.name} (Fix · รายสัปดาห์)`,
          amount: Number(fc.amount || 0),
          isFixed: true,
        });
        d.setDate(d.getDate() + 7);
      }
    }
  }
  return rows;
}

function AppContent() {
  const [data, setData] = useState({ transactions: [], fixedCosts: [], categories: DEFAULT_CATEGORIES });
  const [filters, setFilters] = useState({ from: "", to: "", type: "all", category: "all", keyword: "" });
  const [editingFixedId, setEditingFixedId] = useState(null);
  const [openCatManager, setOpenCatManager] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const obj = JSON.parse(raw);
        setData({
          transactions: obj.transactions || [],
          fixedCosts: obj.fixedCosts || [],
          categories: obj.categories && obj.categories.length ? obj.categories : DEFAULT_CATEGORIES
        });
      } catch {}
    }
  }, []);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const { startDate, endDate } = useMemo(() => {
    const today = new Date();
    const start = filters.from ? new Date(filters.from) : new Date(today.getFullYear(), today.getMonth(), 1);
    const end = filters.to ? new Date(filters.to) : new Date(today.getFullYear(), today.getMonth() + 1, 0);
    start.setHours(0, 0, 0, 0);
    end.setHours(23, 59, 59, 999);
    return { startDate: start, endDate: end };
  }, [filters.from, filters.to]);

  const fixedRows = useMemo(
    () => expandFixedCosts(data.fixedCosts, startDate, endDate),
    [data.fixedCosts, startDate.getTime(), endDate.getTime()]
  );

  const allItems = useMemo(() => {
    const tx = data.transactions.map(t => ({ ...t, isFixed: false }));
    return [...tx, ...fixedRows];
  }, [data.transactions, fixedRows]);

  const filteredItems = useMemo(() => {
    return allItems.filter(t => {
      if (filters.type !== "all" && t.type !== filters.type) return false;
      if (filters.category !== "all" && t.category !== filters.category) return false;
      if (filters.from && t.date < filters.from) return false;
      if (filters.to && t.date > filters.to) return false;
      if (filters.keyword && !(`${t.note || ""} ${t.category}`.toLowerCase().includes(filters.keyword.toLowerCase()))) return false;
      return true;
    });
  }, [allItems, filters]);

  const totals = useMemo(() => {
    let income = 0, expense = 0;
    for (const t of filteredItems) {
      if (t.type === "income") income += Number(t.amount);
      else expense += Number(t.amount);
    }
    return { income, expenseWithFix: expense, balance: income - expense };
  }, [filteredItems]);

  const chartData = useMemo(() => {
    const map = new Map();
    for (const t of filteredItems) {
      if (!map.has(t.date)) map.set(t.date, { date: t.date, income: 0, expense: 0 });
      const row = map.get(t.date);
      if (t.type === "income") row.income += Number(t.amount);
      else row.expense += Number(t.amount);
    }
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredItems]);

  const addTransaction = (t) => {
    const tx = { id: crypto.randomUUID(), ...t, amount: Number(t.amount) };
    setData(prev => ({ ...prev, transactions: [tx, ...prev.transactions] }));
  };
  const updateTransaction = (id, changes) => {
    setData(prev => ({
      ...prev,
      transactions: prev.transactions.map(tx =>
        tx.id === id
          ? { ...tx, ...changes, amount: Number(changes.amount ?? tx.amount) }
          : tx
      ),
    }));
  };
  const removeTransaction = (id) => {
    setData(prev => ({ ...prev, transactions: prev.transactions.filter(t => t.id !== id) })); 
  };

  const addFixedCost = (f) => {
    const fc = {
      id: crypto.randomUUID(),
      name: f.name,
      amount: Number(f.amount),
      frequency: f.frequency || "monthly",
      payDay: Number(f.payDay || 1),
      weeklyDay: Number(f.weeklyDay || 1),
      category: f.category || "บิลประจำ",
    };
    setData(prev => ({ ...prev, fixedCosts: [fc, ...prev.fixedCosts] }));
  };
  const updateFixedCost = (id, changes) => {
    setData(prev => ({
      ...prev,
      fixedCosts: prev.fixedCosts.map(fc =>
        fc.id === id
          ? {
              ...fc,
              ...changes,
              amount: Number(changes.amount ?? fc.amount),
              payDay: Number(changes.payDay ?? fc.payDay),
              weeklyDay: Number(changes.weeklyDay ?? fc.weeklyDay),
              frequency: changes.frequency || fc.frequency || "monthly",
            }
          : fc
      ),
    }));
  };
  const removeFixedCost = (id) => {
    setData(prev => ({ ...prev, fixedCosts: prev.fixedCosts.filter(fc => fc.id !== id) }));
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "money-data.json"; a.click();
    URL.revokeObjectURL(url);
  };
  const onImportJSON = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    const text = await file.text();
    try {
      const obj = JSON.parse(text);
      if (obj.transactions && obj.fixedCosts) {
        setData({
          transactions: obj.transactions || [],
          fixedCosts: obj.fixedCosts || [],
          categories: obj.categories && obj.categories.length ? obj.categories : DEFAULT_CATEGORIES
        });
      } else alert("ไฟล์ไม่ถูกต้อง");
    } catch {
      alert("อ่านไฟล์ไม่สำเร็จ");
    } finally {
      e.target.value = "";
    }
  };
  const resetAll = () => {
    if (confirm("ล้างข้อมูลทั้งหมด?")) {
      const reset = { transactions: [], fixedCosts: [], categories: DEFAULT_CATEGORIES };
      setData(reset);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reset));
    }
  };

  const itemsForTable = useMemo(() => {
    return [...filteredItems].sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredItems]);

  const saveCategories = (cats) => {
    setData(prev => ({ ...prev, categories: cats }));
  };

  // รวม Fix cost เฉพาะที่เกิดขึ้นในช่วงวันที่ที่เลือก (รองรับรายสัปดาห์)
  const fixedRowsSum = useMemo(() => fixedRows.reduce((s, r) => s + Number(r.amount), 0), [fixedRows]);

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="sticky top-0 z-20 bg-surface/80 backdrop-blur border-b border-border-color">
        <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-primary">รายรับ-รายจ่ายส่วนบุคคล</h1>
            <span className="badge bg-primary-light text-primary border border-primary/20">LocalStorage · Offline</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DarkModeToggle / >
            <ThemeSwitcher />
            <button className="btn bg-primary-light text-primary hover:bg-primary/20 text-xs" onClick={exportJSON}>Export JSON</button>
            <label className="btn bg-primary-light text-primary hover:bg-primary/20 text-xs cursor-pointer">
              Import JSON
              <input type="file" accept="application/json" className="hidden" onChange={onImportJSON} />
            </label>
            <button className="btn bg-error hover:bg-error/90 text-white text-xs" onClick={resetAll}>Reset ข้อมูล</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 space-y-8">
        <div className="grid lg:grid-cols-5 gap-8">
          <section className="card lg:col-span-2">
            <AddTransactionForm
              categories={data.categories}
              onAddTransaction={addTransaction}
              onAddFixedCost={addFixedCost}
              onUpdateFixedCost={updateFixedCost}
              onRemoveFixedCost={removeFixedCost}
              fixedCostSum={fixedRowsSum}
              fixedCosts={data.fixedCosts}
              editingFixedId={editingFixedId}
              onClearEditing={() => setEditingFixedId(null)}
              onManageCategories={() => setOpenCatManager(true)}
            />
          </section>

          <section className="lg:col-span-3 space-y-8">
            <div className="card">
              <SummaryCards totals={totals} count={itemsForTable.length} />
            </div>
            <div className="card">
              <Charts
                chartData={chartData}
                filters={filters}
                setFilters={setFilters}
                categories={data.categories}
              />
            </div>
          </section>
        </div>

        <section className="card">
          <TransactionTable
            items={itemsForTable}
            onDeleteTransaction={removeTransaction}
            onUpdateTransaction={updateTransaction}
            onEditFixedCost={(fixedId) => setEditingFixedId(fixedId)}
            onDeleteFixedCost={removeFixedCost}
          />
          <p className="muted mt-3 text-center">ข้อมูลเก็บใน LocalStorage · ส่งออก/นำเข้าเป็น JSON ได้จากด้านบน</p>
        </section>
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