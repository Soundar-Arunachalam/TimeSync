/**
 * contests.js — Contest list + create contest (with duration config)
 */
import { api, getUser } from '../api.js';
import { showToast } from '../toast.js';
import { formatDuration } from '../timerRenderer.js';

export function renderContests(appEl, router) {
  const user = getUser();

  async function render() {
    appEl.innerHTML = `
      ${renderNavbar(user, router)}
      <div class="page-container" style="animation: fadeSlideUp 0.4s ease;">
        <div class="dashboard-header">
          <div>
            <h1>Your Contests</h1>
            <p style="color: var(--text-muted); margin-top: 4px; font-size: 0.9rem;">Create and manage your team timer contests</p>
          </div>
          <button class="btn btn-primary" id="create-btn">+ New Contest</button>
        </div>

        <div id="create-form-area" style="display:none;">
          <div class="card card-sm" style="margin-bottom: 24px;">
            <h3 style="margin-bottom: 16px;">Create New Contest</h3>
            <form id="create-form">
              <div class="form-group" style="margin-bottom: 16px;">
                <label class="form-label">Contest Name</label>
                <input class="form-input" type="text" id="contest-name" placeholder="e.g. Hackathon 2026" required />
              </div>
              <div class="form-group" style="margin-bottom: 16px;">
                <label class="form-label">Timer Duration</label>
                <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
                  <div style="display:flex; align-items:center; gap:6px;">
                    <input class="form-input" type="number" id="contest-hours" min="0" max="99" value="1" style="width:70px; text-align:center;" />
                    <span style="color: var(--text-muted); font-size:0.85rem;">hours</span>
                  </div>
                  <div style="display:flex; align-items:center; gap:6px;">
                    <input class="form-input" type="number" id="contest-minutes" min="0" max="59" value="0" style="width:70px; text-align:center;" />
                    <span style="color: var(--text-muted); font-size:0.85rem;">min</span>
                  </div>
                  <div style="display:flex; align-items:center; gap:6px;">
                    <input class="form-input" type="number" id="contest-seconds" min="0" max="59" value="0" style="width:70px; text-align:center;" />
                    <span style="color: var(--text-muted); font-size:0.85rem;">sec</span>
                  </div>
                </div>
              </div>
              <div style="display:flex; gap:12px;">
                <button type="submit" class="btn btn-success">Create Contest</button>
                <button type="button" class="btn btn-ghost" id="cancel-create">Cancel</button>
              </div>
            </form>
          </div>
        </div>

        <div id="contest-list">
          <div style="text-align:center; padding:32px;"><div class="spinner" style="margin:0 auto;"></div></div>
        </div>
      </div>
    `;

    document.getElementById('create-btn').addEventListener('click', () => {
      const area = document.getElementById('create-form-area');
      area.style.display = area.style.display === 'none' ? 'block' : 'none';
      if (area.style.display === 'block') document.getElementById('contest-name').focus();
    });

    document.getElementById('cancel-create').addEventListener('click', () => {
      document.getElementById('create-form-area').style.display = 'none';
    });

    document.getElementById('create-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('contest-name').value.trim();
      const hours = document.getElementById('contest-hours').value;
      const minutes = document.getElementById('contest-minutes').value;
      const seconds = document.getElementById('contest-seconds').value;

      if (!name) return;

      try {
        await api('/contests', {
          method: 'POST',
          body: JSON.stringify({ name, hours, minutes, seconds })
        });
        showToast('Contest created!', 'success');
        document.getElementById('create-form-area').style.display = 'none';
        loadContests();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    loadContests();
  }

  async function loadContests() {
    const listEl = document.getElementById('contest-list');
    try {
      const contests = await api('/contests');

      if (contests.length === 0) {
        listEl.innerHTML = `
          <div class="empty-state">
            <div class="icon">🏆</div>
            <h3>No contests yet</h3>
            <p>Create your first contest to get started</p>
          </div>
        `;
        return;
      }

      listEl.innerHTML = `
        <div class="contest-list">
          ${contests.map(c => `
            <div class="card card-sm contest-item" data-id="${c.id}">
              <h3>${escapeHtml(c.name)}</h3>
              <div class="meta" style="margin-top: 8px;">
                <span>⏱ ${formatDuration(c.durationMs)}</span>
                <span style="margin: 0 8px;">·</span>
                <span>${c.teams?.length || 0} team${(c.teams?.length || 0) !== 1 ? 's' : ''}</span>
                <span style="margin: 0 8px;">·</span>
                <span>${new Date(c.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      listEl.querySelectorAll('.contest-item').forEach(el => {
        el.addEventListener('click', () => router.navigate(`/dashboard/${el.dataset.id}`));
      });
    } catch (err) {
      listEl.innerHTML = `<div class="form-error">${err.message}</div>`;
    }
  }

  render();
}

function renderNavbar(user, router) {
  setTimeout(() => {
    document.getElementById('logout-btn')?.addEventListener('click', () => {
      localStorage.clear();
      router.navigate('/login');
    });
    document.getElementById('nav-brand')?.addEventListener('click', () => router.navigate('/contests'));
  }, 0);

  return `
    <nav class="navbar">
      <div class="navbar-brand" id="nav-brand">
        <span class="icon">⏱️</span>TimeSync
      </div>
      <div class="navbar-actions">
        <span class="navbar-user">${escapeHtml(user?.name || user?.email || '')}</span>
        <button class="btn btn-ghost btn-sm" id="logout-btn">Sign Out</button>
      </div>
    </nav>
  `;
}

export { renderNavbar };

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

export { escapeHtml };
