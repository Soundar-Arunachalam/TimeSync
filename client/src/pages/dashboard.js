/**
 * dashboard.js — Creator's real-time dashboard
 *
 * Features:
 * - Countdown timer display (remaining time)
 * - Team CRUD: delete, edit, resend email
 * - Type-to-confirm for destructive actions (stop, reset, delete)
 * - Individual + group bonus time
 * - Edit contest duration
 * - Search/filter teams
 */
import { api, getUser } from '../api.js';
import { connectSocket, getSocket, disconnectSocket } from '../socket.js';
import { createTimerRenderer, formatTime, formatDuration } from '../timerRenderer.js';
import { showToast } from '../toast.js';
import { renderNavbar, escapeHtml } from './contests.js';
import { confirmAction, typeToConfirm, promptInput, editFormModal } from '../confirmModal.js';

export function renderDashboard(appEl, router, contestId) {
  const user = getUser();
  if (!user || user.role !== 'creator') { router.navigate('/login'); return; }

  let contest = null;
  let teams = [];
  let timerRenderers = {};
  let searchTerm = '';
  let socket = null;

  async function init() {
    appEl.innerHTML = `
      ${renderNavbar(user, router)}
      <div class="page-container" style="animation: fadeSlideUp 0.4s ease;">
        <div id="dashboard-content">
          <div style="text-align:center; padding:64px;"><div class="spinner" style="margin:0 auto;"></div></div>
        </div>
      </div>
    `;

    try {
      contest = await api(`/contests/${contestId}`);
      teams = contest.teams || [];
    } catch (err) {
      document.getElementById('dashboard-content').innerHTML =
        `<div class="form-error">Failed to load contest: ${err.message}</div>`;
      return;
    }

    const token = localStorage.getItem('timesync_token');
    socket = connectSocket(token);

    socket.on('connect', () => socket.emit('contest:join', contestId));
    if (socket.connected) socket.emit('contest:join', contestId);

    socket.on('timer:fullSync', (data) => {
      if (data.contest) {
        contest.durationMs = data.contest.durationMs;
        contest.groupBonusMs = data.contest.groupBonusMs;
      }
      for (const p of (data.teams || data)) { updateTeamState(p); }
      renderDashboardContent();
    });

    socket.on('timer:sync', (payload) => {
      updateTeamState(payload);
      updateTimerCell(payload.teamId);
    });

    socket.on('team:added', (team) => {
      if (!teams.find(t => t.id === team.id)) { teams.push(team); renderDashboardContent(); }
    });

    socket.on('team:removed', ({ teamId }) => {
      teams = teams.filter(t => t.id !== teamId);
      if (timerRenderers[teamId]) { timerRenderers[teamId].destroy(); delete timerRenderers[teamId]; }
      renderDashboardContent();
    });

    socket.on('team:updated', ({ teamId, name, email }) => {
      const t = teams.find(t => t.id === teamId);
      if (t) { if (name) t.name = name; if (email) t.email = email; }
      renderDashboardContent();
    });

    socket.on('contest:durationUpdated', (data) => {
      contest.durationMs = data.durationMs;
      contest.groupBonusMs = data.groupBonusMs;
      renderDashboardContent();
    });

    socket.on('contest:notification', ({ message }) => showToast(message, 'info'));
    socket.on('timer:error', ({ error }) => showToast(`Error: ${error}`, 'error'));

    renderDashboardContent();
  }

  function updateTeamState(payload) {
    const idx = teams.findIndex(t => t.id === payload.teamId);
    if (idx !== -1) {
      teams[idx].timerState = payload.state;
      teams[idx].elapsedMs = payload.elapsedMs;
      teams[idx].remainingMs = payload.remainingMs;
      teams[idx].totalMs = payload.totalMs;
      teams[idx].bonusMs = payload.bonusMs;
      teams[idx].serverTime = payload.serverTime;
    }
  }

  function updateTimerCell(teamId) {
    const team = teams.find(t => t.id === teamId);
    if (!team) return;

    const timerEl = document.getElementById(`timer-${teamId}`);
    if (timerEl && timerRenderers[teamId]) {
      timerRenderers[teamId].sync({
        state: team.timerState,
        remainingMs: team.remainingMs,
        serverTime: team.serverTime
      });
      timerEl.className = `timer-cell timer-${team.timerState.toLowerCase()}`;
    }

    const badgeEl = document.getElementById(`badge-${teamId}`);
    if (badgeEl) {
      badgeEl.className = `badge badge-${team.timerState.toLowerCase()}`;
      badgeEl.innerHTML = `<span class="badge-dot"></span>${team.timerState}`;
    }

    const actionsEl = document.getElementById(`actions-${teamId}`);
    if (actionsEl) {
      actionsEl.innerHTML = renderActionButtons(team);
      attachActionListeners(team);
    }
  }

  function renderDashboardContent() {
    const contentEl = document.getElementById('dashboard-content');

    contentEl.innerHTML = `
      <div class="dashboard-header">
        <div>
          <h1>${escapeHtml(contest.name)}</h1>
          <p style="color: var(--text-muted); margin-top: 4px; font-size: 0.9rem;">
            ⏱ Duration: <strong>${formatDuration(contest.durationMs)}</strong>
            ${contest.groupBonusMs > 0 ? ` · <span style="color:var(--accent-green);">+${formatDuration(contest.groupBonusMs)} group bonus</span>` : ''}
            · ${teams.length} team${teams.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <div class="search-box">
            <input type="text" id="search-input" placeholder="Search teams..." value="${escapeHtml(searchTerm)}" />
          </div>
          <button class="btn btn-sm btn-secondary" id="edit-duration-btn">✏️ Edit Duration</button>
          <button class="btn btn-sm btn-success" id="group-bonus-btn">+ Group Time</button>
        </div>
      </div>

      <!-- Invite Section -->
      <div class="card card-sm invite-section" style="margin-bottom: 24px; margin-top: 0; border-top: none; padding-top: 20px;">
        <h3 style="margin-bottom: 16px;">Invite Team</h3>
        <form id="invite-form">
          <div class="invite-row">
            <input class="form-input" type="text" id="invite-team-name" placeholder="Team name" required />
            <input class="form-input" type="email" id="invite-email" placeholder="team@example.com" required />
            <button type="submit" class="btn btn-primary">Send Invite</button>
          </div>
          <div style="margin-top: 16px;">
            <button type="button" class="btn btn-ghost btn-sm" id="toggle-smtp" style="font-size: 0.8rem; color: var(--text-muted);">
              📧 Email Settings ▾
            </button>
            <div id="smtp-section" style="display:none; margin-top: 12px; padding: 16px; background: rgba(255,255,255,0.03); border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);">
              <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 12px;">
                Enter your Gmail address and <a href="https://myaccount.google.com/apppasswords" target="_blank" style="color: var(--accent-purple);">App Password</a> to send invite emails from your account.
              </p>
              <div class="invite-row">
                <input class="form-input" type="email" id="smtp-email" placeholder="your-email@gmail.com" />
                <input class="form-input" type="password" id="smtp-pass" placeholder="App Password" />
              </div>
            </div>
          </div>
        </form>
        <div id="invite-result"></div>
      </div>

      <!-- Teams Table -->
      <div class="card" style="padding: 0; overflow-x: auto;">
        <table class="teams-table" id="teams-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Team Name</th>
              <th>Email</th>
              <th>Remaining Time</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="teams-tbody"></tbody>
        </table>
        ${teams.length === 0 ? `<div class="empty-state"><div class="icon">👥</div><h3>No teams yet</h3><p>Invite teams using the form above</p></div>` : ''}
      </div>
    `;

    renderTeamRows();

    // Search
    document.getElementById('search-input').addEventListener('input', (e) => {
      searchTerm = e.target.value.trim().toLowerCase();
      renderTeamRows();
    });

    // Toggle SMTP
    document.getElementById('toggle-smtp').addEventListener('click', () => {
      const section = document.getElementById('smtp-section');
      const btn = document.getElementById('toggle-smtp');
      if (section.style.display === 'none') { section.style.display = 'block'; btn.innerHTML = '📧 Email Settings ▴'; }
      else { section.style.display = 'none'; btn.innerHTML = '📧 Email Settings ▾'; }
    });

    // Invite form
    document.getElementById('invite-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const teamName = document.getElementById('invite-team-name').value.trim();
      const email = document.getElementById('invite-email').value.trim();
      const smtpEmail = document.getElementById('smtp-email')?.value.trim() || '';
      const smtpPass = document.getElementById('smtp-pass')?.value.trim() || '';
      const resultEl = document.getElementById('invite-result');

      try {
        const body = { teamName, email };
        if (smtpEmail && smtpPass) { body.smtpEmail = smtpEmail; body.smtpPass = smtpPass; }

        const data = await api(`/contests/${contestId}/invite`, {
          method: 'POST', body: JSON.stringify(body)
        });

        resultEl.innerHTML = `
          <div class="form-success">
            ✅ Team "${escapeHtml(teamName)}" invited${data.emailSent ? ' — email sent!' : ' (share the link manually)'}
            <div class="invite-link">
              <code>${data.joinUrl}</code>
              <button class="btn btn-ghost btn-sm" onclick="navigator.clipboard.writeText('${data.joinUrl}').then(()=>this.textContent='Copied!')">Copy</button>
            </div>
          </div>
        `;
        document.getElementById('invite-team-name').value = '';
        document.getElementById('invite-email').value = '';
        showToast('Team invited!', 'success');
      } catch (err) {
        resultEl.innerHTML = `<div class="form-error">${err.message}</div>`;
      }
    });

    // Edit Duration
    document.getElementById('edit-duration-btn').addEventListener('click', async () => {
      const currentH = Math.floor(contest.durationMs / 3600000);
      const currentM = Math.floor((contest.durationMs % 3600000) / 60000);
      const currentS = Math.floor((contest.durationMs % 60000) / 1000);

      const result = await editFormModal('Edit Contest Duration', [
        { key: 'hours', label: 'Hours', type: 'number', value: currentH, placeholder: '0' },
        { key: 'minutes', label: 'Minutes', type: 'number', value: currentM, placeholder: '0' },
        { key: 'seconds', label: 'Seconds', type: 'number', value: currentS, placeholder: '0' }
      ]);
      if (!result) return;

      const newMs = ((parseInt(result.hours) || 0) * 3600 + (parseInt(result.minutes) || 0) * 60 + (parseInt(result.seconds) || 0)) * 1000;
      if (newMs <= 0) { showToast('Duration must be > 0', 'error'); return; }

      const confirmed = await confirmAction(
        `Update duration to ${formatDuration(newMs)}? All contestants will be notified.`,
        'Edit Duration'
      );
      if (!confirmed) return;

      const s = getSocket();
      if (s) s.emit('contest:editDuration', { contestId, durationMs: newMs });
      showToast('Duration updated!', 'success');
    });

    // Group bonus
    document.getElementById('group-bonus-btn').addEventListener('click', async () => {
      const val = await promptInput('Add Time to All Teams', 'Enter minutes to add for every team:', '10', 'number');
      if (!val || parseFloat(val) <= 0) return;

      const confirmed = await confirmAction(`Add +${val} minute(s) to ALL teams?`, 'Group Bonus Time');
      if (!confirmed) return;

      const s = getSocket();
      if (s) s.emit('contest:addGroupBonus', { contestId, minutes: parseFloat(val) });
      showToast(`+${val} min added to all teams!`, 'success');
    });
  }

  function renderTeamRows() {
    const tbody = document.getElementById('teams-tbody');
    if (!tbody) return;

    Object.values(timerRenderers).forEach(r => r.destroy());
    timerRenderers = {};

    const filtered = teams.filter(t =>
      t.name.toLowerCase().includes(searchTerm) || t.email?.toLowerCase().includes(searchTerm)
    );

    if (filtered.length === 0 && teams.length > 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:32px; color:var(--text-muted);">No teams match "${escapeHtml(searchTerm)}"</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map((team, i) => `
      <tr style="animation: rowFadeIn 0.3s ease ${i * 0.05}s both;">
        <td style="color: var(--text-muted);">${i + 1}</td>
        <td>
          <div style="font-weight: 600;">${escapeHtml(team.name)}</div>
          ${team.bonusMs > 0 ? `<div style="font-size:0.7rem; color:var(--accent-green);">+${formatDuration(team.bonusMs)} bonus</div>` : ''}
        </td>
        <td style="color: var(--text-secondary); font-size: 0.85rem;">${escapeHtml(team.email || '')}</td>
        <td>
          <span class="timer-cell timer-${team.timerState?.toLowerCase() || 'idle'}" id="timer-${team.id}">
            ${formatTime(team.remainingMs ?? team.totalMs ?? 0)}
          </span>
        </td>
        <td>
          <span class="badge badge-${team.timerState?.toLowerCase() || 'idle'}" id="badge-${team.id}">
            <span class="badge-dot"></span>${team.timerState || 'IDLE'}
          </span>
        </td>
        <td id="actions-${team.id}">
          <div class="action-buttons">${renderActionButtons(team)}</div>
        </td>
      </tr>
    `).join('');

    for (const team of filtered) {
      const timerEl = document.getElementById(`timer-${team.id}`);
      if (timerEl) {
        const renderer = createTimerRenderer(timerEl);
        timerRenderers[team.id] = renderer;
        renderer.sync({
          state: team.timerState || 'IDLE',
          remainingMs: team.remainingMs ?? team.totalMs ?? 0,
          serverTime: team.serverTime || Date.now()
        });
      }
      attachActionListeners(team);
    }
  }

  function renderActionButtons(team) {
    const state = team.timerState || 'IDLE';
    const btns = [];

    // Timer controls
    if (state === 'IDLE') btns.push(btn('enable', 'Enable Start', 'btn-success'));
    if (state === 'RUNNING') {
      btns.push(btn('pause', 'Pause', 'btn-warning'));
      btns.push(btn('stop', 'Stop', 'btn-danger'));
    }
    if (state === 'PAUSED') {
      btns.push(btn('resume', 'Resume', 'btn-success'));
      btns.push(btn('stop', 'Stop', 'btn-danger'));
    }
    if (state === 'ENABLED') btns.push(`<span style="color:var(--accent-cyan);font-size:0.75rem;">Waiting...</span>`);
    if (state !== 'IDLE') btns.push(btn('reset', 'Reset', 'btn-secondary'));

    // Management controls
    btns.push(btn('bonus', '+Time', 'btn-secondary'));
    btns.push(btn('edit', '✏️', 'btn-ghost'));
    btns.push(btn('resend', '📧', 'btn-ghost'));
    btns.push(btn('delete', '🗑️', 'btn-ghost'));

    return btns.join('');

    function btn(action, label, cls) {
      return `<button class="btn btn-sm ${cls} action-btn" data-action="${action}" data-team="${team.id}">${label}</button>`;
    }
  }

  function attachActionListeners(team) {
    document.querySelectorAll(`[data-team="${team.id}"].action-btn`).forEach(btnEl => {
      btnEl.addEventListener('click', async () => {
        const action = btnEl.dataset.action;
        const s = getSocket();
        if (!s) return;

        switch (action) {
          case 'enable': {
            const ok = await confirmAction(`Enable start button for "${team.name}"?`);
            if (ok) s.emit('timer:enable', { teamId: team.id });
            break;
          }
          case 'pause': {
            const ok = await confirmAction(`Pause timer for "${team.name}"?`);
            if (ok) s.emit('timer:pause', { teamId: team.id });
            break;
          }
          case 'resume': {
            s.emit('timer:resume', { teamId: team.id });
            break;
          }
          case 'stop': {
            const ok = await typeToConfirm('STOP', `This will permanently stop the timer for "${team.name}". This action cannot be easily undone.`, 'Stop Timer');
            if (ok) s.emit('timer:stop', { teamId: team.id });
            break;
          }
          case 'reset': {
            const ok = await typeToConfirm('RESET', `This will reset the timer for "${team.name}" back to the full duration. All elapsed time will be lost.`, 'Reset Timer');
            if (ok) s.emit('timer:reset', { teamId: team.id });
            break;
          }
          case 'bonus': {
            const val = await promptInput(`Add Time for "${team.name}"`, 'Enter minutes to add:', '5', 'number');
            if (val && parseFloat(val) > 0) {
              s.emit('timer:addBonus', { teamId: team.id, minutes: parseFloat(val) });
              showToast(`+${val} min added to ${team.name}`, 'success');
            }
            break;
          }
          case 'edit': {
            const result = await editFormModal(`Edit "${team.name}"`, [
              { key: 'name', label: 'Team Name', value: team.name, placeholder: 'Team name' },
              { key: 'email', label: 'Email', type: 'email', value: team.email, placeholder: 'email@example.com' }
            ]);
            if (result) {
              s.emit('team:edit', { teamId: team.id, ...result });
              showToast('Team updated', 'success');
            }
            break;
          }
          case 'resend': {
            const ok = await confirmAction(`Re-send invite email to "${team.email}"?`, 'Resend Email');
            if (ok) {
              try {
                await api(`/contests/${contestId}/teams/${team.id}/resend-email`, { method: 'POST' });
                showToast('Email re-sent!', 'success');
              } catch (err) { showToast(err.message, 'error'); }
            }
            break;
          }
          case 'delete': {
            const ok = await typeToConfirm('DELETE', `This will permanently remove "${team.name}" from the contest. Their timer data will be lost.`, 'Delete Team');
            if (ok) {
              try {
                await api(`/contests/${contestId}/teams/${team.id}`, { method: 'DELETE' });
                showToast(`${team.name} removed`, 'success');
              } catch (err) { showToast(err.message, 'error'); }
            }
            break;
          }
        }
      });
    });
  }

  const cleanup = () => {
    Object.values(timerRenderers).forEach(r => r.destroy());
    timerRenderers = {};
    disconnectSocket();
  };
  window.__dashboardCleanup = cleanup;

  init();
}
