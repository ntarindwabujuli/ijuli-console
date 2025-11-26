# Web-Based Linux Terminal - Academic Project

A real Linux terminal accessible through a web browser, built with Node.js, xterm.js, and node-pty.

## Features

- ✅ Real bash shell using node-pty
- ✅ All Linux commands work (ls, cd, whois, ping, etc.)
- ✅ WebSocket communication for real-time interaction
- ✅ Beautiful terminal UI with xterm.js
- ✅ Localhost-only for security
- ✅ Responsive design

## Prerequisites

- Node.js (v14 or higher)
- Linux/Unix system (for bash shell)
- Build tools for node-pty compilation

### Install Build Tools

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install -y build-essential python3
```

**CentOS/RHEL:**
```bash
sudo yum groupinstall -y "Development Tools"
sudo yum install -y python3
```

## Installation

1. **Clone or upload the project to your VPS**

2. **Install dependencies:**
```bash
npm install
```

3. **Start the server:**
```bash
npm start
```

The terminal will be available at: `http://localhost:3000`

## For VPS Deployment (Teacher Access)

To allow your teacher to access it from outside, you need to:

### Option 1: SSH Tunnel (Recommended for Security)

Your teacher can create an SSH tunnel:
```bash
ssh -L 3000:localhost:3000 your-username@your-vps-ip
```

Then access: `http://localhost:3000` on their browser

### Option 2: Nginx Reverse Proxy with Authentication

1. **Install Nginx:**
```bash
sudo apt-get install nginx apache2-utils
```

2. **Create password file:**
```bash
sudo htpasswd -c /etc/nginx/.htpasswd teacher
```

3. **Configure Nginx** (`/etc/nginx/sites-available/terminal`):
```nginx
server {
    listen 80;
    server_name your-domain.com;

    auth_basic "Terminal Access";
    auth_basic_user_file /etc/nginx/.htpasswd;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

4. **Enable and restart:**
```bash
sudo ln -s /etc/nginx/sites-available/terminal /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Option 3: Change Bind Address (Less Secure)

Edit `server.js` line 52:
```javascript
const HOST = '0.0.0.0'; // Allow external access
```

Then access via: `http://your-vps-ip:3000`

⚠️ **Warning:** This exposes the terminal to anyone. Use firewall rules or authentication!

## Running with PM2 (Production)

1. **Install PM2:**
```bash
sudo npm install -g pm2
```

2. **Start the application:**
```bash
pm2 start server.js --name web-terminal
```

3. **Auto-start on boot:**
```bash
pm2 startup
pm2 save
```

4. **Useful PM2 commands:**
```bash
pm2 status          # Check status
pm2 logs            # View logs
pm2 restart web-terminal
pm2 stop web-terminal
```

## Systemd Service (Alternative)

Create `/etc/systemd/system/web-terminal.service`:

```ini
[Unit]
Description=Web Terminal Service
After=network.target

[Service]
Type=simple
User=your-username
WorkingDirectory=/path/to/web-terminal
ExecStart=/usr/bin/node server.js
Restart=on-failure
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl enable web-terminal
sudo systemctl start web-terminal
sudo systemctl status web-terminal
```

## Testing Commands

Once running, try these commands in the terminal:

```bash
whoami
pwd
ls -la
whois testdomain.rw
ping -c 4 google.com
top
df -h
free -m
uname -a
```

## Security Notes

- Runs on localhost by default
- Use SSH tunneling or reverse proxy with authentication for remote access
- Consider running under a restricted user account
- Add firewall rules to limit access
- This is for academic/demonstration purposes only

## Troubleshooting

**node-pty installation fails:**
```bash
# Install build tools first
sudo apt-get install build-essential python3
npm install
```

**Port 3000 already in use:**
```bash
# Change PORT in server.js or use environment variable
PORT=8080 npm start
```

**Permission denied errors:**
- Make sure you're not running as root
- Check file permissions in the working directory

## Project Structure

```
web-terminal/
├── server.js           # Node.js backend with WebSocket
├── package.json        # Dependencies
├── public/
│   ├── index.html     # Frontend UI
│   └── app.js         # xterm.js client code
└── README.md          # This file
```

## License

Academic/Educational use only.
