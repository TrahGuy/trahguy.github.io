// Whether something already answers on a local port. Astro's preview moves to the next free port when its own is
// taken, so a script that waits for "anything on 4321" could end up measuring a server it didn't start.
import { connect } from 'node:net';

/** True when a TCP connection to the port succeeds on 127.0.0.1 or ::1 (either may be what "localhost" means). */
export async function portAnswers(port) {
  const tryHost = host => new Promise(resolve => {
    const socket = connect({ port, host });
    const done = answered => { socket.destroy(); resolve(answered); };
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
    socket.setTimeout(1000, () => done(false));
  });
  return (await Promise.all(['127.0.0.1', '::1'].map(tryHost))).some(Boolean);
}

/** Throws with a clear message when the port is already taken. */
export async function assertPortFree(port) {
  if (await portAnswers(port)) throw new Error(`port ${port} is busy; stop that server first`);
}
