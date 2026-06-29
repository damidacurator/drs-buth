/**
 * Validate an email address
 */
export function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

/**
 * Validate required fields in a form data object
 */
export function validateRequired(data, fields) {
  const errors = {};
  for (const field of fields) {
    const value = data[field.name];
    if (!value || (typeof value === 'string' && !value.trim())) {
      errors[field.name] = `${field.label} is required`;
    }
  }
  return errors;
}

/**
 * Validate phone number (Nigerian format)
 */
export function validatePhone(phone) {
  if (!phone) return true; // optional
  const re = /^(\+234|0)[0-9]{10}$/;
  return re.test(phone.replace(/\s/g, ''));
}

/**
 * Validate password strength
 */
export function validatePassword(password) {
  if (!password || password.length < 6) {
    return 'Password must be at least 6 characters';
  }
  return null;
}

/**
 * Check if date is in the past
 */
export function isDateInPast(dateStr) {
  return new Date(dateStr) < new Date();
}

/**
 * Check if date is in the future
 */
export function isDateInFuture(dateStr) {
  return new Date(dateStr) > new Date();
}

/**
 * Get form data as an object from a form element
 */
export function getFormData(formElement) {
  const formData = new FormData(formElement);
  const data = {};
  for (const [key, value] of formData.entries()) {
    data[key] = value;
  }
  return data;
}

/**
 * Show validation errors on form fields
 */
export function showFieldErrors(errors) {
  // Clear previous errors
  document.querySelectorAll('.field-error').forEach(el => el.remove());
  document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));

  for (const [fieldName, message] of Object.entries(errors)) {
    const input = document.querySelector(`[name="${fieldName}"]`);
    if (input) {
      input.classList.add('input-error');
      const errorEl = document.createElement('span');
      errorEl.className = 'field-error';
      errorEl.textContent = message;
      input.parentNode.appendChild(errorEl);
    }
  }
}

/**
 * Clear all field errors
 */
export function clearFieldErrors() {
  document.querySelectorAll('.field-error').forEach(el => el.remove());
  document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
}
