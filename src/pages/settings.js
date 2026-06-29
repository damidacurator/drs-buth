import { supabase } from '../supabase.js';
import { getStaffProfile, clearCache, isAdmin, logout } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { showModal, closeModal } from '../components/modal.js';
import { formatRole, formatDate, getInitials } from '../utils/format.js';
import { router } from '../router.js';

export async function renderSettingsPage() {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();
  const header = renderHeader('Settings', [{ label: 'Settings' }]);
  const profile = await getStaffProfile();
  const admin = await isAdmin();

  // Fetch all staff if admin
  let staffList = [];
  if (admin) {
    const { data } = await supabase.from('staff_profiles').select('*').order('created_at', { ascending: false });
    staffList = data || [];
  }

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div>
              <h2>Settings</h2>
              <p>Manage your profile and application settings</p>
            </div>
          </div>

          <!-- Profile Section -->
          <div class="settings-section slide-up">
            <h3>Your Profile</h3>
            <form id="profile-form">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Full Name</label>
                  <input type="text" name="full_name" class="form-input" value="${profile?.full_name || ''}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Role</label>
                  <input type="text" class="form-input" value="${formatRole(profile?.role)}" disabled style="opacity:0.6;" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Department</label>
                  <input type="text" name="department" class="form-input" value="${profile?.department || ''}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Phone</label>
                  <input type="tel" name="phone" class="form-input" value="${profile?.phone || ''}" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Staff ID Number</label>
                <input type="text" name="staff_id_number" class="form-input" value="${profile?.staff_id_number || ''}" />
              </div>
              <button type="submit" class="btn btn-primary" id="save-profile-btn">Save Changes</button>
            </form>
          </div>

          <!-- Security -->
          <div class="settings-section slide-up" style="animation-delay:100ms;">
            <h3>Security</h3>
            <div style="display:flex;gap:var(--space-lg);flex-wrap:wrap;">
              <button class="btn btn-secondary" id="change-password-btn">Change Password</button>
              <button class="btn btn-danger" id="sign-out-btn">Sign Out</button>
            </div>
          </div>

          ${admin ? `
          <!-- Staff Management (Admin Only) -->
          <div class="settings-section slide-up" style="animation-delay:200ms;">
            <h3>Staff Management</h3>
            <div style="margin-bottom:var(--space-xl);">
              <button class="btn btn-primary" id="invite-staff-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
                Add New Staff
              </button>
            </div>
            <div class="data-table-wrapper">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Staff Member</th>
                    <th>Role</th>
                    <th>Department</th>
                    <th>Joined</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${staffList.map(s => `
                    <tr>
                      <td>
                        <div class="patient-cell">
                          <div class="patient-avatar">${getInitials(s.full_name)}</div>
                          <div>
                            <div class="patient-name">${s.full_name}</div>
                            <div class="patient-id">${s.staff_id_number || 'No ID'}</div>
                          </div>
                        </div>
                      </td>
                      <td><span class="badge badge-cyan">${formatRole(s.role)}</span></td>
                      <td>${s.department || '—'}</td>
                      <td>${formatDate(s.created_at)}</td>
                      <td><span class="badge badge-${s.is_active ? 'green' : 'red'}">${s.is_active ? 'Active' : 'Inactive'}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
          ` : ''}
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();

  // Profile form save
  document.getElementById('profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const updates = Object.fromEntries(formData.entries());
    for (const key of Object.keys(updates)) { if (updates[key] === '') updates[key] = null; }

    const { error } = await supabase.from('staff_profiles').update(updates).eq('id', profile.id);
    if (error) { showToast('error', 'Error', error.message); return; }
    clearCache();
    showToast('success', 'Profile Updated');
  });

  // Sign out
  document.getElementById('sign-out-btn')?.addEventListener('click', async () => {
    await logout();
    router.navigate('/login');
  });

  // Change password
  document.getElementById('change-password-btn')?.addEventListener('click', () => {
    const content = `
      <form id="change-pw-form">
        <div class="form-group"><label class="form-label">New Password</label>
          <input type="password" name="password" class="form-input" placeholder="Min 6 characters" required />
        </div>
        <div class="form-group"><label class="form-label">Confirm Password</label>
          <input type="password" name="confirm" class="form-input" placeholder="Re-enter password" required />
        </div>
      </form>
    `;
    const footer = `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-overlay').classList.remove('show')">Cancel</button>
      <button class="btn btn-primary" id="save-pw-btn">Update Password</button>
    `;
    showModal('Change Password', content, footer);

    setTimeout(() => {
      document.getElementById('save-pw-btn')?.addEventListener('click', async () => {
        const form = document.getElementById('change-pw-form');
        const formData = new FormData(form);
        const { password, confirm } = Object.fromEntries(formData.entries());
        if (password !== confirm) { showToast('error', 'Passwords do not match'); return; }
        if (password.length < 6) { showToast('error', 'Password too short'); return; }
        const { error } = await supabase.auth.updateUser({ password });
        if (error) { showToast('error', 'Error', error.message); return; }
        showToast('success', 'Password Updated');
        closeModal();
      });
    }, 100);
  });

  // Invite staff (admin)
  document.getElementById('invite-staff-btn')?.addEventListener('click', () => {
    const content = `
      <form id="invite-form">
        <div class="form-group"><label class="form-label">Full Name *</label><input type="text" name="full_name" class="form-input" required /></div>
        <div class="form-group"><label class="form-label">Email *</label><input type="email" name="email" class="form-input" required /></div>
        <div class="form-group"><label class="form-label">Password *</label><input type="password" name="password" class="form-input" required /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Role *</label>
            <select name="role" class="form-select" required>
              <option value="doctor">Doctor</option><option value="nurse">Nurse</option>
              <option value="receptionist">Receptionist</option><option value="lab_technician">Lab Technician</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div class="form-group"><label class="form-label">Department</label><input type="text" name="department" class="form-input" /></div>
        </div>
      </form>
    `;
    const footer = `
      <button class="btn btn-secondary" onclick="document.getElementById('modal-overlay').classList.remove('show')">Cancel</button>
      <button class="btn btn-primary" id="save-invite-btn">Create Staff Account</button>
    `;
    showModal('Add New Staff Member', content, footer);

    setTimeout(() => {
      document.getElementById('save-invite-btn')?.addEventListener('click', async () => {
        const form = document.getElementById('invite-form');
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        if (!data.full_name || !data.email || !data.password) { showToast('warning', 'Fill required fields'); return; }

        try {
          const { registerStaff } = await import('../utils/auth.js');
          await registerStaff(data.email, data.password, data);
          showToast('success', 'Staff Account Created', `${data.full_name} can now sign in.`);
          closeModal();
          renderSettingsPage();
        } catch (err) {
          showToast('error', 'Error', err.message);
        }
      });
    }, 100);
  });
}
