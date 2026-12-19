# Hystro - blinded physician rating for a hysteroscopy study

[![CI](https://github.com/EB-WildEye/Hystro-/actions/workflows/ci.yml/badge.svg)](https://github.com/EB-WildEye/Hystro-/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-black)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)

Three physicians read de-identified emergency-room admission notes, with ultrasound findings where there are any, and decide for each case who should perform the hysteroscopy: a **young specialist** or an **experienced specialist**. Each case is rated in two separate steps, entering the uterine cavity and the operative procedure, and no physician can see another's ratings.

The ratings are the reference standard for a retrospective diagnostic accuracy study of an LLM model that makes the same decision. Read the [study case study](https://github.com/EB-WildEye/hysteroscopy-case-study).

## Highlights

- **Swipe to rate.** Each case is a deck of two cards. Swipe right for a young specialist, left for an experienced one; buttons and arrow keys do the same, and every choice is saved at once.
- **Blinding enforced in the database.** Row Level Security returns only a reviewer's own ratings, so another reviewer's answer cannot be read, written or inferred through the API.
- **Agreement statistics.** Fleiss' kappa across all three reviewers, pairwise Cohen's kappa, majority decisions and disputed cases, per step.
- **Append-only audit trail** of every rating change, readable by the admin only.
- **Exports.** A right-to-left Excel sheet with every rating and the source annotations, and a printable PDF report.
- **Tested.** 85 database checks run the real migrations on an in-memory Postgres to prove the blinding rules, alongside unit tests for the statistics, parsing and exports.

## Architecture

```mermaid
flowchart LR
    R[Reviewers] -->|swipe ratings| APP[Next.js 16<br/>App Router on Render]
    A[Admin] -->|upload · dashboard · export| APP
    APP -->|publishable key only| SB[(Supabase Postgres<br/>Row Level Security)]
    SB --> AUD[(Append-only<br/>audit table)]
    PY[create_users.py<br/>local admin tool] -->|secret key, never deployed| SB
```

The deployed app holds only the publishable key; every table is protected by Row Level Security. The secret key is used only by a local script that creates accounts.

## Security model

| Rule | How it is enforced |
|---|---|
| A reviewer sees only her own ratings | Row Level Security on every table |
| Roles cannot be changed by users | Roles live in `profiles`, which no user can modify |
| The admin reads everything but cannot rate | Policies per role |
| Reviewers never see the annotation columns | Annotations live in an admin-only table |
| Signed-out visitors get no access | No anonymous policies; sign-ups are disabled |
| Uploads cannot bypass the role check | A database function checks the admin role itself |
| Every change is traceable | Append-only `rating_events` table |

This repository is public and holds **no patient data, names, emails or keys**. Case files, exports and credentials stay local and are git-ignored; the `.example` files show the variable names. Admission texts are de-identified before import.

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase - Postgres, auth and Row Level Security · PGlite for database tests · Python for account provisioning · Render

## Getting started

**Requirements:** Node 22, a Supabase project in an EU region, Python 3 for the account script.

1. **Database.** In the Supabase SQL editor, run each file in `supabase/migrations/` in order. Under *Authentication*, turn off new sign-ups, require the current password when updating it, and keep the minimum password length at 6.
2. **Environment.**
   ```bash
   npm install
   cp .env.example .env.local            # Supabase URL and publishable key
   cp scripts/.env.example scripts/.env  # Supabase URL, secret key and the people
   pip install -r scripts/requirements.txt
   ```
3. **Accounts.** `python scripts/create_users.py` creates the admins, the three reviewers and optional test accounts with random passwords, written to a git-ignored file and never printed.
4. **Run.** `npm run dev`, then open http://localhost:3000.

**Deploy:** on Render, create a Blueprint from this repository. `render.yaml` defines one web service in Frankfurt that redeploys on every push to `main`. It needs only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; never add the secret key.

## Testing

```bash
npm run lint
npm run typecheck   # generates route types, then runs tsc
npm test            # statistics, parsing, export and password-rule unit tests
npm run test:db     # Row Level Security checks on an in-memory Postgres
```

All four run in CI on every push.

<details>
<summary><b>Using the app</b></summary>

**Reviewer** - `/review`

- With more than one case file, choose the file to work on; each file keeps its own progress.
- Each case is two cards, *step 1 of 2* and *step 2 of 2*, both showing the admission note and ultrasound findings. Swipe right for a young specialist or left for an experienced one; the buttons and arrow keys do the same. The operative card can also be marked not applicable, with a button or the down arrow. *Next* skips a card for now.
- Every choice saves immediately, and the next session resumes after the last card touched. Skipped cards come back around.
- *My ratings* lists every rating by file, with both steps side by side, to edit or remove. A removed rating returns to the queue and stays in the audit log.
- Light and dark mode follow the system setting until changed.

**Admin** - `/admin`

- **Files:** upload `.xlsx` or `.csv` case files, rename or delete them. The upload finds the sheet with the cases, reads Hebrew CSV in UTF-8 or Windows-1255, and stops with a list of problem rows without saving anything.
- **Dashboard:** progress, then per step the distribution per reviewer, Fleiss' kappa, pairwise Cohen's kappa and majority decisions.
- **All cases:** the full table, filtered by disputed, incomplete, not rated or complete. A step is disputed when two of its ratings differ.
- **Excel export:** one right-to-left row per case with each reviewer's rating per step, the majority, a disputed flag, the texts the reviewers saw and every source annotation column.
- **PDF report:** a printable report, rendered by the browser so Hebrew stays right-to-left.
- **Testers:** test accounts rate like reviewers, but their ratings stay out of every statistic and export.

</details>

## References

Cohen J. (1960) *Educational and Psychological Measurement* 20:37-46 · Fleiss JL. (1971) *Psychological Bulletin* 76:378-382 · Landis JR, Koch GG. (1977) *Biometrics* 33:159-174
