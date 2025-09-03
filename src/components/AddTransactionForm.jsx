import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";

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
}) {
  const [txForm, setTxForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    type: "expense",
    category: categories?.[0] || "ทั่วไป",
    amount: "",
    note: "",
  });

  const [fixForm, setFixForm] = useState({
    name: "",
    amount: "",
    payDay: 1,
    category: "บิลประจำ",
  });

  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({ name: "", amount: "", payDay: 1, category: "บิลประจำ" });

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
          payDay: Number(fc.payDay),
          category: fc.category || "บิลประจำ",
        });
      }
      onClearEditing?.();
    }
  }, [editingFixedId]);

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
    const payDayNum = Number(fixForm.payDay);

    if (!fixForm.name?.trim()) errors.push("ชื่อค่าใช้จ่าย");
    if (!fixForm.amount || isNaN(amountNum) || amountNum <= 0) {
      errors.push("จำนวนเงิน (ต้องมากกว่า 0)");
    }
    if (!payDayNum || isNaN(payDayNum) || payDayNum < 1 || payDayNum > 31) {
      errors.push("รอบตัด (1–31)");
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

    onAddFixedCost({ ...fixForm, amount: amountNum, payDay: payDayNum });
    setFixForm({ name: "", amount: "", payDay: 1, category: "บิลประจำ" });

    await Swal.fire({
      icon: "success",
      title: "เพิ่ม Fix cost สำเร็จ",
      text: "บันทึกรายการเรียบร้อย",
      confirmButtonText: "OK",
    });
  };

  const confirmDeleteFixedCost = async (fc) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "ยืนยันการลบ Fix cost",
      html: `<div style='text-align:left'>
        <p><strong>คุณต้องการลบรายการนี้ใช่หรือไม่?</strong></p>
        <div style='margin-top:10px; padding:10px; background-color:#fef2f2; border-radius:8px; border-left:4px solid #ef4444;'>
          <div><strong>ชื่อ:</strong> ${fc.name}</div>
          <div><strong>จำนวน:</strong> ${Number(fc.amount).toFixed(2)} บาท/เดือน</div>
          <div><strong>รอบตัด:</strong> วันที่ ${fc.payDay}</div>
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
      payDay: Number(fc.payDay),
      category: fc.category || "บิลประจำ",
    });
  };
  const cancelEdit = () => {
    setEditId(null);
  };
  const saveEdit = () => {
    if (!editId) return;
    onUpdateFixedCost(editId, editData);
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
            <label className="label">หมวดหมู่</label>
            <select className="select" value={txForm.category}
              onChange={e => setTxForm(v => ({ ...v, category: e.target.value }))}>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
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
          <h2 className="section-title">Fix cost (รายจ่ายประจำเดือน)</h2>
          <div className="flex items-center gap-3">
            <span className="muted">รวมต่อเดือน: <b className="text-primary">{fixedCostSum.toFixed(2)}</b></span>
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
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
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
            <label className="label">รอบตัด (1–31)</label>
            <input type="number" min="1" max="31" className="input"
              value={fixForm.payDay} onChange={e => setFixForm(v => ({ ...v, payDay: e.target.value }))} />
          </div>
          <div>
            <label className="label">หมวดหมู่</label>
            <input className="input" value={fixForm.category}
              onChange={e => setFixForm(v => ({ ...v, category: e.target.value }))} />
          </div>
        </div>

        <div className="mt-4">
          <button className="btn bg-primary hover:bg-primary-hover text-white px-4 py-2" onClick={addFix}>+ เพิ่ม Fix cost</button>
        </div>

        {fixedCosts.length > 0 && (
          <div className="mt-4 border-t border-border-color pt-3">
            <div
              className="space-y-2 overflow-y-auto pr-1"
              style={{ maxHeight: `${fixListMaxHeight}px` }}
            >
              {fixedCosts.map(fc => (
                <div key={fc.id} className="flex flex-col gap-2 rounded-lg bg-primary-light/50 border border-border-color p-3">
                  {editId === fc.id ? (
                    <div className="grid sm:grid-cols-4 gap-2">
                      <input className="input" placeholder="ชื่อค่าใช้จ่าย"
                        value={editData.name} onChange={e => setEditData(v => ({ ...v, name: e.target.value }))} />
                      <input type="number" min="0" step="0.01" className="input"
                        value={editData.amount} onChange={e => setEditData(v => ({ ...v, amount: e.target.value }))} />
                      <input type="number" min="1" max="31" className="input"
                        value={editData.payDay} onChange={e => setEditData(v => ({ ...v, payDay: e.target.value }))} />
                      <input className="input"
                        value={editData.category} onChange={e => setEditData(v => ({ ...v, category: e.target.value }))} />
                      <div className="sm:col-span-4 flex gap-2">
                        <button className="btn bg-success text-white px-3 py-1" onClick={saveEdit}>บันทึก</button>
                        <button className="btn bg-text-secondary/70 hover:bg-text-secondary/90 text-white px-3 py-1" onClick={cancelEdit}>ยกเลิก</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 justify-between">
                      <div className="text-sm text-text-primary/90">
                        <b>{fc.name}</b>
                        <span className="muted"> · วัน {fc.payDay} · {fc.category}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-text-primary font-medium">{Number(fc.amount).toFixed(2)}</div>
                        <button className="btn bg-secondary text-white text-xs px-3 py-1.5" onClick={() => startEdit(fc)}>แก้ไข</button>
                        <button className="btn bg-error text-white text-xs px-3 py-1.5" onClick={() => confirmDeleteFixedCost(fc)}>ลบ</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}