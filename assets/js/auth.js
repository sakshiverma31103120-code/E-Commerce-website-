/* ============================================================
   ONLINE HUB — Auth JS (auth.js)
   Handles Login, Signup, Forgot Password, and Form Validation
   ============================================================ */

const Auth = (() => {

  function init() {
    // If logged in and on an auth page, redirect to dashboard
    if (Store.isLoggedIn() && isAuthPage()) {
      window.location.href = 'dashboard.html';
      return;
    }

    bindPasswordToggles();
    bindPasswordStrength();
    bindForms();
    bindOTPInputs();
  }

  function isAuthPage() {
    const path = window.location.pathname;
    return path.includes('login.html') || path.includes('signup.html') || path.includes('forgot-password.html');
  }

  function bindPasswordToggles() {
    document.querySelectorAll('.password-toggle').forEach(icon => {
      icon.addEventListener('click', () => {
        const input = icon.previousElementSibling;
        if (input.type === 'password') {
          input.type = 'text';
          icon.classList.replace('fa-eye', 'fa-eye-slash');
        } else {
          input.type = 'password';
          icon.classList.replace('fa-eye-slash', 'fa-eye');
        }
      });
    });
  }

  function bindPasswordStrength() {
    const passwordInput = document.getElementById('signup-password');
    const strengthBar = document.getElementById('strength-bar');
    const strengthText = document.getElementById('strength-text');

    if (passwordInput && strengthBar && strengthText) {
      passwordInput.addEventListener('input', () => {
        const val = passwordInput.value;
        let strength = 0;
        
        if (val.length > 5) strength += 1;
        if (val.length > 7) strength += 1;
        if (/[A-Z]/.test(val)) strength += 1;
        if (/[0-9]/.test(val)) strength += 1;
        if (/[^A-Za-z0-9]/.test(val)) strength += 1;

        let width = '0%';
        let color = 'transparent';
        let text = '';

        if (val.length === 0) {
          // Reset
        } else if (strength < 2) {
          width = '25%'; color = 'var(--color-error)'; text = 'Weak';
        } else if (strength < 4) {
          width = '50%'; color = 'var(--color-warning)'; text = 'Medium';
        } else if (strength < 5) {
          width = '75%'; color = '#84cc16'; text = 'Good';
        } else {
          width = '100%'; color = 'var(--color-success)'; text = 'Strong';
        }

        strengthBar.style.width = width;
        strengthBar.style.backgroundColor = color;
        strengthText.textContent = text;
      });
    }
  }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function setError(input, message) {
    input.classList.add('error');
    let errorEl = input.parentElement.querySelector('.error-message');
    if (!errorEl) {
      errorEl = document.createElement('span');
      errorEl.className = 'error-message';
      input.parentElement.appendChild(errorEl);
    }
    errorEl.textContent = message;
  }

  function clearError(input) {
    input.classList.remove('error');
    const errorEl = input.parentElement.querySelector('.error-message');
    if (errorEl) errorEl.remove();
  }

  function bindForms() {
    // Clear error on input
    document.querySelectorAll('.auth-input').forEach(input => {
      input.addEventListener('input', () => clearError(input));
    });

    // Login Form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email');
        const pass = document.getElementById('login-password');
        const btn = loginForm.querySelector('.auth-btn');
        let isValid = true;

        if (!validateEmail(email.value)) { setError(email, 'Please enter a valid email.'); isValid = false; }
        if (!pass.value) { setError(pass, 'Password is required.'); isValid = false; }

        if (!isValid) return;

        // Simulate Loading
        btn.disabled = true;
        btn.textContent = 'Logging in...';

        setTimeout(() => {
          const res = Store.loginUser(email.value.trim(), pass.value);
          if (res.success) {
            UI.toast('Welcome back!', 'success');
            window.location.href = 'dashboard.html';
          } else {
            UI.toast(res.error, 'error');
            btn.disabled = false;
            btn.textContent = 'Log In';
          }
        }, 800);
      });
    }

    // Signup Form
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
      signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name');
        const email = document.getElementById('signup-email');
        const pass = document.getElementById('signup-password');
        const btn = signupForm.querySelector('.auth-btn');
        let isValid = true;

        if (!name.value.trim()) { setError(name, 'Full name is required.'); isValid = false; }
        if (!validateEmail(email.value)) { setError(email, 'Please enter a valid email.'); isValid = false; }
        if (pass.value.length < 6) { setError(pass, 'Password must be at least 6 characters.'); isValid = false; }

        if (!isValid) return;

        btn.disabled = true;
        btn.textContent = 'Creating account...';

        setTimeout(() => {
          const res = Store.registerUser({
            name: name.value.trim(),
            email: email.value.trim(),
            password: pass.value
          });

          if (res.success) {
            UI.toast('Account created successfully!', 'success');
            Store.loginUser(email.value.trim(), pass.value); // auto login
            window.location.href = 'dashboard.html';
          } else {
            UI.toast(res.error, 'error');
            btn.disabled = false;
            btn.textContent = 'Create Account';
          }
        }, 1000);
      });
    }

    // Forgot Password Form (Step 1)
    const forgotForm = document.getElementById('forgot-form');
    if (forgotForm) {
      forgotForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('forgot-email');
        if (!validateEmail(email.value)) { setError(email, 'Please enter a valid email.'); return; }
        
        const btn = forgotForm.querySelector('.auth-btn');
        btn.disabled = true;
        btn.textContent = 'Sending...';

        setTimeout(() => {
          document.getElementById('step-email').style.display = 'none';
          document.getElementById('step-otp').style.display = 'block';
          UI.toast('OTP sent to your email', 'success');
        }, 1000);
      });
    }

    // OTP Form (Step 2)
    const otpForm = document.getElementById('otp-form');
    if (otpForm) {
      otpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = otpForm.querySelector('.auth-btn');
        btn.disabled = true;
        btn.textContent = 'Verifying...';

        setTimeout(() => {
          document.getElementById('step-otp').style.display = 'none';
          document.getElementById('step-reset').style.display = 'block';
        }, 1000);
      });
    }
    
    // Reset Password Form (Step 3)
    const resetForm = document.getElementById('reset-form');
    if (resetForm) {
      resetForm.addEventListener('submit', (e) => {
        e.preventDefault();
        UI.toast('Password reset successfully!', 'success');
        setTimeout(() => { window.location.href = 'login.html'; }, 1000);
      });
    }
  }

  function bindOTPInputs() {
    const inputs = document.querySelectorAll('.otp-input');
    if (inputs.length === 0) return;

    inputs.forEach((input, index) => {
      input.addEventListener('input', () => {
        if (input.value.length === 1 && index < inputs.length - 1) {
          inputs[index + 1].focus();
        }
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && input.value === '' && index > 0) {
          inputs[index - 1].focus();
        }
      });
    });
  }

  return { init };
})();

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', Auth.init);
} else {
  Auth.init();
}
