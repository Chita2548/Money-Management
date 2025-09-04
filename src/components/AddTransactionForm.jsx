import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";

const DAY_NAMES = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัส", "ศุกร์", "เสาร์"];

export default function AddTransactionForm({
  categories,
  onAddTransaction,
  onAddFixedCost,
  onUpdateFixedCost,
  onRemoveFixedCost,
  fixedCostSum,
  fixedCosts,
  editingFixedId,
  onClearEditing,
  onManageCategories, // new
}) {
  const safeCats = categories?.length ? categories : ["ทั่วไป"];

  const [txForm, setTxForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: "expense",
    category: safeCats[0],
    amount: "",
    note: "",
  });

  const [fixForm, setFixForm] = useState({
    name: "",
    amount: "",
    frequency: "monthly", // monthly | weekly
    payDay: 1,            // monthly only (1-31)
    weeklyDay: 1,         // weekly only (1=จันทร์ ... 7=อาทิตย์)
    category: "บิลประจำ",
  });

  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({
    name: "", amount: "", frequency: "monthly", payDay: 1, weeklyDay: 1, category: "บิลประจำ"
  });

  const [fixListSizeSel, setFixListSizeSel] = useState("10");
  const [fixListCustom, setFixListCustom] = useState(10);
  const fixListSize = useMemo(() => {
    return fixListSizeSel === "custom" ? Math.max(1, Number(fixListCustom || 1)) : Number(fixListSizeSel);
  }, [fixListSizeSel, fixListCustom]);
  const fixItemHeight = 64;
  const fixListMaxHeight = fixItemHeight * fixListSize;

  useEffect(() => {
    if (editingFixedId) {
      const fc = fixedCosts.find(f => f.id === editingFixedId);
      if (fc) {
        setEditId(fc.id);
        setEditData({
          name: fc.name,
          amount: String(fc.amount),
          frequency: fc.frequency || "monthly",
          payDay: Number(fc.payDay ?? 1),
          weeklyDay: Number(fc.weeklyDay ?? 1),
          category: fc.category || "บิลประจำ",
        });
      }
      onClearEditing?.();
    }
  }, [editingFixedId, fixedCosts, onClearEditing]);

  useEffect(() => {
    setTxForm(f => ({
      ...f,
      category: safeCats.includes(f.category) ? f.category : safeCats[0]
    }));
  }, [categories]); // eslint-disable-line

  const addTx = async () => {
    const errors = [];
    const amountNum = Number(txForm.amount);

    if (!txForm.date) errors.push("วันที่");
    if (!txForm.type) errors.push("ประเภท");
    if (!txForm.category) errors.push("หมวดหมู่");
    if (!txForm.amount || isNaN(amountNum) || amountNum <= 0) {
      errors.push("จำนวนเงิน (ต้องมากกว่า 0)");
    }

    if (errors.length) {
      await Swal.fire({
        icon: "error",
        title: "เพิ่มรายการไม่สำเร็จ",
        html: `<div style='text-align:left'>กรุณากรอกข้อมูลให้ครบ:<ul style='margin-top:8px'>${errors.map(e => `<li>• ${e}</li>`).join("")}</ul></div>`,
        confirmButtonText: "ตกลง",
      });
      return;
    }

    onAddTransaction({ ...txForm, amount: amountNum });
    setTxForm(f => ({ ...f, amount: "", note: "" }));

    await Swal.fire({
      icon: "success",
      title: "เพิ่มรายการสำเร็จ",
      text: "บันทึกรายการเรียบร้อย",
      confirmButtonText: "OK",
    });
  };

  const addFix = async () => {
    const errors = [];
    const amountNum = Number(fixForm.amount);

    if (!fixForm.name?.trim()) errors.push("ชื่อค่าใช้จ่าย");
    if (!fixForm.amount || isNaN(amountNum) || amountNum <= 0) errors.push("จำนวนเงิน (ต้องมากกว่า 0)");

    if (fixForm.frequency === "monthly") {
      const payDayNum = Number(fixForm.payDay);
      if (!payDayNum || isNaN(payDayNum) || payDayNum < 1 || payDayNum > 31) errors.push("รอบตัด (1–31)");
    } else {
      const w = Number(fixForm.weeklyDay);
      if (!w || isNaN(w) || w < 1 || w > 7) errors.push("วันในสัปดาห์ (จันทร์–อาทิตย์)");
    }

    if (!fixForm.category?.trim()) errors.push("หมวดหมู่");

    if (errors.length) {
      await Swal.fire({
        icon: "error",
        title: "เพิ่ม Fix cost ไม่สำเร็จ",
        html: `<div style='text-align:left'>กรุณากรอกข้อมูลให้ครบ:<ul style='margin-top:8px'>${errors.map(e => `<li>• ${e}</li>`).join("")}</ul></div>`,
        confirmButtonText: "ตกลง",
      });
      return;
    }

    onAddFixedCost({
      ...fixForm,
      amount: amountNum,
      payDay: Number(fixForm.payDay),
      weeklyDay: Number(fixForm.weeklyDay),
    });
    setFixForm({ name: "", amount: "", frequency: "monthly", payDay: 1, weeklyDay: 1, category: "บิลประจำ" });

    await Swal.fire({
      icon: "success",
      title: "เพิ่ม Fix cost สำเร็จ",
      text: "บันทึกรายการเรียบร้อย",
      confirmButtonText: "OK",
    });
  };

  const confirmDeleteFixedCost = async (fc) => {
    const freqText = (fc.frequency || "monthly") === "weekly"
      ? `รายสัปดาห์ · ทุกวัน${DAY_NAMES[(Number(fc.weeklyDay) % 7)]}`
      : `รายเดือน · วันที่ ${fc.payDay}`;

    const result = await Swal.fire({
      icon: "warning",
      title: "ยืนยันการลบ Fix cost",
      html: `<div style='text-align:left'>
        <p><strong>คุณต้องการลบรายการนี้ใช่หรือไม่?</strong></p>
        <div style='margin-top:10px; padding:10px; background-color:#fef2f2; border-radius:8px; border-left:4px solid #ef4444;'>
          <div><strong>ชื่อ:</strong> ${fc.name}</div>
          <div><strong>จำนวน:</strong> ${Number(fc.amount).toFixed(2)} บาท</div>
          <div><strong>ความถี่:</strong> ${freqText}</div>
          <div><strong>หมวดหมู่:</strong> ${fc.category}</div>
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
      onRemoveFixedCost(fc.id);
      await Swal.fire({
        icon: "success",
        title: "ลบ Fix cost สำเร็จ",
        text: "รายการถูกลบออกจากระบบแล้ว",
        timer: 1500,
        timerProgressBar: true
      });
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
      category: fc.category || "บิลประจำ",
    });
  };
  const cancelEdit = () => setEditId(null);
  const saveEdit = () => {
    if (!editId) return;
    onUpdateFixedCost(editId, {
      ...editData,
      amount: Number(editData.amount),
      payDay: Number(editData.payDay),
      weeklyDay: Number(editData.weeklyDay),
    });
    setEditId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="section-title">เพิ่มรายการ</h2>
          <span className="muted">บันทึกรายรับ/รายจ่าย</span>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="label">วันที่</label>
            <input type="date" className="input" value={txForm.date}
              onChange={e => setTxForm(v => ({ ...v, date: e.target.value }))} />
          </div>
          <div>
            <label className="label">ประเภท</label>
            <select className="select" value={txForm.type}
              onChange={e => setTxForm(v => ({ ...v, type: e.target.value }))}>
              <option value="expense">รายจ่าย</option>
              <option value="income">รายรับ</option>
            </select>
          </div>
          <div>
            <label className="label flex items-center justify-between">
              <span>หมวดหมู่</span>
              <button type="button" className="icon-btn" title="จัดการหมวดหมู่" onClick={onManageCategories}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" stroke="currentColor" strokeWidth="1.6"/>
                  <path d="M19.4 15a7.97 7.97 0 0 0 .06-1 7.97 7.97 0 0 0-.06-1l2.02-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.38.96a7.97 7.97 0 0 0-1.74-1l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54a7.97 7.97 0 0 0-1.74 1l-2.38-.96a.5.5 0 0 0-.6.22L2.5 9.78a.5.5 0 0 0 .12.64L4.64 12a7.97 7.97 0 0 0-.06 1c0 .34.02.67.06 1l-2.02 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.38-.96c.54.41 1.13.74 1.74 1l.36 2.54a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.54c.61-.26 1.2-.59 1.74-1l2.38.96a.5.5 0 0 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64L19.4 15Z" stroke="currentColor" strokeWidth="1.6"/>
                </svg>
              </button>
            </label>
            <select className="select" value={txForm.category}
              onChange={e => setTxForm(v => ({ ...v, category: e.target.value }))}>
              {safeCats.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="label">จำนวนเงิน</label>
            <input type="number" min="0" step="0.01" className="input" value={txForm.amount}
              onChange={e => setTxForm(v => ({ ...v, amount: e.target.value }))} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">รายละเอียด (ถ้ามี)</label>
            <input type="text" className="input" placeholder="เช่น กาแฟ, เงินเดือน"
              value={txForm.note} onChange={e => setTxForm(v => ({ ...v, note: e.target.value }))} />
          </div>
        </div>

        <div className="mt-4">
          <button className="btn bg-primary hover:bg-primary-hover text-white px-4 py-2" onClick={addTx}>+ เพิ่มรายการ</button>
        </div>
      </div>

      <div className="border-t border-border-color pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="section-title">Fix cost</h2>
          <span className="muted">รายจ่ายประจำ (รายเดือน/รายสัปดาห์)</span>
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <label className="label">ชื่อค่าใช้จ่าย</label>
            <input className="input" placeholder="เช่น เน็ตบ้าน, ค่าเช่า"
              value={fixForm.name} onChange={e => setFixForm(v => ({ ...v, name: e.target.value }))} />
          </div>

          <div>
            <label className="label">จำนวนเงิน</label>
            <input type="number" min="0" step="0.01" className="input"
              value={fixForm.amount} onChange={e => setFixForm(v => ({ ...v, amount: e.target.value }))} />
          </div>

          <div>
            <label className="label">ความถี่</label>
            <select className="select"
              value={fixForm.frequency}
              onChange={(e) => setFixForm(v => ({ ...v, frequency: e.target.value }))}>
              <option value="monthly">รายเดือน</option>
              <option value="weekly">รายสัปดาห์</option>
            </select>
          </div>

          {fixForm.frequency === "monthly" ? (
            <div>
              <label className="label">รอบตัด (1–31)</label>
              <input type="number" min="1" max="31" className="input"
                value={fixForm.payDay} onChange={e => setFixForm(v => ({ ...v, payDay: e.target.value }))} />
            </div>
          ) : (
            <div>
              <label className="label">วันในสัปดาห์</label>
              <select className="select"
                value={fixForm.weeklyDay}
                onChange={(e) => setFixForm(v => ({ ...v, weeklyDay: Number(e.target.value) }))}>
                {[1,2,3,4,5,6,7].map(n => (
                  <option key={n} value={n}>ทุกวัน{DAY_NAMES[n % 7]}</option>
                ))}
              </select>
            </div>
          )}

          <div className="md:col-span-2">
            <label className="label">หมวดหมู่</label>
            <input className="input" value={fixForm.category}
              onChange={e => setFixForm(v => ({ ...v, category: e.target.value }))} />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <button className="btn bg-primary hover:bg-primary-hover text-white px-4 py-2" onClick={addFix}>+ เพิ่ม Fix cost</button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-color pt-3">
          <div className="muted">
            รวมต่อเดือน: <b className="text-primary">{fixedCostSum.toFixed(2)}</b>
          </div>
          <div className="flex items-center gap-2">
            <label className="label">แสดง</label>
            <select
              className="select w-auto"
              value={fixListSizeSel}
              onChange={(e) => setFixListSizeSel(e.target.value)}
            >
              <option value="5">5 รายการ</option>
              <option value="10">10 รายการ</option>
              <option value="20">20 รายการ</option>
              <option value="50">50 รายการ</option>
              <option value="custom">กำหนดเอง</option>
            </select>
            {fixListSizeSel === "custom" && (
              <input
                type="number"
                min={1}
                className="input w-24"
                value={fixListCustom}
                onChange={(e) => setFixListCustom(Number(e.target.value))}
              />
            )}
          </div>
        </div>

        {fixedCosts.length > 0 && (
          <div className="mt-4">
            <div
              className="space-y-2 overflow-y-auto pr-1"
              style={{ maxHeight: `${fixListMaxHeight}px` }}
            >
              {fixedCosts.map(fc => {
                const isWeekly = (fc.frequency || "monthly") === "weekly";
                return (
                  <div key={fc.id} className="flex flex-col gap-2 rounded-lg bg-primary-light/50 border border-border-color p-3">
                    {editId === fc.id ? (
                      <div className="grid sm:grid-cols-5 gap-2">
                        <input className="input" placeholder="ชื่อค่าใช้จ่าย"
                          value={editData.name} onChange={e => setEditData(v => ({ ...v, name: e.target.value }))} />
                        <input type="number" min="0" step="0.01" className="input"
                          value={editData.amount} onChange={e => setEditData(v => ({ ...v, amount: e.target.value }))} />

                        <select className="select"
                          value={editData.frequency}
                          onChange={(e) => setEditData(v => ({ ...v, frequency: e.target.value }))}>
                          <option value="monthly">รายเดือน</option>
                          <option value="weekly">รายสัปดาห์</option>
                        </select>

                        {editData.frequency === "weekly" ? (
                          <select className="select"
                            value={editData.weeklyDay}
                            onChange={(e) => setEditData(v => ({ ...v, weeklyDay: Number(e.target.value) }))}>
                            {[1,2,3,4,5,6,7].map(n => (
                              <option key={n} value={n}>ทุกวัน{DAY_NAMES[n % 7]}</option>
                            ))}
                          </select>
                        ) : (
                          <input type="number" min="1" max="31" className="input"
                            value={editData.payDay} onChange={e => setEditData(v => ({ ...v, payDay: e.target.value }))} />
                        )}

                        <input className="input"
                          value={editData.category} onChange={e => setEditData(v => ({ ...v, category: e.target.value }))} />
                        <div className="sm:col-span-5 flex gap-2">
                          <button className="btn bg-success text-white px-3 py-1" onClick={saveEdit}>บันทึก</button>
                          <button className="btn btn-cancel px-3 py-1" onClick={cancelEdit}>ยกเลิก</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 justify-between">
                        <div className="text-sm text-text-primary/90">
                          <b>{fc.name}</b>
                          <span className="muted">
                            {" · "}
                            {isWeekly
                              ? `ทุกวัน${DAY_NAMES[(Number(fc.weeklyDay) % 7)]} · ${fc.category}`
                              : `วัน ${fc.payDay} · ${fc.category}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-text-primary font-medium">{Number(fc.amount).toFixed(2)}</div>
                          <button className="btn bg-secondary text-white text-xs px-3 py-1.5" onClick={() => startEdit(fc)}>แก้ไข</button>
                          <button className="btn bg-error text-white text-xs px-3 py-1.5" onClick={() => confirmDeleteFixedCost(fc)}>ลบ</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}