import { Suspense } from "react";
import { Header } from "@/components/header";
import { requireProfile } from "@/lib/dal";
import { MIN_PASSWORD_LENGTH } from "@/lib/password-rules";
import { PasswordForm } from "./password-form";

async function ChangePassword() {
  const profile = await requireProfile();
  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto w-full max-w-sm px-4 py-8">
        <h1 className="text-xl font-bold">שינוי סיסמה</h1>
        <p className="mt-1 text-sm text-muted">
          לפחות {MIN_PASSWORD_LENGTH} תווים. כדאי לבחור משפט קצר או כמה מילים שקל לך לזכור ושלא משמשים אותך באתרים אחרים.
        </p>
        <PasswordForm home={profile.role === "admin" ? "/admin" : "/review"} />
      </main>
    </>
  );
}

export default function ChangePasswordPage() {
  return (
    <Suspense fallback={<p className="p-8 text-muted">טוען...</p>}>
      <ChangePassword />
    </Suspense>
  );
}
