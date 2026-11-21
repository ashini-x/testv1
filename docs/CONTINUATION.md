# Continuation — `testv1`

**1. What changed**
- **Permanent fix applied to `~/.bashrc`:** the two `export CLOUDFLARE_API_TOKEN` / `export CLOUDFLARE_ACCOUNT_ID` lines were moved from the bottom (~163-164) to the top (lines 8-9), **above** the `case $- in *i*) ;; *) return;; esac` interactive guard. Backup at `~/.bashrc.bak-controlroom`. File is 167 lines, exactly 1 occurrence of each export, `bash -n` clean.
- **Verified with plain (non-interactive) sourcing:** `bash -c '. ~/.bashrc && npx wrangler whoami'` → *logged in with an Account API Token*, `Thenewtongs@gmail.com's Account` / `b34a6c0b7221454c5db977fe61ddf759`. Env check confirms `TOKEN_len=53`, `interactive=NO`. Same result in the Background Exec chained pattern, clean exit, no stray processes.
- Regression checked: `gh auth status` + `gh repo list` still green after the edit.
- **Bug I hit and fixed:** my first `awk` edit over-escaped the quotes and wrote `export CLOUDFLARE_API_TOKEN="""..."` (token silently empty, len 0). Caught it via `bash -x` trace, then repaired with a Python pass that re-read the real values from the backup — confirmed byte-identical. Lesson: never hand-escape secrets through nested shell quoting; edit via Python/direct file I/O.
- **Fallback that exists for future sessions:** `~/.profile` lines 28-29 carry the *same two exports*, so login shells are covered independently of `.bashrc`.
- Still true: `wrangler whoami` exits **0 even when unauthenticated** — assert on the account ID or an API call, never on `$?`. `.bashrc` also `unset GITHUB_TOKEN`; `gh` works via `~/.config/gh/hosts.yml`.

**2. Live deployment status**
- Cloudflare **auth: green** (token + account ID valid, Workers read confirmed earlier, 8 scripts).
- Nothing deployed from `testv1`: no `package.json`, no `wrangler.toml`/`wrangler.jsonc`, no `.github/workflows/`. `wrangler deploy --dry-run` stops with *"Could not detect a directory containing static files"* = missing project config, not an auth error.

**3. Next unchecked sub-feature**
- `[ ]` Scaffold `package.json` (pinned wrangler) + `wrangler.jsonc` for `testv1` — covers the missing-config gap in Milestone 4.

**Rule:** rewrite this file after every code update or deployment.