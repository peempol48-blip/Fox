/**
 * Restaurant Ordering System - Main JavaScript
 * ระบบสั่งอาหาร A la Carte
 */

// ==================== Global Functions ====================

/**
 * แสดง Toast Notification
 * @param {string} message - ข้อความที่จะแสดง
 * @param {string} type - ประเภท (success, danger, warning, info)
 */
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast-notification alert alert-${type} alert-dismissible fade show`;
  toast.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  document.body.appendChild(toast);

  // Auto remove after 3 seconds
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 150);
  }, 3000);
}

/**
 * แสดง Loading Overlay
 */
function showLoading() {
  const overlay = document.createElement('div');
  overlay.id = 'loadingOverlay';
  overlay.className = 'loading-overlay';
  overlay.innerHTML = `
    <div class="text-center">
      <div class="spinner-border text-primary" style="width: 3rem; height: 3rem;" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-3 text-primary fw-bold">กำลังโหลด...</p>
    </div>
  `;
  document.body.appendChild(overlay);
}

/**
 * ซ่อน Loading Overlay
 */
function hideLoading() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) {
    overlay.remove();
  }
}

/**
 * Format ราคา
 * @param {number} price - ราคา
 * @returns {string} - ราคาที่ format แล้ว
 */
function formatPrice(price) {
  return '฿' + Number(price).toLocaleString('th-TH');
}

/**
 * Confirm Dialog
 * @param {string} message - ข้อความ
 * @returns {boolean}
 */
function confirmAction(message) {
  return confirm(message);
}

// ==================== Cart Functions ====================

/**
 * อัปเดตจำนวนในตะกร้า (แสดงบน navbar)
 */
async function updateCartBadge() {
  try {
    const response = await fetch('/api/cart');
    const data = await response.json();

    const badges = document.querySelectorAll('.cart-badge');
    badges.forEach(badge => {
      if (data.count > 0) {
        badge.textContent = data.count;
        badge.style.display = 'inline';
      } else {
        badge.style.display = 'none';
      }
    });
  } catch (error) {
    console.error('Error updating cart badge:', error);
  }
}

// ==================== Form Validation ====================

/**
 * ตรวจสอบ form ก่อน submit
 * @param {HTMLFormElement} form - form element
 * @returns {boolean}
 */
function validateForm(form) {
  const requiredFields = form.querySelectorAll('[required]');
  let isValid = true;

  requiredFields.forEach(field => {
    if (!field.value.trim()) {
      field.classList.add('is-invalid');
      isValid = false;
    } else {
      field.classList.remove('is-invalid');
    }
  });

  if (!isValid) {
    showToast('กรุณากรอกข้อมูลให้ครบถ้วน', 'danger');
  }

  return isValid;
}

// ==================== Event Listeners ====================

document.addEventListener('DOMContentLoaded', function() {
  // Add fade-in animation to main content
  const main = document.querySelector('main');
  if (main) {
    main.classList.add('fade-in');
  }

  // Handle form validation
  const forms = document.querySelectorAll('form[data-validate]');
  forms.forEach(form => {
    form.addEventListener('submit', function(e) {
      if (!validateForm(this)) {
        e.preventDefault();
      }
    });
  });

  // Handle number inputs (prevent negative values)
  const numberInputs = document.querySelectorAll('input[type="number"]');
  numberInputs.forEach(input => {
    input.addEventListener('input', function() {
      if (this.value < 0) this.value = 0;
      if (this.max && this.value > parseInt(this.max)) {
        this.value = this.max;
      }
    });
  });

  // Handle image error (fallback to placeholder)
  const images = document.querySelectorAll('img[data-fallback]');
  images.forEach(img => {
    img.addEventListener('error', function() {
      this.src = this.dataset.fallback || '/images/placeholder.jpg';
    });
  });

  // Auto-dismiss alerts after 5 seconds
  const alerts = document.querySelectorAll('.alert-dismissible');
  alerts.forEach(alert => {
    setTimeout(() => {
      const closeBtn = alert.querySelector('.btn-close');
      if (closeBtn) closeBtn.click();
    }, 5000);
  });
});

// ==================== Utility Functions ====================

/**
 * Debounce function
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Get query parameter
 */
function getQueryParam(name) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(name);
}

/**
 * Set query parameter
 */
function setQueryParam(name, value) {
  const url = new URL(window.location);
  url.searchParams.set(name, value);
  window.history.pushState({}, '', url);
}

// ==================== AJAX Helper ====================

/**
 * Fetch wrapper with error handling
 */
async function apiRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }

    return data;
  } catch (error) {
    console.error('API Request Error:', error);
    showToast(error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ', 'danger');
    throw error;
  }
}

// ==================== Export ====================

// Make functions globally available
window.showToast = showToast;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.formatPrice = formatPrice;
window.confirmAction = confirmAction;
window.apiRequest = apiRequest;
