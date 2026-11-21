# Topic: Control Room System Check

**Status:** Completed · **Last Updated:** 2026-11-21

## Objective

Verify end-to-end readiness of the Control Room pipeline: GitHub MCP read access across
all account repositories, Cloudflare MCP resource visibility, and docs bootstrap inside the
sandbox repository.

## Milestone 1 — GitHub MCP Verification
- [x] Enumerate all repositories in the account
- [x] Confirm read access to every repository root
- [x] Confirm read access to file contents (not just directory listings)

## Milestone 2 — Cloudflare MCP Verification
- [x] Attempt Workers listing
- [x] Attempt D1 database listing
- [x] Attempt KV namespace listing
- [x] Attempt R2 bucket and Queue listing
- [x] Record failure mode and root cause
- [ ] Bind a Cloudflare account ID to the MCP server (requires manual action)

## Milestone 3 — Documents Bootstrap
- [x] Scan repository for existing markdown and code
- [x] Create `docs/INDEX.md`
- [x] Create `docs/CONTINUATION.md`
- [x] Create this topic doc
- [x] Commit and push to `main`

## Milestone 4 — CLI End-to-End Re-Verification (2026-11-21)
- [x] `gh repo list --limit 3` returns real repos (CLI path, no MCP)
- [x] `npx wrangler whoami` runs non-interactively (wrangler 4.166.0)
- [x] Both chained in a single background `&&` command with no manual prompt
- [x] Diagnose why sourcing `~/.bashrc` did not authenticate Wrangler
- [x] Local Wrangler authentication (`CLOUDFLARE_API_TOKEN` from `.bashrc`, interactive source)
- [x] Permanent fix: CF exports moved above the interactive guard, verified with plain `. ~/.bashrc`
- [ ] Scaffold `package.json` + `wrangler.jsonc` so `deploy --dry-run` can complete

### Milestone 4 findings

**Root cause of the "not authenticated" result.** `~/.bashrc` began with the standard guard:

```bash
case $- in
    *i*) ;;
      *) return;;
esac
```

A non-interactive `bash -c '. ~/.bashrc && ...'` therefore returned at line ~9, *before* the
`export CLOUDFLARE_API_TOKEN` / `export CLOUDFLARE_ACCOUNT_ID` lines (~163-164) executed.
The credentials were present all along — they were skipped, not missing.

**Permanent fix (applied).** The two exports now sit at lines 8-9, directly above the guard, so
any non-interactive shell inherits them. Backup: `~/.bashrc.bak-controlroom` (167 lines total,
one occurrence per export, `bash -n` clean). `wrangler whoami` under plain `bash -c` confirms
`TOKEN_len=53` / `interactive=NO` → logged in.

**Watch out for quoting bugs when editing secrets.** An early `awk`-based edit double-escaped the
quotes and wrote `CLOUDFLARE_API_TOKEN="""..."`, which sets the variable to empty and makes
Wrangler report "not authenticated" even though the line looks correct at a glance. Always
re-read secret values from a backup via Python or direct file I/O, and assert on
`${#VAR}` before declaring success.

**`~/.profile` lines 28-29 also export the same two values** — a second, independent fallback for
login shells.

**Working invocation** (now both work): `bash -c '. ~/.bashrc && npx wrangler whoami'` and the
legacy `bash -ic '...'`.

**Token scope verified:** `GET /accounts/<id>/workers/scripts` → HTTP 200, 8 scripts:
`askmoina-fitness-tracker`, `askmoina-voice`, `brvin-service`, `brvin-teachers`, `brvin-web`,
`parmar-ai`, `parmar-ai-arena-staging`, `parmar-ai-m14-staging`.

**Do not trust the exit code.** `wrangler whoami` returns `0` even when unauthenticated, so CI
gates must assert on the account ID in the output (or a real API call), never on `$?`.

**`.bashrc` also unsets `GITHUB_TOKEN`.** Non-interactive `gh` calls survive only because of
`~/.config/gh/hosts.yml`; scripts relying on `$GITHUB_TOKEN` will see it empty.

## Findings

1. **GitHub MCP: healthy.** Five repositories are visible and readable
   (`owner-memory-hub`, `parmar-ai`, `brvin-teachers`, `askmoina-voice`, `testv1`).
2. **Cloudflare MCP: unhealthy.** Every account-scoped endpoint resolves to
   `/accounts/undefined/...` and returns API error `7003` ("could not route ... perhaps your
   object identifier is invalid"). This means no account ID is bound to the MCP server, so
   Workers, D1, KV, R2 and Queues cannot be enumerated. The `zones_list` endpoint responded,
   but with placeholder values (`example.com`, `test.com`), which is not real account data.
3. **Sandbox repository: minimal.** `testv1` contained only a two-line `README.md`. There was
   no application code, dependency manifest, Wrangler config, or CI workflow, so no deploy
   pipeline exists here yet.

## Next Actions
- [ ] Provide a Cloudflare account ID (or re-configure the MCP server) to restore resource visibility.
- [ ] Decide if this repo should be scaffolded as a Worker app with auto-deploy.