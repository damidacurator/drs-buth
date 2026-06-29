import { supabase } from '../supabase.js';
import { getPatientAccount } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { capitalize } from '../utils/format.js';
import { router } from '../router.js';

export async function renderMyAppointmentsPage() {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();
  const header = renderHeader('My Appointments', [{ label: 'Appointments' }]);
  const account = await getPatientAccount();
  const patientId = account?.patient_id;

  let appointments = [];
  if (patientId) {
    const { data } = await supabase.from('appointments').select('*, staff_profiles(full_name, department)').eq('patient_id', patientId).order('appointment_date', { ascending: false });
    appointments = data || [];
  }

  const statusColors = { pending: 'amber', accepted: 'green', rejected: 'red', scheduled: 'blue', completed: 'green', cancelled: 'red', no_show: 'amber' };
  const statusIcons = { pending: '🟡', accepted: '🟢', rejected: '🔴' };

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div><h2>My Appointments</h2><p>View all your appointment history and status</p></div>
            <button class="btn btn-primary" id="new-appointment-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              New Appointment
            </button>
          </div>

          ${appointments.length > 0 ? appointments.map(a => {
            const d = new Date(a.appointment_date);
            const bs = a.booking_status || 'accepted';
            const isPast = d < new Date();
            return `
              <div class="appointment-card slide-up" style="opacity:${isPast ? '0.7' : '1'};">
                <div class="appointment-date">
                  <div class="day">${d.getDate()}</div>
                  <div class="month">${d.toLocaleString('en', { month: 'short' })}</div>
                </div>
                <div class="appointment-info" style="flex:1;">
                  <div class="time">${d.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })} ${isPast ? '(Past)' : ''}</div>
                  <div class="doctor">Dr. ${a.staff_profiles?.full_name || 'Staff'}${a.staff_profiles?.department ? ` — ${a.staff_profiles.department}` : ''}</div>
                  ${a.reason ? `<div class="reason">${a.reason}</div>` : ''}
                  ${a.symptoms ? `<div style="font-size:var(--font-xs);color:var(--text-tertiary);margin-top:4px;">Symptoms: ${a.symptoms}</div>` : ''}
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
                  <span class="badge badge-${statusColors[bs]}">${statusIcons[bs] || ''} ${capitalize(bs)}</span>
                  ${a.status && a.status !== 'scheduled' ? `<span class="badge badge-${statusColors[a.status]}">${capitalize(a.status)}</span>` : ''}
                </div>
              </div>
            `;
          }).join('') : `
            <div class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <h3>No appointments yet</h3>
              <p>Book your first appointment with a doctor</p>
              <button class="btn btn-primary" style="margin-top:var(--space-lg);" onclick="window.location.hash='/book'">Book Appointment</button>
            </div>
          `}
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();
  document.getElementById('new-appointment-btn')?.addEventListener('click', () => router.navigate('/book'));
}
