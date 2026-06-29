import { supabase } from '../supabase.js';
import { getStaffProfile } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { showModal, closeModal } from '../components/modal.js';
import { formatName, formatDate, formatDateTime, capitalize, getInitials } from '../utils/format.js';
import { router } from '../router.js';

export async function renderAppointmentsPage() {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();
  const header = renderHeader('Appointments', [{ label: 'Appointments' }]);

  const { data: appointments } = await supabase
    .from('appointments')
    .select('*, patients(first_name, last_name, hospital_number), staff_profiles(full_name)')
    .order('appointment_date', { ascending: true });

  const appts = appointments || [];
  const upcoming = appts.filter(a => a.status === 'scheduled' && new Date(a.appointment_date) >= new Date());
  const past = appts.filter(a => a.status !== 'scheduled' || new Date(a.appointment_date) < new Date());

  const statusColors = { scheduled: 'cyan', completed: 'green', cancelled: 'red', no_show: 'amber' };

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div>
              <h2>Appointments</h2>
              <p>Schedule and manage patient appointments</p>
            </div>
            <button class="btn btn-primary" id="new-appointment-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              New Appointment
            </button>
          </div>

          <div class="tabs" id="appt-tabs">
            <button class="tab active" data-tab="upcoming">Upcoming (${upcoming.length})</button>
            <button class="tab" data-tab="past">Past / All (${past.length})</button>
          </div>

          <div id="appt-upcoming">
            ${upcoming.length > 0 ? upcoming.map(a => {
              const d = new Date(a.appointment_date);
              return `
                <div class="appointment-card">
                  <div class="appointment-date">
                    <div class="day">${d.getDate()}</div>
                    <div class="month">${d.toLocaleString('en', { month: 'short' })}</div>
                  </div>
                  <div class="appointment-info">
                    <div class="patient-name">${a.patients ? formatName(a.patients.first_name, a.patients.last_name) : 'Unknown'}</div>
                    <div class="time">${d.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}</div>
                    ${a.reason ? `<div class="reason">${a.reason}</div>` : ''}
                  </div>
                  <div style="display:flex;align-items:center;gap:var(--space-md);">
                    <span class="badge badge-${statusColors[a.status]}">${capitalize(a.status)}</span>
                    <button class="btn btn-ghost btn-sm complete-appt-btn" data-id="${a.id}" title="Mark Complete">✓</button>
                  </div>
                </div>
              `;
            }).join('') : '<div class="empty-state"><h3>No upcoming appointments</h3><p>Schedule a new appointment to get started</p></div>'}
          </div>

          <div id="appt-past" style="display:none;">
            ${past.length > 0 ? past.map(a => {
              const d = new Date(a.appointment_date);
              return `
                <div class="appointment-card" style="opacity:0.7;">
                  <div class="appointment-date">
                    <div class="day">${d.getDate()}</div>
                    <div class="month">${d.toLocaleString('en', { month: 'short' })}</div>
                  </div>
                  <div class="appointment-info">
                    <div class="patient-name">${a.patients ? formatName(a.patients.first_name, a.patients.last_name) : 'Unknown'}</div>
                    <div class="time">${formatDateTime(a.appointment_date)}</div>
                    ${a.reason ? `<div class="reason">${a.reason}</div>` : ''}
                  </div>
                  <span class="badge badge-${statusColors[a.status] || 'gray'}">${capitalize(a.status)}</span>
                </div>
              `;
            }).join('') : '<div class="empty-state"><h3>No past appointments</h3></div>'}
          </div>
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();

  // Tab switching
  document.querySelectorAll('#appt-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#appt-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('appt-upcoming').style.display = tab.dataset.tab === 'upcoming' ? 'block' : 'none';
      document.getElementById('appt-past').style.display = tab.dataset.tab === 'past' ? 'block' : 'none';
    });
  });

  // Complete appointment
  document.querySelectorAll('.complete-appt-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const { error } = await supabase.from('appointments').update({ status: 'completed' }).eq('id', btn.dataset.id);
      if (error) { showToast('error', 'Error', error.message); return; }
      showToast('success', 'Appointment completed');
      renderAppointmentsPage();
    });
  });

  // New appointment
  document.getElementById('new-appointment-btn')?.addEventListener('click', () => showNewAppointmentModal());
}

async function showNewAppointmentModal() {
  const { data: patients } = await supabase.from('patients').select('id, first_name, last_name, hospital_number').order('last_name');
  const { data: staff } = await supabase.from('staff_profiles').select('id, full_name, role').in('role', ['doctor', 'nurse']);

  const content = `
    <form id="new-appt-form">
      <div class="form-group"><label class="form-label">Patient *</label>
        <select name="patient_id" class="form-select" required>
          <option value="">Select patient</option>
          ${(patients || []).map(p => `<option value="${p.id}">${formatName(p.first_name, p.last_name)} (${p.hospital_number})</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label class="form-label">Doctor / Staff *</label>
        <select name="staff_id" class="form-select" required>
          <option value="">Select staff</option>
          ${(staff || []).map(s => `<option value="${s.id}">${s.full_name} (${capitalize(s.role)})</option>`).join('')}
        </select>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Date & Time *</label>
          <input type="datetime-local" name="appointment_date" class="form-input" required />
        </div>
      </div>
      <div class="form-group"><label class="form-label">Reason</label>
        <input type="text" name="reason" class="form-input" placeholder="e.g., Follow-up visit" />
      </div>
      <div class="form-group"><label class="form-label">Notes</label>
        <textarea name="notes" class="form-textarea" rows="2" placeholder="Additional notes..."></textarea>
      </div>
    </form>
  `;
  const footer = `
    <button class="btn btn-secondary" onclick="document.getElementById('modal-overlay').classList.remove('show')">Cancel</button>
    <button class="btn btn-primary" id="save-appt-btn">Schedule Appointment</button>
  `;
  showModal('New Appointment', content, footer);

  setTimeout(() => {
    document.getElementById('save-appt-btn')?.addEventListener('click', async () => {
      const form = document.getElementById('new-appt-form');
      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());

      if (!data.patient_id || !data.staff_id || !data.appointment_date) {
        showToast('warning', 'Fill required fields');
        return;
      }

      if (!data.reason) data.reason = null;
      if (!data.notes) data.notes = null;

      const { error } = await supabase.from('appointments').insert(data);
      if (error) { showToast('error', 'Error', error.message); return; }
      showToast('success', 'Appointment Scheduled');
      closeModal();
      renderAppointmentsPage();
    });
  }, 100);
}
