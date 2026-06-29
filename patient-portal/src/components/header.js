import { logout } from '../utils/auth.js';
import { router } from '../router.js';

export function renderHeader(title, breadcrumbs = []) {
  const bc = breadcrumbs.length > 0
    ? `<div class="header-breadcrumb"><a href="#/">Home</a>${breadcrumbs.map(b => `<span class="separator">/</span><a href="${b.href || '#'}">${b.label}</a>`).join('')}</div>`
    : '';
  return `
    <header class="header">
      <div class="header-left">
        <button class="mobile-menu-btn" id="mobile-menu-toggle">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <div><h1 class="header-title">${title}</h1>${bc}</div>
      </div>
      <div class="header-actions">
        <button class="header-action-btn" id="logout-btn" title="Sign Out">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        </button>
      </div>
    </header>
  `;
}

export function setupHeaderEvents() {
  document.getElementById('mobile-menu-toggle')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.toggle('open');
    document.getElementById('sidebar-backdrop')?.classList.toggle('show');
  });
  document.getElementById('sidebar-backdrop')?.addEventListener('click', () => {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('show');
  });
  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    await logout();
    router.navigate('/login');
  });
}
