import { supabase } from '../supabase.js';
import { getStaffProfile } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { formatName, formatDate, getInitials, formatRecordType, timeAgo, calculateAge } from '../utils/format.js';
import { router } from '../router.js';

export async function renderDashboard() {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();
  const header = renderHeader('Dashboard');
  const profile = await getStaffProfile();

  // Fetch stats
  const [patientsRes, recordsRes, appointmentsRes, recentPatientsRes, recentRecordsRes] = await Promise.all([
    supabase.from('patients').select('id', { count: 'exact', head: true }),
    supabase.from('medical_records').select('id', { count: 'exact', head: true }),
    supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('status', 'scheduled'),
    supabase.from('patients').select('*').order('created_at', { ascending: false }).limit(5),
    supabase.from('medical_records').select('*, patients(first_name, last_name), staff_profiles(full_name)').order('created_at', { ascending: false }).limit(5),
  ]);

  const totalPatients = patientsRes.count || 0;
  const totalRecords = recordsRes.count || 0;
  const pendingAppointments = appointmentsRes.count || 0;
  const recentPatients = recentPatientsRes.data || [];
  const recentRecords = recentRecordsRes.data || [];

  const greetingHour = new Date().getHours();
  const greeting = greetingHour < 12 ? 'Good Morning' : greetingHour < 17 ? 'Good Afternoon' : 'Good Evening';

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div>
              <h2>${greeting}, ${profile?.full_name?.split(' ')[0] || 'Doctor'} 👋</h2>
              <p>Here's what's happening at the hospital today</p>
            </div>
            <button class="btn btn-primary" id="add-patient-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              New Patient
            </button>
          </div>

          <!-- Stats -->
          <div class="dashboard-stats grid-4">
            <div class="stat-card slide-up" style="animation-delay: 0ms">
              <div class="stat-card-icon cyan">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <div class="stat-card-info">
                <div class="stat-card-label">Total Patients</div>
                <div class="stat-card-value">${totalPatients}</div>
              </div>
            </div>
            <div class="stat-card slide-up" style="animation-delay: 80ms">
              <div class="stat-card-icon purple">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>
              </div>
              <div class="stat-card-info">
                <div class="stat-card-label">Medical Records</div>
                <div class="stat-card-value">${totalRecords}</div>
              </div>
            </div>
            <div class="stat-card slide-up" style="animation-delay: 160ms">
              <div class="stat-card-icon amber">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              </div>
              <div class="stat-card-info">
                <div class="stat-card-label">Pending Appts</div>
                <div class="stat-card-value">${pendingAppointments}</div>
              </div>
            </div>
            <div class="stat-card slide-up" style="animation-delay: 240ms">
              <div class="stat-card-icon green">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
              </div>
              <div class="stat-card-info">
                <div class="stat-card-label">Active Today</div>
                <div class="stat-card-value">${recentRecords.filter(r => {
                  const d = new Date(r.created_at);
                  const t = new Date();
                  return d.toDateString() === t.toDateString();
                }).length}</div>
              </div>
            </div>
          </div>

          <!-- Main Grid -->
          <div class="dashboard-grid">
            <!-- Recent Activity -->
            <div class="card slide-up" style="animation-delay: 300ms">
              <div class="card-header">
                <h3>Recent Activity</h3>
                <a href="#/patients" class="btn btn-ghost btn-sm">View All</a>
              </div>
              ${recentRecords.length > 0 ? recentRecords.map((record, i) => {
                const colors = ['cyan', 'green', 'purple', 'amber'];
                return `
                  <div class="activity-item">
                    <div class="activity-dot ${colors[i % colors.length]}"></div>
                    <div class="activity-content">
                      <div class="activity-text">
                        <strong>${record.staff_profiles?.full_name || 'Staff'}</strong> added a 
                        <span class="badge badge-${colors[i % colors.length]}">${formatRecordType(record.record_type)}</span> 
                        for <strong>${record.patients ? formatName(record.patients.first_name, record.patients.last_name) : 'Patient'}</strong>
                      </div>
                      <div class="activity-time">${timeAgo(record.created_at)}</div>
                    </div>
                  </div>
                `;
              }).join('') : `
                <div class="empty-state">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>
                  <h3>No records yet</h3>
                  <p>Add your first patient to get started</p>
                </div>
              `}
            </div>

            <!-- Quick Actions + Recent Patients -->
            <div style="display: flex; flex-direction: column; gap: var(--space-xl);">
              <div class="card slide-up" style="animation-delay: 350ms">
                <div class="card-header">
                  <h3>Quick Actions</h3>
                </div>
                <div class="quick-actions-grid">
                  <button class="quick-action-btn" id="qa-add-patient">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
                    Add Patient
                  </button>
                  <button class="quick-action-btn" id="qa-search">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    Search
                  </button>
                  <button class="quick-action-btn" id="qa-appointments">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    Appointments
                  </button>
                  <button class="quick-action-btn" id="qa-settings">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
                    Settings
                  </button>
                </div>
              </div>

              <div class="card slide-up" style="animation-delay: 400ms">
                <div class="card-header">
                  <h3>Recent Patients</h3>
                  <a href="#/patients" class="btn btn-ghost btn-sm">See All</a>
                </div>
                <div class="recent-patients-list">
                  ${recentPatients.length > 0 ? recentPatients.map(p => `
                    <div class="recent-patient-item" data-id="${p.id}">
                      <div class="sidebar-user-avatar" style="width:32px;height:32px;font-size:0.65rem;">
                        ${getInitials(formatName(p.first_name, p.last_name))}
                      </div>
                      <div style="flex:1;min-width:0;">
                        <div style="font-size:var(--font-sm);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                          ${formatName(p.first_name, p.last_name)}
                        </div>
                        <div style="font-size:var(--font-xs);color:var(--text-tertiary);">${p.hospital_number}</div>
                      </div>
                      <span class="badge badge-cyan">${calculateAge(p.date_of_birth)}y</span>
                    </div>
                  `).join('') : '<p style="font-size:var(--font-sm);color:var(--text-tertiary);text-align:center;padding:var(--space-xl);">No patients registered yet</p>'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();
  setupDashboardEvents();
}

function setupDashboardEvents() {
  // Add patient button
  document.getElementById('add-patient-btn')?.addEventListener('click', () => router.navigate('/add-patient'));
  document.getElementById('qa-add-patient')?.addEventListener('click', () => router.navigate('/add-patient'));
  document.getElementById('qa-search')?.addEventListener('click', () => router.navigate('/patients'));
  document.getElementById('qa-appointments')?.addEventListener('click', () => router.navigate('/appointments'));
  document.getElementById('qa-settings')?.addEventListener('click', () => router.navigate('/settings'));

  // Recent patient clicks
  document.querySelectorAll('.recent-patient-item').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.dataset.id;
      if (id) router.navigate(`/patient/${id}`);
    });
  });
}
