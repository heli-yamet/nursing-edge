# Phase B manual checklist (11 Dec 2026)

Phase B ships admin navigation and routes (B1–B2), learner directory APIs (B3), Accounts + Learners UI (B4), and infinite loading for Links, Teaching, Learning Evidence, and the learner timeline (B5). Run this pass on **staging or production** after deploy. Keyboard and mobile notes build on [accessibility-keyboard-focus.md](./accessibility-keyboard-focus.md) and [accessibility-contrast-mobile.md](./accessibility-contrast-mobile.md).

## A. Automated gates (developer, no browser)

Run log **11 Dec 2026:** learner **446/446** vitest; admin **8/8** vitest + production **build** OK; status site **build** OK. **Admin prod deploy** still requires `vercel login` on this machine, then from `nursing-edge-admin`: `npx vercel deploy --prod`.

- [x] **Learner API:** `cd nursing-edge` → `npx tsc --noEmit` → `npm run test` (includes cursor parsers, `deriveAdminLearnerStatus`, timeline merge, route auth).
- [x] **Admin app:** `cd nursing-edge-admin` → `npx tsc --noEmit` → `npm run test` → `npm run build`.
- [x] **Status site:** `cd nursing-edge-status` → `npx tsc --noEmit` → `npm run build` if changelog ships this release.
- [x] **Status changelog:** [`nursing-edge-status/src/lib/changelog.ts`](../../nursing-edge-status/src/lib/changelog.ts) has **0.0.42** Phase B delivery entry and `SERVICE_STATUS_MESSAGE` no longer says “Next: B6”.
- [ ] **Admin production deploy** (Charles): push commits, `vercel login`, deploy admin; deploy status site for **0.0.42** changelog.

## B1. Navigation and mobile

- [ ] Signed-in admin sees nav order: **Dashboard**, **Accounts**, **Contents** (Train), **Evidence**, **System** (Database, Audit). **Learners** is not a top-level item.
- [ ] On **`/learners`**, **Accounts** stays highlighted (active nav state).
- [ ] **Evidence** link goes to `/learning-evidence` (label “Evidence” or equivalent; path unchanged).
- [ ] **Narrow viewport:** icon-only nav buttons keep accessible names; Contents and System open as keyboard-usable menus (Escape closes, arrow keys if implemented); touch targets ≥ 48px.

## B2. Routes (no redirects)

- [ ] **`/accounts`** loads Manual access + learners table (not `/access`).
- [ ] **`/train`** loads Content Imports (not `/imports`).
- [ ] **`/access`** and **`/imports`** return **404** (no redirect).

## B3. Learner admin APIs (smoke with admin token)

- [ ] `GET /api/admin/learners` returns directory rows with entitlement **status**; pending manual grants show as granted-not-registered without profile link.
- [ ] `GET /api/admin/learners/profile?email=` returns identity, access, Calibration summary, activity counts — **no** timeline array.
- [ ] `GET /api/admin/learners/timeline?email=&cursor=&limit=` returns `{ items, next_cursor }`, newest first.
- [ ] `GET /api/admin/access-grants` **list** is gone (404 or method not allowed); `POST` manual grant still works.

## B4. Accounts and Learners UI

- [ ] **Accounts:** learners table shows email, name, status, created; scroll adds rows from in-memory directory (no full-page load button).
- [ ] Row click or row menu opens **`/learners`** with that learner **preselected** (no `?email=` in URL).
- [ ] **Manual grant** success calls directory **`reload()`**; new row appears without full page refresh.
- [ ] **Learners** direct visit: empty combobox / empty state until a learner is chosen.
- [ ] Combobox filters by email and name (debounced/deferred); capped option list when directory is large.
- [ ] Selecting a learner loads **profile** then **timeline** (separate requests).

## B5. Infinite loading (no “Load more” button)

For each surface, scroll near the bottom loads the next page; changing filters **resets** the list; duplicate ids do not appear; failed load shows **Retry**.

- [ ] **Content Imports → Links:** kind + decision filters; scroll loads more; bulk selection still works after scroll.
- [ ] **Content Imports → Teaching:** decision filter; scroll loads more.
- [ ] **Learning Evidence:** Apply filters then scroll table; summary/topics on first page only.
- [ ] **Learners → Activity timeline:** scroll appends events; support skips ordered with attempts at same timestamp.

## C. Regression spot checks

- [ ] **Dashboard (Overview)** still loads.
- [ ] **Database** backup job overlay and **Audit** filters still usable.
- [ ] **Train** tab: Questions table still fully loaded; jump-to-question from Links/Teaching still works.
- [ ] Learner app **Train** journey unchanged (Phase A); welcome card (W1) unaffected.

## D. Sign-off

| Role | Name | Date | Notes |
| --- | --- | --- | --- |
| Developer | | | Vitest + build green; admin deploy ID: |
| QA / Charles | | | Checklist sections B–C |