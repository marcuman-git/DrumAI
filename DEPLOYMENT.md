# Deployment + Branch Protection

## 1) Branch Protection (GitHub UI)

1. GitHub repo -> `Settings` -> `Branches`.
2. Click `Add branch protection rule`.
3. Branch name pattern: `main`.
4. Enable:
   - `Require a pull request before merging`
   - `Require approvals` (recommended: 1)
   - Optionally require status checks when your review process includes starting them manually
5. Tests are manual-only. If required checks are enabled, run the relevant test workflow for the commit being reviewed; otherwise the merge may wait for an unstarted check.
   - The check name is usually `test` (job name in `tests.yml`).
6. Save changes.

Result: direct merges to `main` are blocked unless PR + green CI.

## 2) GitHub Pages Deployment (already configured in repo)

Workflow file: `.github/workflows/deploy-pages.yml`

To enable once:
1. Repo -> `Settings` -> `Pages`.
2. Under `Build and deployment`, Source = `GitHub Actions`.
3. Open **Actions → Deploy DrumMaster AI (GitHub Pages) → Run workflow**, select `main`, and start it manually. Uploads and pushes do not start deployment.
4. After completion, Pages URL appears in workflow output and in `Settings -> Pages`.

## Notes
- This deploys the frontend static app from `dist/`.
- Backend API must be deployed separately (Render/Railway/Fly.io) and wired using `VITE_API_BASE_URL`.
