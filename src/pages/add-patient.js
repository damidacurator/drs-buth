import { supabase } from '../supabase.js';
import { getStaffProfile } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { router } from '../router.js';
import { validateRequired, showFieldErrors, clearFieldErrors } from '../utils/validation.js';

export async function renderAddPatientPage() {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();
  const header = renderHeader('Add Patient', [
    { label: 'Patients', href: '#/patients' },
    { label: 'New Patient', href: '#/add-patient' },
  ]);

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div>
              <h2>Register New Patient</h2>
              <p>Enter the patient's biodata and personal information</p>
            </div>
          </div>

          <form id="add-patient-form" class="card" style="max-width:900px;">
            <!-- Personal Information -->
            <div class="form-section">
              <div class="form-section-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                Personal Information
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">First Name *</label>
                  <input type="text" name="first_name" class="form-input" placeholder="e.g., John" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Last Name *</label>
                  <input type="text" name="last_name" class="form-input" placeholder="e.g., Doe" required />
                </div>
              </div>
              <div class="form-row-3">
                <div class="form-group">
                  <label class="form-label">Date of Birth *</label>
                  <input type="date" name="date_of_birth" class="form-input" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Gender *</label>
                  <select name="gender" class="form-select" required>
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Marital Status</label>
                  <select name="marital_status" class="form-select">
                    <option value="">Select</option>
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="divorced">Divorced</option>
                    <option value="widowed">Widowed</option>
                  </select>
                </div>
              </div>
              <div class="form-row-3">
                <div class="form-group">
                  <label class="form-label">Blood Group</label>
                  <select name="blood_group" class="form-select">
                    <option value="">Select</option>
                    <option value="A+">A+</option><option value="A-">A-</option>
                    <option value="B+">B+</option><option value="B-">B-</option>
                    <option value="AB+">AB+</option><option value="AB-">AB-</option>
                    <option value="O+">O+</option><option value="O-">O-</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Genotype</label>
                  <select name="genotype" class="form-select">
                    <option value="">Select</option>
                    <option value="AA">AA</option>
                    <option value="AS">AS</option>
                    <option value="SS">SS</option>
                    <option value="AC">AC</option>
                    <option value="SC">SC</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Religion</label>
                  <input type="text" name="religion" class="form-input" placeholder="e.g., Christian" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Occupation</label>
                  <input type="text" name="occupation" class="form-input" placeholder="e.g., Engineer" />
                </div>
                <div class="form-group">
                  <label class="form-label">Nationality</label>
                  <input type="text" name="nationality" class="form-input" value="Nigerian" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">State of Origin</label>
                  <input type="text" name="state_of_origin" class="form-input" placeholder="e.g., Lagos" />
                </div>
                <div class="form-group">
                  <label class="form-label">LGA</label>
                  <input type="text" name="lga" class="form-input" placeholder="Local Government Area" />
                </div>
              </div>
            </div>

            <!-- Contact Information -->
            <div class="form-section">
              <div class="form-section-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>
                Contact Information
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Phone Number</label>
                  <input type="tel" name="phone" class="form-input" placeholder="e.g., 08012345678" />
                </div>
                <div class="form-group">
                  <label class="form-label">Email</label>
                  <input type="email" name="email" class="form-input" placeholder="patient@email.com" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Address</label>
                <textarea name="address" class="form-textarea" rows="2" placeholder="Full residential address"></textarea>
              </div>
            </div>

            <!-- Next of Kin -->
            <div class="form-section">
              <div class="form-section-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
                Next of Kin / Emergency Contact
              </div>
              <div class="form-row-3">
                <div class="form-group">
                  <label class="form-label">Full Name</label>
                  <input type="text" name="next_of_kin_name" class="form-input" placeholder="Emergency contact name" />
                </div>
                <div class="form-group">
                  <label class="form-label">Phone</label>
                  <input type="tel" name="next_of_kin_phone" class="form-input" placeholder="e.g., 08012345678" />
                </div>
                <div class="form-group">
                  <label class="form-label">Relationship</label>
                  <input type="text" name="next_of_kin_relationship" class="form-input" placeholder="e.g., Spouse, Parent" />
                </div>
              </div>
            </div>

            <!-- Submit -->
            <div style="display: flex; gap: var(--space-lg); justify-content: flex-end;">
              <button type="button" class="btn btn-secondary" onclick="window.location.hash='/patients'">Cancel</button>
              <button type="submit" class="btn btn-primary btn-lg" id="submit-patient-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
                Register Patient
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();

  // Form submission
  document.getElementById('add-patient-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors();

    const form = e.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    // Validate required
    const errors = validateRequired(data, [
      { name: 'first_name', label: 'First name' },
      { name: 'last_name', label: 'Last name' },
      { name: 'date_of_birth', label: 'Date of birth' },
      { name: 'gender', label: 'Gender' },
    ]);

    if (Object.keys(errors).length > 0) {
      showFieldErrors(errors);
      showToast('error', 'Validation Error', 'Please fill in all required fields.');
      return;
    }

    const btn = document.getElementById('submit-patient-btn');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner"></div> Registering...';

    try {
      const profile = await getStaffProfile();

      // Generate hospital number
      const { count } = await supabase.from('patients').select('id', { count: 'exact', head: true });
      const hospitalNumber = 'BUTH-' + String((count || 0) + 1).padStart(6, '0');

      const patientData = {
        ...data,
        hospital_number: hospitalNumber,
        registered_by: profile?.id,
      };

      // Remove empty strings
      for (const key of Object.keys(patientData)) {
        if (patientData[key] === '') patientData[key] = null;
      }

      const { data: patient, error } = await supabase
        .from('patients')
        .insert(patientData)
        .select()
        .single();

      if (error) throw error;

      showToast('success', 'Patient Registered', `${data.first_name} ${data.last_name} — ${hospitalNumber}`);
      router.navigate(`/patient/${patient.id}`);
    } catch (err) {
      showToast('error', 'Registration Failed', err.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Register Patient';
    }
  });
}
