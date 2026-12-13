import { killPort } from '@nx/node/utils';

// El default es :3100, el puerto propio de los e2e: el teardown nunca mata
// un proceso de otro proyecto en :3000 ni el backend de `npm start` en :3001.
module.exports = async function () {
  const port = process.env.PORT ? Number(process.env.PORT) : 3100;
  await killPort(port);
};
