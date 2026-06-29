import { getPatientProfile } from '../utils/auth.js';
import { getInitials, formatName } from '../utils/format.js';
import { router } from '../router.js';

export async function renderSidebar() {
  const patient = await getPatientProfile();
  const name = patient ? formatName(patient.first_name, patient.last_name) : 'Patient';
  const initials = getInitials(name);
  const currentPath = router.getCurrentPath();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>' },
    { path: '/symptoms', label: 'Log Symptoms', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>' },
    { path: '/book', label: 'Book Appointment', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' },
    { path: '/appointments', label: 'My Appointments', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>' },
  ];

  return `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-logo">
        <div class="sidebar-logo-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
        </div>
        <div class="sidebar-logo-text">Patient Portal<span>DRS-BUTH</span></div>
      </div>
      <nav class="sidebar-nav">
        <div class="sidebar-section-label">Menu</div>
        ${navItems.map(item => `
          <a href="#${item.path}" class="nav-item ${currentPath === item.path ? 'active' : ''}">${item.icon}${item.label}</a>
        `).join('')}
      </nav>
      <div class="sidebar-user">
        <div class="sidebar-user-avatar">${initials}</div>
        <div class="sidebar-user-info">
          <div class="sidebar-user-name">${name}</div>
          <div class="sidebar-user-role">${patient?.hospital_number || 'Patient'}</div>
        </div>
      </div>
    </aside>
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
  `;
}
