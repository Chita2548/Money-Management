import { formatMoney } from "../utils/format";

export default function SummaryCards({ totals, count, periodLabel }) {
  const savingsText =
    totals.savingsRate === null ? "-" : `${totals.savingsRate.toFixed(1)}%`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="section-title">สรุปผล</h2>
        {periodLabel && (
          <span className="badge">{periodLabel}</span>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-primary-light/60 border border-border-color p-3 text-left">
          <div className="muted">รายรับรวม</div>
          <div className="text-lg sm:text-xl font-bold text-success tabular-nums mt-0.5">
            {formatMoney(totals.income)}
          </div>
        </div>

        <div className="rounded-xl bg-primary-light/60 border border-border-color p-3 text-left">
          <div className="muted">รายจ่าย (รวม Fix)</div>
          <div className="text-lg sm:text-xl font-bold text-error tabular-nums mt-0.5">
            {formatMoney(totals.expenseWithFix)}
          </div>
        </div>

        <div
          className={`rounded-xl p-3 border text-left ${
            totals.balance >= 0
              ? "bg-surface border-border-color"
              : "bg-error/10 border-error/30"
          }`}
        >
          <div className="muted">คงเหลือ (Balance)</div>
          <div
            className={`text-lg sm:text-xl font-bold tabular-nums mt-0.5 ${
              totals.balance >= 0 ? "text-text-primary" : "text-error"
            }`}
          >
            {formatMoney(totals.balance)}
          </div>
          {totals.savingsRate !== null && (
            <div className="text-xs text-text-secondary mt-0.5">
              อัตราออม {savingsText}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-surface border border-border-color p-3 text-left">
          <div className="muted">จำนวนรายการ</div>
          <div className="text-lg sm:text-xl font-bold text-text-primary tabular-nums mt-0.5">
            {count.toLocaleString("th-TH")}
          </div>
        </div>
      </div>
    </div>
  );
}
