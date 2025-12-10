/**
 * StaticGuard - Client-side password protection for static sites
 */

import Guard from './guard.js';
import './styles.css';

const StaticGuard = {
  /**
   * Initialize StaticGuard with configuration
   * @param {Object} config - Configuration object
   * @param {string} config.passwordHash - SHA-256 hash of the password
   * @param {string} [config.salt] - Salt for password hashing
   * @param {string} [config.headerText] - Header text for the overlay
   * @param {string} [config.subheaderText] - Subheader text for the overlay
   * @param {string} [config.guardImage] - URL to guard image
   * @param {Object} [config.theme] - Theme customization
   * @param {string} [config.theme.primaryColor] - Primary color
   * @param {string} [config.theme.backgroundColor] - Background color
   * @param {string} [config.theme.textColor] - Text color
   * @param {string} [config.theme.errorColor] - Error color
   * @param {number} [config.maxAttempts] - Maximum password attempts
   * @param {number} [config.lockoutDuration] - Lockout duration in ms
   */
  init(config) {
    if (!config.passwordHash) {
      console.error('StaticGuard: passwordHash is required');
      return;
    }

    const guard = new Guard(config);
    guard.init();
  }
};

export default StaticGuard;
