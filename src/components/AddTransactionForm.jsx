import { useEffect, useMemo, useRef, useState } from "react";
import { todayLocalStr } from "../utils/date";
import { escapeHtml, formatMoney } from "../utils/format";
import {
  showConfirmModal,
  showErrorModal,
  showInfoBoxStyle,
  toastSuccess,
} from "../utils/alerts";

const DAY_NAMES = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัส", "ศุกร์", "เสาร์"];

export default function AddTransactionForm({
  categories,
  onAddTransaction,
  onAddFixedCost,
  onUpdateFixedCost,
  onToggleFixedCostActive,
  onRemoveFixedCost,
  fixedCostSum,
  monthlyFixedEstimate,
  fixedCosts,
  editingFixedId,
  onClearEditing,
  onManageCategories,
}) {
  const safeCats = useMemo(
    () => (categories?.length ? categories : ["ทั่วไป", "บิลประจำ"]),
    [categories]
  );
  const defaultFixCat = safeCats.includes("บิลประจำ") ? "บิลประจำ" : safeCats[0];

  const [txForm, setTxForm] = useState(() => ({
    date: todayLocalStr(),
    type: "expense",
    category: safeCats[0],
    amount: "",
    note: "",
  }));

  const [fixForm, setFixForm] = useState(() => ({
    name: "",
    amount: "",
    frequency: "monthly",
    payDay: 1,
    weeklyDay: 1,
    category: defaultFixCat,
  }));

  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({
    name: "",
    amount: "",
    frequency: "monthly",
    payDay: 1,
    weeklyDay: 1,
    category: defaultFixCat,
  });
  const [highlightFixId, setHighlightFixId] = useState(null);
  const fixSectionRef = useRef(null);
  const fixItemRefs = useRef({});
  const amountInputRef = useRef(null);

  const [fixListSizeSel, setFixListSizeSel] = useState("5");
  const [fixListCustom, setFixListCustom] = useState(5);
  const fixListSize = useMemo(
    () =>
      fixListSizeSel === "custom"
        ? Math.max(1, Number(fixListCustom || 1))
        : Number(fixListSizeSel),
    [fixListSizeSel, fixListCustom]
  );
  const fixListMaxHeight = 72 * fixListSize;

  // Scroll & highlight when editing a fixed cost from TransactionTable
  useEffect(() => {
    if (!editingFixedId) return;
    const fc = fixedCosts.find((f) => f.id === editingFixedId);
    if (fc) {
      setEditId(fc.id);
      setEditData({
        name: fc.name,
        amount: String(fc.amount),
        frequency: fc.frequency || "monthly",
        payDay: Number(fc.payDay ?? 1),
        weeklyDay: Number(fc.weeklyDay ?? 1),
        category: fc.category || defaultFixCat,
      });
      setHighlightFixId(fc.id);
      setTimeout(() => {
        const el = fixItemRefs.current[fc.id] || fixSectionRef.current;
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
      setTimeout(() => setHighlightFixId(null), 2200);
    }
    onClearEditing?.();
  }, [editingFixedId, fixedCosts, onClearEditing, defaultFixCat]);

  useEffect(() => {
    setTxForm((f) => ({
      ...f,
      category: safeCats.includes(f.category) ? f.category : safeCats[0],
    }));
    setFixForm((f) => ({
      ...f,
      category: safeCats.includes(f.category) ? f.category : defaultFixCat,
    }));
  }, [safeCats, defaultFixCat]);

  const addTx = async (e) => {
    e?.preventDefault();
    const errors = [];
    const amountNum = Number(txForm.amount);

    if (!txForm.date) errors.push("วันที่");
    if (!txForm.type) errors.push("ประเภท");
    if (!txForm.category) errors.push("หมวดหมู่");
    if (!txForm.amount || Number.isNaN(amountNum) || amountNum <= 0) {
      errors.push("จำนวนเงิน (ต้องมากกว่า 0)");
    }

    if (errors.length) {
      await showErrorModal(
        "เพิ่มรายการไม่สำเร็จ",
        `<div style="text-align:left">กรุณากรอกข้อมูลให้ครบ:<ul style="margin-top:8px">${errors
          .map((err) => `<li>• ${escapeHtml(err)}</li>`)
          .join("")}</ul></div>`
      );
      return;
    }

    onAddTransaction({ ...txForm, note: txForm.note.trim(), amount: amountNum });
    setTxForm((f) => ({ ...f, amount: "", note: "" }));
    toastSuccess("บันทึกรายการเรียบร้อย");
    amountInputRef.current?.focus();
  };

  const validateFixFields = (form) => {
    const errors = [];
    const amountNum = Number(form.amount);
    if (!form.name?.trim()) errors.push("ชื่อค่าใช้จ่าย");
    if (!form.amount || Number.isNaN(amountNum) || amountNum <= 0) {
      errors.push("จำนวนเงิน (ต้องมากกว่า 0)");
    }
    if (form.frequency === "monthly") {
      const payDayNum = Number(form.payDay);
      if (!payDayNum || Number.isNaN(payDayNum) || payDayNum < 1 || payDayNum > 31) {
        errors.push("รอบตัด (1–31)");
      }
    } else {
      const w = Number(form.weeklyDay);
      if (!w || Number.isNaN(w) || w < 1 || w > 7) {
        errors.push("วันในสัปดาห์ (จันทร์–อาทิตย์)");
      }
    }
    if (!form.category?.trim()) errors.push("หมวดหมู่");
    return { errors, amountNum };
  };

  const addFix = async (e) => {
    e?.preventDefault();
    const { errors, amountNum } = validateFixFields(fixForm);

    if (errors.length) {
      await showErrorModal(
        "เพิ่ม Fix cost ไม่สำเร็จ",
        `<div style="text-align:left">กรุณากรอกข้อมูลให้ครบ:<ul style="margin-top:8px">${errors
          .map((err) => `<li>• ${escapeHtml(err)}</li>`)
          .join("")}</ul></div>`
      );
      return;
    }

    onAddFixedCost({
      ...fixForm,
      amount: amountNum,
      payDay: Number(fixForm.payDay),
      weeklyDay: Number(fixForm.weeklyDay),
    });
    setFixForm({
      name: "",
      amount: "",
      frequency: "monthly",
      payDay: 1,
      weeklyDay: 1,
      category: defaultFixCat,
    });
    toastSuccess("เพิ่ม Fix cost เรียบร้อย");
  };

  const confirmDeleteFixedCost = async (fc) => {
    const freqText =
      (fc.frequency || "monthly") === "weekly"
        ? `รายสัปดาห์ · ทุกวัน${DAY_NAMES[Number(fc.weeklyDay) % 7]}`
        : `รายเดือน · วันที่ ${fc.payDay}`;

    const result = await showConfirmModal({
      title: "ยืนยันการลบ Fix cost",
      html: `<div style="text-align:left">
        <p><strong>ลบรายการประจำนี้จะลบออกทุกเดือน/ทุกสัปดาห์</strong></p>
        <div style="${showInfoBoxStyle()}">
          <div><strong>ชื่อ:</strong> ${escapeHtml(fc.name)}</div>
          <div><strong>จำนวน:</strong> ${formatMoney(fc.amount)} บาท</div>
          <div><strong>ความถี่:</strong> ${escapeHtml(freqText)}</div>
          <div><strong>หมวดหมู่:</strong> ${escapeHtml(fc.category)}</div>
        </div>
      </div>`,
      confirmText: "ลบทั้งหมด",
      cancelText: "ยกเลิก",
      isDanger: true,
    });

    if (result.isConfirmed) {
      onRemoveFixedCost(fc.id);
      toastSuccess("ลบ Fix cost แล้ว");
    }
  };

  const startEdit = (fc) => {
    setEditId(fc.id);
    setEditData({
      name: fc.name,
      amount: String(fc.amount),
      frequency: fc.frequency || "monthly",
      payDay: Number(fc.payDay ?? 1),
      weeklyDay: Number(fc.weeklyDay ?? 1),
      category: fc.category || defaultFixCat,
    });
  };

  const cancelEdit = () => setEditId(null);

  const saveEdit = async () => {
    if (!editId) return;
    const { errors, amountNum } = validateFixFields(editData);
    if (errors.length) {
      await showErrorModal(
        "แก้ไข Fix cost ไม่สำเร็จ",
        `<div style="text-align:left">กรุณาตรวจสอบข้อมูล:<ul style="margin-top:8px">${errors
          .map((err) => `<li>• ${escapeHtml(err)}</li>`)
          .join("")}</ul></div>`
      );
      return;
    }
    onUpdateFixedCost(editId, {
      ...editData,
      amount: amountNum,
      payDay: Number(editData.payDay),
      weeklyDay: Number(editData.weeklyDay),
    });
    setEditId(null);
    toastSuccess("บันทึกการแก้ไข Fix cost แล้ว");
  };

  const editCategoryOptions = useMemo(() => {
    if (safeCats.includes(editData.category)) return safeCats;
    return [editData.category, ...safeCats].filter(Boolean);
  }, [safeCats, editData.category]);

  return (
    <div className="space-y-6">
      {/* Quick Transaction Form */}
      <form onSubmit={addTx}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="section-title">เพิ่มรายการ</h2>
          <span className="muted">กด Enter เพื่อบันทึกเร็ว</span>
        </div>

        {/* Segmented Type Toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-background border border-border-color mb-3">
          <button
            type="button"
            className={`py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              txForm.type === "expense"
                ? "bg-error text-white shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            }`}
            onClick={() => setTxForm((v) => ({ ...v, type: "expense" }))}
          >
            − รายจ่าย
          </button>
          <button
            type="button"
            className={`py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              txForm.type === "income"
                ? "bg-success text-white shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            }`}
            onClick={() => setTxForm((v) => ({ ...v, type: "income" }))}
          >
            + รายรับ
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="label">วันที่</label>
            <input
              type="date"
              className="input"
              value={txForm.date}
              onChange={(e) => setTxForm((v) => ({ ...v, date: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">จำนวนเงิน (บาท)</label>
            <input
              ref={amountInputRef}
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              className="input tabular-nums"
              placeholder="0.00"
              value={txForm.amount}
              onChange={(e) => setTxForm((v) => ({ ...v, amount: e.target.value }))}
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="label mb-0">หมวดหมู่</label>
              <button
                type="button"
                className="icon-btn text-xs"
                title="จัดการหมวดหมู่"
                onClick={onManageCategories}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M19.4 15a7.97 7.97 0 0 0 .06-1 7.97 7.97 0 0 0-.06-1l2.02-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.38.96a7.97 7.97 0 0 0-1.74-1l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54a7.97 7.97 0 0 0-1.74 1l-2.38-.96a.5.5 0 0 0-.6.22L2.5 9.78a.5.5 0 0 0 .12.64L4.64 12a7.97 7.97 0 0 0-.06 1c0 .34.02.67.06 1l-2.02 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.38-.96c.54.41 1.13.74 1.74 1l.36 2.54a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.54c.61-.26 1.2-.59 1.74-1l2.38.96a.5.5 0 0 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64L19.4 15Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </svg>
                <span>จัดการ</span>
              </button>
            </div>
            <select
              className="select"
              value={txForm.category}
              onChange={(e) => setTxForm((v) => ({ ...v, category: e.target.value }))}
            >
              {safeCats.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="label">รายละเอียด (ถ้ามี)</label>
            <input
              type="text"
              className="input"
              placeholder="เช่น กาแฟ, ค่าข้าวเที่ยง, เงินเดือน"
              value={txForm.note}
              onChange={(e) => setTxForm((v) => ({ ...v, note: e.target.value }))}
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn bg-primary hover:bg-primary-hover text-white w-full py-2.5 mt-4"
        >
          + เพิ่มรายการ
        </button>
      </form>

      {/* Fixed Cost Section */}
      <div className="border-t border-border-color pt-5" ref={fixSectionRef}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="section-title">Fix cost</h2>
          <span className="muted">รายจ่ายประจำ (รายเดือน/รายสัปดาห์)</span>
        </div>

        <form onSubmit={addFix} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="label">ชื่อค่าใช้จ่าย</label>
              <input
                className="input"
                placeholder="เช่น เน็ตบ้าน, ค่าเช่า, ประกัน"
                value={fixForm.name}
                onChange={(e) => setFixForm((v) => ({ ...v, name: e.target.value }))}
              />
            </div>

            <div>
              <label className="label">จำนวนเงิน (บาท)</label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                className="input tabular-nums"
                placeholder="0.00"
                value={fixForm.amount}
                onChange={(e) => setFixForm((v) => ({ ...v, amount: e.target.value }))}
              />
            </div>

            <div>
              <label className="label">ความถี่</label>
              <select
                className="select"
                value={fixForm.frequency}
                onChange={(e) =>
                  setFixForm((v) => ({ ...v, frequency: e.target.value }))
                }
              >
                <option value="monthly">รายเดือน</option>
                <option value="weekly">รายสัปดาห์</option>
              </select>
            </div>

            {fixForm.frequency === "monthly" ? (
              <div>
                <label className="label">รอบตัด (1–31)</label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  className="input tabular-nums"
                  value={fixForm.payDay}
                  onChange={(e) =>
                    setFixForm((v) => ({ ...v, payDay: e.target.value }))
                  }
                />
              </div>
            ) : (
              <div>
                <label className="label">วันในสัปดาห์</label>
                <select
                  className="select"
                  value={fixForm.weeklyDay}
                  onChange={(e) =>
                    setFixForm((v) => ({ ...v, weeklyDay: Number(e.target.value) }))
                  }
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <option key={n} value={n}>
                      ทุกวัน{DAY_NAMES[n % 7]}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="label">หมวดหมู่</label>
              <select
                className="select"
                value={fixForm.category}
                onChange={(e) =>
                  setFixForm((v) => ({ ...v, category: e.target.value }))
                }
              >
                {safeCats.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="btn bg-primary hover:bg-primary-hover text-white px-4 py-2"
          >
            + เพิ่ม Fix cost
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-color pt-3">
          <div className="text-left space-y-0.5">
            <div className="muted">
              เฉลี่ยต่อเดือน (เปิดใช้):{" "}
              <b className="text-primary tabular-nums">
                {formatMoney(monthlyFixedEstimate)}
              </b>
            </div>
            <div className="text-xs text-text-secondary">
              รวมในช่วงวันที่ที่กรอง:{" "}
              <span className="tabular-nums font-medium">
                {formatMoney(fixedCostSum)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="muted">แสดง</label>
            <select
              className="select w-auto"
              value={fixListSizeSel}
              onChange={(e) => setFixListSizeSel(e.target.value)}
            >
              <option value="5">5 รายการ</option>
              <option value="10">10 รายการ</option>
              <option value="20">20 รายการ</option>
              <option value="custom">กำหนดเอง</option>
            </select>
            {fixListSizeSel === "custom" && (
              <input
                type="number"
                min={1}
                className="input w-20"
                value={fixListCustom}
                onChange={(e) => setFixListCustom(Number(e.target.value))}
              />
            )}
          </div>
        </div>

        {fixedCosts.length > 0 && (
          <div
            className="mt-3 space-y-2 overflow-y-auto pr-1"
            style={{ maxHeight: `${fixListMaxHeight}px` }}
          >
            {fixedCosts.map((fc) => {
              const isWeekly = (fc.frequency || "monthly") === "weekly";
              const isActive = fc.active !== false;
              const isHighlighted = highlightFixId === fc.id;

              return (
                <div
                  key={fc.id}
                  ref={(el) => {
                    fixItemRefs.current[fc.id] = el;
                  }}
                  className={`flex flex-col gap-2 rounded-lg border p-3 transition-opacity ${
                    isActive
                      ? "bg-primary-light/40 border-border-color"
                      : "bg-surface/60 border-border-color opacity-60"
                  } ${isHighlighted ? "pulse-highlight" : ""}`}
                >
                  {editId === fc.id ? (
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        className="input col-span-2"
                        placeholder="ชื่อค่าใช้จ่าย"
                        value={editData.name}
                        onChange={(e) =>
                          setEditData((v) => ({ ...v, name: e.target.value }))
                        }
                      />
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        className="input tabular-nums"
                        value={editData.amount}
                        onChange={(e) =>
                          setEditData((v) => ({ ...v, amount: e.target.value }))
                        }
                      />
                      <select
                        className="select"
                        value={editData.frequency}
                        onChange={(e) =>
                          setEditData((v) => ({ ...v, frequency: e.target.value }))
                        }
                      >
                        <option value="monthly">รายเดือน</option>
                        <option value="weekly">รายสัปดาห์</option>
                      </select>

                      {editData.frequency === "weekly" ? (
                        <select
                          className="select"
                          value={editData.weeklyDay}
                          onChange={(e) =>
                            setEditData((v) => ({
                              ...v,
                              weeklyDay: Number(e.target.value),
                            }))
                          }
                        >
                          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                            <option key={n} value={n}>
                              ทุกวัน{DAY_NAMES[n % 7]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="number"
                          min="1"
                          max="31"
                          className="input tabular-nums"
                          value={editData.payDay}
                          onChange={(e) =>
                            setEditData((v) => ({ ...v, payDay: e.target.value }))
                          }
                        />
                      )}

                      <select
                        className="select"
                        value={editData.category}
                        onChange={(e) =>
                          setEditData((v) => ({ ...v, category: e.target.value }))
                        }
                      >
                        {editCategoryOptions.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>

                      <div className="col-span-2 flex gap-2">
                        <button
                          type="button"
                          className="btn bg-success text-white px-3 py-1.5"
                          onClick={saveEdit}
                        >
                          บันทึก
                        </button>
                        <button
                          type="button"
                          className="btn btn-cancel px-3 py-1.5"
                          onClick={cancelEdit}
                        >
                          ยกเลิก
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 justify-between text-left">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-text-primary flex items-center gap-2">
                          <span className="truncate">{fc.name}</span>
                          {!isActive && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-border-color text-text-secondary">
                              พักใช้งาน
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-text-secondary">
                          {isWeekly
                            ? `ทุกวัน${DAY_NAMES[Number(fc.weeklyDay) % 7]}`
                            : `ทุกวันที่ ${fc.payDay}`}{" "}
                          · {fc.category}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-text-primary tabular-nums mr-1">
                          {formatMoney(fc.amount)}
                        </span>
                        <button
                          type="button"
                          className="icon-btn text-xs"
                          title={isActive ? "พักใช้งานชั่วคราว" : "เปิดใช้งานอีกครั้ง"}
                          onClick={() => onToggleFixedCostActive(fc.id)}
                        >
                          {isActive ? "พัก" : "เปิด"}
                        </button>
                        <button
                          type="button"
                          className="btn bg-secondary text-white text-xs px-2.5 py-1"
                          onClick={() => startEdit(fc)}
                        >
                          แก้ไข
                        </button>
                        <button
                          type="button"
                          className="btn bg-error text-white text-xs px-2.5 py-1"
                          onClick={() => confirmDeleteFixedCost(fc)}
                        >
                          ลบ
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
