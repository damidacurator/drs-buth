import { supabase } from '../supabase.js';
import { renderSidebar } from '../components/sidebar.js';
import { renderHeader, setupHeaderEvents } from '../components/header.js';
import { formatName, formatDate, getInitials, calculateAge, capitalize } from '../utils/format.js';
import { router } from '../router.js';

export async function renderPatientsPage(params = {}) {
  const app = document.getElementById('app');
  const sidebar = await renderSidebar();
  const header = renderHeader('Patients', [{ label: 'Patients', href: '#/patients' }]);
  const initialSearch = params.searchQuery || '';

  app.innerHTML = `
    <div class="app-shell">
      ${sidebar}
      <main class="main-content">
        ${header}
        <div class="page-content fade-in">
          <div class="page-header">
            <div>
              <h2>Patient Directory</h2>
              <p>Manage and search all registered patients</p>
            </div>
            <button class="btn btn-primary" id="add-patient-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Add Patient
            </button>
          </div>

          <div class="data-table-wrapper slide-up">
            <div class="table-toolbar">
              <div class="table-search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" placeholder="Search by name or hospital number..." id="patient-search" value="${initialSearch}" />
              </div>
              <div class="table-filters">
                <select class="form-select" id="filter-gender" style="width:130px;height:36px;font-size:var(--font-xs);">
                  <option value="">All Genders</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
                <select class="form-select" id="filter-blood" style="width:140px;height:36px;font-size:var(--font-xs);">
                  <option value="">All Blood Groups</option>
                  <option value="A+">A+</option><option value="A-">A-</option>
                  <option value="B+">B+</option><option value="B-">B-</option>
                  <option value="AB+">AB+</option><option value="AB-">AB-</option>
                  <option value="O+">O+</option><option value="O-">O-</option>
                </select>
              </div>
            </div>
            <table class="data-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Hospital No.</th>
                  <th>Age</th>
                  <th>Gender</th>
                  <th>Blood Group</th>
                  <th>Phone</th>
                  <th>Registered</th>
                  <th></th>
                </tr>
              </thead>
              <tbody id="patients-tbody">
                <tr><td colspan="8"><div class="loading-overlay"><div class="spinner"></div><span>Loading patients...</span></div></td></tr>
              </tbody>
            </table>
            <div class="table-pagination" id="patients-pagination"></div>
          </div>
        </div>
      </main>
    </div>
  `;

  setupHeaderEvents();
  document.getElementById('add-patient-btn')?.addEventListener('click', () => router.navigate('/add-patient'));

  // Load patients
  let currentPage = 1;
  const pageSize = 15;
  let searchTerm = initialSearch;
  let genderFilter = '';
  let bloodFilter = '';

  async function loadPatients() {
    const tbody = document.getElementById('patients-tbody');
    const from = (currentPage - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase.from('patients').select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (searchTerm) {
      query = query.or(`first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,hospital_number.ilike.%${searchTerm}%`);
    }
    if (genderFilter) query = query.eq('gender', genderFilter);
    if (bloodFilter) query = query.eq('blood_group', bloodFilter);

    const { data: patients, count, error } = await query;

    if (error) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><h3>Error loading patients</h3><p>${error.message}</p></div></td></tr>`;
      return;
    }

    if (!patients || patients.length === 0) {
      tbody.innerHTML = `
        <tr><td colspan="8">
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            <h3>No patients found</h3>
            <p>${searchTerm ? 'Try adjusting your search' : 'Register your first patient to get started'}</p>
          </div>
        </td></tr>
      `;
      document.getElementById('patients-pagination').innerHTML = '';
      return;
    }

    tbody.innerHTML = patients.map(p => `
      <tr class="patient-row" data-id="${p.id}" style="cursor:pointer;">
        <td>
          <div class="patient-cell">
            <div class="patient-avatar">${getInitials(formatName(p.first_name, p.last_name))}</div>
            <div>
              <div class="patient-name">${formatName(p.first_name, p.last_name)}</div>
              <div class="patient-id">${p.email || '—'}</div>
            </div>
          </div>
        </td>
        <td><span class="badge badge-cyan">${p.hospital_number}</span></td>
        <td>${calculateAge(p.date_of_birth)}</td>
        <td>${capitalize(p.gender || '—')}</td>
        <td>${p.blood_group || '—'}</td>
        <td>${p.phone || '—'}</td>
        <td>${formatDate(p.created_at)}</td>
        <td>
          <button class="btn btn-ghost btn-sm view-patient-btn" data-id="${p.id}">View</button>
        </td>
      </tr>
    `).join('');

    // Pagination
    const totalPages = Math.ceil((count || 0) / pageSize);
    document.getElementById('patients-pagination').innerHTML = `
      <span>Showing ${from + 1}-${Math.min(to + 1, count || 0)} of ${count || 0}</span>
      <div class="table-pagination-buttons">
        <button class="btn btn-secondary btn-sm" id="prev-page" ${currentPage <= 1 ? 'disabled' : ''}>Previous</button>
        <button class="btn btn-secondary btn-sm" id="next-page" ${currentPage >= totalPages ? 'disabled' : ''}>Next</button>
      </div>
    `;

    // Row click handlers
    document.querySelectorAll('.patient-row').forEach(row => {
      row.addEventListener('click', () => router.navigate(`/patient/${row.dataset.id}`));
    });
    document.getElementById('prev-page')?.addEventListener('click', () => { currentPage--; loadPatients(); });
    document.getElementById('next-page')?.addEventListener('click', () => { currentPage++; loadPatients(); });
  }

  // Search + Filter listeners
  let searchTimeout;
  document.getElementById('patient-search')?.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      searchTerm = e.target.value.trim();
      currentPage = 1;
      loadPatients();
    }, 300);
  });

  document.getElementById('filter-gender')?.addEventListener('change', (e) => {
    genderFilter = e.target.value;
    currentPage = 1;
    loadPatients();
  });

  document.getElementById('filter-blood')?.addEventListener('change', (e) => {
    bloodFilter = e.target.value;
    currentPage = 1;
    loadPatients();
  });

  loadPatients();
}
