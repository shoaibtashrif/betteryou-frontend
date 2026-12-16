/**
 * Wrapper entry point for the Next.js standalone server.
 *
 * Starts the standard Next.js server on an internal port, then runs a thin
 * HTTP proxy on the public port that forwards everything to Next.js but also
 * intercepts WebSocket upgrade requests on /api/v1/voice and proxies them
 * directly to the backend.
 *
 * This is needed because Next.js route handlers cannot proxy WebSocket
 * connections, and voice calls require a WebSocket through the same origin
 * that the browser loads the page from (important for ngrok / tunnels).
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const http = require('node:http');
const net = require('node:net');

const BACKEND_URL = (process.env.BACKEND_INTERNAL_URL || 'http://localhost:4000').replace(/\/$/, '');
const backendParsed = new URL(BACKEND_URL);
const BACKEND_HOST = backendParsed.hostname || 'backend';
const BACKEND_PORT = parseInt(backendParsed.port || '4000', 10);

const PUBLIC_PORT = parseInt(process.env.PORT, 10) || 3000;
const HOSTNAME = process.env.HOSTNAME || '0.0.0.0';
const NEXT_INTERNAL_PORT = PUBLIC_PORT + 1; // e.g. 3001

// ─── 1. Start Next.js on the internal port ───────────────────────
process.env.PORT = String(NEXT_INTERNAL_PORT);
require('./server.js');

// ─── 2. Proxy server on the public port ──────────────────────────
const proxy = http.createServer((req, res) => {
  // Forward all HTTP requests to Next.js
  const options = {
    hostname: '127.0.0.1',
    port: NEXT_INTERNAL_PORT,
    path: req.url,
    method: req.method,
    headers: req.headers,
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
  });

  proxyReq.on('error', (err) => {
    console.error('[proxy] Next.js request failed:', err.message);
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain' });
    }
    res.end('Service temporarily unavailable');
  });

  req.pipe(proxyReq);
});

// Handle upgrade (WebSocket) requests
proxy.on('upgrade', (req, clientSocket, head) => {
  const pathname = (req.url || '').split('?')[0];

  if (pathname === '/api/v1/voice') {
    // Proxy voice WebSocket to the backend
    proxyWebSocketToBackend(req, clientSocket, head);
    return;
  }

  // All other upgrades → Next.js (e.g. HMR in dev)
  proxyWebSocketToNext(req, clientSocket, head);
});

proxy.listen(PUBLIC_PORT, HOSTNAME, () => {
  console.log(`Sergeant frontend proxy on ${HOSTNAME}:${PUBLIC_PORT} (Next.js on :${NEXT_INTERNAL_PORT}, voice WS → backend:${BACKEND_PORT})`);
});

// ─── WebSocket proxy helpers ─────────────────────────────────────

function proxyWebSocketToBackend(req, clientSocket, head) {
  const connector = net.connect(BACKEND_PORT, BACKEND_HOST, () => {
    // Reconstruct the raw HTTP upgrade request and send it to the backend
    let rawReq = `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`;
    // Forward original headers but override Host to match the backend
    const headers = { ...req.headers, host: `${BACKEND_HOST}:${BACKEND_PORT}` };
    for (const [key, value] of Object.entries(headers)) {
      if (Array.isArray(value)) {
        for (const v of value) rawReq += `${key}: ${v}\r\n`;
      } else if (value != null) {
        rawReq += `${key}: ${value}\r\n`;
      }
    }
    rawReq += '\r\n';
    connector.write(rawReq);
    if (head && head.length) connector.write(head);

    // Bi-directional pipe
    connector.pipe(clientSocket);
    clientSocket.pipe(connector);
  });

  connector.on('error', (err) => {
    console.error('[ws-proxy] Backend connection failed:', err.message);
    if (!clientSocket.destroyed) {
      clientSocket.write(
        'HTTP/1.1 502 Bad Gateway\r\n' +
        'Content-Type: text/plain\r\n' +
        'Connection: close\r\n' +
        '\r\n' +
        'Voice service unavailable'
      );
      clientSocket.destroy();
    }
  });

  clientSocket.on('error', () => connector.destroy());
  clientSocket.on('close', () => connector.destroy());
  connector.on('close', () => clientSocket.destroy());
}

function proxyWebSocketToNext(req, clientSocket, head) {
  const connector = net.connect(NEXT_INTERNAL_PORT, '127.0.0.1', () => {
    let rawReq = `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`;
    for (const [key, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) {
        for (const v of value) rawReq += `${key}: ${v}\r\n`;
      } else if (value != null) {
        rawReq += `${key}: ${value}\r\n`;
      }
    }
    rawReq += '\r\n';
    connector.write(rawReq);
    if (head && head.length) connector.write(head);

    connector.pipe(clientSocket);
    clientSocket.pipe(connector);
  });

  connector.on('error', () => clientSocket.destroy());
  clientSocket.on('error', () => connector.destroy());
  clientSocket.on('close', () => connector.destroy());
  connector.on('close', () => clientSocket.destroy());
}
