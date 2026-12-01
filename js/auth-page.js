(function () {
  "use strict";

  var mode = "login";
  var tabLogin = document.getElementById("login-tab");
  var tabRegister = document.getElementById("register-tab");
  var nameGroup = document.getElementById("auth-name-group");
  var title = document.getElementById("auth-page-title");
  var form = document.getElementById("auth-page-form");
  var submit = document.getElementById("auth-page-submit");
  var errorBox = document.getElementById("auth-page-error");
  var redirectParams = new URLSearchParams(window.location.search);
  var adminLoginRequested = redirectParams.get("next") === "admin";

  function setMode(nextMode) {
    mode = nextMode;
    tabLogin.classList.toggle("active", mode === "login");
    tabRegister.classList.toggle("active", mode === "register");
    nameGroup.style.display = mode === "register" ? "block" : "none";
    title.textContent = mode === "register" ? "Create citizen account" : "Login";
    submit.textContent = mode === "register" ? "Register" : "Login";
    document.getElementById("auth-password").autocomplete = mode === "register" ? "new-password" : "current-password";
    errorBox.style.display = "none";
  }

  function friendlyError(error) {
    var message = error && error.message ? String(error.message) : "Authentication failed.";
    if (/invalid login/i.test(message) || /invalid credentials/i.test(message)) return "Email or password is incorrect.";
    if (/email not confirmed/i.test(message)) return "Please confirm your email before logging in.";
    if (/already registered|user already/i.test(message)) return "This email is already registered. Please login instead.";
    if (/password.*short|weak password/i.test(message)) return "Password must meet Supabase password requirements (minimum 6 characters).";
    if (/network|fetch/i.test(message)) return "Could not connect to Supabase. Check your internet connection.";
    if (/configuration|publishable|missing/i.test(message)) return message;
    if (/invalid email/i.test(message)) return "Enter a valid email address.";
    if (/rate limit|too many requests|rate exceeded/i.test(message)) return "Supabase has temporarily rate-limited sign-in attempts. Stop retrying and wait for the cooldown to expire, then try once. If it continues, check Authentication > Rate Limits in your Supabase project.";
    if (/invalid/i.test(message)) return message;
    return message;
  }

  async function redirectForProfile() {
    var session = await GunasoData.getSession();
    if (!session) return;
    var profile = null;
    try { profile = await GunasoData.getProfile(); } catch (error) {
      console.error("Profile lookup failed after successful authentication:", error);
    }
    if (profile && profile.role === "admin") {
      window.location.replace("admin.html");
      return;
    }
    if (adminLoginRequested) {
      errorBox.className = "notice-box notice-warn";
      errorBox.textContent = profile
        ? "This account does not have administrator access. Sign in with an administrator account."
        : "Your profile could not be loaded. Run supabase/schema.sql in the connected Supabase project, then sign in again.";
      errorBox.style.display = "flex";
      return;
    }
    window.location.replace("index.html");
  }

  tabLogin.addEventListener("click", function () { setMode("login"); });
  tabRegister.addEventListener("click", function () { setMode("register"); });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    errorBox.style.display = "none";

    var email = document.getElementById("auth-email").value.trim();
    var password = document.getElementById("auth-password").value;
    var name = document.getElementById("auth-name").value.trim();

    if (!email || !password) {
      errorBox.textContent = "Email and password are required.";
      errorBox.style.display = "flex";
      return;
    }
    if (mode === "register" && !name) {
      errorBox.textContent = "Please enter your name.";
      errorBox.style.display = "flex";
      return;
    }

    submit.disabled = true;
    submit.textContent = mode === "register" ? "Creating account..." : "Logging in...";

    try {
      var client = GunasoData.getClient();

      if (mode === "register") {
        var signup = await client.auth.signUp({
          email: email,
          password: password,
          options: { data: { name: name } }
        });

        if (signup.error) throw signup.error;

        if (!signup.data.session) {
          errorBox.className = "notice-box notice-success";
          errorBox.textContent = "Account created. Check your email to confirm it, then log in.";
          errorBox.style.display = "flex";
          setMode("login");
          return;
        }

        if (adminLoginRequested) {
          errorBox.className = "notice-box notice-warn";
          errorBox.textContent = "An administrator account must already exist. Ask your project administrator to grant the admin role.";
          errorBox.style.display = "flex";
          return;
        }
        await redirectForProfile();
      } else {
        var login = await client.auth.signInWithPassword({ email: email, password: password });
        if (login.error) throw login.error;
        if (!login.data.session) {
          throw new Error("Login succeeded but no session was returned. Please try again.");
        }
        await redirectForProfile();
      }
    } catch (error) {
      errorBox.className = "notice-box notice-warn";
      errorBox.textContent = friendlyError(error);
      errorBox.style.display = "flex";
    } finally {
      submit.disabled = false;
      submit.textContent = mode === "register" ? "Register" : "Login";
    }
  });

  GunasoData.getSession().then(function (session) {
    if (!session) return;
    var sessionNotice = document.getElementById("auth-current-session");
    document.getElementById("auth-current-session-text").textContent = "Already signed in as " + (session.user.email || "this account") + ". You can sign in with another account below.";
    sessionNotice.style.display = "flex";
  }).catch(function () {});

  document.getElementById("auth-signout-current").addEventListener("click", async function () {
    var button = this;
    button.disabled = true;
    try {
      await GunasoData.signOut();
      document.getElementById("auth-current-session").style.display = "none";
    } catch (error) {
      errorBox.className = "notice-box notice-warn";
      errorBox.textContent = error.message || "Could not sign out. Please try again.";
      errorBox.style.display = "flex";
    } finally { button.disabled = false; }
  });

  if (adminLoginRequested) {
    var reason = redirectParams.get("reason");
    if (reason === "admin-required") {
      errorBox.textContent = "This account does not have administrator access. Sign in with an administrator account.";
      errorBox.style.display = "flex";
    } else if (reason === "profile-unavailable") {
      errorBox.textContent = "Admin access could not be checked because the profile is unavailable. Run supabase/schema.sql in the connected Supabase project.";
      errorBox.style.display = "flex";
    }
  }

  document.getElementById("password-toggle").addEventListener("click", function () {
    var password = document.getElementById("auth-password");
    var show = password.type === "password";
    password.type = show ? "text" : "password";
    this.textContent = show ? "Hide" : "Show";
    this.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });
})();
