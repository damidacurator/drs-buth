import { supabase } from '../supabase.js';
import { getPatientAccount } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { router } from '../router.js';

// Generate 30-min time slots from 8:00 AM to 4:30 PM
function generateTimeSlots() {
  const slots = [];
  for (let h = 8; h <= 16; h++) {
    for (let m = 0; m < 60; m += 30) {
      if (h === 16 && m > 30) break;
      const hour = String(h).padStart(2, '0');
      const min = String(m).padStart(2, '0');
      slots.push(`${hour}:${min}`);
    }
  }
  return slots;
}

function formatSlotLabel(slot) {
  const [h, m] = slot.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export async function renderBookAppointmentPage() {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();
  const header = renderHeader('Book Appointment', [{ label: 'Book Appointment' }]);
  const account = await getPatientAccount();
  const patientId = account?.patient_id;

  // Fetch doctors
  const { data: doctors } = await supabase.from('staff_profiles').select('id, full_name, department').eq('role', 'doctor').eq('is_active', true);
  const doctorList = doctors || [];

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div><h2>Book an Appointment</h2><p>Select a doctor, date, and time. We'll check availability for you.</p></div>
          </div>

          <div class="card slide-up" style="max-width:700px;">
            <div class="form-section">
              <div class="form-section-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                Select Doctor
              </div>
              <div class="form-group">
                <label class="form-label">Choose a Doctor *</label>
                <select id="doctor-select" class="form-select" required>
                  <option value="">Select a doctor...</option>
                  ${doctorList.map(d => `<option value="${d.id}">Dr. ${d.full_name}${d.department ? ` — ${d.department}` : ''}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-section">
              <div class="form-section-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                Select Date & Time
              </div>
              <div class="form-group">
                <label class="form-label">Appointment Date *</label>
                <input type="date" id="appointment-date" class="form-input" min="${minDate}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Available Time Slots</label>
                <p style="font-size:var(--font-xs);color:var(--text-tertiary);margin-bottom:var(--space-md);" id="slots-hint">Select a doctor and date to see available slots</p>
                <div class="time-slots" id="time-slots-grid"></div>
              </div>
            </div>

            <div class="form-section">
              <div class="form-section-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                Reason & Symptoms
              </div>
              <div class="form-group">
                <label class="form-label">Reason for Visit</label>
                <input type="text" id="visit-reason" class="form-input" placeholder="e.g., Follow-up, Check-up, Consultation..." />
              </div>
              <div class="form-group">
                <label class="form-label">Current Symptoms (optional)</label>
                <textarea id="visit-symptoms" class="form-textarea" rows="3" placeholder="Describe any symptoms you're experiencing..."></textarea>
              </div>
            </div>

            <button class="btn btn-primary btn-lg" id="book-btn" style="width:100%;" disabled>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
              Book Appointment
            </button>
          </div>
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();

  let selectedSlot = null;
  let occupiedSlots = [];

  const doctorSelect = document.getElementById('doctor-select');
  const dateInput = document.getElementById('appointment-date');
  const bookBtn = document.getElementById('book-btn');

  async function checkAvailability() {
    const doctorId = doctorSelect.value;
    const date = dateInput.value;
    const grid = document.getElementById('time-slots-grid');
    const hint = document.getElementById('slots-hint');
    selectedSlot = null;
    bookBtn.disabled = true;

    if (!doctorId || !date) {
      grid.innerHTML = '';
      hint.textContent = 'Select a doctor and date to see available slots';
      return;
    }

    hint.textContent = 'Loading availability...';
    grid.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';

    // Fetch existing appointments for this doctor on this date
    const dayStart = `${date}T00:00:00`;
    const dayEnd = `${date}T23:59:59`;
    const { data: existing } = await supabase
      .from('appointments')
      .select('appointment_date, booking_status')
      .eq('staff_id', doctorId)
      .gte('appointment_date', dayStart)
      .lte('appointment_date', dayEnd)
      .neq('booking_status', 'rejected');

    occupiedSlots = (existing || []).map(a => {
      const d = new Date(a.appointment_date);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    });

    const allSlots = generateTimeSlots();
    hint.textContent = `${allSlots.length - occupiedSlots.length} of ${allSlots.length} slots available`;

    grid.innerHTML = allSlots.map(slot => {
      const taken = occupiedSlots.includes(slot);
      return `<div class="time-slot ${taken ? 'unavailable' : ''}" data-slot="${slot}" ${taken ? 'title="Doctor already has an appointment at this time"' : ''}>${formatSlotLabel(slot)}</div>`;
    }).join('');

    // Click handlers for slots
    grid.querySelectorAll('.time-slot:not(.unavailable)').forEach(el => {
      el.addEventListener('click', () => {
        grid.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
        el.classList.add('selected');
        selectedSlot = el.dataset.slot;
        bookBtn.disabled = false;
      });
    });
  }

  doctorSelect.addEventListener('change', checkAvailability);
  dateInput.addEventListener('change', checkAvailability);

  // Book appointment
  bookBtn.addEventListener('click', async () => {
    if (!selectedSlot || !doctorSelect.value || !dateInput.value) return;

    if (!patientId) {
      showToast('error', 'Account Error', 'Your account is incomplete. Please log out and register again with a new email.');
      return;
    }

    bookBtn.disabled = true;
    bookBtn.innerHTML = '<div class="spinner"></div> Booking...';

    try {
      const appointmentDate = `${dateInput.value}T${selectedSlot}:00`;
      const doctorId = doctorSelect.value;
      const reason = document.getElementById('visit-reason')?.value?.trim() || null;
      const symptoms = document.getElementById('visit-symptoms')?.value?.trim() || null;

      // Create the appointment with pending status
      const { data: appt, error } = await supabase.from('appointments').insert({
        patient_id: patientId,
        staff_id: doctorId,
        appointment_date: appointmentDate,
        status: 'scheduled',
        booking_status: 'pending',
        booked_by_patient: true,
        reason: reason,
        symptoms: symptoms,
      }).select().single();

      if (error) throw error;

      // Get patient info for the notification
      const patient = account?.patients;
      const patientName = patient ? `${patient.first_name} ${patient.last_name}` : 'A patient';

      // Send notification to the doctor
      const { error: notifError } = await supabase.from('notifications').insert({
        staff_id: doctorId,
        type: 'appointment_request',
        title: 'New Appointment Request',
        message: `${patientName} has requested an appointment on ${new Date(appointmentDate).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${formatSlotLabel(selectedSlot)}.${symptoms ? ` Symptoms: ${symptoms}` : ''}`,
        data: {
          appointment_id: appt.id,
          patient_id: patientId,
          patient_name: patientName,
          appointment_date: appointmentDate,
          reason: reason,
          symptoms: symptoms,
        },
      });

      if (notifError) throw notifError;

      showToast('success', 'Appointment Requested!', 'Your appointment request has been sent to the doctor. You\'ll be notified when it\'s accepted.');
      router.navigate('/appointments');
    } catch (err) {
      showToast('error', 'Booking Failed', err.message);
    } finally {
      bookBtn.disabled = false;
      bookBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg> Book Appointment';
    }
  });
}
