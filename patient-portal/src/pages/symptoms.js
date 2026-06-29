import { supabase } from '../supabase.js';
import { getPatientAccount } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { formatDate, timeAgo } from '../utils/format.js';
import { router } from '../router.js';

const COMMON_SYMPTOMS = [
  'Fever', 'Headache', 'Cough', 'Sore Throat', 'Fatigue', 'Nausea',
  'Vomiting', 'Diarrhea', 'Body Aches', 'Chest Pain', 'Shortness of Breath',
  'Dizziness', 'Abdominal Pain', 'Back Pain', 'Joint Pain', 'Rash',
  'Runny Nose', 'Loss of Appetite', 'Insomnia', 'Swelling',
];

export async function renderSymptomsPage() {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();
  const header = renderHeader('Log Symptoms', [{ label: 'Symptoms' }]);
  const account = await getPatientAccount();
  const patientId = account?.patient_id;

  // Fetch recent symptom logs
  let logs = [];
  if (patientId) {
    const { data } = await supabase.from('symptom_logs').select('*').eq('patient_id', patientId).order('logged_at', { ascending: false }).limit(10);
    logs = data || [];
  }

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div><h2>Symptom Logger</h2><p>Track your symptoms to share with your doctor</p></div>
          </div>

          <div class="grid-2">
            <div class="card slide-up">
              <div class="card-header"><h3>Log New Symptoms</h3></div>
              <p style="font-size:var(--font-sm);color:var(--text-tertiary);margin-bottom:var(--space-lg);">Select symptoms and describe how you're feeling.</p>
              
              <div class="form-group">
                <label class="form-label">Select Symptoms</label>
                <div id="symptom-chips">
                  ${COMMON_SYMPTOMS.map(s => `<span class="symptom-chip" data-symptom="${s}">${s}</span>`).join('')}
                </div>
              </div>

              <div id="severity-controls" style="display:none;">
                <div class="form-group">
                  <label class="form-label">Severity for selected symptoms</label>
                  <div id="severity-list"></div>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Additional Details</label>
                <textarea class="form-textarea" id="symptom-description" rows="3" placeholder="Describe your symptoms in more detail, including when they started..."></textarea>
              </div>

              <button class="btn btn-primary btn-lg" id="save-symptoms-btn" style="width:100%;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
                Save Symptom Log
              </button>
            </div>

            <div class="card slide-up" style="animation-delay:100ms">
              <div class="card-header"><h3>Recent Logs</h3></div>
              ${logs.length > 0 ? logs.map(log => {
                const symptoms = log.symptoms || [];
                return `<div class="symptom-log-card">
                  <div class="symptom-log-header">
                    <span class="badge badge-maroon">${symptoms.length} symptom${symptoms.length !== 1 ? 's' : ''}</span>
                    <span class="symptom-log-date">${timeAgo(log.logged_at)}</span>
                  </div>
                  <div class="symptom-tags">${symptoms.map(s => `<span class="badge badge-${s.severity === 'severe' ? 'red' : s.severity === 'moderate' ? 'amber' : 'gray'}">${s.name}</span>`).join('')}</div>
                  ${log.description ? `<p style="font-size:var(--font-sm);color:var(--text-secondary);">${log.description}</p>` : ''}
                </div>`;
              }).join('') : '<div class="empty-state"><h3>No symptom logs yet</h3><p>Log your symptoms to track your health</p></div>'}
            </div>
          </div>
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();

  // Symptom selection logic
  let selectedSymptoms = {};

  document.querySelectorAll('.symptom-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const name = chip.dataset.symptom;
      if (selectedSymptoms[name]) {
        delete selectedSymptoms[name];
        chip.classList.remove('selected');
      } else {
        selectedSymptoms[name] = { name, severity: 'mild' };
        chip.classList.add('selected');
      }
      renderSeverityControls();
    });
  });

  function renderSeverityControls() {
    const container = document.getElementById('severity-controls');
    const list = document.getElementById('severity-list');
    const keys = Object.keys(selectedSymptoms);
    if (keys.length === 0) { container.style.display = 'none'; return; }
    container.style.display = 'block';
    list.innerHTML = keys.map(name => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-sm) 0;border-bottom:1px solid var(--border-light);">
        <span style="font-size:var(--font-sm);font-weight:600;">${name}</span>
        <select class="form-select severity-select" data-symptom="${name}" style="width:140px;height:32px;font-size:var(--font-xs);">
          <option value="mild" ${selectedSymptoms[name].severity === 'mild' ? 'selected' : ''}>Mild</option>
          <option value="moderate" ${selectedSymptoms[name].severity === 'moderate' ? 'selected' : ''}>Moderate</option>
          <option value="severe" ${selectedSymptoms[name].severity === 'severe' ? 'selected' : ''}>Severe</option>
        </select>
      </div>
    `).join('');

    list.querySelectorAll('.severity-select').forEach(sel => {
      sel.addEventListener('change', (e) => {
        selectedSymptoms[e.target.dataset.symptom].severity = e.target.value;
      });
    });
  }

  // Save
  document.getElementById('save-symptoms-btn')?.addEventListener('click', async () => {
    const symptoms = Object.values(selectedSymptoms);
    if (symptoms.length === 0) { showToast('warning', 'Select at least one symptom'); return; }

    const btn = document.getElementById('save-symptoms-btn');
    btn.disabled = true; btn.innerHTML = '<div class="spinner"></div> Saving...';

    try {
      const { error } = await supabase.from('symptom_logs').insert({
        patient_id: patientId,
        symptoms: symptoms,
        description: document.getElementById('symptom-description')?.value?.trim() || null,
      });
      if (error) throw error;
      showToast('success', 'Symptoms Logged', 'Your symptoms have been recorded.');
      router.navigate('/symptoms');
    } catch (err) {
      showToast('error', 'Error', err.message);
    } finally {
      btn.disabled = false; btn.textContent = 'Save Symptom Log';
    }
  });
}
