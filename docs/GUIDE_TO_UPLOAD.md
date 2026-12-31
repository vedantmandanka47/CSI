| [README](../README.md) | [Frontend](FRONTEND.md) | [Backend](BACKEND.md) | [Database](DATABASE.md) | [**Guide to Upload**](GUIDE_TO_UPLOAD.md) | [License](../LICENSE) |
| :---: | :---: | :---: | :---: | :---: | :---: |

# Guide to Upload

**Beta 1 is a proposed personal, invited test with synthetic data.** Creating a Git branch does not provision hosting. Keep recruitment closed and use test-only accounts, email recipients and transactions. A provider-generated URL can still be public. Restrict access before inviting testers.

## 1. Publish the code to GitHub

| Branch | Purpose | Who consumes it |
| --- | --- | --- |
| Feature branches | Develop and test changes | Pull requests targeting `main` |
| `main` | Reviewed source and documentation | CI, maintainers and future development |
| `web-deployed` | Exact reviewed commit selected for the beta | Vercel web app and Render API |

Merge reviewed changes into `main` through a pull request. On first setup, create `web-deployed` at the resulting merge commit. Keep `main` as the default branch. For later promotions, review the commit range and CI results before moving the deployment branch. Run from a clean checkout with the GitHub remote named `origin`.

```sh
git fetch origin
git log --oneline origin/web-deployed..origin/main
git merge-base --is-ancestor origin/web-deployed origin/main
```

Stop if the ancestry check fails. Investigate any deployment-only commits. After approving the exact main commit, use the following fast-forward promotion. This can launch builds once the hosting integrations are connected.

```sh
git push origin refs/remotes/origin/main:refs/heads/web-deployed
git ls-remote origin refs/heads/main refs/heads/web-deployed
```

Compare the SHAs. Never force-push or edit deployment code separately. If branch rules require review, follow the repository rules. Keep private files, database dumps, workbooks, credentials, test recordings and original portraits outside Git.

## 2. Prepare the free-tier services

| Destination | What goes there | Before enabling it |
| --- | --- | --- |
| [Vercel](https://vercel.com/docs/git) | Next.js from `apps/web` on a provider URL | Set the production branch to `web-deployed`. Limit preview access and keep beta credentials out of unrelated builds. Confirm Hobby eligibility for personal use. |
| [Render](https://render.com/docs/deploys) | NestJS from `apps/api`, built from the monorepo root | Link `web-deployed`. Start with automatic deployment off. Confirm the service can bind its assigned port and handle cold starts. |
| [Neon](https://neon.com/docs/introduction/plans) | Fresh PostgreSQL database | Check extensions, roles, grants, storage and compute quotas. Follow the [database guide](DATABASE.md). |
| [Supabase Storage](https://supabase.com/docs/guides/storage/s3/compatibility) | Private application files | Test the existing S3 adapter against the endpoint, including its path prefix, signing, reads and deletion. |
| [Brevo](https://developers.brevo.com/reference/send-transac-email) | Transactional email | Implement the HTTP API transport, verify a sender and limit delivery to approved testers. |
| [UptimeRobot](https://uptimerobot.com/) | External availability checks | Monitor the site and API separately. Test alert and recovery delivery. |

Keep service credentials in the relevant provider's protected configuration. Only the API and maintenance tools need database or storage credentials. A public URL, a branch name or a successful build does not establish access control.

## 3. Complete the cloud work before launch

1. **Build both apps from one revision.** Use the Node version in [the repository](../.nvmrc) and install from the root lockfile with `npm ci`. Include shared workspaces in both builds. Build the API with `npm run build --workspace=apps/api` and start it with `npm run start --workspace=apps/api`. Map Render's port to `API_PORT`. Confirm the private database connection through `/api/health/ready`.
2. **Connect the web app.** Configure the Next.js project to include files outside `apps/web`. Build from its workspace so the manifest can read its theme tokens. Set `PUBLIC_APP_URL` on both services to the stable HTTPS web origin and `API_INTERNAL_URL` on the web service to the HTTPS API origin without `/api`. Rebuild after changing origins. Test cookies, CSRF, login, MFA and logout through the existing web proxy.
3. **Rehearse data migration.** Bootstrap a new beta President and synthetic roles. Transfer only approved directory entries and processed portraits. Check that roster changes never alter sign-in permissions. Preserve the original local databases.
4. **Prove persistence.** Render's [free filesystem](https://render.com/docs/free) is temporary. Test private uploads, certificate signing, document verification and downloads across a restart. Confirm the largest supported PDF passes through the proxy. Provide separate encrypted backups of Postgres and private files and perform an isolated restore.
5. **Handle downtime.** Account for the API's cold start exceeding the web client's default timeout. Show readiness and allow safe retries. Avoid automatic replay of writes. Move time-sensitive work to a dependable scheduler with retry and duplicate protection. A monitoring ping cannot guarantee job execution.
6. **Run the invited rehearsal.** Verify both services report the selected revision. Test permitted and refused roles, email failure, payment simulations, mobile scanning, recovery and rollback. Do not use live payment details. Check quota usage before widening access.

## 4. Roll back and release

Record the previous working SHA, build IDs and backup reference. On failure, pause writes and automatic deployments. Restore compatible previous builds using provider rollback controls. If a schema changed, reconcile new records before restoring any database. Fix forward through a reviewed pull request and promote again.

The existing [production activation script](../deploy/activate-production.mjs) requires a successful production deployment from `main`. The beta branch must not create production tags or releases. The [systemd runbook](OPERATIONS_RUNBOOK.md) remains a separate hosting option. Review the [owner checklist](OWNER_CHECKLIST.md) and [audit](PREDEPLOY_REPORT.md) before any real recruitment.
