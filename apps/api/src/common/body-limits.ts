import express, { type RequestHandler } from 'express';

// Only these POST handlers decode uploads. Application validators still check decoded bytes.
const uploads =
  /^\/api\/(?:admin\/team(?:\/preview)?|awards\/(?:verify|[a-f0-9-]{36})|attendance\/events\/[a-f0-9-]{36}|finance|workspaces\/[\w-]+\/(?:assets|library)|certificates\/(?:templates\/validate|preview|render|batches))\/?$/i;
const small = express.json({ limit: '100kb' });
const large = express.json({ limit: '15mb' });
export const jsonBody: RequestHandler = (req, res, next) => {
  const parse = req.method === 'POST' && uploads.test(req.path) ? large : small;
  parse(req, res, next);
};
export const formBody = express.urlencoded({ extended: true, limit: '100kb', parameterLimit: 500 });
