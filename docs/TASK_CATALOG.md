# Program task catalog (100BM / LEP / MBW)

One catalog drives **titles**, **order**, **new tasks**, and **submission UI** (`type`) on the **web LMS** and **Iron Lady app**.

## Source of truth

| Layer | Role |
|-------|------|
| **Firestore** `bm100_tasks` / `lep_tasks` / `mbw_tasks` | What learners see after publish (admins edit here or via sync). |
| **Static JS** in LMS + `constants/programCourseSlice.js` in the app | Fallback when Firestore is empty; bundled fields (templates, LEP-only extras). |

Both sides **merge**: remote fields override static per `id`; static tasks are never dropped; new Firestore-only tasks appear in the list.

Submission UI follows **`type`** (`watch_only`, `checklist`, `file_upload`, `text`, `video_record`, `editable_template`, `link`, …) — not a separate spreadsheet map.

## Change workflow

1. Edit task in **`D:\LMS\new_lms\src\data\bm100StaticTasks.js`** (and mirror critical fields in `d:\app-new\constants\programCourseSlice.js` until catalog is generated from one file).
2. Set **`type`** for the interaction you want (checklist vs PDF upload vs typing vs video).
3. Publish to Firestore from LMS repo:

   **PowerShell** (bash `VAR=value cmd` does not work on Windows):

   ```powershell
   cd D:\LMS\new_lms
   $env:GOOGLE_APPLICATION_CREDENTIALS = "D:\path\to\your-service-account.json"
   npm run sync:tasks
   ```

   Preview without credentials: `npm run sync:tasks -- --dry-run`

   Optional: `--program 100bm`, `--dry-run`.

4. Ship app bundle: **`npm run ota -- "task catalog sync"`** (JS only). Learners pick up titles/types on next open via the live listener.

## Stable task ids

Never reuse a task `id` — submissions are stored as `{userId}_{taskId}`. Rename **title** and **type** freely; add tasks with new ids and `order`.

## LMS

`bm100Service.getTasks()` already merges Firestore + static. `BM100TaskContent` renders from `task.type`.

## Phone app

`ProgramsProvider` subscribes to the same collections, merges with `COURSE_TASKS`, and updates **`courseTask` / `courseTasks`** so My Program, journey, and `CourseTaskScreen` stay in sync.