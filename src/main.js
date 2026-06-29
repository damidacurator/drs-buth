import { router } from './router.js';
import { isAuthenticated, onAuthStateChange } from './utils/auth.js';

// Page imports
import { renderLoginPage } from './pages/login.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderPatientsPage } from './pages/patients.js';
import { renderAddPatientPage } from './pages/add-patient.js';
import { renderPatientProfile } from './pages/patient-profile.js';
import { renderAddRecordPage } from './pages/add-record.js';
import { renderAppointmentsPage } from './pages/appointments.js';
import { renderSettingsPage } from './pages/settings.js';
import { renderNotifications } from './pages/notifications.js';

// Navigation guard — redirect unauthenticated users to login
router.guard(async (path) => {
  const authenticated = await isAuthenticated();

  if (path === '/login') {
    if (authenticated) {
      router.navigate('/');
      return false;
    }
    return true;
  }

  if (!authenticated) {
    router.navigate('/login');
    return false;
  }

  return true;
});

// Define routes
router
  .on('/', async () => await renderDashboard())
  .on('/login', async () => await renderLoginPage())
  .on('/patients', async () => await renderPatientsPage())
  .on('/patients/search/:query', async (params) => await renderPatientsPage({ searchQuery: decodeURIComponent(params.query) }))
  .on('/add-patient', async () => await renderAddPatientPage())
  .on('/patient/:id', async (params) => await renderPatientProfile(params))
  .on('/add-record/:id', async (params) => await renderAddRecordPage(params))
  .on('/appointments', async () => await renderAppointmentsPage())
  .on('/settings', async () => await renderSettingsPage())
  .on('/notifications', async () => await renderNotifications())
  .on('*', async () => {
    document.getElementById('app').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:1rem;">
        <h1 style="font-size:4rem;font-weight:800;" class="text-gradient">404</h1>
        <p style="color:var(--text-secondary);">Page not found</p>
        <a href="#/" class="btn btn-primary" style="margin-top:1rem;">Go to Dashboard</a>
      </div>
    `;
  });

// Listen for auth state changes
onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') {
    router.navigate('/login');
  }
});

// Start the app
router.start();
