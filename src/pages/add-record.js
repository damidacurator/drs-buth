import { supabase } from '../supabase.js';
import { getStaffProfile } from '../utils/auth.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { showToast } from '../components/toast.js';
import { router } from '../router.js';
import { formatName } from '../utils/format.js';

export async function renderAddRecordPage(params) {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();

  const { data: patient } = await supabase.from('patients').select('*').eq('id', params.id).single();
  const patientName = patient ? formatName(patient.first_name, patient.last_name) : 'Unknown';

  const header = renderHeader('Add Medical Record', [
    { label: 'Patients', href: '#/patients' },
    { label: patientName, href: `#/patient/${params.id}` },
    { label: 'New Record' },
  ]);

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div>
              <h2>New Medical Record</h2>
              <p>For patient: <strong>${patientName}</strong> — ${patient?.hospital_number || ''}</p>
            </div>
          </div>

          <form id="add-record-form" class="card" style="max-width:800px;">
            <div class="form-section">
              <div class="form-section-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>
                Record Details
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Record Type *</label>
                  <select name="record_type" class="form-select" required>
                    <option value="">Select type</option>
                    <option value="diagnosis">Diagnosis</option>
                    <option value="prescription">Prescription</option>
                    <option value="lab_result">Lab Result</option>
                    <option value="note">Clinical Note</option>
                    <option value="procedure">Procedure</option>
                    <option value="referral">Referral</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Title *</label>
                  <input type="text" name="title" class="form-input" placeholder="Brief title for the record" required />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Description / Details *</label>
                <textarea name="description" class="form-textarea" rows="6" placeholder="Enter detailed medical information, observations, prescriptions, test results, etc." required></textarea>
              </div>
            </div>

            <!-- Image/File Upload Section -->
            <div class="form-section">
              <div class="form-section-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                Medical Images & Attachments
              </div>
              <p style="font-size:var(--font-sm);color:var(--text-tertiary);margin-bottom:var(--space-lg);">
                Upload X-rays, scans, lab results, prescriptions, or any relevant medical images. Supports JPEG, PNG, WebP, GIF, and PDF (max 10MB each).
              </p>

              <div class="form-group">
                <label class="form-label">Image Category</label>
                <select name="image_category" class="form-select" id="image-category-select">
                  <option value="">No category (general attachment)</option>
                  <option value="xray">X-Ray</option>
                  <option value="ct_scan">CT Scan</option>
                  <option value="mri">MRI</option>
                  <option value="ultrasound">Ultrasound</option>
                  <option value="other_imaging">Other Imaging</option>
                </select>
              </div>
              
              <div class="file-upload-area" id="file-upload-area">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:40px;height:40px;color:var(--text-tertiary);">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                <div>
                  <p style="font-weight:600;color:var(--text-primary);">Click to upload or drag & drop</p>
                  <p style="font-size:var(--font-xs);color:var(--text-tertiary);">JPEG, PNG, WebP, GIF, PDF — Max 10MB per file</p>
                </div>
                <input type="file" id="file-input" multiple accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" style="display:none;" />
              </div>

              <div id="file-preview-list" class="file-preview-list"></div>
            </div>

            <div style="display:flex;gap:var(--space-lg);justify-content:flex-end;">
              <button type="button" class="btn btn-secondary" onclick="window.location.hash='/patient/${params.id}'">Cancel</button>
              <button type="submit" class="btn btn-primary btn-lg" id="submit-record-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
                Save Record
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();

  // File upload state
  let selectedFiles = [];

  // Click to upload
  const uploadArea = document.getElementById('file-upload-area');
  const fileInput = document.getElementById('file-input');
  
  uploadArea?.addEventListener('click', () => fileInput.click());
  
  // Drag & drop
  uploadArea?.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });
  uploadArea?.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
  });
  uploadArea?.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    addFiles(e.dataTransfer.files);
  });

  // File input change
  fileInput?.addEventListener('change', (e) => {
    addFiles(e.target.files);
    fileInput.value = ''; // reset so same file can be re-selected
  });

  function addFiles(fileList) {
    const MAX_FILES = 8;
    for (const file of fileList) {
      if (selectedFiles.length >= MAX_FILES) {
        showToast('warning', 'Limit Reached', `Maximum ${MAX_FILES} files allowed per record.`);
        break;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast('warning', 'File too large', `${file.name} exceeds 10MB limit.`);
        continue;
      }
      // Avoid duplicates
      if (selectedFiles.some(f => f.name === file.name && f.size === file.size)) continue;
      selectedFiles.push(file);
    }
    renderFilePreviews();
  }

  function removeFile(index) {
    selectedFiles.splice(index, 1);
    renderFilePreviews();
  }

  // Make removeFile accessible
  window._removeUploadFile = removeFile;

  function renderFilePreviews() {
    const container = document.getElementById('file-preview-list');
    if (selectedFiles.length === 0) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = selectedFiles.map((file, i) => {
      const isImage = file.type.startsWith('image/');
      const preview = isImage ? URL.createObjectURL(file) : null;
      const sizeKB = (file.size / 1024).toFixed(0);
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      const sizeStr = file.size > 1024 * 1024 ? `${sizeMB} MB` : `${sizeKB} KB`;

      return `
        <div class="file-preview-item">
          <div class="file-preview-thumb">
            ${isImage 
              ? `<img src="${preview}" alt="${file.name}" />` 
              : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:28px;height:28px;color:var(--accent-danger);"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M10 13h4"/><path d="M10 17h4"/></svg>`
            }
          </div>
          <div class="file-preview-info">
            <div class="file-preview-name">${file.name}</div>
            <div class="file-preview-size">${sizeStr} · ${file.type.split('/')[1]?.toUpperCase() || 'FILE'}</div>
          </div>
          <button type="button" class="file-preview-remove" onclick="window._removeUploadFile(${i})" title="Remove">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;
    }).join('');
  }

  /**
   * Compress and convert an image file to a base64 data URL.
   * Resizes to max 1400px on the longest side, JPEG at 80% quality.
   * PDFs are read as base64 data URLs with a 2MB limit.
   */
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      // For PDFs — read as-is
      if (file.type === 'application/pdf') {
        if (file.size > 2 * 1024 * 1024) {
          reject(new Error(`PDF "${file.name}" exceeds 2MB limit for direct storage.`));
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
        reader.readAsDataURL(file);
        return;
      }

      // For images — resize and compress
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const MAX_DIM = 1400;
          let width = img.width;
          let height = img.height;

          // Scale down if needed
          if (width > MAX_DIM || height > MAX_DIM) {
            if (width > height) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Compress to JPEG at 80% quality
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error(`Failed to process image ${file.name}`));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
      reader.readAsDataURL(file);
    });
  }

  // Form submission — convert files to base64 and store in JSONB (no Supabase Storage needed)
  document.getElementById('add-record-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());

    if (!data.record_type || !data.title || !data.description) {
      showToast('error', 'Missing Fields', 'Please fill in all required fields.');
      return;
    }

    const btn = document.getElementById('submit-record-btn');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner"></div> Processing...';

    try {
      const profile = await getStaffProfile();
      let attachments = [];

      // Process files — compress images and convert to base64 data URLs
      if (selectedFiles.length > 0) {
        btn.innerHTML = `<div class="spinner"></div> Processing ${selectedFiles.length} file(s)...`;
        
        for (let i = 0; i < selectedFiles.length; i++) {
          const file = selectedFiles[i];
          btn.innerHTML = `<div class="spinner"></div> Processing file ${i + 1}/${selectedFiles.length}...`;

          try {
            const dataUrl = await fileToBase64(file);
            const imageCategory = document.getElementById('image-category-select')?.value || '';

            attachments.push({
              name: file.name,
              url: dataUrl,
              type: file.type,
              size: file.size,
              image_category: imageCategory,
            });
          } catch (fileErr) {
            showToast('warning', 'Processing Warning', fileErr.message);
          }
        }
      }

      btn.innerHTML = '<div class="spinner"></div> Saving record...';

      // Insert medical record with base64 attachments stored in JSONB
      const { error } = await supabase.from('medical_records').insert({
        patient_id: params.id,
        staff_id: profile?.id,
        record_type: data.record_type,
        title: data.title,
        description: data.description,
        attachments: attachments.length > 0 ? attachments : [],
      });

      if (error) throw error;
      
      const fileMsg = attachments.length > 0 ? ` with ${attachments.length} attachment(s)` : '';
      showToast('success', 'Record Saved', `${data.title} has been added${fileMsg}.`);
      router.navigate(`/patient/${params.id}`);
    } catch (err) {
      showToast('error', 'Error', err.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
        Save Record
      `;
    }
  });
}
