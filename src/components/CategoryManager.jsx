
import { useEffect, useState } from "react";

export default function CategoryManager({ open, categories, onSave, onClose }) {
  const [items, setItems] = useState([]);
  const [newCat, setNewCat] = useState("");
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dropIndicator, setDropIndicator] = useState({ show: false, position: 0 });

  useEffect(() => {
    setItems(categories || []);
  }, [categories, open]);

  if (!open) return null;

  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    
    if (draggedIndex === null || draggedIndex === index) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    const isAfter = e.clientY > midpoint;
    
    const dropIndex = isAfter ? index + 1 : index;
    setDropIndicator({ show: true, position: dropIndex });
  };

  const handleDragLeave = () => {
    setDropIndicator({ show: false, position: 0 });
  };

  const handleDrop = (e, index) => {
    e.preventDefault();
    setDropIndicator({ show: false, position: 0 });
    
    if (draggedIndex === null) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    const isAfter = e.clientY > midpoint;
    
    let dropIndex = isAfter ? index + 1 : index;
    
    // Adjust for removing the dragged item first
    if (draggedIndex < dropIndex) {
      dropIndex--;
    }

    if (draggedIndex === dropIndex) return;

    const newItems = [...items];
    const [draggedItem] = newItems.splice(draggedIndex, 1);
    newItems.splice(dropIndex, 0, draggedItem);
    
    setItems(newItems);
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDropIndicator({ show: false, position: 0 });
  };

  const updateName = (index, name) => {
    const next = [...items];
    next[index] = name;
    setItems(next);
  };

  const del = (index) => {
    const next = items.filter((_, i) => i !== index);
    setItems(next);
  };

  const add = () => {
    const name = newCat.trim();
    if (!name || items.includes(name)) return;
    
    setItems([...items, name]);
    setNewCat("");
  };

  const save = () => {
    const cleaned = items.map(s => s.trim()).filter(Boolean);
    if (cleaned.length === 0) return;
    
    onSave?.(cleaned);
    onClose?.();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel max-w-md" onClick={(e) => e.stopPropagation()}>
        {/* Header - Minimal */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 className="section-title">จัดการหมวดหมู่</h3>
          <button 
            className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors" 
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="p-5">
          {/* Instruction - Minimal */}
          <p className="text-sm text-gray-500 mb-4">แก้ไขชื่อ ลากเพื่อจัดลำดับ เพิ่ม/ลบ หมวดหมู่ได้ที่นี่</p>

          {/* Categories List */}
          <div className="space-y-1 mb-4 relative">
            {/* Drop Indicator */}
            {dropIndicator.show && (
              <div 
                className="absolute left-0 right-0 h-0.5 bg-blue-500 rounded z-10 transition-all"
                style={{ 
                  top: `${dropIndicator.position * 52 - 1}px` 
                }}
              />
            )}

            {items.map((c, i) => (
              <div key={i}>
                <div 
                  className={`
                    group flex items-center gap-3 p-3 rounded-lg border transition-all cursor-move
                    ${draggedIndex === i 
                      ? 'opacity-40 scale-[0.98] border-gray-300' 
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }
                  `}
                  draggable
                  onDragStart={(e) => handleDragStart(e, i)}
                  onDragOver={(e) => handleDragOver(e, i)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, i)}
                  onDragEnd={handleDragEnd}
                >
                  {/* Drag Handle - Minimal */}
                  <div className="text-gray-300 group-hover:text-gray-400 text-xs select-none">
                    ⋮⋮
                  </div>

                  {/* Order Number - Clean */}
                  <div className="btn bg-primary hover:bg-primary-hover text-white px-4 py-2">
                    {i + 1}
                  </div>

                  {/* Input - Clean */}
                  <input
                    className="modal-title"
                    value={c}
                    onChange={(e) => updateName(i, e.target.value)}
                    placeholder="ชื่อหมวดหมู่"
                  />

                  {/* Delete Button - Minimal */}
                  <button 
                    className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 text-sm px-2 py-1 rounded hover:bg-red-50 transition-all"
                    onClick={() => del(i)}
                  >
                    ลบ
                  </button>
                </div>
              </div>
            ))}
            
            {items.length === 0 && (
              <div className="text-center py-8 text-gray-400 text-sm">
                ยังไม่มีหมวดหมู่
              </div>
            )}
          </div>

          {/* Add New - Clean */}
          <div className="flex gap-2 p-3 border border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
            <input
              className="flex-1 bg-transparent focus:outline-none text-gray-900 placeholder-gray-500"
              placeholder="เพิ่มหมวดหมู่ใหม่..."
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()}
            />
            <button 
              className="btn bg-primary text-white"
              onClick={add}
            >
              เพิ่ม
            </button>
          </div>
        </div>

        {/* Footer - Minimal */}
        <div className="flex justify-end gap-2 p-5 pt-0">
          <button 
            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors text-sm"
            onClick={onClose}
          >
            ปิด
          </button>
          <button 
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
            onClick={save}
          >
            บันทึก
          </button>
        </div>
      </div>
    </div>
  );
}