/**
 * api.js — REST API helper with JWT auth
 */

const API_BASE = '/api';

function getToken() {
    return localStorage.getItem('timesync_token');
}

export function setToken(token) {
    localStorage.setItem('timesync_token', token);
}

export function clearToken() {
    localStorage.removeItem('timesync_token');
    localStorage.removeItem('timesync_user');
}

export function getUser() {
    try {
        return JSON.parse(localStorage.getItem('timesync_user'));
    } catch {
        return null;
    }
}

export function setUser(user) {
    localStorage.setItem('timesync_user', JSON.stringify(user));
}

export async function api(path, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
    };

    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers
    });

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
    }

    return data;
}
