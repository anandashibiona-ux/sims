document.addEventListener('DOMContentLoaded', () => {
  const {
    apiRequest,
    clearFieldErrors,
    showFieldErrors,
    setButtonLoading,
    showToast,
  } = window.CampusApi;
  const { wirePasswordToggle, wirePasswordMeter, triggerShake } = window.CampusUI;

  const form = document.getElementById('registerForm');
  const alertBox = document.getElementById('registerAlert');
  const successBanner = document.getElementById('registerSuccessBanner');
  const submitBtn = document.getElementById('registerSubmitBtn');

  const pwInput = document.getElementById('password');
  const confirmInput = document.getElementById('confirmPassword');

  wirePasswordToggle(pwInput, document.getElementById('toggleRegPwBtn'));
  wirePasswordToggle(confirmInput, document.getElementById('toggleRegConfirmBtn'));
  wirePasswordMeter(pwInput, 'pwStrengthBox', 'pwStrengthLabel', [
    'ruleLength',
    'ruleLetter',
    'ruleNumber',
    'ruleBonus',
  ]);

  function validateForm() {
    const values = {
      name: form.name.value.trim(),
      email: form.email.value.trim().toLowerCase(),
      registrationNo: form.registrationNo.value.trim().toUpperCase(),
      department: form.department.value.trim(),
      year: form.year.value.trim(),
      phone: form.phone.value.trim(),
      address: form.address.value.trim(),
      password: form.password.value,
      confirmPassword: form.confirmPassword.value,
    };

    const errors = {};

    if (values.name.length < 2 || values.name.length > 100) {
      errors.name = 'Full name must be between 2 and 100 characters';
    }
    if (
      !values.email ||
      values.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
    ) {
      errors.email = 'Please enter a valid email address (max 254 chars)';
    }
    if (!/^[A-Za-z0-9/-]{3,30}$/.test(values.registrationNo)) {
      errors.registrationNo =
        'Registration number must be 3–30 characters (letters, digits, -, /)';
    }
    if (values.department.length < 2 || values.department.length > 100) {
      errors.department = 'Department must be between 2 and 100 characters';
    } else if (values.department.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.department)) {
      errors.department = 'Please enter a department name, not an email address';
    } else if (!/[A-Za-z]/.test(values.department)) {
      errors.department = 'Department must include letters (e.g. Computer Science)';
    }
    if (!/^[1-6]$/.test(values.year)) {
      errors.year = 'Please select an academic year between 1 and 6';
    }
    if (!/^\+?\d{7,15}$/.test(values.phone)) {
      errors.phone = 'Phone must be 7–15 digits with an optional leading +';
    }
    if (values.address.length > 300) {
      errors.address = 'Address cannot exceed 300 characters';
    }
    if (values.password.length < 8 || values.password.length > 72) {
      errors.password = 'Password must be between 8 and 72 characters';
    } else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
      errors.password = 'Password must include at least one letter and one number';
    }
    if (values.confirmPassword !== values.password) {
      errors.confirmPassword = 'Passwords do not match';
    }

    return { values, errors };
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFieldErrors(form);
    alertBox.classList.add('hidden');
    alertBox.textContent = '';

    const { values, errors } = validateForm();
    if (Object.keys(errors).length > 0) {
      showFieldErrors(form, errors);
      triggerShake(form);
      return;
    }

    setButtonLoading(
      submitBtn,
      true,
      'Creating Account...',
      'Register Student Account'
    );

    try {
      await apiRequest('/api/auth/register', {
        method: 'POST',
        body: {
          ...values,
          year: Number.parseInt(values.year, 10),
        },
        skipAuthRedirect: true,
      });

      successBanner.textContent =
        'Student account created successfully! Redirecting to sign in...';
      successBanner.classList.remove('hidden');
      showToast('Registration successful! Please sign in.', 'success');
      setTimeout(() => {
        window.location.href = '/login.html';
      }, 900);
    } catch (err) {
      if (err.errors) {
        showFieldErrors(form, err.errors);
      }
      alertBox.textContent = err.message || 'Registration failed.';
      alertBox.classList.remove('hidden');
    } finally {
      setButtonLoading(
        submitBtn,
        false,
        'Creating Account...',
        'Register Student Account'
      );
    }
  });
});
