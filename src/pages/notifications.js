import { supabase } from '../supabase.js';
import { getStaffProfile } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { formatDate, capitalize } from '../utils/format.js';

export async function renderNotifications() {
  const app = document.getElementById('app');
  const profile = await getStaffProfile();

  if (!profile) {
    app.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';
    return;
  }

  const sidebar = await renderSidebar();
  const header = renderHeader('Notifications', [{ label: 'Notifications' }]);

  // Fetch notifications for this doctor
  const { data: notifications, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('staff_id', profile.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching notifications:', error);
  }

  const notifs = notifications || [];

  // Mark all unread as read immediately (since we are viewing them)
  const unreadNotifs = notifs.filter(n => !n.is_read);
  if (unreadNotifs.length > 0) {
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .in('id', unreadNotifs.map(n => n.id));
      
    // Update local state so UI reflects read
    notifs.forEach(n => n.is_read = true);
  }

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div>
              <h2>Notifications</h2>
              <p>Appointment requests and system alerts</p>
            </div>
          </div>

          <div class="card slide-up" style="max-width:800px; padding:0; overflow:hidden;">
            ${notifs.length > 0 ? notifs.map(n => `
              <div class="notification-item ${!n.is_read ? 'unread' : ''}" style="padding:var(--space-xl); border-bottom:1px solid var(--border-color);">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:var(--space-sm);">
                  <div style="display:flex; align-items:center; gap:var(--space-md);">
                    <div style="width:40px; height:40px; border-radius:50%; background:var(--accent-info-soft); color:var(--accent-info); display:flex; align-items:center; justify-content:center;">
                      ${n.type === 'appointment_request' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>'}
                    </div>
                    <div>
                      <h3 style="font-size:var(--font-md); font-weight:600; color:var(--text-primary); margin-bottom:2px;">${n.title}</h3>
                      <div style="font-size:var(--font-xs); color:var(--text-tertiary);">${new Date(n.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute:'2-digit' })}</div>
                    </div>
                  </div>
                </div>
                
                <div style="margin-left:56px;">
                  <p style="font-size:var(--font-sm); color:var(--text-secondary); margin-bottom:var(--space-md);">${n.message}</p>
                  
                  ${n.type === 'appointment_request' && n.data?.appointment_id ? `
                    <div class="appointment-actions" id="actions-${n.data.appointment_id}">
                      <div style="display:flex; gap:var(--space-md);">
                        <button class="btn btn-primary accept-btn" data-appt-id="${n.data.appointment_id}">Accept Appointment</button>
                        <button class="btn btn-secondary reject-btn" data-appt-id="${n.data.appointment_id}">Reject</button>
                      </div>
                    </div>
                  ` : ''}
                </div>
              </div>
            `).join('') : `
              <div class="empty-state" style="padding:var(--space-3xl);">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
                <h3>No Notifications</h3>
                <p>You're all caught up!</p>
              </div>
            `}
          </div>
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();

  // Hide the badge since we just read them
  const badge = document.getElementById('notification-badge');
  if (badge) badge.style.display = 'none';

  // Check the status of appointments to update the UI
  const appointmentIds = notifs
    .filter(n => n.type === 'appointment_request' && n.data?.appointment_id)
    .map(n => n.data.appointment_id);

  if (appointmentIds.length > 0) {
    const { data: appointments } = await supabase
      .from('appointments')
      .select('id, booking_status')
      .in('id', appointmentIds);

    appointments?.forEach(appt => {
      const actionsDiv = document.getElementById(`actions-${appt.id}`);
      if (actionsDiv && appt.booking_status !== 'pending') {
        actionsDiv.innerHTML = `<span class="badge badge-${appt.booking_status === 'accepted' ? 'green' : 'red'}">This appointment was ${appt.booking_status}</span>`;
      }
    });
  }

  // Handle Accept/Reject clicks
  document.querySelectorAll('.accept-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const apptId = e.target.dataset.apptId;
      e.target.innerHTML = '<div class="spinner"></div>';
      e.target.disabled = true;
      e.target.nextElementSibling.disabled = true;
      
      try {
        const { error } = await supabase
          .from('appointments')
          .update({ booking_status: 'accepted', status: 'scheduled' })
          .eq('id', apptId);
          
        if (error) throw error;
        
        showToast('success', 'Appointment Accepted', 'The patient will see this update.');
        document.getElementById(`actions-${apptId}`).innerHTML = '<span class="badge badge-green">This appointment was accepted</span>';
      } catch (err) {
        showToast('error', 'Error', 'Failed to accept appointment');
        e.target.innerHTML = 'Accept Appointment';
        e.target.disabled = false;
        e.target.nextElementSibling.disabled = false;
      }
    });
  });

  document.querySelectorAll('.reject-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const apptId = e.target.dataset.apptId;
      e.target.innerHTML = '<div class="spinner"></div>';
      e.target.disabled = true;
      e.target.previousElementSibling.disabled = true;
      
      try {
        const { error } = await supabase
          .from('appointments')
          .update({ booking_status: 'rejected', status: 'cancelled' })
          .eq('id', apptId);
          
        if (error) throw error;
        
        showToast('success', 'Appointment Rejected', 'The patient will see this update.');
        document.getElementById(`actions-${apptId}`).innerHTML = '<span class="badge badge-red">This appointment was rejected</span>';
      } catch (err) {
        showToast('error', 'Error', 'Failed to reject appointment');
        e.target.innerHTML = 'Reject';
        e.target.disabled = false;
        e.target.previousElementSibling.disabled = false;
      }
    });
  });
}
