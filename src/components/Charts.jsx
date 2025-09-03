import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { useTheme } from "../contexts/ThemeContext";

export default function Charts({ chartData, filters, setFilters, categories }) {
  const { currentTheme } = useTheme();
  const clearFilters = () => setFilters({ from: "", to: "", type: "all", category: "all", keyword: "" });

  const labelClass = "block text-sm font-medium text-text-secondary mb-1 text-left";
  const inputClass = "block w-full rounded-md border-border-color shadow-sm focus:border-primary focus:ring-primary sm:text-sm text-text-primary bg-surface";
  const btnClass = "inline-flex items-center justify-center rounded-md border border-transparent px-4 py-2 text-sm font-medium shadow-sm transition-colors bg-primary-light text-primary hover:bg-primary/20 w-full mt-2";

  return (
    <div>
      <h2 className="text-lg font-bold text-primary mb-4">ค้นหา/กรอง และกราฟสรุป</h2>
      <div className="grid lg:grid-cols-5 gap-4 items-start">
        <div className="lg:col-span-2 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelClass}>ตั้งแต่วันที่</label><input type="date" className={inputClass} value={filters.from} onChange={e => setFilters(v => ({ ...v, from: e.target.value }))} /></div>
            <div><label className={labelClass}>ถึงวันที่</label><input type="date" className={inputClass} value={filters.to} onChange={e => setFilters(v => ({ ...v, to: e.target.value }))} /></div>
            <div><label className={labelClass}>ประเภท</label><select className={inputClass} value={filters.type} onChange={e => setFilters(v => ({ ...v, type: e.target.value }))}><option value="all">ทั้งหมด</option><option value="income">รายรับ</option><option value="expense">รายจ่าย</option></select></div>
            <div><label className={labelClass}>หมวดหมู่</label><select className={inputClass} value={filters.category} onChange={e => setFilters(v => ({ ...v, category: e.target.value }))}><option value="all">ทั้งหมด</option>{categories.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
          </div>
          <div><label className={labelClass}>คำค้น</label><input className={inputClass} placeholder="พิมพ์คำค้น..." value={filters.keyword} onChange={e => setFilters(v => ({ ...v, keyword: e.target.value }))} /></div>
          <div><button className={btnClass} onClick={clearFilters}>ล้างตัวกรอง</button></div>
        </div>

        <div className="lg:col-span-3">
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={currentTheme.border} />
                <XAxis dataKey="date" tick={{ fill: currentTheme.textSecondary, fontSize: 12 }} />
                <YAxis tick={{ fill: currentTheme.textSecondary, fontSize: 12 }} />
                <Tooltip wrapperStyle={{ backgroundColor: 'rgb(var(--color-surface-rgb))', border: '1px solid rgb(var(--color-border-rgb))', borderRadius: '0.5rem' }} />
                <Legend />
                <Bar dataKey="income" name="รายรับ" fill={currentTheme.primary} />
                <Bar dataKey="expense" name="รายจ่าย" fill={currentTheme.secondary} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {chartData.length === 0 && <p className="text-sm text-text-secondary text-center mt-2">ไม่มีข้อมูลสำหรับแสดงกราฟ</p>}
        </div>
      </div>
    </div>
  );
}
