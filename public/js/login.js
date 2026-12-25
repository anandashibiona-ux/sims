document.addEventListener('DOMContentLoaded', () => {
  const {
    apiRequest,
    setToken,
    getRoleHome,
    clearFieldErrors,
    showFieldErrors,
    setButtonLoading,
  } = window.CampusApi;
  const { wirePasswordToggle, triggerShake } = window.CampusUI;

  const form = document.getElementById('loginForm');
  const alertBox = document.getElementById('loginAlert');
  const successBanner = document.getElementById('loginSuccessBanner');
  const submitBtn = document.getElementById('loginSubmitBtn');
  const passwordInput = document.getElementById('password');
  const toggleBtn = document.getElementById('togglePasswordBtn');
  const forgotPwBtn = document.getElementById('forgotPwBtn');
  const forgotPwBox = document.getElementById('forgotPwBox');

  wirePasswordToggle(passwordInput, toggleBtn);

  if (forgotPwBtn && forgotPwBox) {
    forgotPwBtn.addEventListener('click', () => {
      const hidden = forgotPwBox.classList.toggle('hidden');
      forgotPwBtn.setAttribute('aria-expanded', String(!hidden));
    });
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('passwordChanged') === '1' && successBanner) {
    successBanner.textContent =
      'Password updated successfully. Please sign in with your new password.';
    successBanner.classList.remove('hidden');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(form);
    alertBox.classList.add('hidden');
    alertBox.textContent = '';

    const email = form.email.value.trim();
    const password = form.password.value;
    const errors = {};

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      errors.email = 'Enter a valid email address';
    }
    if (!password) {
      errors.password = 'Password is required';
    }

    if (Object.keys(errors).length > 0) {
      showFieldErrors(form, errors);
      triggerShake(form);
      return;
    }

    setButtonLoading(submitBtn, true, 'Signing in...', 'Sign In');
    try {
      const result = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email, password },
        skipAuthRedirect: true,
      });

      const { token, redirectTo, user } = result.data || {};
      if (!token) {
        throw new Error('Authentication token was not returned');
      }

      setToken(token);
      window.location.href = redirectTo || getRoleHome(user && user.role);
    } catch (err) {
      if (err.errors) {
        showFieldErrors(form, err.errors);
      }
      alertBox.textContent = err.message || 'Sign in failed.';
      alertBox.classList.remove('hidden');
    } finally {
      setButtonLoading(submitBtn, false, 'Signing in...', 'Sign In');
    }
  });
});
