// Theme configurations
const themes = {
  dark: {
    background: '#0d1117',
    foreground: '#c9d1d9',
    cursor: '#58a6ff',
    cursorAccent: '#0d1117',
    selectionBackground: '#58a6ff40',
    black: '#484f58',
    red: '#ff7b72',
    green: '#3fb950',
    yellow: '#d29922',
    blue: '#58a6ff',
    magenta: '#bc8cff',
    cyan: '#39c5cf',
    white: '#b1bac4',
    brightBlack: '#6e7681',
    brightRed: '#ffa198',
    brightGreen: '#56d364',
    brightYellow: '#e3b341',
    brightBlue: '#79c0ff',
    brightMagenta: '#d2a8ff',
    brightCyan: '#56d4dd',
    brightWhite: '#f0f6fc'
  },
  light: {
    background: '#ffffff',
    foreground: '#24292f',
    cursor: '#0969da',
    cursorAccent: '#ffffff',
    selectionBackground: '#0969da40',
    black: '#24292f',
    red: '#cf222e',
    green: '#116329',
    yellow: '#4d2d00',
    blue: '#0969da',
    magenta: '#8250df',
    cyan: '#1b7c83',
    white: '#6e7781',
    brightBlack: '#57606a',
    brightRed: '#a40e26',
    brightGreen: '#1a7f37',
    brightYellow: '#633c01',
    brightBlue: '#218bff',
    brightMagenta: '#a475f9',
    brightCyan: '#3192aa',
    brightWhite: '#8c959f'
  }
};

// Initialize with dark theme
let currentTheme = 'dark';

// Initialize xterm.js terminal
const term = new Terminal({
  cursorBlink: true,
  fontSize: 14,
  fontFamily: '"Cascadia Code", "Fira Code", "Consolas", "Courier New", monospace',
  theme: themes.dark,
  scrollback: 1000,
  cursorStyle: 'block',
  bellStyle: 'none'
});

// Fit addon for responsive terminal
const fitAddon = new FitAddon.FitAddon();
term.loadAddon(fitAddon);

// Open terminal in the DOM
term.open(document.getElementById('terminal'));
fitAddon.fit();

// Status elements
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');

// WebSocket connection
const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const wsUrl = `${protocol}//${window.location.host}`;
const socket = new WebSocket(wsUrl);

// Command history tracking
let commandHistory = [];
let terminalOutput = '';
let currentCommand = '';

socket.onopen = () => {
  console.log('WebSocket connected');
  statusDot.classList.add('connected');
  statusText.textContent = 'Connected';
  term.focus();
  
  socket.send(JSON.stringify({
    type: 'resize',
    cols: term.cols,
    rows: term.rows
  }));
};

socket.onmessage = (event) => {
  term.write(event.data);
  terminalOutput += event.data;
};

socket.onerror = (error) => {
  console.error('WebSocket error:', error);
  statusText.textContent = 'Error';
  term.write('\r\n\x1b[1;31mConnection error!\x1b[0m\r\n');
};

socket.onclose = () => {
  console.log('WebSocket disconnected');
  statusDot.classList.remove('connected');
  statusText.textContent = 'Disconnected';
  term.write('\r\n\x1b[1;33mConnection closed.\x1b[0m\r\n');
};

// Send user input to server
term.onData((data) => {
  socket.send(data);
  
  // Track commands for history
  if (data === '\r') {
    if (currentCommand.trim().length > 0) {
      commandHistory.push({
        command: currentCommand.trim(),
        timestamp: new Date().toISOString()
      });
      currentCommand = '';
      updateCommandCount();
    }
  } else if (data === '\x7f' || data === '\b') {
    currentCommand = currentCommand.slice(0, -1);
  } else if (data === '\x03' || data === '\x04') {
    currentCommand = '';
  } else if (data.length === 1 && data.charCodeAt(0) >= 32) {
    currentCommand += data;
  }
});

// Handle terminal resize
let resizeTimeout;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    fitAddon.fit();
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: 'resize',
        cols: term.cols,
        rows: term.rows
      }));
    }
  }, 100);
});

// Fit terminal on load and focus
setTimeout(() => {
  fitAddon.fit();
  term.focus();
}, 100);

// Keep terminal focused
document.getElementById('terminal').addEventListener('click', () => {
  term.focus();
});

// Update command count display
function updateCommandCount() {
  document.getElementById('commandCount').textContent = `Commands: ${commandHistory.length}`;
}

// Export command history
document.getElementById('exportBtn').addEventListener('click', () => {
  const historyText = commandHistory.map((item, index) => 
    `${index + 1}. [${new Date(item.timestamp).toLocaleString()}] ${item.command}`
  ).join('\n');
  
  const blob = new Blob([historyText || 'No commands executed yet.'], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `terminal-history-${Date.now()}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  const btn = document.getElementById('exportBtn');
  const icon = btn.querySelector('i');
  icon.className = 'fa-solid fa-check';
  setTimeout(() => {
    icon.className = 'fa-solid fa-download';
  }, 1500);
});

// Clear terminal
document.getElementById('clearBtn').addEventListener('click', () => {
  term.clear();
  terminalOutput = '';
  currentCommand = '';
  term.focus();
  
  const btn = document.getElementById('clearBtn');
  const icon = btn.querySelector('i');
  icon.className = 'fa-solid fa-check';
  setTimeout(() => {
    icon.className = 'fa-solid fa-trash';
  }, 1000);
});

// Copy terminal output
document.getElementById('copyBtn').addEventListener('click', () => {
  const selection = term.getSelection();
  const textToCopy = selection || terminalOutput;
  
  navigator.clipboard.writeText(textToCopy).then(() => {
    const btn = document.getElementById('copyBtn');
    const icon = btn.querySelector('i');
    icon.className = 'fa-solid fa-check';
    setTimeout(() => {
      icon.className = 'fa-solid fa-copy';
    }, 1500);
  }).catch(err => {
    console.error('Failed to copy:', err);
  });
  
  term.focus();
});

// Theme toggle functionality
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
const body = document.body;

const savedTheme = localStorage.getItem('terminal-theme') || 'dark';
setTheme(savedTheme);

themeToggle.addEventListener('click', () => {
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  setTheme(newTheme);
  localStorage.setItem('terminal-theme', newTheme);
});

function setTheme(theme) {
  currentTheme = theme;
  body.className = theme === 'dark' ? 'dark-mode' : 'light-mode';
  term.options.theme = themes[theme];
  
  if (theme === 'dark') {
    themeIcon.className = 'fa-solid fa-moon';
  } else {
    themeIcon.className = 'fa-solid fa-sun';
  }
}
