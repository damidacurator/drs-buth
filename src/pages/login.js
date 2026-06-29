import { login, registerStaff, isAuthenticated } from '../utils/auth.js';
import { router } from '../router.js';
import { showToast } from '../components/toast.js';

/**
 * Render the login page
 */
export async function renderLoginPage() {
  const app = document.getElementById('app');
  
  app.innerHTML = `
    <div class="login-page fade-in">
      <div class="login-container">
        <div class="login-logo">
          <div class="login-logo-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 4v16M4 12h16"/>
            </svg>
          </div>
          <div class="bu-subtitle">Babcock University Teaching Hospital</div>
          <h1>DRS-BUTH</h1>
          <p>Secure digital record system for managing patient data, medical records, and hospital operations.</p>
        </div>

        <div class="login-card" id="login-card">
          <h2>Welcome Back</h2>
          <p class="subtitle">Sign in to access patient records</p>

          <div class="login-error" id="login-error"></div>

          <form id="login-form" class="login-form">
            <div class="form-group">
              <label class="form-label" for="login-email">Email Address</label>
              <input type="email" id="login-email" name="email" class="form-input" placeholder="staff@hospital.com" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="login-password">Password</label>
              <input type="password" id="login-password" name="password" class="form-input" placeholder="Enter your password" required />
            </div>
            <div class="login-forgot">
              <a href="#" id="forgot-password-link">Forgot password?</a>
            </div>
            <button type="submit" class="btn btn-primary btn-lg login-submit" id="login-submit-btn">
              Sign In
            </button>
          </form>

          <div style="text-align: center; margin-top: var(--space-xl); padding-top: var(--space-xl); border-top: 1px solid var(--border-color);">
            <p style="font-size: var(--font-xs); color: var(--text-tertiary);">
              Don't have an account? 
              <a href="#" id="show-register-link">Create first admin</a>
            </p>
          </div>
        </div>

        <!-- Register Card (hidden by default) -->
        <div class="login-card" id="register-card" style="display: none;">
          <h2>Create Account</h2>
          <p class="subtitle">Set up your staff account</p>

          <div class="login-error" id="register-error"></div>

          <form id="register-form" class="login-form">
            <div class="form-group">
              <label class="form-label" for="reg-name">Full Name</label>
              <input type="text" id="reg-name" name="full_name" class="form-input" placeholder="Dr. John Doe" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-email">Email Address</label>
              <input type="email" id="reg-email" name="email" class="form-input" placeholder="staff@hospital.com" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-password">Password</label>
              <input type="password" id="reg-password" name="password" class="form-input" placeholder="Min 6 characters" required />
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-role">Role</label>
              <select id="reg-role" name="role" class="form-select" required>
                <option value="admin">Admin</option>
                <option value="doctor">Doctor</option>
                <option value="nurse">Nurse</option>
                <option value="receptionist">Receptionist</option>
                <option value="lab_technician">Lab Technician</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-department">Department</label>
              <input type="text" id="reg-department" name="department" class="form-input" placeholder="e.g., General Medicine" />
            </div>
            <button type="submit" class="btn btn-primary btn-lg login-submit" id="register-submit-btn">
              Create Account
            </button>
          </form>

          <div style="text-align: center; margin-top: var(--space-xl); padding-top: var(--space-xl); border-top: 1px solid var(--border-color);">
            <p style="font-size: var(--font-xs); color: var(--text-tertiary);">
              Already have an account? 
              <a href="#" id="show-login-link">Sign In</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  `;

  setupLoginEvents();
}

function setupLoginEvents() {
  // Friendly error message mapping
  function friendlyError(msg) {
    const m = (msg || '').toLowerCase();
    if (m.includes('invalid login')) return 'Invalid email or password. Please try again.';
    if (m.includes('email not confirmed')) return 'Your email has not been confirmed. Please check your inbox.';
    if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Please wait a minute and try again.';
    if (m.includes('already registered') || m.includes('already been registered')) return 'This email is already registered. Try signing in instead.';
    if (m.includes('password') && m.includes('6')) return 'Password must be at least 6 characters long.';
    if (m.includes('network') || m.includes('fetch')) return 'Network error. Please check your internet connection.';
    if (m.includes('forbidden') || m.includes('secret')) return 'Registration is temporarily unavailable. Please contact an administrator.';
    if (m.includes('row-level security') || m.includes('rls')) return 'Account created! Please sign in with your credentials.';
    if (m.includes('user already exists')) return 'An account with this email already exists. Try signing in.';
    return msg || 'Something went wrong. Please try again.';
  }

  // Toggle between login and register
  document.getElementById('show-register-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('login-card').style.display = 'none';
    document.getElementById('register-card').style.display = 'block';
  });

  document.getElementById('show-login-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('register-card').style.display = 'none';
    document.getElementById('login-card').style.display = 'block';
  });

  // Login form
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('login-submit-btn');
    const errorEl = document.getElementById('login-error');
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      errorEl.textContent = 'Please enter both email and password.';
      errorEl.classList.add('show');
      return;
    }

    btn.disabled = true;
    btn.innerHTML = '<div class="spinner"></div> Signing in...';
    errorEl.classList.remove('show');

    try {
      await login(email, password);
      showToast('success', 'Welcome back!', 'You have been signed in successfully.');
      router.navigate('/');
    } catch (err) {
      errorEl.textContent = friendlyError(err.message);
      errorEl.classList.add('show');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });

  // Register form
  document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('register-submit-btn');
    const errorEl = document.getElementById('register-error');
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;
    const department = document.getElementById('reg-department').value.trim();

    // Client-side validation
    if (!name) {
      errorEl.textContent = 'Please enter your full name.';
      errorEl.classList.add('show');
      return;
    }
    if (!email) {
      errorEl.textContent = 'Please enter your email address.';
      errorEl.classList.add('show');
      return;
    }
    if (password.length < 6) {
      errorEl.textContent = 'Password must be at least 6 characters long.';
      errorEl.classList.add('show');
      return;
    }

    btn.disabled = true;
    btn.innerHTML = '<div class="spinner"></div> Creating account...';
    errorEl.classList.remove('show');

    try {
      const result = await registerStaff(email, password, {
        full_name: name,
        role,
        department,
      });

      if (result.autoLoggedIn) {
        // Auto-logged in! Go straight to dashboard
        showToast('success', 'Welcome!', 'Your account is ready. Welcome to DRS-BUTH!');
        router.navigate('/');
      } else {
        // Need to login manually (email confirmation may be required)
        showToast('success', 'Account created!', 'Please sign in with your credentials.');
        document.getElementById('login-email').value = email;
        document.getElementById('register-card').style.display = 'none';
        document.getElementById('login-card').style.display = 'block';
      }
    } catch (err) {
      errorEl.textContent = friendlyError(err.message);
      errorEl.classList.add('show');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });

  // Forgot password
  document.getElementById('forgot-password-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    if (!email) {
      showToast('warning', 'Enter your email', 'Please enter your email address first.');
      document.getElementById('login-email').focus();
      return;
    }
    import('../utils/auth.js').then(({ resetPassword }) => {
      resetPassword(email).then(() => {
        showToast('success', 'Password reset sent', 'Check your email for reset instructions.');
      }).catch((err) => {
        showToast('error', 'Error', friendlyError(err.message));
      });
    });
  });
}
