/**
 * StaticGuard - Core password protection logic
 */

class Guard {
  constructor(config) {
    this.config = {
      passwordHash: config.passwordHash,
      salt: config.salt || 'staticguard-default',
      headerText: config.headerText || 'Protected Content',
      subheaderText: config.subheaderText || 'Please enter the password to continue.',
      guardImage: config.guardImage || null,
      theme: {
        primaryColor: config.theme?.primaryColor || '#8b4513',
        backgroundColor: config.theme?.backgroundColor || '#faf8f6',
        pageBackgroundColor: config.theme?.pageBackgroundColor || '#3e2723',
        imageBackgroundColor: config.theme?.imageBackgroundColor || '#000000',
        borderColor: config.theme?.borderColor || '#d4af37',
        textColor: config.theme?.textColor || '#342e29',
        errorColor: config.theme?.errorColor || '#991b1b',
        inputBorderColor: config.theme?.inputBorderColor || '#d4d4d4',
        buttonHoverColor: config.theme?.buttonHoverColor || '#704010'
      },
      maxAttempts: config.maxAttempts || 5,
      lockoutDuration: config.lockoutDuration || 300000, // 5 minutes
      sessionKey: config.sessionKey || 'staticguard_authenticated'
    };

    this.attempts = 0;
    this.lockoutUntil = null;
  }

  /**
   * Initialize the guard - check auth and show overlay if needed
   */
  async init() {
    // Check if already authenticated
    if (this.isAuthenticated()) {
      // Show the page content
      this.showPageContent();
      return;
    }

    // Check if locked out
    if (this.isLockedOut()) {
      this.showOverlay(true);
      return;
    }

    // Show password overlay
    this.showOverlay(false);
  }

  /**
   * Show page content (unhide body children)
   */
  showPageContent() {
    const children = document.body.children;
    for (let i = 0; i < children.length; i++) {
      if (children[i].id !== 'staticguard-overlay') {
        children[i].style.visibility = 'visible';
      }
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return sessionStorage.getItem(this.config.sessionKey) === 'true';
  }

  /**
   * Check if user is currently locked out
   */
  isLockedOut() {
    const lockout = sessionStorage.getItem('staticguard_lockout');
    if (!lockout) return false;

    this.lockoutUntil = parseInt(lockout, 10);
    if (Date.now() < this.lockoutUntil) {
      return true;
    }

    // Lockout expired, clear it
    sessionStorage.removeItem('staticguard_lockout');
    this.lockoutUntil = null;
    return false;
  }

  /**
   * Set lockout
   */
  setLockout() {
    this.lockoutUntil = Date.now() + this.config.lockoutDuration;
    sessionStorage.setItem('staticguard_lockout', this.lockoutUntil.toString());
  }

  /**
   * Hash password with salt using SHA-256
   */
  async hashPassword(password) {
    const text = password + this.config.salt;
    const msgBuffer = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Verify password
   */
  async verifyPassword(password) {
    const hash = await this.hashPassword(password);
    return hash === this.config.passwordHash;
  }

  /**
   * Handle password submission
   */
  async handleSubmit(password) {
    // Check lockout
    if (this.isLockedOut()) {
      return {
        success: false,
        error: 'Too many attempts. Please try again later.',
        lockedOut: true
      };
    }

    // Verify password
    const isValid = await this.verifyPassword(password);

    if (isValid) {
      // Success - set session and remove overlay
      sessionStorage.setItem(this.config.sessionKey, 'true');
      this.removeOverlay();
      return { success: true };
    } else {
      // Failed attempt
      this.attempts++;

      if (this.attempts >= this.config.maxAttempts) {
        this.setLockout();
        return {
          success: false,
          error: 'Too many attempts. Access locked for 5 minutes.',
          lockedOut: true
        };
      }

      return {
        success: false,
        error: `Incorrect password. ${this.config.maxAttempts - this.attempts} attempts remaining.`,
        lockedOut: false
      };
    }
  }

  /**
   * Show password overlay
   */
  showOverlay(isLockedOut) {
    // Check if overlay already exists
    if (document.getElementById('staticguard-overlay')) {
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'staticguard-overlay';
    overlay.className = 'staticguard-overlay';

    const container = document.createElement('div');
    container.className = 'staticguard-container';

    // Left side - Image
    if (this.config.guardImage) {
      const imageSection = document.createElement('div');
      imageSection.className = 'staticguard-image-section';
      const img = document.createElement('img');
      img.src = this.config.guardImage;
      img.alt = 'Guard';
      img.className = 'staticguard-image';
      imageSection.appendChild(img);
      container.appendChild(imageSection);
    }

    // Right side - Form
    const formSection = document.createElement('div');
    formSection.className = 'staticguard-form-section';

    const header = document.createElement('h1');
    header.className = 'staticguard-header';
    header.textContent = this.config.headerText;

    const subheader = document.createElement('p');
    subheader.className = 'staticguard-subheader';
    subheader.textContent = this.config.subheaderText;

    const form = document.createElement('form');
    form.className = 'staticguard-form';

    const input = document.createElement('input');
    input.type = 'password';
    input.className = 'staticguard-input';
    input.placeholder = 'Enter password';
    input.id = 'staticguard-password';
    input.setAttribute('aria-label', 'Password');
    input.disabled = isLockedOut;

    const button = document.createElement('button');
    button.type = 'submit';
    button.className = 'staticguard-button';
    button.textContent = isLockedOut ? 'Locked' : 'Enter';
    button.disabled = isLockedOut;

    const errorDiv = document.createElement('div');
    errorDiv.className = 'staticguard-error';
    errorDiv.id = 'staticguard-error';
    errorDiv.setAttribute('role', 'alert');
    errorDiv.setAttribute('aria-live', 'polite');

    if (isLockedOut) {
      errorDiv.textContent = 'Too many attempts. Please try again later.';
      errorDiv.style.display = 'block';
    }

    form.appendChild(input);
    form.appendChild(button);
    form.appendChild(errorDiv);

    formSection.appendChild(header);
    formSection.appendChild(subheader);
    formSection.appendChild(form);

    container.appendChild(formSection);
    overlay.appendChild(container);

    // Apply theme
    this.applyTheme(overlay);

    // Add event listener
    if (!isLockedOut) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const password = input.value;
        const result = await this.handleSubmit(password);

        if (result.success) {
          overlay.classList.add('staticguard-fade-out');
          setTimeout(() => overlay.remove(), 300);
        } else {
          errorDiv.textContent = result.error;
          errorDiv.style.display = 'block';
          form.classList.add('staticguard-shake');
          setTimeout(() => form.classList.remove('staticguard-shake'), 500);

          if (result.lockedOut) {
            input.disabled = true;
            button.disabled = true;
            button.textContent = 'Locked';
          }
        }
      });
    }

    document.body.appendChild(overlay);

    // Focus input after animation
    setTimeout(() => {
      if (!isLockedOut) {
        input.focus();
      }
    }, 100);
  }

  /**
   * Apply theme colors
   */
  applyTheme(overlay) {
    console.log('StaticGuard: Applying theme', this.config.theme);
    console.log('StaticGuard: pageBackgroundColor =', this.config.theme.pageBackgroundColor);
    console.log('StaticGuard: imageBackgroundColor =', this.config.theme.imageBackgroundColor);

    overlay.style.setProperty('--sg-primary-color', this.config.theme.primaryColor);
    overlay.style.setProperty('--sg-background-color', this.config.theme.backgroundColor);
    overlay.style.setProperty('--sg-page-background-color', this.config.theme.pageBackgroundColor);
    overlay.style.setProperty('--sg-image-background-color', this.config.theme.imageBackgroundColor);
    overlay.style.setProperty('--sg-border-color', this.config.theme.borderColor);
    overlay.style.setProperty('--sg-text-color', this.config.theme.textColor);
    overlay.style.setProperty('--sg-error-color', this.config.theme.errorColor);
    overlay.style.setProperty('--sg-input-border-color', this.config.theme.inputBorderColor);
    overlay.style.setProperty('--sg-button-hover-color', this.config.theme.buttonHoverColor);

    console.log('StaticGuard: CSS variables set on overlay element');
    console.log('StaticGuard: Computed overlay background =', getComputedStyle(overlay).backgroundColor);
    console.log('StaticGuard: CSS var --sg-page-background-color =', overlay.style.getPropertyValue('--sg-page-background-color'));
  }

  /**
   * Remove overlay
   */
  removeOverlay() {
    const overlay = document.getElementById('staticguard-overlay');
    if (overlay) {
      overlay.classList.add('staticguard-fade-out');
      setTimeout(() => {
        overlay.remove();
        // Show the page content
        this.showPageContent();
      }, 300);
    }
  }
}

export default Guard;
