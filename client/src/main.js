/**
 * main.js — Client-side hash router and app entry point
 */
import { getUser } from './api.js';
import { renderLogin } from './pages/login.js';
import { renderContests } from './pages/contests.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderContestantJoin, renderContestantTimer } from './pages/contestantTimer.js';

const appEl = document.getElementById('app');

const router = {
    navigate(path) {
        window.location.hash = path;
    }
};

function cleanupPrevious() {
    if (window.__dashboardCleanup) {
        window.__dashboardCleanup();
        window.__dashboardCleanup = null;
    }
    if (window.__timerCleanup) {
        window.__timerCleanup();
        window.__timerCleanup = null;
    }
}

function route() {
    cleanupPrevious();

    const hash = window.location.hash.slice(1) || '/';
    const user = getUser();

    // Route: /join/:token — Contestant joins via invite link
    const joinMatch = hash.match(/^\/join\/(.+)$/);
    if (joinMatch) {
        renderContestantJoin(appEl, router, joinMatch[1]);
        return;
    }

    // Route: /timer — Contestant timer view
    if (hash === '/timer') {
        if (user?.role === 'team') {
            renderContestantTimer(appEl, router);
        } else {
            router.navigate('/login');
        }
        return;
    }

    // Route: /dashboard/:id — Creator dashboard
    const dashMatch = hash.match(/^\/dashboard\/(.+)$/);
    if (dashMatch) {
        if (user?.role === 'creator') {
            renderDashboard(appEl, router, dashMatch[1]);
        } else {
            router.navigate('/login');
        }
        return;
    }

    // Route: /contests — Creator contest list
    if (hash === '/contests') {
        if (user?.role === 'creator') {
            renderContests(appEl, router);
        } else {
            router.navigate('/login');
        }
        return;
    }

    // Route: /login
    if (hash === '/login' || hash === '/') {
        // Auto-redirect if already logged in
        if (user?.role === 'creator') {
            router.navigate('/contests');
            return;
        }
        if (user?.role === 'team') {
            router.navigate('/timer');
            return;
        }
        renderLogin(appEl, router);
        return;
    }

    // Fallback
    router.navigate('/login');
}

window.addEventListener('hashchange', route);
route();
