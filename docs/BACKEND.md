| [README](../README.md) | [Frontend](FRONTEND.md) | [**Backend**](BACKEND.md) | [Database](DATABASE.md) | [Guide to Upload](GUIDE_TO_UPLOAD.md) | [License](../LICENSE) |
| :---: | :---: | :---: | :---: | :---: | :---: |

# Backend

[apps/api](../apps/api) runs NestJS. The API owns authorization, membership approvals, event workflows, attendance, documents, finance and audit history. The browser uses the same-origin `/api` path.

## Run and inspect

After [local setup](../README.md#run-locally), run `npm run dev --workspace=apps/api` from the repository root. The default local API port is 4000. Run `npm run build:shared` after editing [shared contracts](../packages/shared), then `npm run build --workspace=apps/api`.

| Check | Expected result |
| --- | --- |
| `GET /api/health` | The API responds with status `ok` |
| `GET /api/health/ready` | Status `ready` and database `connected` |
| Sign in through the web app | Session survives reload. Privileged accounts complete MFA |
| Submit a restricted change as an ordinary member | The server refuses it and the record stays unchanged |

## Configuration boundaries

- Review [environment validation](../apps/api/src/config/env.ts) and [server startup](../apps/api/src/main.ts). Keep database credentials, signing keys, encryption material and mail credentials in private server configuration.
- Use the [authentication module](../apps/api/src/modules/auth) for session, password and second-factor handling. Editing a [public Team card](../apps/api/src/modules/team) does not assign a login role.
- Check [file storage](../apps/api/src/common/storage), [email transport](../apps/api/src/infra/email) and [maintenance jobs](../apps/api/src/modules/maintenance) before changing hosts. The current mail transport uses SMTP. A sleeping process cannot run its scheduled work.

## Workflow guides

[Membership](V1_MEMBERSHIP.md) · [Events](V1_EVENTS.md) · [Attendance](V1_ATTENDANCE.md) · [Certificates](V1_CERTIFICATES.md) · [Finance](V1_FINANCE.md) · [Handover](V1_HANDOVER.md)

Use a disposable database for [integration tests](../README.md#api-integration-tests). See [Guide to Upload](GUIDE_TO_UPLOAD.md) for the beta hosting work.
