/**
 * timerRenderer.js — Client-side timer display with server sync
 *
 * COUNTDOWN MODE: Displays remaining time, ticking DOWN.
 * Interpolates locally for smooth 60fps, snaps to server on every sync.
 */

/**
 * Format milliseconds into HH:MM:SS
 */
export function formatTime(ms) {
    if (ms < 0) ms = 0;
    const totalSec = Math.floor(ms / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Format milliseconds into HH:MM:SS.cc (with centiseconds)
 */
export function formatTimePrecise(ms) {
    if (ms < 0) ms = 0;
    const totalSec = Math.floor(ms / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    const centis = Math.floor((ms % 1000) / 10);

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

/**
 * Format ms to human-readable duration string (e.g. "1h 30m")
 */
export function formatDuration(ms) {
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const parts = [];
    if (h) parts.push(`${h}h`);
    if (m) parts.push(`${m}m`);
    if (s || parts.length === 0) parts.push(`${s}s`);
    return parts.join(' ');
}

/**
 * Create a COUNTDOWN timer renderer
 * Displays remainingMs, ticking downward when RUNNING.
 */
export function createTimerRenderer(element, { precise = false } = {}) {
    let animFrameId = null;
    let serverRemainingMs = 0;
    let receiveTime = 0;
    let state = 'IDLE';
    const fmt = precise ? formatTimePrecise : formatTime;

    function render() {
        let displayMs;
        if (state === 'RUNNING') {
            // Countdown: remaining decreases over time
            const localDelta = Date.now() - receiveTime;
            displayMs = Math.max(0, serverRemainingMs - localDelta);
        } else {
            displayMs = serverRemainingMs;
        }
        element.textContent = fmt(displayMs);
    }

    function tick() {
        render();
        if (state === 'RUNNING') {
            animFrameId = requestAnimationFrame(tick);
        }
    }

    function startTicking() {
        if (animFrameId) cancelAnimationFrame(animFrameId);
        animFrameId = requestAnimationFrame(tick);
    }

    function stopTicking() {
        if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; }
    }

    return {
        sync(payload) {
            serverRemainingMs = payload.remainingMs ?? 0;
            receiveTime = Date.now();
            state = payload.state;
            if (state === 'RUNNING') { startTicking(); }
            else { stopTicking(); render(); }
        },
        getState() { return state; },
        getRemainingMs() {
            if (state === 'RUNNING') return Math.max(0, serverRemainingMs - (Date.now() - receiveTime));
            return serverRemainingMs;
        },
        destroy() { stopTicking(); }
    };
}
