import Swal from "sweetalert2";

function getThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  const read = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
  return {
    background: read("--color-surface", "#ffffff"),
    color: read("--color-text", "#1f2937"),
    primary: read("--color-primary", "#ec4899"),
    error: read("--color-error", "#ef4444"),
    border: read("--color-border", "#e5e7eb"),
  };
}

export function toastSuccess(title) {
  const c = getThemeColors();
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title,
    showConfirmButton: false,
    timer: 1800,
    timerProgressBar: true,
    background: c.background,
    color: c.color,
  });
}

export function toastError(title) {
  const c = getThemeColors();
  return Swal.fire({
    toast: true,
    position: "top-end",
    icon: "error",
    title,
    showConfirmButton: false,
    timer: 2600,
    timerProgressBar: true,
    background: c.background,
    color: c.color,
  });
}

export function showErrorModal(title, html) {
  const c = getThemeColors();
  return Swal.fire({
    icon: "error",
    title,
    html,
    confirmButtonText: "ตกลง",
    confirmButtonColor: c.primary,
    background: c.background,
    color: c.color,
  });
}

export function showConfirmModal({
  title,
  html,
  confirmText = "ยืนยัน",
  cancelText = "ยกเลิก",
  isDanger = false,
  icon = "warning",
}) {
  const c = getThemeColors();
  return Swal.fire({
    icon,
    title,
    html,
    showCancelButton: true,
    confirmButtonColor: isDanger ? c.error : c.primary,
    cancelButtonColor: "#6b7280",
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    background: c.background,
    color: c.color,
  });
}

export function showInfoBoxStyle() {
  return "margin-top:10px; padding:10px; border-radius:8px; border:1px solid var(--color-border); border-left:4px solid var(--color-error); background:color-mix(in srgb, var(--color-error) 10%, var(--color-surface) 90%); text-align:left;";
}
