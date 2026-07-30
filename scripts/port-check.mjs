import net from "node:net";

// En Windows enlazar 0.0.0.0:PORT puede tener éxito aunque otro proceso ya
// escuche en [::]:PORT, así que el bind solo no alcanza: probamos conexión real
// a loopback IPv4 + IPv6 y además el bind por defecto (::).

function canConnect(port, host, timeoutMs = 600) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const done = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
    socket.connect(port, host);
  });
}

function canBind(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port);
  });
}

export async function isPortFree(port) {
  if (await canConnect(port, "127.0.0.1")) return false;
  if (await canConnect(port, "::1")) return false;
  return canBind(port);
}

export function busyPortMessage(port, label) {
  return (
    `\nPuerto ${port} (${label}) ocupado.\n` +
    `Cerrá el proceso que lo usa y reintentá. En PowerShell:\n` +
    `  netstat -ano | Select-String ":${port} " | Select-String LISTENING\n` +
    `  taskkill /PID <pid> /T /F\n` +
    `Si ya tenés la app corriendo, usá esa pestaña en vez de levantar otra.\n`
  );
}
