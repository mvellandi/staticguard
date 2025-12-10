class g {
  constructor(t) {
    var e, n, a, l, c, r, o, i, s;
    this.config = {
      passwordHash: t.passwordHash,
      salt: t.salt || "staticguard-default",
      headerText: t.headerText || "Protected Content",
      subheaderText: t.subheaderText || "Please enter the password to continue.",
      guardImage: t.guardImage || null,
      theme: {
        primaryColor: ((e = t.theme) == null ? void 0 : e.primaryColor) || "#8b4513",
        backgroundColor: ((n = t.theme) == null ? void 0 : n.backgroundColor) || "#faf8f6",
        pageBackgroundColor: ((a = t.theme) == null ? void 0 : a.pageBackgroundColor) || "#3e2723",
        imageBackgroundColor: ((l = t.theme) == null ? void 0 : l.imageBackgroundColor) || "#000000",
        borderColor: ((c = t.theme) == null ? void 0 : c.borderColor) || "#d4af37",
        textColor: ((r = t.theme) == null ? void 0 : r.textColor) || "#342e29",
        errorColor: ((o = t.theme) == null ? void 0 : o.errorColor) || "#991b1b",
        inputBorderColor: ((i = t.theme) == null ? void 0 : i.inputBorderColor) || "#d4d4d4",
        buttonHoverColor: ((s = t.theme) == null ? void 0 : s.buttonHoverColor) || "#704010"
      },
      maxAttempts: t.maxAttempts || 5,
      lockoutDuration: t.lockoutDuration || 3e5,
      // 5 minutes
      sessionKey: t.sessionKey || "staticguard_authenticated"
    }, this.attempts = 0, this.lockoutUntil = null;
  }
  /**
   * Initialize the guard - check auth and show overlay if needed
   */
  async init() {
    if (this.isAuthenticated()) {
      this.showPageContent();
      return;
    }
    if (this.isLockedOut()) {
      this.showOverlay(!0);
      return;
    }
    this.showOverlay(!1);
  }
  /**
   * Show page content (unhide body children)
   */
  showPageContent() {
    const t = document.body.children;
    for (let e = 0; e < t.length; e++)
      t[e].id !== "staticguard-overlay" && (t[e].style.visibility = "visible");
  }
  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return sessionStorage.getItem(this.config.sessionKey) === "true";
  }
  /**
   * Check if user is currently locked out
   */
  isLockedOut() {
    const t = sessionStorage.getItem("staticguard_lockout");
    return t ? (this.lockoutUntil = parseInt(t, 10), Date.now() < this.lockoutUntil ? !0 : (sessionStorage.removeItem("staticguard_lockout"), this.lockoutUntil = null, !1)) : !1;
  }
  /**
   * Set lockout
   */
  setLockout() {
    this.lockoutUntil = Date.now() + this.config.lockoutDuration, sessionStorage.setItem("staticguard_lockout", this.lockoutUntil.toString());
  }
  /**
   * Hash password with salt using SHA-256
   */
  async hashPassword(t) {
    const e = t + this.config.salt, n = new TextEncoder().encode(e), a = await crypto.subtle.digest("SHA-256", n);
    return Array.from(new Uint8Array(a)).map((c) => c.toString(16).padStart(2, "0")).join("");
  }
  /**
   * Verify password
   */
  async verifyPassword(t) {
    return await this.hashPassword(t) === this.config.passwordHash;
  }
  /**
   * Handle password submission
   */
  async handleSubmit(t) {
    return this.isLockedOut() ? {
      success: !1,
      error: "Too many attempts. Please try again later.",
      lockedOut: !0
    } : await this.verifyPassword(t) ? (sessionStorage.setItem(this.config.sessionKey, "true"), this.removeOverlay(), { success: !0 }) : (this.attempts++, this.attempts >= this.config.maxAttempts ? (this.setLockout(), {
      success: !1,
      error: "Too many attempts. Access locked for 5 minutes.",
      lockedOut: !0
    }) : {
      success: !1,
      error: `Incorrect password. ${this.config.maxAttempts - this.attempts} attempts remaining.`,
      lockedOut: !1
    });
  }
  /**
   * Show password overlay
   */
  showOverlay(t) {
    if (document.getElementById("staticguard-overlay"))
      return;
    const e = document.createElement("div");
    e.id = "staticguard-overlay", e.className = "staticguard-overlay";
    const n = document.createElement("div");
    if (n.className = "staticguard-container", this.config.guardImage) {
      const u = document.createElement("div");
      u.className = "staticguard-image-section";
      const d = document.createElement("img");
      d.src = this.config.guardImage, d.alt = "Guard", d.className = "staticguard-image", u.appendChild(d), n.appendChild(u);
    }
    const a = document.createElement("div");
    a.className = "staticguard-form-section";
    const l = document.createElement("h1");
    l.className = "staticguard-header", l.textContent = this.config.headerText;
    const c = document.createElement("p");
    c.className = "staticguard-subheader", c.textContent = this.config.subheaderText;
    const r = document.createElement("form");
    r.className = "staticguard-form";
    const o = document.createElement("input");
    o.type = "password", o.className = "staticguard-input", o.placeholder = "Enter password", o.id = "staticguard-password", o.setAttribute("aria-label", "Password"), o.disabled = t;
    const i = document.createElement("button");
    i.type = "submit", i.className = "staticguard-button", i.textContent = t ? "Locked" : "Enter", i.disabled = t;
    const s = document.createElement("div");
    s.className = "staticguard-error", s.id = "staticguard-error", s.setAttribute("role", "alert"), s.setAttribute("aria-live", "polite"), t && (s.textContent = "Too many attempts. Please try again later.", s.style.display = "block"), r.appendChild(o), r.appendChild(i), r.appendChild(s), a.appendChild(l), a.appendChild(c), a.appendChild(r), n.appendChild(a), e.appendChild(n), this.applyTheme(e), t || r.addEventListener("submit", async (u) => {
      u.preventDefault();
      const d = o.value, h = await this.handleSubmit(d);
      h.success ? (e.classList.add("staticguard-fade-out"), setTimeout(() => e.remove(), 300)) : (s.textContent = h.error, s.style.display = "block", r.classList.add("staticguard-shake"), setTimeout(() => r.classList.remove("staticguard-shake"), 500), h.lockedOut && (o.disabled = !0, i.disabled = !0, i.textContent = "Locked"));
    }), document.body.appendChild(e), setTimeout(() => {
      t || o.focus();
    }, 100);
  }
  /**
   * Apply theme colors
   */
  applyTheme(t) {
    console.log("StaticGuard: Applying theme", this.config.theme), console.log("StaticGuard: pageBackgroundColor =", this.config.theme.pageBackgroundColor), console.log("StaticGuard: imageBackgroundColor =", this.config.theme.imageBackgroundColor), t.style.setProperty("--sg-primary-color", this.config.theme.primaryColor), t.style.setProperty("--sg-background-color", this.config.theme.backgroundColor), t.style.setProperty("--sg-page-background-color", this.config.theme.pageBackgroundColor), t.style.setProperty("--sg-image-background-color", this.config.theme.imageBackgroundColor), t.style.setProperty("--sg-border-color", this.config.theme.borderColor), t.style.setProperty("--sg-text-color", this.config.theme.textColor), t.style.setProperty("--sg-error-color", this.config.theme.errorColor), t.style.setProperty("--sg-input-border-color", this.config.theme.inputBorderColor), t.style.setProperty("--sg-button-hover-color", this.config.theme.buttonHoverColor), console.log("StaticGuard: CSS variables set on overlay element"), console.log("StaticGuard: Computed overlay background =", getComputedStyle(t).backgroundColor), console.log("StaticGuard: CSS var --sg-page-background-color =", t.style.getPropertyValue("--sg-page-background-color"));
  }
  /**
   * Remove overlay
   */
  removeOverlay() {
    const t = document.getElementById("staticguard-overlay");
    t && (t.classList.add("staticguard-fade-out"), setTimeout(() => {
      t.remove(), this.showPageContent();
    }, 300));
  }
}
const p = {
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
  init(m) {
    if (!m.passwordHash) {
      console.error("StaticGuard: passwordHash is required");
      return;
    }
    new g(m).init();
  }
};
export {
  p as default
};
//# sourceMappingURL=staticguard.js.map
