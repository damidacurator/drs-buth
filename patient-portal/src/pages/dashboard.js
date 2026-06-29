import { supabase } from '../supabase.js';
import { getPatientProfile, getPatientAccount } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { formatName, formatDate, getInitials, timeAgo, capitalize } from '../utils/format.js';
import { router } from '../router.js';

export async function renderDashboard() {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();
  const header = renderHeader('Dashboard');
  const patient = await getPatientProfile();
  const account = await getPatientAccount();
  const patientId = account?.patient_id;

  const greetHour = new Date().getHours();
  const greeting = greetHour < 12 ? 'Good Morning' : greetHour < 17 ? 'Good Afternoon' : 'Good Evening';
  const name = patient ? patient.first_name : 'there';

  let upcomingAppts = [], recentSymptoms = [];
  if (patientId) {
    const [apptsRes, sympRes] = await Promise.all([
      supabase.from('appointments').select('*, staff_profiles(full_name)').eq('patient_id', patientId).gte('appointment_date', new Date().toISOString()).order('appointment_date', { ascending: true }).limit(5),
      supabase.from('symptom_logs').select('*').eq('patient_id', patientId).order('logged_at', { ascending: false }).limit(5),
    ]);
    upcomingAppts = apptsRes.data || [];
    recentSymptoms = sympRes.data || [];
  }

  const statusColors = { pending: 'amber', accepted: 'green', rejected: 'red' };

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div>
              <h2>${greeting}, ${name} 👋</h2>
              <p>Manage your health and appointments</p>
            </div>
          </div>

          <div class="grid-4" style="margin-bottom:var(--space-2xl);">
            <div class="stat-card slide-up" style="animation-delay:0ms">
              <div class="stat-card-icon maroon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></div>
              <div class="stat-card-info"><div class="stat-card-label">Upcoming</div><div class="stat-card-value">${upcomingAppts.length}</div></div>
            </div>
            <div class="stat-card slide-up" style="animation-delay:80ms">
              <div class="stat-card-icon green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></div>
              <div class="stat-card-info"><div class="stat-card-label">Symptom Logs</div><div class="stat-card-value">${recentSymptoms.length}</div></div>
            </div>
            <div class="stat-card slide-up" style="animation-delay:160ms">
              <div class="stat-card-icon amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></div>
              <div class="stat-card-info"><div class="stat-card-label">Hospital No.</div><div class="stat-card-value" style="font-size:var(--font-lg);">${patient?.hospital_number || '—'}</div></div>
            </div>
            <div class="stat-card slide-up" style="animation-delay:240ms">
              <div class="stat-card-icon blue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2c0 0-8 8.5-8 13a8 8 0 0 0 16 0c0-4.5-8-13-8-13z"/></svg></div>
              <div class="stat-card-info"><div class="stat-card-label">Blood Group</div><div class="stat-card-value" style="font-size:var(--font-lg);">${patient?.blood_group || '—'}</div></div>
            </div>
          </div>

          <div class="grid-2">
            <div class="card slide-up" style="animation-delay:300ms">
              <div class="card-header"><h3>Upcoming Appointments</h3><a href="#/appointments" class="btn btn-ghost btn-sm">View All</a></div>
              ${upcomingAppts.length > 0 ? upcomingAppts.map(a => {
                const d = new Date(a.appointment_date);
                return `<div class="appointment-card">
                  <div class="appointment-date"><div class="day">${d.getDate()}</div><div class="month">${d.toLocaleString('en',{month:'short'})}</div></div>
                  <div class="appointment-info">
                    <div class="time">${d.toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'})}</div>
                    ${a.reason ? `<div class="reason">${a.reason}</div>` : ''}
                    <div class="doctor">Dr. ${a.staff_profiles?.full_name || 'Staff'}</div>
                  </div>
                  <span class="badge badge-${statusColors[a.booking_status] || 'gray'}">${capitalize(a.booking_status || a.status)}</span>
                </div>`;
              }).join('') : '<div class="empty-state"><h3>No upcoming appointments</h3><p>Book your first appointment</p></div>'}
            </div>

            <div class="card slide-up" style="animation-delay:350ms">
              <div class="card-header"><h3>Quick Actions</h3></div>
              <div class="quick-actions-grid">
                <button class="quick-action-btn" id="qa-symptoms"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>Log Symptoms</button>
                <button class="quick-action-btn" id="qa-book"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>Book Appointment</button>
                <button class="quick-action-btn" id="qa-appts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>My Appointments</button>
                <button class="quick-action-btn" id="qa-profile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>My Profile</button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;
  setupHeaderEvents();
  document.getElementById('qa-symptoms')?.addEventListener('click', () => router.navigate('/symptoms'));
  document.getElementById('qa-book')?.addEventListener('click', () => router.navigate('/book'));
  document.getElementById('qa-appts')?.addEventListener('click', () => router.navigate('/appointments'));
  document.getElementById('qa-profile')?.addEventListener('click', () => router.navigate('/'));
}
