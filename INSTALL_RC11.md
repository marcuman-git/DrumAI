# Installing rc11

For a new installation, extract the complete ZIP into an empty project directory. Run `npm ci`, then `npm run build`; run `npm run dev` for local use. The package includes application/server source, public assets, TypeScript/Vite/test configuration, tests, tools and all three manual-only workflows. Dependencies and generated builds are intentionally not bundled.

For an existing rc10 installation, apply every file in the upgrade ZIP to its exact repository destination. Use UPLOAD_FILES.md as the upload inventory. Keep the previous installation and project backups. Do not place individual feature files directly under src/features when their destination includes a subfolder.

After all files are uploaded, manually start Full Tests in GitHub Actions. Start deployment manually after tests pass. The workflows have only workflow_dispatch triggers, so uploads do not start testing or deployment.

Read RELEASE_CHECKLIST_RC11.md, RC11_SCOPE.md and RC11_INTEROPERABILITY.md before release. Deployment-specific configuration follows the existing DEPLOYMENT.md instructions. Private configuration and user books/audio are not in either release ZIP.
