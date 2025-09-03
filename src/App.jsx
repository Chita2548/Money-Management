import { useEffect, useMemo, useState } from "react";
import "./App.css";
import AddTransactionForm from "./components/AddTransactionForm.jsx";
import SummaryCards from "./components/SummaryCards.jsx";
import Charts from "./components/Charts.jsx";
import TransactionTable from "./components/TransactionTable.jsx";
import { ThemeProvider } from './contexts/ThemeContext';
import ThemeSwitcher from './contexts/ThemeSwitcher.jsx';

const CATEGORIES = [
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
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const endMonth = monthKey(end);
  while (monthKey(cursor) <= endMonth) {
    for (const fc of fixedCosts) {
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
          note: `${fc.name} (Fix)`,
          amount: Number(fc.amount || 0),
          isFixed: true,
        });
      }
    }
    cursor.setMonth(cursor.getMonth() + 1, 1);
  }
  return rows;
}

function AppContent() {
  const [data, setData] = useState({ transactions: [], fixedCosts: [] });
  const [filters, setFilters] = useState({
    from: "", to: "", type: "all", category: "all", keyword: "",
  });
  const [editingFixedId, setEditingFixedId] = useState(null);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try { setData(JSON.parse(raw)); } catch { }
    }
  }, []);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const fixedCostMonthlySum = useMemo(
    () => data.fixedCosts.reduce((s, f) => s + Number(f.amount || 0), 0),
    [data.fixedCosts]
  );

  const { startDate, endDate } = useMemo(() => {
    const today = new Date();
    const start = filters.from
      ? new Date(filters.from)
      : new Date(today.getFullYear(), today.getMonth(), 1);
    const end = filters.to
      ? new Date(filters.to)
      : new Date(today.getFullYear(), today.getMonth() + 1, 0);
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
    return {
      income,
      expenseWithFix: expense,
      balance: income - expense,
    };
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
      payDay: Number(f.payDay || 1),
      category: f.category || "บิลประจำ",
    };
    setData(prev => ({ ...prev, fixedCosts: [fc, ...prev.fixedCosts] }));
  };
  const updateFixedCost = (id, changes) => {
    setData(prev => ({
      ...prev,
      fixedCosts: prev.fixedCosts.map(fc =>
        fc.id === id
          ? { ...fc, ...changes, amount: Number(changes.amount ?? fc.amount), payDay: Number(changes.payDay ?? fc.payDay) }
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
      if (obj.transactions && obj.fixedCosts) setData(obj);
      else alert("ไฟล์ไม่ถูกต้อง");
    } catch {
      alert("อ่านไฟล์ไม่สำเร็จ");
    } finally {
      e.target.value = "";
    }
  };
  const resetAll = () => {
    if (confirm("ล้างข้อมูลทั้งหมด?")) {
      setData({ transactions: [], fixedCosts: [] });
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const itemsForTable = useMemo(() => {
    return [...filteredItems].sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredItems]);

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="sticky top-0 z-20 bg-surface/80 backdrop-blur border-b border-border-color">
        <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-primary">
              รายรับ-รายจ่ายส่วนบุคคล
            </h1>
            <span className="badge bg-primary-light text-primary border border-primary/20">LocalStorage · Offline</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
              categories={CATEGORIES}
              onAddTransaction={addTransaction}
              onAddFixedCost={addFixedCost}
              onUpdateFixedCost={updateFixedCost}
              onRemoveFixedCost={removeFixedCost}
              fixedCostSum={fixedCostMonthlySum}
              fixedCosts={data.fixedCosts}
              editingFixedId={editingFixedId}
              onClearEditing={() => setEditingFixedId(null)}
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
                categories={CATEGORIES}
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