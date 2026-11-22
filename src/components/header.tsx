import Link from "next/link";
import type { Profile } from "@/lib/dal";
import { ThemeToggle } from "./theme-toggle";

type NavItem = { href: string; label: string };

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "דשבורד" },
  { href: "/admin/cases", label: "כל הקבלות" },
  { href: "/admin/report", label: "דוח PDF" },
  { href: "/admin/testers", label: "בדיקות" },
  { href: "/admin/files", label: "קבצים" },
];

const REVIEW_NAV: NavItem[] = [
  { href: "/review", label: "דירוג" },
  { href: "/review/mine", label: "הדירוגים שלי" },
];

// The title, menu and notices follow from who is signed in.
export function Header({ profile }: { profile: Profile }) {
  const admin = profile.role === "admin";
  const nav = admin ? ADMIN_NAV : REVIEW_NAV;
  return (
    <header className="no-print border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:gap-x-6">
        <span className="font-bold">{admin ? "ניהול - דירוג היסטרוסקופיה" : "דירוג היסטרוסקופיה"}</span>
        <nav className="flex flex-wrap gap-4 text-sm">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="text-muted hover:text-ink">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-3 text-sm">
          <ThemeToggle />
          <span className="hidden text-muted sm:inline">{profile.display_name}</span>
          <Link href="/account/password" className="text-muted hover:text-ink">
            שינוי סיסמה
          </Link>
          <form action="/auth/signout" method="post">
            <button type="submit" className="rounded-md border border-line px-3 py-1 hover:bg-bg">
              יציאה
            </button>
          </form>
        </div>
      </div>
      {profile.role === "tester" && (
        <p className="border-t border-line bg-warn-soft px-4 py-1.5 text-center text-sm text-warn">
          חשבון בדיקה: הדירוגים שלך נשמרים בנפרד ולא נכללים בתוצאות המחקר.
        </p>
      )}
      {!profile.own_password && (
        <p className="border-t border-line bg-accent-soft px-4 py-1.5 text-center text-sm text-accent">
          הסיסמה שלך נשלחה אליך בהודעה. מומלץ לבחור סיסמה משלך:{" "}
          <Link href="/account/password" className="font-semibold underline">
            שינוי סיסמה
          </Link>
        </p>
      )}
    </header>
  );
}
