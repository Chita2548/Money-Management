export default function SummaryCards({ totals, count }) {
  return (
    <div>
      <h2 className="section-title mb-3">สรุปผล</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg bg-primary-light/70 border border-border-color p-3">
          <div className="muted">รายรับรวม</div>
          <div className="text-2xl font-bold text-text-primary">{totals.income.toFixed(2)}</div>
        </div>
        <div className="rounded-lg bg-primary-light/70 border border-border-color p-3">
          <div className="muted">รายจ่ายรวม (รวม Fix)</div>
          <div className="text-2xl font-bold text-text-primary">{totals.expenseWithFix.toFixed(2)}</div>
        </div>
        <div className={`rounded-lg p-3 border ${
            totals.balance >= 0
            ? "bg-surface border-border-color"
            : "bg-error/10 border-error/30"
            }`}>
          <div className="muted">คงเหลือ (Balance)</div>
          <div className={`text-2xl font-bold ${
            totals.balance >= 0
            ? "text-text-primary"
            : "text-error"
            }`}>
            {totals.balance.toFixed(2)}
          </div>
        </div>
        <div className="rounded-lg bg-surface border border-border-color p-3">
          <div className="muted">จำนวนรายการ</div>
          <div className="text-2xl font-bold text-text-primary">{count}</div>
        </div>
      </div>
    </div>
  );
}