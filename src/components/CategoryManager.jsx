import { useEffect, useState } from "react";
import { toastError } from "../utils/alerts";

export default function CategoryManager({ open, categories, onSave, onClose }) {
  const [items, setItems] = useState([]);
  const [newCat, setNewCat] = useState("");
  const [draggedIndex, setDraggedIndex] = useState(null);

  useEffect(() => {
    if (!open) return;
    setItems(
      (categories || []).map((name, idx) => ({
        key: `${idx}-${name}`,
        original: name,
        name,
      }))
    );
    setNewCat("");
    setDraggedIndex(null);
  }, [categories, open]);

  if (!open) return null;

  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) return;
    const next = [...items];
    const [moved] = next.splice(draggedIndex, 1);
    next.splice(targetIndex, 0, moved);
    setItems(next);
    setDraggedIndex(null);
  };

  const handleDragEnd = () => setDraggedIndex(null);

  const updateName = (index, name) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, name } : item))
    );
  };

  const del = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const add = () => {
    const name = newCat.trim();
    if (!name) return;
    if (items.some((item) => item.name.trim() === name)) {
      toastError("มีหมวดหมู่นี้อยู่แล้ว");
      return;
    }
    setItems((prev) => [
      ...prev,
      { key: `new-${Date.now()}-${name}`, original: null, name },
    ]);
    setNewCat("");
  };

  const save = () => {
    const cleaned = [];
    const renameMap = {};
    const seen = new Set();

    for (const item of items) {
      const trimmed = item.name.trim();
      if (!trimmed) continue;
      if (seen.has(trimmed)) {
        toastError(`พบชื่อหมวดหมู่ซ้ำ: ${trimmed}`);
        return;
      }
      seen.add(trimmed);
      cleaned.push(trimmed);
      if (item.original && item.original !== trimmed) {
        renameMap[item.original] = trimmed;
      }
    }

    if (cleaned.length === 0) {
      toastError("ต้องมีหมวดหมู่อย่างน้อย 1 รายการ");
      return;
    }

    onSave?.(cleaned, renameMap);
    onClose?.();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-color">
          <h3 className="section-title">จัดการหมวดหมู่</h3>
          <button
            type="button"
            className="icon-btn"
            aria-label="ปิดหน้าต่าง"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <p className="muted text-left">
            แก้ไขชื่อ ลากเพื่อจัดลำดับ หรือเพิ่ม/ลบหมวดหมู่ (เมื่อเปลี่ยนชื่อ รายการเดิมจะอัปเดตตามให้อัตโนมัติ)
          </p>

          <div className="space-y-2">
            {items.map((item, i) => (
              <div
                key={item.key}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg border transition-all cursor-move bg-surface ${
                  draggedIndex === i
                    ? "opacity-50 border-primary"
                    : "border-border-color hover:border-primary/50"
                }`}
                draggable
                onDragStart={(e) => handleDragStart(e, i)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, i)}
                onDragEnd={handleDragEnd}
              >
                <span className="text-text-secondary text-xs select-none" title="ลากเพื่อจัดลำดับ">
                  ⋮⋮
                </span>
                <span className="w-6 h-6 rounded-md bg-primary-light text-primary text-xs font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <input
                  className="input py-1.5"
                  value={item.name}
                  onChange={(e) => updateName(i, e.target.value)}
                  placeholder="ชื่อหมวดหมู่"
                />
                <button
                  type="button"
                  className="btn bg-error/10 text-error hover:bg-error hover:text-white text-xs px-2.5 py-1.5 shrink-0"
                  onClick={() => del(i)}
                >
                  ลบ
                </button>
              </div>
            ))}

            {items.length === 0 && (
              <div className="text-center py-6 muted border border-dashed border-border-color rounded-lg">
                ยังไม่มีหมวดหมู่
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <input
              className="input"
              placeholder="เพิ่มหมวดหมู่ใหม่..."
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
            />
            <button
              type="button"
              className="btn bg-primary hover:bg-primary-hover text-white shrink-0"
              onClick={add}
            >
              + เพิ่ม
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-border-color">
          <button type="button" className="btn btn-cancel" onClick={onClose}>
            ปิด
          </button>
          <button
            type="button"
            className="btn bg-success text-white"
            onClick={save}
          >
            บันทึก
          </button>
        </div>
      </div>
    </div>
  );
}
