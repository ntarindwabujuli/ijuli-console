import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import pty from 'node-pty';
import os from 'os';

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Serve static files
app.use(express.static('public'));

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('Client connected');

  // Spawn a bash shell using node-pty
  const shell = os.platform() === 'win32' ? 'powershell.exe' : 'bash';
  const ptyProcess = pty.spawn(shell, [], {
    name: 'xterm-color',
    cols: 80,
    rows: 30,
    cwd: process.env.HOME || process.cwd(),
    env: process.env
  });

  console.log(`Spawned shell: ${shell} (PID: ${ptyProcess.pid})`);

  // Send shell output to client
  ptyProcess.onData((data) => {
    try {
      ws.send(data);
    } catch (err) {
      console.error('Error sending data to client:', err.message);
    }
  });

  // Receive input from client and write to shell
  ws.on('message', (msg) => {
    try {
      const data = JSON.parse(msg);
      if (data.type === 'resize') {
        ptyProcess.resize(data.cols, data.rows);
      }
    } catch (err) {
      // Not JSON, treat as regular input
      ptyProcess.write(msg.toString());
    }
  });

  // Cleanup on disconnect
  ws.on('close', () => {
    console.log('Client disconnected');
    ptyProcess.kill();
  });

  ptyProcess.onExit(() => {
    console.log('Shell process exited');
    ws.close();
  });
});

const PORT = process.env.PORT || 3000;
const HOST = '127.0.0.1'; // localhost only for safety

server.listen(PORT, HOST, () => {
  console.log(`Terminal server running on http://${HOST}:${PORT}`);
  console.log('Access only from localhost for security');
});
