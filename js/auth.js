(function () {
  "use strict";

  function escapeHtml(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]; }); }

  function ensureModal() {
    if (document.getElementById("auth-modal")) return;
    var modal = document.createElement("div");
    modal.id = "auth-modal";
    modal.className = "modal-backdrop centered";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = '<div class="modal-dialog auth-modal-dialog"><div class="drawer-header"><h3 id="auth-modal-title">Citizen Account</h3><button type="button" class="drawer-close" id="auth-close" aria-label="Close">&times;</button></div><div class="auth-tabs"><button type="button" class="auth-tab active" data-auth-tab="login">Login</button><button type="button" class="auth-tab" data-auth-tab="register">Register</button></div><form id="auth-form" class="auth-form"><div class="form-group" id="auth-name-wrap" style="display:none"><label class="form-label" for="auth-name">Name</label><input class="form-control" id="auth-name" autocomplete="name"></div><div class="form-group"><label class="form-label" for="auth-email">Email</label><input class="form-control" id="auth-email" type="email" autocomplete="email" required></div><div class="form-group"><label class="form-label" for="auth-password">Password</label><input class="form-control" id="auth-password" type="password" minlength="6" autocomplete="current-password" required></div><div id="auth-error" class="notice-box notice-warn" style="display:none"></div><button type="submit" class="btn btn-primary auth-submit" id="auth-submit">Login</button></form></div>';
    document.body.appendChild(modal);

    modal.querySelector("#auth-close").addEventListener("click", close);
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    modal.querySelectorAll("[data-auth-tab]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var mode = tab.getAttribute("data-auth-tab");
        modal.querySelectorAll("[data-auth-tab]").forEach(function (t) { t.classList.toggle("active", t === tab); });
        modal.querySelector("#auth-name-wrap").style.display = mode === "register" ? "block" : "none";
        modal.querySelector("#auth-submit").textContent = mode === "register" ? "Create Account" : "Login";
        modal.dataset.mode = mode;
      });
    });
    modal.dataset.mode = "login";

    modal.querySelector("#auth-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      var mode = modal.dataset.mode;
      var email = modal.querySelector("#auth-email").value.trim();
      var password = modal.querySelector("#auth-password").value;
      var name = modal.querySelector("#auth-name").value.trim();
      var errorEl = modal.querySelector("#auth-error");
      var submit = modal.querySelector("#auth-submit");
      errorEl.style.display = "none";
      submit.disabled = true;
      try {
        if (mode === "register") await GunasoData.signUp(name || "Citizen", email, password);
        else await GunasoData.signIn(email, password);
        close();
        GunasoUI.showToast(mode === "register" ? "Account created. Please check email if confirmation is enabled." : "Logged in successfully.");
        window.dispatchEvent(new CustomEvent("gunaso-auth-changed"));
      } catch (err) {
        errorEl.textContent = friendlyAuthError(err);
        errorEl.style.display = "flex";
      } finally { submit.disabled = false; }
    });
  }

  function friendlyAuthError(err) {
    var msg = err && err.message ? String(err.message) : "Authentication failed.";
    if (/Invalid login/i.test(msg)) return "Email or password is incorrect. Please try again.";
    if (/already registered/i.test(msg)) return "This email is already registered. Please login instead.";
    if (/email.*confirm/i.test(msg)) return "Please confirm your email before logging in.";
    return "Authentication could not be completed. Check your connection and try again.";
  }

  function open(mode) { ensureModal(); var modal = document.getElementById("auth-modal"); modal.classList.add("open"); modal.dataset.mode = mode || "login"; var tab = modal.querySelector('[data-auth-tab="' + (mode || "login") + '"]'); if (tab) tab.click(); }
  function close() { var modal = document.getElementById("auth-modal"); if (modal) modal.classList.remove("open"); }

  async function refreshAuthNav() {
    var nav = document.querySelector(".nav-links");
    if (!nav) return;
    var session = await GunasoData.getSession().catch(function () { return null; });
    var existing = document.getElementById("auth-nav-item");
    if (existing) existing.remove();
    var item = document.createElement(session ? "button" : "button");
    item.type = "button";
    item.id = "auth-nav-item";
    item.className = "nav-link nav-link-cta";
    item.textContent = session ? "Logout" : "Login";
    item.style.border = "0";
    item.addEventListener("click", async function () {
      if (session) {
        try { await GunasoData.signOut(); window.location.replace("login.html"); }
        catch (err) { GunasoUI.showToast(err.message || "Logout failed. Please try again."); }
      } else {
        window.location.href = "login.html";
      }
    });
    nav.appendChild(item);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (globalThis.GunasoData) refreshAuthNav();
  });
  window.GunasoAuth = { open: open, close: close, refreshAuthNav: refreshAuthNav };
})();
