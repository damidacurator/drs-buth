/**
 * Modal dialog system
 */
export function showModal(title, content, footer = '') {
  const overlay = document.getElementById('modal-overlay');
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>${title}</h3>
        <button class="modal-close" id="modal-close-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="modal-body">${content}</div>
      ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
    </div>
  `;
  overlay.classList.add('show');

  // Close handlers
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
}

export function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  overlay.classList.remove('show');
  overlay.innerHTML = '';
}

/**
 * Confirm dialog
 */
export function confirmDialog(title, message) {
  return new Promise((resolve) => {
    const content = `<p style="color: var(--text-secondary); font-size: var(--font-sm);">${message}</p>`;
    const footer = `
      <button class="btn btn-secondary" id="confirm-cancel">Cancel</button>
      <button class="btn btn-danger" id="confirm-ok">Confirm</button>
    `;
    showModal(title, content, footer);

    setTimeout(() => {
      document.getElementById('confirm-cancel')?.addEventListener('click', () => {
        closeModal();
        resolve(false);
      });
      document.getElementById('confirm-ok')?.addEventListener('click', () => {
        closeModal();
        resolve(true);
      });
    }, 50);
  });
}
