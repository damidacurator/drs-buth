import { getStaffProfile } from '../utils/auth.js';
import { getInitials, formatRole } from '../utils/format.js';
import { router } from '../router.js';

/**
 * Render the sidebar navigation
 */
export async function renderSidebar() {
  const profile = await getStaffProfile();
  const currentHash = window.location.hash.slice(1) || '/';

  const navItems = [
    { label: 'MAIN', type: 'section' },
    { path: '/', icon: 'dashboard', label: 'Dashboard' },
    { path: '/patients', icon: 'patients', label: 'Patients' },
    { path: '/appointments', icon: 'appointments', label: 'Appointments' },
    { label: 'MANAGEMENT', type: 'section' },
    { path: '/settings', icon: 'settings', label: 'Settings' },
  ];

  const icons = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    patients: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    appointments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
  };

  const isActive = (path) => {
    if (path === '/') return currentHash === '/' || currentHash === '';
    return currentHash.startsWith(path);
  };

  return `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <div class="sidebar-brand-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 4v16M4 12h16"/>
          </svg>
        </div>
        <div class="sidebar-brand-text">
          <h1>DRS-BUTH</h1>
          <span>Digital Records</span>
        </div>
      </div>
      <nav class="sidebar-nav">
        ${navItems.map(item => {
          if (item.type === 'section') {
            return `<div class="sidebar-section-label">${item.label}</div>`;
          }
          return `
            <a class="sidebar-link ${isActive(item.path) ? 'active' : ''}" href="#${item.path}" id="nav-${item.icon}">
              ${icons[item.icon]}
              <span>${item.label}</span>
            </a>
          `;
        }).join('')}
      </nav>
      <div class="sidebar-footer">
        <div class="sidebar-user">
          <div class="sidebar-user-avatar">
            ${profile ? getInitials(profile.full_name) : '?'}
          </div>
          <div class="sidebar-user-info">
            <div class="sidebar-user-name">${profile?.full_name || 'Loading...'}</div>
            <div class="sidebar-user-role">${profile ? formatRole(profile.role) : ''}</div>
          </div>
        </div>
      </div>
    </aside>
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
  `;
}
