import './styles/index.css';
import './styles/layout.css';
import './styles/components.css';

import { router } from './router.js';
import { isAuthenticated, onAuthStateChange } from './utils/auth.js';

import { renderLoginPage } from './pages/login.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderSymptomsPage } from './pages/symptoms.js';
import { renderBookAppointmentPage } from './pages/book-appointment.js';
import { renderMyAppointmentsPage } from './pages/my-appointments.js';

// Auth guard
router.guard(async (path) => {
  const authenticated = await isAuthenticated();
  if (path === '/login') {
    if (authenticated) { router.navigate('/'); return false; }
    return true;
  }
  if (!authenticated) { router.navigate('/login'); return false; }
  return true;
});

// Routes
router
  .on('/', async () => await renderDashboard())
  .on('/login', async () => await renderLoginPage())
  .on('/symptoms', async () => await renderSymptomsPage())
  .on('/book', async () => await renderBookAppointmentPage())
  .on('/appointments', async () => await renderMyAppointmentsPage())
  .on('*', async () => {
    document.getElementById('app').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:1rem;">
        <h1 style="font-size:4rem;font-weight:800;" class="text-gradient">404</h1>
        <p style="color:var(--text-secondary);">Page not found</p>
        <a href="#/" class="btn btn-primary" style="margin-top:1rem;">Go to Dashboard</a>
      </div>
    `;
  });

onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') router.navigate('/login');
});

router.start();
