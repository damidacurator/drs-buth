import { supabase } from '../supabase.js';
import { getStaffProfile } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { showModal, closeModal } from '../components/modal.js';
import { formatName, formatDate, formatDateTime, getInitials, calculateAge, capitalize, formatRecordType, formatBP, formatVital, timeAgo } from '../utils/format.js';
import { router } from '../router.js';

export async function renderPatientProfile(params) {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();

  const { data: patient, error } = await supabase
    .from('patients')
    .select('*')
    .eq('id', params.id)
    .single();

  if (error || !patient) {
    app.innerHTML = `<div class="app-shell">${sidebar}<main class="main-content"><div class="page-content"><div class="empty-state"><h3>Patient not found</h3><p>${error?.message || 'This patient does not exist.'}</p><a href="#/patients" class="btn btn-primary" style="margin-top:var(--space-lg);">Back to Patients</a></div></div></main></div>`;
    return;
  }

  const header = renderHeader(formatName(patient.first_name, patient.last_name), [
    { label: 'Patients', href: '#/patients' },
    { label: formatName(patient.first_name, patient.last_name) },
  ]);

  // Fetch related data
  const [recordsRes, vitalsRes, allergiesRes, appointmentsRes] = await Promise.all([
    supabase.from('medical_records').select('*, staff_profiles(full_name)').eq('patient_id', params.id).order('created_at', { ascending: false }),
    supabase.from('vitals').select('*, staff_profiles(full_name)').eq('patient_id', params.id).order('recorded_at', { ascending: false }),
    supabase.from('allergies').select('*').eq('patient_id', params.id),
    supabase.from('appointments').select('*, staff_profiles(full_name)').eq('patient_id', params.id).order('appointment_date', { ascending: false }),
  ]);

  const records = recordsRes.data || [];
  const vitals = vitalsRes.data || [];
  const allergies = allergiesRes.data || [];
  const appointments = appointmentsRes.data || [];
  const latestVitals = vitals[0] || {};

  // Collect all imaging attachments from records, grouped by category
  const imagingCategories = {
    xray: { label: 'X-Ray', icon: '🦴', items: [] },
    ct_scan: { label: 'CT Scan', icon: '🧠', items: [] },
    mri: { label: 'MRI', icon: '🔬', items: [] },
    ultrasound: { label: 'Ultrasound', icon: '📡', items: [] },
    other_imaging: { label: 'Other Imaging', icon: '🏥', items: [] },
    uncategorized: { label: 'Uncategorized', icon: '📎', items: [] },
  };

  records.forEach(r => {
    const attachments = r.attachments || [];
    attachments.forEach(a => {
      if (a.type && a.type.startsWith('image/')) {
        const cat = a.image_category && imagingCategories[a.image_category]
          ? a.image_category
          : 'uncategorized';
        imagingCategories[cat].items.push({
          ...a,
          record_title: r.title,
          record_type: r.record_type,
          record_date: r.created_at,
          staff_name: r.staff_profiles?.full_name || 'Staff',
        });
      }
    });
  });

  const totalImages = Object.values(imagingCategories).reduce((sum, c) => sum + c.items.length, 0);

  const badgeColor = { mild: 'amber', moderate: 'purple', severe: 'red' };
  const recordColors = { diagnosis: 'cyan', prescription: 'green', lab_result: 'purple', note: 'gray', procedure: 'amber', referral: 'red' };

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <!-- Profile Header -->
          <div class="profile-header slide-up">
            <div class="profile-avatar">
              ${patient.photo_url ? `<img src="${patient.photo_url}" alt="Photo" />` : getInitials(formatName(patient.first_name, patient.last_name))}
            </div>
            <div class="profile-info">
              <h2 class="profile-name">${formatName(patient.first_name, patient.last_name)}</h2>
              <div style="display:flex;align-items:center;gap:var(--space-sm);flex-wrap:wrap;">
                <span class="badge badge-cyan">${patient.hospital_number}</span>
                ${allergies.length > 0 ? `<span class="badge badge-red">⚠ ${allergies.length} Allerg${allergies.length > 1 ? 'ies' : 'y'}</span>` : ''}
              </div>
              <div class="profile-meta">
                <div class="profile-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  ${calculateAge(patient.date_of_birth)} years old
                </div>
                <div class="profile-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  ${capitalize(patient.gender || '—')}
                </div>
                ${patient.blood_group ? `<div class="profile-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2c0 0-8 8.5-8 13a8 8 0 0 0 16 0c0-4.5-8-13-8-13z"/></svg>
                  ${patient.blood_group} ${patient.genotype ? `/ ${patient.genotype}` : ''}
                </div>` : ''}
                ${patient.phone ? `<div class="profile-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12 12 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12 12 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>
                  ${patient.phone}
                </div>` : ''}
              </div>
            </div>
            <div class="profile-actions">
              <button class="btn btn-primary" id="add-record-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Add Record
              </button>
              <button class="btn btn-secondary" id="add-vitals-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                Vitals
              </button>
            </div>
          </div>

          <!-- Tabs -->
          <div class="tabs" id="profile-tabs">
            <button class="tab active" data-tab="overview">Overview</button>
            <button class="tab" data-tab="records">Medical Records (${records.length})</button>
            <button class="tab" data-tab="imaging">Imaging (${totalImages})</button>
            <button class="tab" data-tab="vitals">Vitals (${vitals.length})</button>
            <button class="tab" data-tab="appointments">Appointments (${appointments.length})</button>
          </div>

          <!-- Tab Content -->
          <div id="tab-content">
            <!-- Overview Tab -->
            <div class="tab-panel active" id="panel-overview">
              <div class="grid-2">
                <div class="card">
                  <div class="card-header"><h3>Personal Details</h3></div>
                  <div class="profile-details-grid">
                    <div class="profile-detail"><span class="profile-detail-label">Date of Birth</span><span class="profile-detail-value">${formatDate(patient.date_of_birth)}</span></div>
                    <div class="profile-detail"><span class="profile-detail-label">Gender</span><span class="profile-detail-value">${capitalize(patient.gender || '—')}</span></div>
                    <div class="profile-detail"><span class="profile-detail-label">Blood Group</span><span class="profile-detail-value">${patient.blood_group || '—'}</span></div>
                    <div class="profile-detail"><span class="profile-detail-label">Genotype</span><span class="profile-detail-value">${patient.genotype || '—'}</span></div>
                    <div class="profile-detail"><span class="profile-detail-label">Marital Status</span><span class="profile-detail-value">${capitalize(patient.marital_status || '—')}</span></div>
                    <div class="profile-detail"><span class="profile-detail-label">Religion</span><span class="profile-detail-value">${patient.religion || '—'}</span></div>
                    <div class="profile-detail"><span class="profile-detail-label">Occupation</span><span class="profile-detail-value">${patient.occupation || '—'}</span></div>
                    <div class="profile-detail"><span class="profile-detail-label">Nationality</span><span class="profile-detail-value">${patient.nationality || '—'}</span></div>
                    <div class="profile-detail"><span class="profile-detail-label">State of Origin</span><span class="profile-detail-value">${patient.state_of_origin || '—'}</span></div>
                    <div class="profile-detail"><span class="profile-detail-label">LGA</span><span class="profile-detail-value">${patient.lga || '—'}</span></div>
                  </div>
                </div>
                <div style="display:flex;flex-direction:column;gap:var(--space-xl);">
                  <div class="card">
                    <div class="card-header"><h3>Contact</h3></div>
                    <div class="profile-details-grid">
                      <div class="profile-detail"><span class="profile-detail-label">Phone</span><span class="profile-detail-value">${patient.phone || '—'}</span></div>
                      <div class="profile-detail"><span class="profile-detail-label">Email</span><span class="profile-detail-value">${patient.email || '—'}</span></div>
                    </div>
                    <div class="profile-detail" style="margin-top:var(--space-lg);"><span class="profile-detail-label">Address</span><span class="profile-detail-value">${patient.address || '—'}</span></div>
                  </div>
                  <div class="card">
                    <div class="card-header"><h3>Next of Kin</h3></div>
                    <div class="profile-details-grid">
                      <div class="profile-detail"><span class="profile-detail-label">Name</span><span class="profile-detail-value">${patient.next_of_kin_name || '—'}</span></div>
                      <div class="profile-detail"><span class="profile-detail-label">Phone</span><span class="profile-detail-value">${patient.next_of_kin_phone || '—'}</span></div>
                      <div class="profile-detail"><span class="profile-detail-label">Relationship</span><span class="profile-detail-value">${patient.next_of_kin_relationship || '—'}</span></div>
                    </div>
                  </div>
                  <div class="card">
                    <div class="card-header"><h3>Allergies</h3>
                      <button class="btn btn-ghost btn-sm" id="add-allergy-btn">+ Add</button>
                    </div>
                    ${allergies.length > 0 ? allergies.map(a => `
                      <div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-sm) 0;border-bottom:1px solid var(--border-light);">
                        <div>
                          <strong style="font-size:var(--font-sm);">${a.allergen}</strong>
                          ${a.reaction ? `<div style="font-size:var(--font-xs);color:var(--text-tertiary);">${a.reaction}</div>` : ''}
                        </div>
                        <span class="badge badge-${badgeColor[a.severity] || 'gray'}">${capitalize(a.severity || 'unknown')}</span>
                      </div>
                    `).join('') : '<p style="font-size:var(--font-sm);color:var(--text-tertiary);">No known allergies</p>'}
                  </div>
                </div>
              </div>

              <!-- Latest Vitals -->
              ${vitals.length > 0 ? `
              <div class="card" style="margin-top:var(--space-xl);">
                <div class="card-header"><h3>Latest Vitals</h3><span style="font-size:var(--font-xs);color:var(--text-tertiary);">${timeAgo(latestVitals.recorded_at)}</span></div>
                <div class="vitals-grid">
                  <div class="vital-card"><div class="vital-card-value">${formatBP(latestVitals.blood_pressure_systolic, latestVitals.blood_pressure_diastolic).replace(' mmHg','')}</div><div class="vital-card-label">Blood Pressure</div><div class="vital-card-unit">mmHg</div></div>
                  <div class="vital-card"><div class="vital-card-value">${latestVitals.heart_rate ?? '—'}</div><div class="vital-card-label">Heart Rate</div><div class="vital-card-unit">bpm</div></div>
                  <div class="vital-card"><div class="vital-card-value">${latestVitals.temperature ?? '—'}</div><div class="vital-card-label">Temperature</div><div class="vital-card-unit">°C</div></div>
                  <div class="vital-card"><div class="vital-card-value">${latestVitals.weight ?? '—'}</div><div class="vital-card-label">Weight</div><div class="vital-card-unit">kg</div></div>
                  <div class="vital-card"><div class="vital-card-value">${latestVitals.oxygen_saturation ?? '—'}</div><div class="vital-card-label">SpO₂</div><div class="vital-card-unit">%</div></div>
                  <div class="vital-card"><div class="vital-card-value">${latestVitals.respiratory_rate ?? '—'}</div><div class="vital-card-label">Resp Rate</div><div class="vital-card-unit">/min</div></div>
                </div>
              </div>` : ''}
            </div>

            <!-- Records Tab -->
            <div class="tab-panel" id="panel-records" style="display:none;">
              ${records.length > 0 ? records.map(r => {
                const attachments = r.attachments || [];
                const images = attachments.filter(a => a.type && a.type.startsWith('image/'));
                const pdfs = attachments.filter(a => a.type === 'application/pdf');
                return `
                <div class="record-card">
                  <div class="record-card-header">
                    <span class="badge badge-${recordColors[r.record_type] || 'gray'}">${formatRecordType(r.record_type)}</span>
                    <span class="record-card-date">${formatDateTime(r.created_at)}</span>
                  </div>
                  <div class="record-card-title">${r.title}</div>
                  <div class="record-card-body">${r.description || 'No details provided.'}</div>
                  ${attachments.length > 0 ? `
                    <div class="attachment-gallery">
                      ${images.map((a, idx) => `
                        <div class="attachment-thumb viewable-image" title="${a.name}">
                          <img src="${a.url}" alt="${a.name}" loading="lazy" />
                        </div>
                      `).join('')}
                      ${pdfs.map(a => `
                        <div class="attachment-thumb" onclick="window.open('${a.url}','_blank')" title="${a.name}">
                          <div class="pdf-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M10 13h4"/><path d="M10 17h4"/></svg>
                            <span>${a.name}</span>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                    <div class="attachment-count">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                      ${attachments.length} attachment${attachments.length !== 1 ? 's' : ''}
                    </div>
                  ` : ''}
                  <div class="record-card-footer">
                    <span>By ${r.staff_profiles?.full_name || 'Staff'}</span>
                  </div>
                </div>
              `}).join('') : `
                <div class="empty-state">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>
                  <h3>No medical records</h3>
                  <p>Click "Add Record" to create the first entry</p>
                </div>
              `}
            </div>

            <!-- Imaging Tab -->
            <div class="tab-panel" id="panel-imaging" style="display:none;">
              ${totalImages > 0 ? Object.entries(imagingCategories).filter(([, cat]) => cat.items.length > 0).map(([key, cat]) => `
                <div class="imaging-category-section">
                  <div class="imaging-category-header">
                    <span class="imaging-category-icon">${cat.icon}</span>
                    <h3 class="imaging-category-title">${cat.label}</h3>
                    <span class="badge badge-cyan">${cat.items.length}</span>
                  </div>
                  <div class="imaging-gallery">
                    ${cat.items.map(img => `
                      <div class="imaging-card viewable-image" title="${img.name}">
                        <div class="imaging-card-image">
                          <img src="${img.url}" alt="${img.name}" loading="lazy" />
                        </div>
                        <div class="imaging-card-info">
                          <div class="imaging-card-name">${img.name}</div>
                          <div class="imaging-card-meta">${img.record_title} · ${formatDate(img.record_date)}</div>
                          <div class="imaging-card-staff">By ${img.staff_name}</div>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('') : `
                <div class="empty-state">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                  <h3>No medical images</h3>
                  <p>Upload images when adding a medical record. You can categorize them as X-Ray, CT Scan, MRI, Ultrasound, etc.</p>
                </div>
              `}
            </div>

            <!-- Vitals Tab -->
            <div class="tab-panel" id="panel-vitals" style="display:none;">
              ${vitals.length > 0 ? vitals.map(v => `
                <div class="record-card">
                  <div class="record-card-header">
                    <span class="badge badge-green">Vitals</span>
                    <span class="record-card-date">${formatDateTime(v.recorded_at)}</span>
                  </div>
                  <div class="vitals-grid" style="margin-top:var(--space-md);">
                    <div class="vital-card"><div class="vital-card-value">${formatBP(v.blood_pressure_systolic, v.blood_pressure_diastolic).replace(' mmHg','')}</div><div class="vital-card-label">BP</div></div>
                    <div class="vital-card"><div class="vital-card-value">${v.heart_rate ?? '—'}</div><div class="vital-card-label">HR</div></div>
                    <div class="vital-card"><div class="vital-card-value">${v.temperature ?? '—'}</div><div class="vital-card-label">Temp</div></div>
                    <div class="vital-card"><div class="vital-card-value">${v.weight ?? '—'}</div><div class="vital-card-label">Weight</div></div>
                    <div class="vital-card"><div class="vital-card-value">${v.oxygen_saturation ?? '—'}</div><div class="vital-card-label">SpO₂</div></div>
                  </div>
                  ${v.notes ? `<div class="record-card-body" style="margin-top:var(--space-md);">${v.notes}</div>` : ''}
                  <div class="record-card-footer"><span>By ${v.staff_profiles?.full_name || 'Staff'}</span></div>
                </div>
              `).join('') : '<div class="empty-state"><h3>No vitals recorded</h3></div>'}
            </div>

            <!-- Appointments Tab -->
            <div class="tab-panel" id="panel-appointments" style="display:none;">
              ${appointments.length > 0 ? appointments.map(a => {
                const d = new Date(a.appointment_date);
                const statusColors = { scheduled: 'cyan', completed: 'green', cancelled: 'red', no_show: 'amber' };
                return `
                  <div class="appointment-card">
                    <div class="appointment-date">
                      <div class="day">${d.getDate()}</div>
                      <div class="month">${d.toLocaleString('en', { month: 'short' })}</div>
                    </div>
                    <div class="appointment-info">
                      <div class="time">${d.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}</div>
                      ${a.reason ? `<div class="reason">${a.reason}</div>` : ''}
                      <div style="font-size:var(--font-xs);color:var(--text-tertiary);margin-top:var(--space-xs);">Dr. ${a.staff_profiles?.full_name || 'Staff'}</div>
                    </div>
                    <span class="badge badge-${statusColors[a.status] || 'gray'}">${capitalize(a.status)}</span>
                  </div>
                `;
              }).join('') : '<div class="empty-state"><h3>No appointments</h3></div>'}
            </div>
          </div>
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();
  setupProfileEvents(params.id, patient);
}

function setupProfileEvents(patientId, patient) {
  // Tab switching
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');
      tab.classList.add('active');
      document.getElementById(`panel-${tab.dataset.tab}`).style.display = 'block';
    });
  });

  // Add Record button
  document.getElementById('add-record-btn')?.addEventListener('click', () => {
    router.navigate(`/add-record/${patientId}`);
  });

  // Add Vitals button
  document.getElementById('add-vitals-btn')?.addEventListener('click', () => {
    showVitalsModal(patientId);
  });

  // Add Allergy button
  document.getElementById('add-allergy-btn')?.addEventListener('click', () => {
    showAllergyModal(patientId);
  });

  // Image lightbox — handles both regular URLs and base64 data URLs
  document.querySelectorAll('.viewable-image').forEach(el => {
    el.addEventListener('click', () => {
      const img = el.querySelector('img');
      if (!img) return;
      showImageLightbox(img.src, img.alt || 'Medical Image');
    });
  });
}

/**
 * Show a fullscreen lightbox for viewing medical images.
 * Works with both regular URLs and base64 data URLs.
 */
function showImageLightbox(src, alt) {
  // Remove existing lightbox if any
  document.getElementById('image-lightbox')?.remove();

  const lightbox = document.createElement('div');
  lightbox.id = 'image-lightbox';
  lightbox.className = 'image-lightbox';
  lightbox.innerHTML = `
    <div class="image-lightbox-backdrop"></div>
    <div class="image-lightbox-content">
      <button class="image-lightbox-close" title="Close">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
      <img src="${src}" alt="${alt}" />
      <div class="image-lightbox-caption">${alt}</div>
    </div>
  `;

  document.body.appendChild(lightbox);

  // Animate in
  requestAnimationFrame(() => lightbox.classList.add('show'));

  // Close handlers
  const closeLightbox = () => {
    lightbox.classList.remove('show');
    setTimeout(() => lightbox.remove(), 200);
  };
  lightbox.querySelector('.image-lightbox-backdrop').addEventListener('click', closeLightbox);
  lightbox.querySelector('.image-lightbox-close').addEventListener('click', closeLightbox);
  document.addEventListener('keydown', function escHandler(e) {
    if (e.key === 'Escape') {
      closeLightbox();
      document.removeEventListener('keydown', escHandler);
    }
  });
}

async function showVitalsModal(patientId) {
  const content = `
    <form id="vitals-form">
      <div class="form-row">
        <div class="form-group"><label class="form-label">Systolic BP</label><input type="number" name="blood_pressure_systolic" class="form-input" placeholder="mmHg" /></div>
        <div class="form-group"><label class="form-label">Diastolic BP</label><input type="number" name="blood_pressure_diastolic" class="form-input" placeholder="mmHg" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Heart Rate</label><input type="number" name="heart_rate" class="form-input" placeholder="bpm" /></div>
        <div class="form-group"><label class="form-label">Temperature</label><input type="number" name="temperature" class="form-input" step="0.1" placeholder="°C" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Weight</label><input type="number" name="weight" class="form-input" step="0.1" placeholder="kg" /></div>
        <div class="form-group"><label class="form-label">Height</label><input type="number" name="height" class="form-input" step="0.1" placeholder="cm" /></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">SpO₂</label><input type="number" name="oxygen_saturation" class="form-input" step="0.1" placeholder="%" /></div>
        <div class="form-group"><label class="form-label">Respiratory Rate</label><input type="number" name="respiratory_rate" class="form-input" placeholder="/min" /></div>
      </div>
      <div class="form-group"><label class="form-label">Notes</label><textarea name="notes" class="form-textarea" rows="2" placeholder="Any observations..."></textarea></div>
    </form>
  `;
  const footer = `
    <button class="btn btn-secondary" onclick="document.getElementById('modal-overlay').classList.remove('show')">Cancel</button>
    <button class="btn btn-primary" id="save-vitals-btn">Save Vitals</button>
  `;
  showModal('Record Vital Signs', content, footer);

  setTimeout(() => {
    document.getElementById('save-vitals-btn')?.addEventListener('click', async () => {
      const form = document.getElementById('vitals-form');
      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());

      // Convert numeric fields
      for (const key of Object.keys(data)) {
        if (data[key] === '') { data[key] = null; }
        else if (key !== 'notes') { data[key] = parseFloat(data[key]); }
      }

      // Calculate BMI
      if (data.weight && data.height) {
        data.bmi = parseFloat((data.weight / ((data.height / 100) ** 2)).toFixed(1));
      }

      const profile = await getStaffProfile();
      data.patient_id = patientId;
      data.staff_id = profile?.id;

      const { error } = await supabase.from('vitals').insert(data);
      if (error) {
        showToast('error', 'Error', error.message);
        return;
      }
      showToast('success', 'Vitals Recorded');
      closeModal();
      router.navigate(`/patient/${patientId}`);
    });
  }, 100);
}

async function showAllergyModal(patientId) {
  const content = `
    <form id="allergy-form">
      <div class="form-group"><label class="form-label">Allergen *</label><input type="text" name="allergen" class="form-input" placeholder="e.g., Penicillin" required /></div>
      <div class="form-group"><label class="form-label">Reaction</label><input type="text" name="reaction" class="form-input" placeholder="e.g., Rash, Swelling" /></div>
      <div class="form-group"><label class="form-label">Severity</label>
        <select name="severity" class="form-select"><option value="mild">Mild</option><option value="moderate">Moderate</option><option value="severe">Severe</option></select>
      </div>
    </form>
  `;
  const footer = `
    <button class="btn btn-secondary" onclick="document.getElementById('modal-overlay').classList.remove('show')">Cancel</button>
    <button class="btn btn-primary" id="save-allergy-btn">Save Allergy</button>
  `;
  showModal('Add Allergy', content, footer);

  setTimeout(() => {
    document.getElementById('save-allergy-btn')?.addEventListener('click', async () => {
      const form = document.getElementById('allergy-form');
      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());

      if (!data.allergen?.trim()) {
        showToast('warning', 'Enter the allergen name');
        return;
      }

      data.patient_id = patientId;
      if (!data.reaction) data.reaction = null;

      const { error } = await supabase.from('allergies').insert(data);
      if (error) {
        showToast('error', 'Error', error.message);
        return;
      }
      showToast('success', 'Allergy Added');
      closeModal();
      router.navigate(`/patient/${patientId}`);
    });
  }, 100);
}
