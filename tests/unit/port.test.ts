import { createServer } from 'node:net';
import { assertPortFree, portAnswers } from '../../scripts/port.mjs';

test('a port the test holds open is busy, and free again once it closes', async () => {
  const server = createServer();
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  try {
    expect(await portAnswers(port)).toBe(true);
    await expect(assertPortFree(port)).rejects.toThrow(`port ${port} is busy; stop that server first`);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
  expect(await portAnswers(port)).toBe(false);
  await expect(assertPortFree(port)).resolves.toBeUndefined();
});
