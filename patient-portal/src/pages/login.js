import { login, registerPatient } from '../utils/auth.js';
import { showToast } from '../components/toast.js';
import { router } from '../router.js';

export async function renderLoginPage() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="login-container">
      <div class="login-card card">
        <div class="login-logo">
          <div class="login-logo-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg></div>
          <h1 class="text-gradient">Patient Portal</h1>
          <p>DRS-BUTH — Babcock University Teaching Hospital</p>
        </div>
        <div class="login-tabs" id="auth-tabs">
          <div class="login-tab active" data-tab="login">Sign In</div>
          <div class="login-tab" data-tab="register">Register</div>
        </div>

        <div id="login-panel">
          <form id="login-form">
            <div class="form-group"><label class="form-label">Email</label><input type="email" name="email" class="form-input" placeholder="you@example.com" required /></div>
            <div class="form-group"><label class="form-label">Password</label><input type="password" name="password" class="form-input" placeholder="••••••••" required /></div>
            <button type="submit" class="btn btn-primary btn-lg" style="width:100%;" id="login-btn">Sign In</button>
          </form>
        </div>

        <div id="register-panel" style="display:none;">
          <form id="register-form">
            <div class="form-row">
              <div class="form-group"><label class="form-label">First Name *</label><input type="text" name="first_name" class="form-input" required /></div>
              <div class="form-group"><label class="form-label">Last Name *</label><input type="text" name="last_name" class="form-input" required /></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Date of Birth *</label><input type="date" name="date_of_birth" class="form-input" required /></div>
              <div class="form-group"><label class="form-label">Gender *</label>
                <select name="gender" class="form-select" required><option value="">Select</option><option value="male">Male</option><option value="female">Female</option></select>
              </div>
            </div>
            <div class="form-group"><label class="form-label">Phone</label><input type="tel" name="phone" class="form-input" placeholder="08012345678" /></div>
            <div class="form-group"><label class="form-label">Email *</label><input type="email" name="email" class="form-input" placeholder="you@example.com" required /></div>
            <div class="form-group"><label class="form-label">Password *</label><input type="password" name="password" class="form-input" placeholder="Min. 6 characters" required minlength="6" /></div>
            <button type="submit" class="btn btn-primary btn-lg" style="width:100%;" id="register-btn">Create Account</button>
          </form>
        </div>
      </div>
    </div>
  `;

  // Tab switching
  document.querySelectorAll('.login-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.login-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('login-panel').style.display = tab.dataset.tab === 'login' ? 'block' : 'none';
      document.getElementById('register-panel').style.display = tab.dataset.tab === 'register' ? 'block' : 'none';
    });
  });

  // Login
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('login-btn');
    const fd = new FormData(e.target);
    btn.disabled = true; btn.innerHTML = '<div class="spinner"></div> Signing in...';
    try {
      await login(fd.get('email'), fd.get('password'));
      showToast('success', 'Welcome back!');
      router.navigate('/');
    } catch (err) {
      showToast('error', 'Login Failed', err.message);
    } finally {
      btn.disabled = false; btn.textContent = 'Sign In';
    }
  });

  // Register
  document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('register-btn');
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd.entries());
    if (!data.first_name || !data.last_name || !data.date_of_birth || !data.gender) {
      showToast('error', 'Missing Fields', 'Fill in all required fields.'); return;
    }
    btn.disabled = true; btn.innerHTML = '<div class="spinner"></div> Creating account...';
    try {
      await registerPatient(data.email, data.password, data);
      showToast('success', 'Account Created!', 'Welcome to the Patient Portal.');
      router.navigate('/');
    } catch (err) {
      showToast('error', 'Registration Failed', err.message);
    } finally {
      btn.disabled = false; btn.textContent = 'Create Account';
    }
  });
}
