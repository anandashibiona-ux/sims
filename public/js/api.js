(function (global) {
  const TOKEN_KEY =
    (global.SIMS_STORAGE_KEYS && global.SIMS_STORAGE_KEYS.TOKEN) || 'sims_token';

  class ApiError extends Error {
    constructor(message, status, errors) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.errors = errors || null;
    }
  }

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  function setToken(token) {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  }

  function clearToken() {
    sessionStorage.removeItem(TOKEN_KEY);
  }

  function getRoleHome(role) {
    if (role === 'admin') return '/admin.html';
    if (role === 'faculty') return '/faculty.html';
    return '/dashboard.html';
  }

  async function apiRequest(endpoint, options = {}) {
    const {
      method = 'GET',
      body = undefined,
      headers = {},
      skipAuthRedirect = false,
      signal = undefined,
    } = options;

    const requestHeaders = { ...headers };
    const token = getToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }

    let requestBody = body;
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    if (body !== undefined && !isFormData && typeof body !== 'string') {
      requestHeaders['Content-Type'] = 'application/json';
      requestBody = JSON.stringify(body);
    }

    const response = await fetch(endpoint, {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal,
    });

    if (response.status === 401 && !skipAuthRedirect) {
      clearToken();
      window.location.href = '/login.html';
      throw new ApiError('Session expired. Please log in again.', 401);
    }

    let payload = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json();
    }

    if (!response.ok) {
      const msg =
        (payload && payload.message) ||
        `Request failed with status ${response.status}`;
      const errs = (payload && payload.errors) || null;
      throw new ApiError(msg, response.status, errs);
    }

    return payload;
  }

  /**
   * Fetch a protected image/asset using Authorization header and return a Blob object URL.
   * Returns null when not found (404). Caller must revoke the URL when no longer needed.
   */
  async function fetchProtectedBlob(endpoint) {
    const token = getToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await fetch(endpoint, { headers });

    if (response.status === 401) {
      clearToken();
      window.location.href = '/login.html';
      return null;
    }

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new ApiError(`Failed to load protected resource (${response.status})`, response.status);
    }

    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  const photoCache = new Map();
  const photoInFlight = new Map();
  let photoCacheEpoch = 0;
  const MAX_PHOTO_CACHE = 80;

  /**
   * Fetch and cache a protected image Blob URL with request deduplication and bounded cache size.
   * Always returns a Promise resolving to a Blob URL string or null.
   */
  async function fetchCachedPhoto(endpoint) {
    if (!endpoint) return null;
    if (photoCache.has(endpoint)) {
      const url = photoCache.get(endpoint);
      photoCache.delete(endpoint);
      photoCache.set(endpoint, url);
      return url;
    }
    if (photoInFlight.has(endpoint)) {
      return photoInFlight.get(endpoint);
    }
    const reqEpoch = photoCacheEpoch;
    const req = fetchProtectedBlob(endpoint)
      .then((url) => {
        if (url) {
          if (reqEpoch !== photoCacheEpoch) {
            if (url.startsWith('blob:')) URL.revokeObjectURL(url);
            return null;
          }
          if (photoCache.size >= MAX_PHOTO_CACHE) {
            const oldestKey = photoCache.keys().next().value;
            const oldestUrl = photoCache.get(oldestKey);
            photoCache.delete(oldestKey);
            if (oldestUrl && oldestUrl.startsWith('blob:')) URL.revokeObjectURL(oldestUrl);
          }
          photoCache.set(endpoint, url);
        }
        return url;
      })
      .finally(() => {
        if (photoInFlight.get(endpoint) === req) {
          photoInFlight.delete(endpoint);
        }
      });
    photoInFlight.set(endpoint, req);
    return req;
  }

  function clearPhotoCache() {
    photoCacheEpoch += 1;
    photoInFlight.clear();
    photoCache.forEach((url) => {
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
    });
    photoCache.clear();
  }

  /**
   * Download a protected file (such as CSV export) using Authorization header.
   */
  async function downloadProtectedFile(endpoint, fallbackFilename) {
    const token = getToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await fetch(endpoint, { headers });

    if (response.status === 401) {
      clearToken();
      window.location.href = '/login.html';
      return;
    }

    if (!response.ok) {
      let msg = `Download failed (${response.status})`;
      const ct = response.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = await response.json();
        if (data && data.message) msg = data.message;
      }
      throw new ApiError(msg, response.status);
    }

    let filename = fallbackFilename || 'download.csv';
    const disposition = response.headers.get('content-disposition') || '';
    const match = /filename="?([^"]+)"?/i.exec(disposition);
    if (match && match[1]) {
      filename = match[1];
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function requireAuthAndRole(expectedRole) {
    const token = getToken();
    if (!token) {
      window.location.href = '/login.html';
      return null;
    }

    try {
      const result = await apiRequest('/api/auth/me');
      const user = result.data && result.data.user;
      if (!user) {
        clearToken();
        window.location.href = '/login.html';
        return null;
      }

      if (expectedRole && user.role !== expectedRole) {
        window.location.href = getRoleHome(user.role);
        return null;
      }

      return result.data;
    } catch (err) {
      if (err.status === 403) {
        clearToken();
        window.location.href = '/login.html';
      }
      throw err;
    }
  }

  async function performLogout() {
    try {
      await Promise.race([
        apiRequest('/api/auth/logout', { method: 'POST', skipAuthRedirect: true }),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    } catch (_) {
      // Stateless logout: ignore network errors and clear client token regardless
    } finally {
      clearToken();
      window.location.href = '/login.html';
    }
  }

  function showToast(message, type = 'info') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''}`;
    const msgSpan = document.createElement('span');
    msgSpan.className = 'toast-msg';
    msgSpan.textContent = message;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = '×';
    const bar = document.createElement('span');
    bar.className = 'toast-bar';
    toast.append(msgSpan, closeBtn, bar);
    container.appendChild(toast);

    requestAnimationFrame(() => {
      bar.classList.add('running');
    });

    let dismissed = false;
    let dismissTimer = null;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      clearTimeout(dismissTimer);
      toast.classList.add('toast-out');
      setTimeout(() => toast.remove(), 220);
    };

    const scheduleDismiss = (ms) => {
      clearTimeout(dismissTimer);
      dismissTimer = setTimeout(dismiss, ms);
    };

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dismiss();
    });
    toast.addEventListener('mouseenter', () => {
      clearTimeout(dismissTimer);
      bar.classList.add('paused');
    });
    toast.addEventListener('mouseleave', () => {
      bar.classList.remove('paused');
      scheduleDismiss(1800);
    });

    scheduleDismiss(3800);
  }

  function clearFieldErrors(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('.field-error').forEach((el) => {
      el.textContent = '';
    });
    rootEl.querySelectorAll('.input-invalid').forEach((el) => {
      el.classList.remove('input-invalid');
    });
  }

  function showFieldErrors(rootEl, errors) {
    if (!rootEl || !errors) return;
    Object.entries(errors).forEach(([field, msg]) => {
      const errEl = rootEl.querySelector(`[data-error-for="${field}"]`);
      if (errEl) {
        errEl.textContent = msg;
      }
      const inputEl = rootEl.querySelector(`[name="${field}"]`);
      if (inputEl) {
        inputEl.classList.add('input-invalid');
      }
    });
  }

  function setButtonLoading(btn, loading, loadingText, defaultText) {
    if (!btn) return;
    btn.disabled = loading;
    const labelEl = btn.querySelector('.btn-label');
    const existingSpinner = btn.querySelector('.btn-spinner');

    if (loading) {
      if (!existingSpinner) {
        const spinner = document.createElement('span');
        spinner.className = 'btn-spinner';
        spinner.setAttribute('aria-hidden', 'true');
        btn.insertBefore(spinner, btn.firstChild);
      }
      if (labelEl) {
        labelEl.textContent = loadingText;
      } else {
        btn.textContent = loadingText;
      }
    } else {
      if (existingSpinner) existingSpinner.remove();
      if (labelEl) {
        labelEl.textContent = defaultText;
      } else {
        btn.textContent = defaultText;
      }
    }
  }

  function formatDate(isoString) {
    if (!isoString) return '-';
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  global.CampusApi = {
    ApiError,
    getToken,
    setToken,
    clearToken,
    getRoleHome,
    apiRequest,
    fetchProtectedBlob,
    fetchCachedPhoto,
    clearPhotoCache,
    downloadProtectedFile,
    requireAuthAndRole,
    performLogout,
    showToast,
    clearFieldErrors,
    showFieldErrors,
    setButtonLoading,
    formatDate,
  };
})(window);
