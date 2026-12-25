export function formatMoney(amount) {
  return Number(amount || 0).toLocaleString("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeCsvCell(value) {
  const s = String(value ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export function exportTransactionsToCSV(items, filename = "money-data.csv") {
  const headers = ["วันที่", "ประเภท", "Fix Cost", "หมวดหมู่", "รายละเอียด", "จำนวนเงิน"];
  const rows = items.map((t) => [
    t.date,
    t.type === "income" ? "รายรับ" : "รายจ่าย",
    t.isFixed ? "ใช่" : "ไม่ใช่",
    t.category,
    t.note || "",
    Number(t.amount || 0).toFixed(2),
  ]);

  // UTF-8 BOM ensures Excel opens Thai text properly
  const csv = "\uFEFF" + [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
