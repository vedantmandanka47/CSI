import express from 'express';
import request from 'supertest';
import { jsonBody, formBody } from '../../../../apps/api/src/common/body-limits.js';
const server = express()
  .use(jsonBody, formBody)
  .use((_req, res) => res.sendStatus(204));
const file = 'a'.repeat(105000);
const id = '12345678-1234-1234-1234-123456789012';
it.each([
  'awards/verify',
  'awards/' + id,
  'finance',
  'workspaces/design/assets',
  'workspaces/design/library',
  'attendance/events/' + id,
  'certificates/templates/validate',
])('accepts file JSON on %s', async (path) => {
  await request(server)
    .post('/api/' + path)
    .send({ file })
    .expect(204);
});
it('limits ordinary requests and form data even on upload paths', async () => {
  for (const path of [
    'auth/signup',
    'awards/verify/extra',
    'events',
    'workspaces/design/assets/review',
  ])
    await request(server)
      .post('/api/' + path)
      .send({ file })
      .expect(413);
  await request(server).post('/api/finance').type('form').send({ file }).expect(413);
  await request(server).patch('/api/finance').send({ file }).expect(413);
});
