/**
 * confirmModal.js — Reusable confirmation modal
 *
 * Two modes:
 * 1. Simple confirm: "Are you sure?" → OK / Cancel
 * 2. Type-to-confirm: Must type a word (e.g. "STOP") to enable the confirm button
 */

let modalOverlay = null;

function ensureOverlay() {
    if (modalOverlay) return modalOverlay;
    modalOverlay = document.createElement('div');
    modalOverlay.className = 'modal-overlay';
    modalOverlay.id = 'confirm-modal-overlay';
    document.body.appendChild(modalOverlay);
    return modalOverlay;
}

/**
 * Show a simple confirmation dialog
 * @returns {Promise<boolean>}
 */
export function confirmAction(message, title = 'Confirm Action') {
    return new Promise((resolve) => {
        const overlay = ensureOverlay();
        overlay.innerHTML = `
      <div class="modal-card" style="animation: fadeSlideUp 0.2s ease;">
        <h3 style="margin-bottom: 12px;">${title}</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 24px;">${message}</p>
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
          <button class="btn btn-secondary" id="modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="modal-confirm">Confirm</button>
        </div>
      </div>
    `;
        overlay.style.display = 'flex';

        document.getElementById('modal-cancel').onclick = () => { overlay.style.display = 'none'; resolve(false); };
        document.getElementById('modal-confirm').onclick = () => { overlay.style.display = 'none'; resolve(true); };
        overlay.onclick = (e) => { if (e.target === overlay) { overlay.style.display = 'none'; resolve(false); } };
    });
}

/**
 * Show a type-to-confirm dialog for destructive actions
 * @param {string} confirmWord - The word the user must type (e.g. "STOP", "RESET", "DELETE")
 * @returns {Promise<boolean>}
 */
export function typeToConfirm(confirmWord, message, title = 'Dangerous Action') {
    return new Promise((resolve) => {
        const overlay = ensureOverlay();
        const upperWord = confirmWord.toUpperCase();
        overlay.innerHTML = `
      <div class="modal-card" style="animation: fadeSlideUp 0.2s ease;">
        <h3 style="margin-bottom: 8px; color: var(--accent-red);">⚠️ ${title}</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 16px;">${message}</p>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 12px;">
          Type <strong style="color: var(--accent-red); font-family: var(--font-mono);">${upperWord}</strong> to confirm:
        </p>
        <input class="form-input" type="text" id="modal-type-input" placeholder="Type ${upperWord} here"
               autocomplete="off" spellcheck="false"
               style="margin-bottom: 20px; text-transform: uppercase; font-family: var(--font-mono); letter-spacing: 0.1em;" />
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
          <button class="btn btn-secondary" id="modal-cancel">Cancel</button>
          <button class="btn btn-danger" id="modal-confirm" disabled>Confirm ${upperWord}</button>
        </div>
      </div>
    `;
        overlay.style.display = 'flex';

        const input = document.getElementById('modal-type-input');
        const confirmBtn = document.getElementById('modal-confirm');

        input.focus();
        input.addEventListener('input', () => {
            confirmBtn.disabled = input.value.trim().toUpperCase() !== upperWord;
        });

        document.getElementById('modal-cancel').onclick = () => { overlay.style.display = 'none'; resolve(false); };
        confirmBtn.onclick = () => {
            if (input.value.trim().toUpperCase() === upperWord) {
                overlay.style.display = 'none';
                resolve(true);
            }
        };
        overlay.onclick = (e) => { if (e.target === overlay) { overlay.style.display = 'none'; resolve(false); } };
    });
}

/**
 * Show an input prompt modal
 * @returns {Promise<string|null>}
 */
export function promptInput(title, message, placeholder = '', inputType = 'text') {
    return new Promise((resolve) => {
        const overlay = ensureOverlay();
        overlay.innerHTML = `
      <div class="modal-card" style="animation: fadeSlideUp 0.2s ease;">
        <h3 style="margin-bottom: 8px;">${title}</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 16px;">${message}</p>
        <input class="form-input" type="${inputType}" id="modal-prompt-input" placeholder="${placeholder}"
               style="margin-bottom: 20px;" />
        <div style="display: flex; gap: 12px; justify-content: flex-end;">
          <button class="btn btn-secondary" id="modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="modal-confirm">Submit</button>
        </div>
      </div>
    `;
        overlay.style.display = 'flex';

        const input = document.getElementById('modal-prompt-input');
        input.focus();

        document.getElementById('modal-cancel').onclick = () => { overlay.style.display = 'none'; resolve(null); };
        document.getElementById('modal-confirm').onclick = () => { overlay.style.display = 'none'; resolve(input.value.trim()); };
        input.addEventListener('keyup', (e) => { if (e.key === 'Enter') { overlay.style.display = 'none'; resolve(input.value.trim()); } });
        overlay.onclick = (e) => { if (e.target === overlay) { overlay.style.display = 'none'; resolve(null); } };
    });
}

/**
 * Show an edit form modal with two fields
 */
export function editFormModal(title, fields) {
    return new Promise((resolve) => {
        const overlay = ensureOverlay();
        const fieldHtml = fields.map(f => `
      <div class="form-group">
        <label class="form-label">${f.label}</label>
        <input class="form-input" type="${f.type || 'text'}" id="modal-field-${f.key}" value="${f.value || ''}" placeholder="${f.placeholder || ''}" />
      </div>
    `).join('');

        overlay.innerHTML = `
      <div class="modal-card" style="animation: fadeSlideUp 0.2s ease;">
        <h3 style="margin-bottom: 16px;">${title}</h3>
        ${fieldHtml}
        <div style="display: flex; gap: 12px; justify-content: flex-end; margin-top: 8px;">
          <button class="btn btn-secondary" id="modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="modal-confirm">Save</button>
        </div>
      </div>
    `;
        overlay.style.display = 'flex';

        document.getElementById('modal-cancel').onclick = () => { overlay.style.display = 'none'; resolve(null); };
        document.getElementById('modal-confirm').onclick = () => {
            const result = {};
            fields.forEach(f => { result[f.key] = document.getElementById(`modal-field-${f.key}`).value.trim(); });
            overlay.style.display = 'none';
            resolve(result);
        };
        overlay.onclick = (e) => { if (e.target === overlay) { overlay.style.display = 'none'; resolve(null); } };
    });
}
