import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { useTheme } from "../contexts/useTheme";
import {
  formatThaiShortDate,
  getLastMonthRange,
  getLastNDaysRange,
  getMonthRange,
} from "../utils/date";
import { formatMoney } from "../utils/format";

const PIE_COLORS = [
  "#ec4899",
  "#2563eb",
  "#f97316",
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#06b6d4",
  "#ef4444",
  "#64748b",
];

export default function Charts({
  chartData,
  categoryExpenseData = [],
  filters,
  setFilters,
  categories,
}) {
  const { currentTheme } = useTheme();
  const [chartTab, setChartTab] = useState("daily"); // "daily" | "category"

  // Debounce keyword
  const [keywordDraft, setKeywordDraft] = useState(filters.keyword);
  useEffect(() => setKeywordDraft(filters.keyword), [filters.keyword]);
  useEffect(() => {
    const h = setTimeout(() => {
      setFilters((v) => (v.keyword === keywordDraft ? v : { ...v, keyword: keywordDraft }));
    }, 300);
    return () => clearTimeout(h);
  }, [keywordDraft, setFilters]);

  const applyPreset = (preset) => {
    if (preset === "thisMonth") {
      const { from, to } = getMonthRange();
      setFilters((v) => ({ ...v, from, to }));
    } else if (preset === "lastMonth") {
      const { from, to } = getLastMonthRange();
      setFilters((v) => ({ ...v, from, to }));
    } else if (preset === "last7") {
      const { from, to } = getLastNDaysRange(7);
      setFilters((v) => ({ ...v, from, to }));
    } else if (preset === "all") {
      setFilters((v) => ({ ...v, from: "", to: "" }));
    }
  };

  const clearFilters = () => {
    const { from, to } = getMonthRange();
    setFilters({ from, to, type: "all", category: "all", keyword: "" });
    setKeywordDraft("");
  };

  const thisMonth = getMonthRange();
  const lastMonth = getLastMonthRange();
  const last7 = getLastNDaysRange(7);
  const activePreset =
    filters.from === thisMonth.from && filters.to === thisMonth.to
      ? "thisMonth"
      : filters.from === lastMonth.from && filters.to === lastMonth.to
      ? "lastMonth"
      : filters.from === last7.from && filters.to === last7.to
      ? "last7"
      : !filters.from && !filters.to
      ? "all"
      : "";

  const presetBtn = (id, label) => (
    <button
      key={id}
      type="button"
      onClick={() => applyPreset(id)}
      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
        activePreset === id
          ? "bg-primary text-white border-primary"
          : "bg-surface text-text-secondary border-border-color hover:border-primary hover:text-primary"
      }`}
    >
      {label}
    </button>
  );

  const totalCategoryExpense = categoryExpenseData.reduce((s, d) => s + d.value, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title">ค้นหา/กรอง และกราฟสรุป</h2>
        <div className="flex flex-wrap gap-1.5">
          {presetBtn("thisMonth", "เดือนนี้")}
          {presetBtn("lastMonth", "เดือนที่แล้ว")}
          {presetBtn("last7", "7 วันล่าสุด")}
          {presetBtn("all", "ทั้งหมด")}
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-5 items-start">
        <div className="lg:col-span-2 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">ตั้งแต่วันที่</label>
              <input
                type="date"
                className="input"
                value={filters.from}
                onChange={(e) => setFilters((v) => ({ ...v, from: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">ถึงวันที่</label>
              <input
                type="date"
                className="input"
                value={filters.to}
                onChange={(e) => setFilters((v) => ({ ...v, to: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">ประเภท</label>
              <select
                className="select"
                value={filters.type}
                onChange={(e) => setFilters((v) => ({ ...v, type: e.target.value }))}
              >
                <option value="all">ทั้งหมด</option>
                <option value="income">รายรับ</option>
                <option value="expense">รายจ่าย</option>
              </select>
            </div>
            <div>
              <label className="label">หมวดหมู่</label>
              <select
                className="select"
                value={filters.category}
                onChange={(e) => setFilters((v) => ({ ...v, category: e.target.value }))}
              >
                <option value="all">ทั้งหมด</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">คำค้น</label>
            <input
              className="input"
              placeholder="ค้นหาจากรายละเอียดหรือหมวดหมู่..."
              value={keywordDraft}
              onChange={(e) => setKeywordDraft(e.target.value)}
            />
          </div>

          <button type="button" className="btn btn-soft w-full" onClick={clearFilters}>
            รีเซ็ตตัวกรอง (เดือนนี้)
          </button>
        </div>

        <div className="lg:col-span-3">
          {/* Chart Switch Tabs */}
          <div className="inline-flex rounded-lg border border-border-color bg-background p-0.5 mb-3">
            <button
              type="button"
              onClick={() => setChartTab("daily")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                chartTab === "daily"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              รายวัน (แท่ง)
            </button>
            <button
              type="button"
              onClick={() => setChartTab("category")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                chartTab === "category"
                  ? "bg-surface text-primary shadow-sm"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              รายจ่ายตามหมวดหมู่
            </button>
          </div>

          {chartTab === "daily" ? (
            <>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 5, right: 16, left: -10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={currentTheme.border} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatThaiShortDate}
                      tick={{ fill: currentTheme.textSecondary, fontSize: 11 }}
                    />
                    <YAxis tick={{ fill: currentTheme.textSecondary, fontSize: 11 }} />
                    <Tooltip
                      labelFormatter={formatThaiShortDate}
                      formatter={(val, name) => [`${formatMoney(val)} บาท`, name]}
                      contentStyle={{
                        backgroundColor: currentTheme.surface,
                        border: `1px solid ${currentTheme.border}`,
                        borderRadius: "0.5rem",
                        color: currentTheme.text,
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="income"
                      name="รายรับ"
                      fill={currentTheme.success}
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="expense"
                      name="รายจ่าย"
                      fill={currentTheme.error}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {chartData.length === 0 && (
                <p className="muted text-center mt-2">ไม่มีข้อมูลสำหรับแสดงกราฟ</p>
              )}
            </>
          ) : categoryExpenseData.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center rounded-xl border border-dashed border-border-color">
              <p className="muted">ยังไม่มีรายจ่ายในช่วงเวลาที่เลือก</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3 items-center">
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryExpenseData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={2}
                    >
                      {categoryExpenseData.map((entry, i) => (
                        <Cell
                          key={entry.name}
                          fill={PIE_COLORS[i % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [`${formatMoney(val)} บาท`, "รายจ่าย"]}
                      contentStyle={{
                        backgroundColor: currentTheme.surface,
                        border: `1px solid ${currentTheme.border}`,
                        borderRadius: "0.5rem",
                        color: currentTheme.text,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-1 text-left">
                {categoryExpenseData.map((item, i) => {
                  const pct =
                    totalCategoryExpense > 0
                      ? ((item.value / totalCategoryExpense) * 100).toFixed(1)
                      : "0.0";
                  return (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-2 text-xs py-1 px-2 rounded-md bg-background/60"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                        />
                        <span className="truncate text-text-primary">{item.name}</span>
                      </div>
                      <div className="shrink-0 tabular-nums text-text-secondary">
                        <b className="text-text-primary">{formatMoney(item.value)}</b>{" "}
                        ({pct}%)
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
