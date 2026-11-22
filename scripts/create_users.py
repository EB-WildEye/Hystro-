"""Create (or update) the admin and reviewer accounts from scripts/.env.

Reviewer slots left empty in scripts/.env are skipped, so accounts can be
added one at a time.

Each person signs in with their email address and a password. A new account
gets a random password. Passwords are never printed: they are added to
scripts/passwords.txt (git-ignored), with a ready message for each person.
Send each person their own, privately, then delete the file. Existing
accounts keep their password unless asked:

  python scripts/create_users.py                         # add or update accounts
  python scripts/create_users.py --reset-password EMAIL  # new password for one person
  python scripts/create_users.py --reset-passwords       # new password for everyone listed

Re-running is safe: existing users are reused and their profile (name, role,
slot) is updated.
"""

import argparse
import os
import secrets
from datetime import datetime
from pathlib import Path

from common import admin_client, env

PASSWORDS_FILE = Path(__file__).resolve().parent / "passwords.txt"
LOGIN_URL = os.environ.get("SITE_URL", "https://hystro.onrender.com").rstrip("/") + "/login"

# No look-alike characters (0/O, 1/l/I), so a password read off a message
# types correctly. 12 characters from 55 is about 69 bits.
ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def new_password() -> str:
    chars = "".join(secrets.choice(ALPHABET) for _ in range(12))
    return "-".join(chars[i : i + 4] for i in range(0, 12, 4))


def save_passwords(entries: list[tuple[str, str, str]]) -> None:
    """Append a ready-to-send message per person. Never printed to the screen."""
    blocks = [f"===== {datetime.now():%Y-%m-%d %H:%M} ====="]
    for name, email, password in entries:
        blocks.append(
            f"--- {name} <{email}> ---\n"
            "שלום,\n"
            "פרטי הכניסה למערכת דירוג ההיסטרוסקופיה:\n"
            f"כתובת: {LOGIN_URL}\n"
            f"שם משתמש: {email}\n"
            f"סיסמה: {password}\n"
            "את הסיסמה כדאי לשמור אצלך ולא להעביר לאחרים."
        )
    with PASSWORDS_FILE.open("a", encoding="utf-8") as f:
        f.write("\n\n".join(blocks) + "\n\n")
    try:
        PASSWORDS_FILE.chmod(0o600)
    except OSError:
        pass  # not supported everywhere (Windows); the file stays local either way


def find_user_id(client, email: str) -> str | None:
    page = 1
    while True:
        users = client.auth.admin.list_users(page=page, per_page=200)
        for u in users:
            if (u.email or "").lower() == email.lower():
                return u.id
        if len(users) < 200:
            return None
        page += 1


def ensure_user(client, email: str, reset: bool) -> tuple[str, str | None]:
    """The user's id, and their new password if one was set."""
    user_id = find_user_id(client, email)
    if user_id is None:
        password = new_password()
        res = client.auth.admin.create_user(
            {"email": email, "password": password, "email_confirm": True, "user_metadata": {"own_password": False}}
        )
        return res.user.id, password
    if reset:
        password = new_password()
        # own_password: False brings back the in-app reminder to pick one's own.
        client.auth.admin.update_user_by_id(user_id, {"password": password, "user_metadata": {"own_password": False}})
        return user_id, password
    return user_id, None


EXTRA_ADMINS = range(2, 6)  # ADMIN_2_* .. ADMIN_5_*
REVIEWER_SLOTS = (1, 2, 3)  # must match profiles.reviewer_slot in the database
TESTERS = range(1, 6)  # TESTER_1_* .. TESTER_5_*


def optional_person(prefix: str, label: str) -> tuple[str, str] | None:
    email = os.environ.get(f"{prefix}_EMAIL", "").strip()
    name = os.environ.get(f"{prefix}_NAME", "").strip()
    if not email and not name:
        return None  # not assigned yet; re-run once it is
    if not email or not name:
        raise SystemExit(f"{label} needs both {prefix}_EMAIL and {prefix}_NAME.")
    return email, name


def main() -> None:
    parser = argparse.ArgumentParser(description="Create or update the accounts listed in scripts/.env.")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--reset-passwords", action="store_true", help="give everyone listed a new password")
    group.add_argument("--reset-password", metavar="EMAIL", help="give one person a new password")
    args = parser.parse_args()

    client = admin_client()
    people = [("admin", None, env("ADMIN_EMAIL"), env("ADMIN_NAME"))]
    for n in EXTRA_ADMINS:
        person = optional_person(f"ADMIN_{n}", f"Admin {n}")
        if person:
            people.append(("admin", None, *person))
    # Testers before reviewers: a reviewer who becomes a tester frees their
    # slot before someone else takes it.
    for n in TESTERS:
        person = optional_person(f"TESTER_{n}", f"Tester {n}")
        if person:
            people.append(("tester", None, *person))
    for slot in REVIEWER_SLOTS:
        person = optional_person(f"REVIEWER_{slot}", f"Reviewer {slot}")
        if person:
            people.append(("reviewer", slot, *person))

    emails = [p[2].lower() for p in people]
    if len(set(emails)) != len(emails):
        raise SystemExit("Each account needs a different email address.")
    reset_one = (args.reset_password or "").strip().lower()
    if reset_one and reset_one not in emails:
        raise SystemExit(f"{args.reset_password} is not listed in scripts/.env.")

    passwords: list[tuple[str, str, str]] = []
    for role, slot, email, name in people:
        reset = args.reset_passwords or email.lower() == reset_one
        user_id, password = ensure_user(client, email, reset)
        client.table("profiles").upsert(
            {"id": user_id, "display_name": name, "role": role, "reviewer_slot": slot}
        ).execute()
        label = f"reviewer {slot}" if role == "reviewer" else role
        print(f"OK  {label}: {name}" + ("  (new password)" if password else ""))
        if password:
            passwords.append((name, email, password))

    if passwords:
        save_passwords(passwords)
        print(
            f"\nNew passwords for {len(passwords)} people were added to {PASSWORDS_FILE}"
            " (not shown here). Open it, send each person their own message privately,"
            " then delete the file."
        )
    print("\nDone. Users sign in at /login with their email address and password.")


if __name__ == "__main__":
    main()
