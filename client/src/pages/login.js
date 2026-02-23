/**
 * login.js — Creator Login / Register page
 */
import { api, setToken, setUser } from '../api.js';

export function renderLogin(appEl, router) {
    let isRegister = false;

    function render() {
        appEl.innerHTML = `
      <div class="page-center">
        <div class="card auth-card">
          <div class="brand">⏱️</div>
          <h1>${isRegister ? 'Create Account' : 'Welcome Back'}</h1>
          <p class="subtitle">${isRegister ? 'Register as a contest creator' : 'Sign in to your creator dashboard'}</p>

          <div id="auth-error"></div>

          <form id="auth-form">
            ${isRegister ? `
              <div class="form-group">
                <label class="form-label">Full Name</label>
                <input class="form-input" type="text" id="name" placeholder="John Doe" required />
              </div>
            ` : ''}
            <div class="form-group">
              <label class="form-label">Email Address</label>
              <input class="form-input" type="email" id="email" placeholder="you@example.com" required />
            </div>
            <div class="form-group">
              <label class="form-label">Password</label>
              <input class="form-input" type="password" id="password" placeholder="••••••••" required minlength="6" />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%; margin-top:8px;" id="submit-btn">
              ${isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <div class="auth-toggle">
            ${isRegister
                ? 'Already have an account? <a id="toggle-auth">Sign In</a>'
                : "Don't have an account? <a id=\"toggle-auth\">Create one</a>"}
          </div>
        </div>
      </div>
    `;

        document.getElementById('toggle-auth').addEventListener('click', (e) => {
            e.preventDefault();
            isRegister = !isRegister;
            render();
        });

        document.getElementById('auth-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('submit-btn');
            const errEl = document.getElementById('auth-error');
            errEl.innerHTML = '';

            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;

            btn.disabled = true;
            btn.innerHTML = '<div class="spinner"></div>';

            try {
                let data;
                if (isRegister) {
                    const name = document.getElementById('name').value.trim();
                    data = await api('/auth/register', {
                        method: 'POST',
                        body: JSON.stringify({ name, email, password })
                    });
                } else {
                    data = await api('/auth/login', {
                        method: 'POST',
                        body: JSON.stringify({ email, password })
                    });
                }

                setToken(data.token);
                setUser(data.user);
                router.navigate('/contests');
            } catch (err) {
                errEl.innerHTML = `<div class="form-error">${err.message}</div>`;
                btn.disabled = false;
                btn.textContent = isRegister ? 'Create Account' : 'Sign In';
            }
        });
    }

    render();
}
