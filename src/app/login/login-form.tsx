"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Email and password. Accounts and passwords are created by the admin
// script (sign-ups are off in Supabase), so there is no sign-up or reset
// flow here: a forgotten password is reset by the admin.
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"idle" | "signing-in" | "wrong" | "too-many" | "error">("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("signing-in");
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (!error) {
      router.replace("/");
      router.refresh();
      return;
    }
    // One message for a wrong email or a wrong password, so the form does
    // not reveal which addresses have accounts.
    setState(error.status === 400 ? "wrong" : error.status === 429 ? "too-many" : "error");
  }

  const inputClass =
    "rounded-lg border border-line bg-surface px-3 py-2 text-left outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft";

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
      <label htmlFor="email" className="text-sm font-semibold">
        כתובת מייל
      </label>
      <input
        id="email"
        type="email"
        required
        dir="ltr"
        autoComplete="username"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={inputClass}
      />
      <label htmlFor="password" className="mt-1 text-sm font-semibold">
        סיסמה
      </label>
      <input
        id="password"
        type="password"
        required
        dir="ltr"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputClass}
      />
      <button
        type="submit"
        disabled={state === "signing-in"}
        className="mt-2 rounded-lg bg-accent px-4 py-2.5 font-semibold text-on-accent disabled:opacity-60"
      >
        {state === "signing-in" ? "נכנס..." : "כניסה"}
      </button>
      <p role="alert" className="min-h-5 text-sm text-danger">
        {state === "wrong" && "המייל או הסיסמה שגויים."}
        {state === "too-many" && "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות."}
        {state === "error" && "הכניסה נכשלה. בדקו את החיבור ונסו שוב."}
      </p>
      <p className="text-sm text-muted">שכחת את הסיסמה? פנו למנהלת המחקר והיא תשלח לך סיסמה חדשה.</p>
    </form>
  );
}
