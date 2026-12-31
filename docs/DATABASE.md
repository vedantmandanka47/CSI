| [README](../README.md) | [Frontend](FRONTEND.md) | [Backend](BACKEND.md) | [**Database**](DATABASE.md) | [Guide to Upload](GUIDE_TO_UPLOAD.md) | [License](../LICENSE) |
| :---: | :---: | :---: | :---: | :---: | :---: |

# Database

PostgreSQL stores accounts, role assignments, approvals, attendance, public Team cards, portraits and other application records. Some files live in separate storage. A database dump alone cannot restore every download.

## Choose the right target

| Target | Intended use |
| --- | --- |
| `csi_gcet_dev` | Local development |
| `csi_gcet_test` | Disposable automated tests. These can delete data |
| `team_local` | Separate local roster rehearsal, where available |
| `csi_gcet_beta` | Proposed fresh database for invited testers |

## Initialize an empty database

1. Review the [Prisma schema](../apps/api/prisma/schema.prisma) and [migrations](../apps/api/prisma/migrations). Local setup uses PostgreSQL 16 or later, with `citext` and `btree_gist`.
2. Follow [local setup](../README.md#run-locally) for the local role and grant model. On a managed host, adapt the grants for that host. The migration SQL references `csi_app`. Check that the role exists before applying migrations.
3. Confirm the host, database name and role for both URLs without printing passwords. Use `DATABASE_URL` for the restricted runtime account and `MIGRATION_DATABASE_URL` for the migration owner. Keep the owner URL out of the frontend.
4. From the repository root, run `npm run db:generate`, then `npm run db:migrate:deploy`. On a fresh target, review and run `npm run db:seed` for system roles and committees. Review existing appointments before using `npm run bootstrap:admin` to appoint a first President.

## Move approved data only

Use synthetic accounts and transactions for the beta. Keep local test logins, password hashes, MFA material and development dumps out of it. The [Team importer](../apps/api/src/modules/team/import.ts) is local-only and skips an initialized directory. Preserve that safeguard. Prepare and rehearse a separate transfer of just the approved public cards and associated processed portraits into an empty target. Verify photo references and ordering. Never upload the workbook or original photos to GitHub.

## Recovery

Before changing an existing target, back up the database and private files. Test the restore in isolation, replay applicable deletions and check permissions, portrait retrieval and downloads. See [off-site recovery](PREDEPLOY.md) and [lifecycle rules](V1_LIFECYCLE.md).
