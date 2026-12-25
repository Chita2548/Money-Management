import { useEffect, useMemo, useState } from "react";
import { formatThaiShortDate } from "../utils/date";
import { escapeHtml, formatMoney } from "../utils/format";
import {
  showConfirmModal,
  showErrorModal,
  showInfoBoxStyle,
  toastSuccess,
} from "../utils/alerts";

export default function TransactionTable({
  items,
  categories = [],
  onDeleteTransaction,
  onUpdateTransaction,
  onEditFixedCost,
  onDeleteFixedCost,
}) {
  const [pageSizeSel, setPageSizeSel] = useState("10");
  const [pageSizeCustom, setPageSizeCustom] = useState(10);
  const [page, setPage] = useState(1);

  const pageSize = useMemo(
    () =>
      pageSizeSel === "custom"
        ? Math.max(1, Number(pageSizeCustom || 1))
        : Number(pageSizeSel),
    [pageSizeSel, pageSizeCustom]
  );

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  useEffect(() => {
    setPage((p) => Math.min(p, totalPages));
  }, [totalPages]);

  const pagedItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, page, pageSize]);

  const [editId, setEditId] = useState(null);
  const [editRow, setEditRow] = useState({
    date: "",
    type: "expense",
    category: "",
    note: "",
    amount: "",
  });

  const editCategoryOptions = useMemo(() => {
    const base = categories.length ? categories : ["ทั่วไป"];
    if (editRow.category && !base.includes(editRow.category)) {
      return [editRow.category, ...base];
    }
    return base;
  }, [categories, editRow.category]);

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

  const cancelEdit = () => setEditId(null);

  const saveEdit = async () => {
    if (!editId) return;
    const amountNum = Number(editRow.amount);
    const errors = [];
    if (!editRow.date) errors.push("วันที่");
    if (!editRow.category?.trim()) errors.push("หมวดหมู่");
    if (!editRow.amount || Number.isNaN(amountNum) || amountNum <= 0) {
      errors.push("จำนวนเงิน (ต้องมากกว่า 0)");
    }

    if (errors.length) {
      await showErrorModal(
        "แก้ไขรายการไม่สำเร็จ",
        `<div style="text-align:left">กรุณาตรวจสอบ:<ul style="margin-top:8px">${errors
          .map((e) => `<li>• ${escapeHtml(e)}</li>`)
          .join("")}</ul></div>`
      );
      return;
    }

    onUpdateTransaction?.(editId, {
      ...editRow,
      note: editRow.note.trim(),
      amount: amountNum,
    });
    setEditId(null);
    toastSuccess("บันทึกการแก้ไขแล้ว");
  };

  const confirmDelete = async (item) => {
    const title = item.isFixed ? "ยืนยันการลบ Fix cost ทั้งชุด" : "ยืนยันการลบรายการ";
    const warning = item.isFixed
      ? "<strong>หมายเหตุ:</strong> การลบนี้จะลบ Fix cost ต้นฉบับออกทุกเดือน/ทุกสัปดาห์"
      : "<strong>คุณต้องการลบรายการนี้ใช่หรือไม่?</strong>";

    const result = await showConfirmModal({
      title,
      html: `<div style="text-align:left">
        <p>${warning}</p>
        <div style="${showInfoBoxStyle()}">
          <div><strong>วันที่:</strong> ${escapeHtml(item.date)}</div>
          <div><strong>ประเภท:</strong> ${item.type === "income" ? "รายรับ" : "รายจ่าย"}${
        item.isFixed ? " (Fix cost)" : ""
      }</div>
          <div><strong>หมวดหมู่:</strong> ${escapeHtml(item.category)}</div>
          <div><strong>รายละเอียด:</strong> ${escapeHtml(item.note || "-")}</div>
          <div><strong>จำนวน:</strong> ${formatMoney(item.amount)} บาท</div>
        </div>
      </div>`,
      confirmText: item.isFixed ? "ลบ Fix cost ทั้งหมด" : "ลบรายการ",
      cancelText: "ยกเลิก",
      isDanger: true,
    });

    if (result.isConfirmed) {
      if (item.isFixed) {
        onDeleteFixedCost?.(item.fixedId);
      } else {
        onDeleteTransaction?.(item.id);
      }
      toastSuccess("ลบรายการเรียบร้อย");
    }
  };

  const startIdx = items.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(page * pageSize, items.length);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="section-title">รายการทั้งหมด</h2>
          <span className="muted">
            ({startIdx}–{endIdx} จาก {items.length})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <label className="muted">แสดงหน้าละ</label>
          <select
            className="select w-auto"
            value={pageSizeSel}
            onChange={(e) => {
              setPageSizeSel(e.target.value);
              setPage(1);
            }}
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
              className="input w-20"
              value={pageSizeCustom}
              onChange={(e) => {
                setPageSizeCustom(Number(e.target.value));
                setPage(1);
              }}
            />
          )}
        </div>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-2.5">
        {pagedItems.length === 0 && (
          <div className="py-8 text-center muted border border-dashed border-border-color rounded-xl">
            ยังไม่มีรายการในช่วงเวลานี้
          </div>
        )}
        {pagedItems.map((t) => {
          const isEditing = editId === t.id && !t.isFixed;
          return (
            <div
              key={t.id}
              className="rounded-xl border border-border-color bg-surface p-3 space-y-2 text-left"
            >
              {isEditing ? (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    className="input text-xs"
                    value={editRow.date}
                    onChange={(e) => setEditRow((v) => ({ ...v, date: e.target.value }))}
                  />
                  <select
                    className="select text-xs"
                    value={editRow.type}
                    onChange={(e) => setEditRow((v) => ({ ...v, type: e.target.value }))}
                  >
                    <option value="income">รายรับ</option>
                    <option value="expense">รายจ่าย</option>
                  </select>
                  <select
                    className="select text-xs"
                    value={editRow.category}
                    onChange={(e) =>
                      setEditRow((v) => ({ ...v, category: e.target.value }))
                    }
                  >
                    {editCategoryOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    className="input text-xs text-right tabular-nums"
                    value={editRow.amount}
                    onChange={(e) => setEditRow((v) => ({ ...v, amount: e.target.value }))}
                  />
                  <input
                    className="input text-xs col-span-2"
                    placeholder="รายละเอียด"
                    value={editRow.note}
                    onChange={(e) => setEditRow((v) => ({ ...v, note: e.target.value }))}
                  />
                  <div className="col-span-2 flex gap-2">
                    <button
                      type="button"
                      className="btn bg-success text-white flex-1"
                      onClick={saveEdit}
                    >
                      บันทึก
                    </button>
                    <button
                      type="button"
                      className="btn btn-cancel flex-1"
                      onClick={cancelEdit}
                    >
                      ยกเลิก
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            t.type === "income"
                              ? "bg-success/15 text-success"
                              : "bg-error/15 text-error"
                          }`}
                        >
                          {t.type === "income" ? "รายรับ" : "รายจ่าย"}
                        </span>
                        {t.isFixed && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-warning/15 text-warning">
                            Fix
                          </span>
                        )}
                        <span className="text-xs text-text-secondary" title={t.date}>
                          {formatThaiShortDate(t.date)}
                        </span>
                      </div>
                      <div className="font-medium text-sm text-text-primary mt-1 break-words">
                        {t.note || t.category}
                      </div>
                      <div className="text-xs text-text-secondary">{t.category}</div>
                    </div>
                    <div
                      className={`font-bold text-base tabular-nums shrink-0 ${
                        t.type === "income" ? "text-success" : "text-error"
                      }`}
                    >
                      {t.type === "income" ? "+" : "-"}
                      {formatMoney(t.amount)}
                    </div>
                  </div>
                  <div className="flex justify-end gap-1.5 pt-1 border-t border-border-color">
                    <button
                      type="button"
                      className="btn bg-secondary text-white text-xs px-3 py-1"
                      onClick={() => startEdit(t)}
                    >
                      {t.isFixed ? "แก้ Fix" : "แก้ไข"}
                    </button>
                    <button
                      type="button"
                      className="btn bg-error text-white text-xs px-3 py-1"
                      onClick={() => confirmDelete(t)}
                    >
                      ลบ
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block table-container">
        <table className="table">
          <thead>
            <tr>
              <th className="th">วันที่</th>
              <th className="th">ประเภท</th>
              <th className="th">หมวดหมู่</th>
              <th className="th">รายละเอียด</th>
              <th className="th amount-column">จำนวน (บาท)</th>
              <th className="th text-center">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {pagedItems.length === 0 && (
              <tr>
                <td className="td py-8 text-center muted" colSpan={6}>
                  ยังไม่มีรายการในช่วงเวลานี้
                </td>
              </tr>
            )}
            {pagedItems.map((t) => {
              const isEditing = editId === t.id && !t.isFixed;
              return (
                <tr key={t.id}>
                  <td className="td whitespace-nowrap">
                    {isEditing ? (
                      <input
                        type="date"
                        className="input text-xs"
                        value={editRow.date}
                        onChange={(e) =>
                          setEditRow((v) => ({ ...v, date: e.target.value }))
                        }
                      />
                    ) : (
                      <span
                        className="text-xs font-medium text-text-secondary"
                        title={t.date}
                      >
                        {formatThaiShortDate(t.date)}
                      </span>
                    )}
                  </td>
                  <td className="td whitespace-nowrap">
                    {isEditing ? (
                      <select
                        className="select text-xs"
                        value={editRow.type}
                        onChange={(e) =>
                          setEditRow((v) => ({ ...v, type: e.target.value }))
                        }
                      >
                        <option value="income">รายรับ</option>
                        <option value="expense">รายจ่าย</option>
                      </select>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            t.type === "income"
                              ? "bg-success/15 text-success"
                              : "bg-error/15 text-error"
                          }`}
                        >
                          {t.type === "income" ? "รายรับ" : "รายจ่าย"}
                        </span>
                        {t.isFixed && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-warning/15 text-warning">
                            Fix
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="td">
                    {isEditing ? (
                      <select
                        className="select text-xs"
                        value={editRow.category}
                        onChange={(e) =>
                          setEditRow((v) => ({ ...v, category: e.target.value }))
                        }
                      >
                        {editCategoryOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs text-text-secondary">{t.category}</span>
                    )}
                  </td>
                  <td className="td max-w-[260px]">
                    {isEditing ? (
                      <input
                        className="input text-xs"
                        value={editRow.note}
                        onChange={(e) =>
                          setEditRow((v) => ({ ...v, note: e.target.value }))
                        }
                      />
                    ) : (
                      <span className="text-xs text-text-primary block truncate" title={t.note || "-"}>
                        {t.note || "-"}
                      </span>
                    )}
                  </td>
                  <td
                    className={`td amount-column font-semibold ${
                      t.type === "income" ? "text-success" : "text-error"
                    }`}
                  >
                    {isEditing ? (
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        className="input text-xs text-right tabular-nums w-28 ml-auto"
                        value={editRow.amount}
                        onChange={(e) =>
                          setEditRow((v) => ({ ...v, amount: e.target.value }))
                        }
                      />
                    ) : (
                      <span>
                        {t.type === "income" ? "+" : "-"}
                        {formatMoney(t.amount)}
                      </span>
                    )}
                  </td>
                  <td className="td text-center whitespace-nowrap">
                    {isEditing ? (
                      <div className="flex gap-1.5 justify-center">
                        <button
                          type="button"
                          className="btn bg-success text-white text-xs px-2.5 py-1"
                          onClick={saveEdit}
                        >
                          บันทึก
                        </button>
                        <button
                          type="button"
                          className="btn btn-cancel text-xs px-2.5 py-1"
                          onClick={cancelEdit}
                        >
                          ยกเลิก
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-1.5 justify-center">
                        <button
                          type="button"
                          className="btn bg-secondary text-white text-xs px-2.5 py-1"
                          onClick={() => startEdit(t)}
                        >
                          {t.isFixed ? "แก้ Fix" : "แก้ไข"}
                        </button>
                        <button
                          type="button"
                          className="btn bg-error text-white text-xs px-2.5 py-1"
                          onClick={() => confirmDelete(t)}
                        >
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

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            className="btn btn-cancel text-xs"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ← ก่อนหน้า
          </button>
          <span className="muted px-2 tabular-nums">
            หน้า {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-cancel text-xs"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            ถัดไป →
          </button>
        </div>
      )}
    </div>
  );
}
