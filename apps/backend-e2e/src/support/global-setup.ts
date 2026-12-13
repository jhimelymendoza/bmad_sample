import { waitForPortOpen } from '@nx/node/utils';

// `npm run test:backend:e2e` levanta el backend en :3100 contra `todo_app_test`.
module.exports = async function () {
  const host = process.env.HOST ?? 'localhost';
  const port = process.env.PORT ? Number(process.env.PORT) : 3100;
  await waitForPortOpen(port, { host });
};
