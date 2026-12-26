import { createServer } from 'node:http';
import { event, list, status } from './data';

// Only server-rendered public data is shared. Browser state lives in each test.
createServer((req, res) => {
  const path = req.url?.split('?')[0];
  const body =
    path === '/api/public/status' ? status : path === '/api/events' ? list([event]) : path==='/api/events/'+event.slug ? {data:{...event,user_registration_status:'private-marker'}}:null;
  res.writeHead(body ? 200 : 404, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}).listen(34782, '127.0.0.1');
