"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { checkNewPassword, MIN_PASSWORD_LENGTH } from "@/lib/password-rules";

type State = "idle" | "saving" | "saved" | { error: string };

export function PasswordForm({ home }: { home: "/admin" | "/review" }) {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, setState] = useState<State>("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = checkNewPassword(current, next, confirm);
    if (problem) return setState({ error: problem });
    setState("saving");
    const supabase = createClient();
    // Supabase checks current_password ("Require current password when
    // updating" in the project's auth settings). own_password hides the
    // reminder banner; the admin script resets it with every new password.
    const { error } = await supabase.auth.updateUser({
      password: next,
      current_password: current,
      data: { own_password: true },
    });
    if (error) {
      const code = error.code ?? "";
      return setState({
        error:
          code === "current_password_invalid" || code === "current_password_required"
            ? "הסיסמה הנוכחית שגויה."
            : code === "same_password"
              ? "הסיסמה החדשה זהה לסיסמה הנוכחית."
              : code === "weak_password"
                ? `הסיסמה החדשה חלשה מדי. בחרו סיסמה של ${MIN_PASSWORD_LENGTH} תווים לפחות.`
                : error.status === 429
                  ? "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות."
                  : "השינוי נכשל. בדקו את החיבור ונסו שוב.",
      });
    }
    // Pick up the new session (with own_password) so the banner goes away.
    await supabase.auth.refreshSession();
    setCurrent("");
    setNext("");
    setConfirm("");
    setState("saved");
    router.refresh();
  }

  if (state === "saved") {
    return (
      <div className="mt-6 flex flex-col gap-4">
        <p role="status" className="rounded-lg bg-junior-soft p-4 text-junior">
          הסיסמה שונתה. בכניסה הבאה משתמשים בסיסמה החדשה.
        </p>
        <Link href={home} className="font-semibold text-accent">
          חזרה
        </Link>
      </div>
    );
  }

  const inputClass =
    "rounded-lg border border-line bg-surface px-3 py-2 text-left outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft";
  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
      {/* Lets password managers save the new password under the right account. */}
      <input type="text" name="username" autoComplete="username" hidden readOnly />
      <label htmlFor="current" className="text-sm font-semibold">
        סיסמה נוכחית
      </label>
      <input
        id="current"
        type="password"
        required
        dir="ltr"
        autoComplete="current-password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        className={inputClass}
      />
      <label htmlFor="new" className="mt-1 text-sm font-semibold">
        סיסמה חדשה
      </label>
      <input
        id="new"
        type="password"
        required
        dir="ltr"
        autoComplete="new-password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        className={inputClass}
      />
      <label htmlFor="confirm" className="mt-1 text-sm font-semibold">
        הסיסמה החדשה שוב
      </label>
      <input
        id="confirm"
        type="password"
        required
        dir="ltr"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        className={inputClass}
      />
      <button
        type="submit"
        disabled={state === "saving"}
        className="mt-2 rounded-lg bg-accent px-4 py-2.5 font-semibold text-on-accent disabled:opacity-60"
      >
        {state === "saving" ? "שומר..." : "שמירת הסיסמה החדשה"}
      </button>
      <p role="alert" className="min-h-5 text-sm text-danger">
        {typeof state === "object" && state.error}
      </p>
    </form>
  );
}
