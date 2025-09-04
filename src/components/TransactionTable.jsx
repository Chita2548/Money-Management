import { useMemo, useState } from "react";
import Swal from "sweetalert2";

export default function TransactionTable({
  items,
  onDeleteTransaction,
  onUpdateTransaction,
  onEditFixedCost,
  onDeleteFixedCost,
}) {
  const [pageSizeSel, setPageSizeSel] = useState("10");
  const [pageSizeCustom, setPageSizeCustom] = useState(10);
  const pageSize = useMemo(
    () => (pageSizeSel === "custom" ? Math.max(1, Number(pageSizeCustom || 1)) : Number(pageSizeSel)),
    [pageSizeSel, pageSizeCustom]
  );
  const rowHeight = 56;
  const headerHeight = 56;
  const tableMaxHeight = headerHeight + rowHeight * pageSize;

  const [editId, setEditId] = useState(null);
  const [editRow, setEditRow] = useState({
    date: "", type: "expense", category: "", note: "", amount: "",
  });

  const startEdit = (t) => {
    if (t.isFixed) {
      onEditFixedCost?.(t.fixedId);
      return;
    }
    setEditId(t.id);
    setEditRow({
      date: t.date,
      type: t.type,
      category: t.category,
      note: t.note || "",
      amount: String(t.amount),
    });
  };

  const cancelEdit = () => {
    setEditId(null);
  };

  const saveEdit = () => {
    if (!editId) return;
    onUpdateTransaction?.(editId, {
      ...editRow,
      amount: Number(editRow.amount),
    });
    setEditId(null);
  };

  const confirmDelete = async (item) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "ยืนยันการลบ",
      html: `<div style='text-align:left'>
        <p><strong>คุณต้องการลบรายการนี้ใช่หรือไม่?</strong></p>
        <div style='margin-top:10px; padding:10px; background-color:#fef2f2; border-radius:8px; border-left:4px solid #ef4444;'>
          <div><strong>วันที่:</strong> ${item.date}</div>
          <div><strong>ประเภท:</strong> ${item.type === 'income' ? 'รายรับ' : 'รายจ่าย'}${item.isFixed ? ' (Fix cost)' : ''}</div>
          <div><strong>หมวดหมู่:</strong> ${item.category}</div>
          <div><strong>รายละเอียด:</strong> ${item.note || '-'}</div>
          <div><strong>จำนวน:</strong> ${Number(item.amount).toFixed(2)} บาท</div>
        </div>
      </div>`,
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "ลบรายการ",
      cancelButtonText: "ยกเลิก",
      reverseButtons: true
    });

    if (result.isConfirmed) {
      if (item.isFixed) {
        onDeleteFixedCost?.(item.fixedId);
      } else {
        onDeleteTransaction?.(item.id);
      }

      await Swal.fire({
        icon: "success",
        title: "ลบรายการสำเร็จ",
        text: "รายการถูกลบออกจากระบบแล้ว",
        timer: 1500,
        timerProgressBar: true
      });
    }
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title">รายการทั้งหมด</h2>

        <div className="flex items-center gap-2">
          <label className="label">แสดง</label>
          <select
            className="select w-auto"
            value={pageSizeSel}
            onChange={(e) => setPageSizeSel(e.target.value)}
          >
            <option value="5">5 รายการ</option>
            <option value="10">10 รายการ</option>
            <option value="20">20 รายการ</option>
            <option value="50">50 รายการ</option>
            <option value="custom">กำหนดเอง</option>
          </select>
          {pageSizeSel === "custom" && (
            <input
              type="number"
              min={1}
              className="input w-24"
              value={pageSizeCustom}
              onChange={(e) => setPageSizeCustom(Number(e.target.value))}
            />
          )}
        </div>
      </div>

      <div
        className="table-container"
        style={{ maxHeight: `${tableMaxHeight}px` }}
      >
        <table className="table w-full bg-surface rounded-lg">
          <thead>
            <tr>
              <th className="th" style={{ width: '90px', minWidth: '90px' }}>วันที่</th>
              <th className="th" style={{ width: '80px', minWidth: '80px' }}>ประเภท</th>
              <th className="th" style={{ width: '90px', minWidth: '90px' }}>หมวดหมู่</th>
              <th className="th" style={{ width: '140px', minWidth: '120px', maxWidth: '140px' }}>รายละเอียด</th>
              <th className="th amount-column" style={{ width: '100px', minWidth: '100px' }}>จำนวน</th>
              <th className="th text-center" style={{ width: '130px', minWidth: '130px' }}>จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr><td className="td py-6 text-center text-text-secondary/70" colSpan={6}>ยังไม่มีรายการ</td></tr>
            )}
            {items.map(t => {
              const isEditing = editId === t.id && !t.isFixed;
              return (
                <tr key={t.id}>
                  <td className="td" style={{ width: '90px' }}>
                    {isEditing ? (
                      <input type="date" className="input text-xs"
                        value={editRow.date}
                        onChange={(e) => setEditRow(v => ({ ...v, date: e.target.value }))}
                      />
                    ) : (
                      <span className="text-xs font-medium text-text-secondary">{t.date}</span>
                    )}
                  </td>
                  <td className="td" style={{ width: '80px' }}>
                    {isEditing ? (
                      <select className="select text-xs"
                        value={editRow.type}
                        onChange={(e) => setEditRow(v => ({ ...v, type: e.target.value }))}
                      >
                        <option value="income">รายรับ</option>
                        <option value="expense">รายจ่าย</option>
                      </select>
                    ) : (
                      <div className="flex flex-col gap-1">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${t.type === "income"
                          ? "bg-success/20 text-success"
                          : "bg-error/20 text-error"
                          }`}>
                          {t.type === "income" ? "รายรับ" : "รายจ่าย"}
                        </span>
                        {t.isFixed && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-warning/20 text-warning">
                            Fix cost
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="td" style={{ width: '90px' }}>
                    {isEditing ? (
                      <input className="input text-xs"
                        value={editRow.category}
                        onChange={(e) => setEditRow(v => ({ ...v, category: e.target.value }))}
                      />
                    ) : (
                      <span className="text-xs text-text-secondary truncate block" title={t.category}>
                        {t.category}
                      </span>
                    )}
                  </td>
                  <td className="td" style={{ minWidth: '140px', maxWidth: '140px' }}>
                    {isEditing ? (
                      <input className="input text-xs w-full"
                        value={editRow.note}
                        onChange={(e) => setEditRow(v => ({ ...v, note: e.target.value }))}
                      />
                    ) : (
                      <div className="flex items-center">
                        <span className="text-xs text-text-secondary truncate" title={t.note || "-"}>
                          {t.note || "-"}
                        </span>
                      </div>
                    )}
                  </td>
                  <td className={`td amount-column ${t.type === "income" ? "text-success" : "text-error"}`}
                    style={{ width: '100px' }}>
                    {isEditing ? (
                      <input type="number" min="0" step="0.01" className="input text-xs text-right"
                        value={editRow.amount}
                        onChange={(e) => setEditRow(v => ({ ...v, amount: e.target.value }))}
                      />
                    ) : (
                      <span className="font-semibold text-sm tabular-nums">
                        {Number(t.amount).toLocaleString('th-TH', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </span>
                    )}
                  </td>
                  <td className="td text-center" style={{ width: '130px' }}>
                    {isEditing ? (
                      <div className="flex gap-1 justify-center items-center">
                        <button
                          className="btn bg-success hover:bg-success/90 text-white text-xs px-2 py-1 rounded font-medium"
                          onClick={saveEdit}
                        >
                          บันทึก
                        </button>
                        <button
                          className="btn btn-cancel text-xs px-2 py-1 rounded font-medium"
                          onClick={cancelEdit}
                        >
                          ยกเลิก
                        </button>
                      </div>  
                    ) : (
                      <div className="flex gap-1 justify-center">
                        <button className="btn bg-secondary hover:bg-secondary/90 text-white text-xs px-3 py-1.5 rounded-md transition-colors"
                          onClick={() => startEdit(t)}>
                          แก้ไข
                        </button>
                        <button className="btn bg-error hover:bg-error/90 text-white text-xs px-3 py-1.5 rounded-md transition-colors"
                          onClick={() => confirmDelete(t)}>
                          ลบ
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}