# Honeymoon planner

Static PWA on GitHub Pages: `index.html`, `app.js` (UI), `store.js` (encryption + GitHub sync), `sw.js`, `styles.css`. No build step. See README.md for how the app works.

## The live trip data: never lose it

**The real, edited trip plan is `data.enc.json` on GitHub (origin/main).** The app commits it directly through the GitHub API on every save (the "Update plan" commits). It is encrypted with the owners' passphrase and cannot be read from here. Don't ask for the passphrase.

`private/seed.json` is the original seed, now stale. It is only useful as a reference for the data shape. It is gitignored and must never be committed.

Reseeding, or pushing an old copy of `data.enc.json`, would wipe the owners' saved changes. So, without exception:

- **Pull before any work** (`git pull`). The local clone is usually many commits behind, because the app commits constantly.
- **Never modify, stage or commit `data.enc.json`.** Stage files by name; never use `git add .` / `git add -A` / `git commit -a`.
- **Never force-push, reset the remote branch, or rewrite pushed history.**
- On a merge conflict in `data.enc.json`, always take GitHub's version: `git checkout MERGE_HEAD -- data.enc.json`.
- **Never run the first-time setup flow** (`Store.create`, "Encrypt and create") or Settings → Import JSON against the real repository, and never write to the GitHub Contents API yourself.
- **Test only in local test mode:** `python -m http.server 8765`, then http://127.0.0.1:8765/ with no repo configured. That mode saves to browser storage only.
- **Keep data changes backward compatible.** The app re-saves whatever `normalize()` returns, so code that drops or renames fields loses that data on the next save. Add fields with defaults; never remove or reinterpret existing ones without a migration.
- Never bypass the git hooks (`--no-verify`) unless the user explicitly asks, for example to deliberately restore an old version of the plan from git history.

## Safeguards in place

- `.githooks/pre-commit` blocks any commit that changes `data.enc.json`. During a merge, it requires GitHub's version of the file.
- `.githooks/pre-push` blocks force-pushes and branch deletions.
- These need `git config core.hooksPath .githooks` in each clone. Check that it is set before committing.
- `Store.create` refuses to run if `data.enc.json` already exists in the repository, and creates the file without a sha so GitHub rejects the write if one appears in the meantime.

Every app save is its own commit, so any past version of the plan can be recovered from git history with the passphrase it was saved under.
