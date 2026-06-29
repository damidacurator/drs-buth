export function showModal(title, content, footer = '') {
  let overlay = document.getElementById('modal-overlay');
  if (!overlay) { overlay = document.createElement('div'); overlay.id = 'modal-overlay'; document.body.appendChild(overlay); }
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3>${title}</h3><button class="modal-close" onclick="document.getElementById('modal-overlay').classList.remove('show')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>
      <div class="modal-body">${content}</div>
      ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
    </div>
  `;
  overlay.classList.add('show');
}

export function closeModal() {
  document.getElementById('modal-overlay')?.classList.remove('show');
}
