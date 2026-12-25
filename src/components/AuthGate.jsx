import { useState } from "react";
import { supabase } from "../lib/supabase";
import DarkModeToggle from "../contexts/DarkModeToggle";
import ThemeSwitcher from "../contexts/ThemeSwitcher";
import { toastError, toastSuccess } from "../utils/alerts";

function translateAuthError(message = "") {
  const msg = message.toLowerCase();
  if (msg.includes("invalid login credentials")) {
    return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
  }
  if (msg.includes("email not confirmed")) {
    return "กรุณายืนยันอีเมลจากกล่องจดหมายก่อนเข้าสู่ระบบ";
  }
  if (msg.includes("user already registered")) {
    return "อีเมลนี้สมัครใช้งานไว้แล้ว กรุณาเข้าสู่ระบบ";
  }
  if (msg.includes("password should be at least")) {
    return "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร";
  }
  if (msg.includes("invalid email")) {
    return "รูปแบบอีเมลไม่ถูกต้อง";
  }
  return message || "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง";
}

export default function AuthGate({ onUseOffline }) {
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [infoMessage, setInfoMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setInfoMessage("");
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      toastError("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) throw error;
        toastSuccess("เข้าสู่ระบบสำเร็จ");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (error) throw error;
        if (data?.session) {
          toastSuccess("สมัครและเข้าสู่ระบบสำเร็จ");
        } else {
          setInfoMessage(
            "สมัครเรียบร้อยแล้ว! กรุณาเปิดอีเมลเพื่อกดยืนยันบัญชีก่อนเข้าสู่ระบบ"
          );
          setMode("login");
        }
      }
    } catch (err) {
      toastError(translateAuthError(err?.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col">
      <div className="flex justify-end items-center gap-2 p-4">
        <DarkModeToggle />
        <ThemeSwitcher />
      </div>

      <div className="flex-1 flex items-center justify-center px-4 pb-16">
        <div className="card w-full max-w-md space-y-5">
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl font-bold text-primary">รายรับ-รายจ่ายส่วนบุคคล</h1>
            <p className="muted">
              ซิงค์ข้อมูลข้ามมือถือ-คอมด้วย Supabase · จำการล็อกอินอัตโนมัติแม้ปิดเบราว์เซอร์
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-background border border-border-color">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setInfoMessage("");
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                mode === "login"
                  ? "bg-primary text-white shadow-sm"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setInfoMessage("");
              }}
              className={`py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                mode === "signup"
                  ? "bg-primary text-white shadow-sm"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              สมัครใช้งาน
            </button>
          </div>

          {infoMessage && (
            <div className="rounded-lg border border-success/40 bg-success/10 text-success text-sm px-3.5 py-2.5 text-left">
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="label">อีเมล</label>
              <input
                type="email"
                autoComplete="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label">รหัสผ่าน</label>
              <input
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className="input"
                placeholder={mode === "login" ? "กรอกรหัสผ่าน" : "อย่างน้อย 6 ตัวอักษร"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={mode === "signup" ? 6 : undefined}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn bg-primary hover:bg-primary-hover text-white w-full py-2.5"
            >
              {loading
                ? "กำลังดำเนินการ..."
                : mode === "login"
                ? "เข้าสู่ระบบ"
                : "สร้างบัญชีใหม่"}
            </button>
          </form>

          <p className="text-xs text-text-secondary text-center">
            ล็อกอินครั้งเดียวใช้ได้ยาวๆ ข้ามวัน/เดือน (จนกว่าจะกดออกจากระบบหรือล้างข้อมูลเบราว์เซอร์)
          </p>

          <div className="pt-3 border-t border-border-color text-center">
            <button
              type="button"
              className="text-xs font-medium text-text-secondary hover:text-primary underline cursor-pointer"
              onClick={onUseOffline}
            >
              ใช้งานแบบ Offline (LocalStorage) โดยไม่ล็อกอิน
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
