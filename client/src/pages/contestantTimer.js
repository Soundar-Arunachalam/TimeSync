/**
 * contestantTimer.js — Contestant's countdown timer view
 *
 * Displays remaining time counting DOWN. Start button only when ENABLED.
 * Shows notification banner for time extensions and duration changes.
 */
import { api, getUser, setToken, setUser } from '../api.js';
import { connectSocket, getSocket, disconnectSocket } from '../socket.js';
import { createTimerRenderer, formatTime, formatDuration } from '../timerRenderer.js';
import { showToast } from '../toast.js';

export async function renderContestantJoin(appEl, router, joinToken) {
  appEl.innerHTML = `
    <div class="page-center">
      <div class="card auth-card" style="text-align:center;">
        <div class="brand">⏱️</div>
        <h1>Joining Contest...</h1>
        <p class="subtitle">Verifying your invite link</p>
        <div style="margin-top:24px;"><div class="spinner" style="margin:0 auto;"></div></div>
        <div id="join-error"></div>
      </div>
    </div>
  `;

  try {
    const data = await api(`/auth/join/${joinToken}`, { method: 'POST' });
    setToken(data.token);
    setUser(data.team);
    router.navigate('/timer');
  } catch (err) {
    document.getElementById('join-error').innerHTML = `
      <div class="form-error" style="margin-top:24px;">${err.message}</div>
      <p style="color:var(--text-muted); margin-top:16px; font-size:0.85rem;">
        This invite link may be invalid or expired. Contact your contest creator for a new one.
      </p>
    `;
  }
}

export function renderContestantTimer(appEl, router) {
  const user = getUser();
  if (!user || user.role !== 'team') { router.navigate('/login'); return; }

  let timerRenderer = null;
  let currentState = 'IDLE';
  let notifications = [];

  function render() {
    appEl.innerHTML = `
      <div class="timer-view">
        <!-- Notification Banner -->
        <div id="notification-banner" class="notification-banner" style="display:none;"></div>

        <div class="timer-contest-name">${escapeHtml(user.contestName || 'Contest')}</div>
        <div class="timer-team-name">${escapeHtml(user.teamName || user.name || 'Your Team')}</div>

        <div id="status-badge">
          <span class="badge badge-idle"><span class="badge-dot"></span>WAITING</span>
        </div>

        <div class="timer-display" id="timer-display">00:00:00</div>

        <div id="timer-actions">
          <p style="color: var(--text-muted); font-size: 0.95rem;">
            Waiting for the contest creator to enable your timer...
          </p>
        </div>

        <div style="margin-top: 48px; color: var(--text-muted); font-size: 0.8rem;">
          <p>🔒 Timer is managed by the contest creator</p>
          <p style="margin-top: 4px;">Connection: <span id="connection-status" style="color: var(--accent-green);">●</span> <span id="connection-text">Connected</span></p>
        </div>
      </div>
    `;

    const timerEl = document.getElementById('timer-display');
    timerRenderer = createTimerRenderer(timerEl, { precise: true });
  }

  function showNotification(message) {
    notifications.push({ message, time: Date.now() });
    const banner = document.getElementById('notification-banner');
    if (!banner) return;
    banner.style.display = 'block';
    banner.innerHTML = `
      <div class="notification-content">
        <span class="notification-icon">🔔</span>
        <span>${message}</span>
      </div>
    `;
    banner.style.animation = 'none';
    banner.offsetHeight; // trigger reflow
    banner.style.animation = 'slideInRight 0.4s ease';

    setTimeout(() => {
      if (banner) banner.style.display = 'none';
    }, 8000);
  }

  function updateUI(state, remainingMs) {
    currentState = state;
    const badgeEl = document.getElementById('status-badge');
    const actionsEl = document.getElementById('timer-actions');
    const timerEl = document.getElementById('timer-display');
    if (!badgeEl || !actionsEl || !timerEl) return;

    const labelMap = { IDLE: 'WAITING', ENABLED: 'READY', RUNNING: 'RUNNING', PAUSED: 'PAUSED', STOPPED: 'STOPPED' };
    badgeEl.innerHTML = `<span class="badge badge-${state.toLowerCase()}"><span class="badge-dot"></span>${labelMap[state] || state}</span>`;
    timerEl.className = `timer-display ${state.toLowerCase()}`;

    switch (state) {
      case 'IDLE':
        actionsEl.innerHTML = `<p style="color: var(--text-muted); font-size: 0.95rem;">Waiting for the contest creator to enable your timer...</p>`;
        break;
      case 'ENABLED':
        actionsEl.innerHTML = `
          <button class="btn btn-success start-btn" id="start-btn">▶ START TIMER</button>
          <p style="color: var(--accent-cyan); margin-top: 16px; font-size: 0.9rem;">Your timer has been enabled! Click Start when you're ready.</p>
        `;
        document.getElementById('start-btn').addEventListener('click', () => {
          const s = getSocket();
          if (s) { s.emit('timer:start'); showToast('Timer started!', 'success'); }
        });
        break;
      case 'RUNNING':
        actionsEl.innerHTML = `<p style="color: var(--accent-green); font-size: 0.95rem;">⏱️ Timer is counting down...</p>`;
        break;
      case 'PAUSED':
        actionsEl.innerHTML = `<p style="color: var(--accent-amber); font-size: 0.95rem;">⏸️ Timer paused by the contest creator</p>`;
        break;
      case 'STOPPED':
        actionsEl.innerHTML = `<p style="color: var(--accent-red); font-size: 0.95rem;">🛑 Timer stopped — Remaining: <strong style="font-family: var(--font-mono);">${formatTime(remainingMs)}</strong></p>`;
        break;
    }
  }

  render();

  const token = localStorage.getItem('timesync_token');
  const socket = connectSocket(token);

  socket.on('timer:sync', (payload) => {
    if (payload.teamId !== user.id) return;
    if (timerRenderer) timerRenderer.sync(payload);
    updateUI(payload.state, payload.remainingMs);
  });

  socket.on('contest:notification', ({ type, message }) => {
    showNotification(message);
    showToast(message, 'info');
  });

  socket.on('team:kicked', ({ message }) => {
    showToast(message, 'error');
    localStorage.clear();
    setTimeout(() => router.navigate('/login'), 2000);
  });

  socket.on('timer:error', ({ error }) => showToast(`Error: ${error}`, 'error'));

  socket.on('connect', () => {
    const s = document.getElementById('connection-status');
    const t = document.getElementById('connection-text');
    if (s) { s.style.color = 'var(--accent-green)'; }
    if (t) t.textContent = 'Connected';
  });

  socket.on('disconnect', () => {
    const s = document.getElementById('connection-status');
    const t = document.getElementById('connection-text');
    if (s) { s.style.color = 'var(--accent-red)'; }
    if (t) t.textContent = 'Reconnecting...';
  });

  window.__timerCleanup = () => {
    if (timerRenderer) timerRenderer.destroy();
    disconnectSocket();
  };
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}
