import { logout } from '../utils/auth.js';
import { router } from '../router.js';
import { supabase } from '../supabase.js';

/**
 * Render the top header bar
 */
export function renderHeader(title, breadcrumbs = []) {
  const breadcrumbHtml = breadcrumbs.length > 0
    ? `<div class="header-breadcrumb">
        <a href="#/">Home</a>
        ${breadcrumbs.map(b => `<span class="separator">/</span><a href="${b.href || '#'}">${b.label}</a>`).join('')}
       </div>`
    : '';

  return `
    <header class="header">
      <div class="header-left">
        <button class="mobile-menu-btn" id="mobile-menu-toggle">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>
          </svg>
        </button>
        <div>
          <h1 class="header-title">${title}</h1>
          ${breadcrumbHtml}
        </div>
      </div>
      <div class="header-search" id="global-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" placeholder="Search patients..." id="global-search-input" />
      </div>
      <div class="header-actions">
        <button class="header-action-btn" id="notifications-btn" title="Notifications" style="position:relative;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          <span class="notification-badge" id="notification-badge" style="display:none;position:absolute;top:4px;right:4px;width:8px;height:8px;background:var(--accent-danger);border-radius:50%;"></span>
        </button>
        <button class="header-action-btn" id="logout-btn" title="Sign Out">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
        </button>
      </div>
    </header>
  `;
}

/**
 * Setup header event listeners
 */
export function setupHeaderEvents() {
  // Mobile menu
  const menuBtn = document.getElementById('mobile-menu-toggle');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');

  // Check for unread notifications
  setTimeout(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase.from('staff_profiles').select('id').eq('user_id', user.id).single();
      if (profile) {
        const { count } = await supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('staff_id', profile.id).eq('is_read', false);
        if (count && count > 0) {
          const badge = document.getElementById('notification-badge');
          if (badge) badge.style.display = 'block';
        }
      }
    } catch(e) {}
  }, 500);

  menuBtn?.addEventListener('click', () => {
    sidebar?.classList.toggle('open');
    backdrop?.classList.toggle('show');
  });

  backdrop?.addEventListener('click', () => {
    sidebar?.classList.remove('open');
    backdrop?.classList.remove('show');
  });

  // Notifications
  document.getElementById('notifications-btn')?.addEventListener('click', () => {
    router.navigate('/notifications');
  });

  // Logout
  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    await logout();
    router.navigate('/login');
  });

  // Global search — use hash-friendly route (not query params)
  const searchInput = document.getElementById('global-search-input');
  searchInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && searchInput.value.trim()) {
      router.navigate(`/patients/search/${encodeURIComponent(searchInput.value.trim())}`);
    }
  });
}
