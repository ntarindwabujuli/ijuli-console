import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import { spawn } from 'child_process';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Serve static files
app.use(express.static('public'));

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('Client connected');

  // Use PowerShell on Windows for testing
  const shell = spawn('powershell.exe', ['-NoLogo', '-NoProfile'], {
    cwd: process.cwd(),
    env: process.env
  });

  console.log(`Spawned PowerShell (PID: ${shell.pid})`);

  // Send shell output to client
  shell.stdout.on('data', (data) => {
    try {
      ws.send(data.toString());
    } catch (err) {
      console.error('Error sending data to client:', err.message);
    }
  });

  shell.stderr.on('data', (data) => {
    try {
      ws.send(data.toString());
    } catch (err) {
      console.error('Error sending error data to client:', err.message);
    }
  });

  // Receive input from client and write to shell
  ws.on('message', (msg) => {
    const msgStr = msg.toString();
    
    try {
      const data = JSON.parse(msgStr);
      if (data.type === 'resize') {
        // Ignore resize on Windows test version
        return;
      }
    } catch (err) {
      // Not JSON, treat as regular input
      try {
        console.log('Received input:', msgStr.charCodeAt(0));
        shell.stdin.write(msgStr);
      } catch (writeErr) {
        console.error('Error writing to shell:', writeErr.message);
      }
    }
  });

  // Cleanup on disconnect
  ws.on('close', () => {
    console.log('Client disconnected');
    shell.kill();
  });

  shell.on('exit', () => {
    console.log('Shell process exited');
    ws.close();
  });
});

const PORT = process.env.PORT || 3000;
const HOST = '127.0.0.1';

server.listen(PORT, HOST, () => {
  console.log(`\n🚀 Terminal server running on http://${HOST}:${PORT}`);
  console.log('📝 This is a Windows test version using PowerShell');
  console.log('⚠️  Deploy the real version (server.js) on Linux VPS for full bash support\n');
});
