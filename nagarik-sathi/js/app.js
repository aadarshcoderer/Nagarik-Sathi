/* ==========================================================================
   Gunaso Sathi — Shared UI Utilities & Navigation
   ========================================================================== */

(function (global) {
  "use strict";

  function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(isoString) {
    if (!isoString) return "—";
    var date = new Date(isoString);
    if (isNaN(date.getTime())) return String(isoString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  }

  function formatDateTime(isoString) {
    if (!isoString) return "—";
    var date = new Date(isoString);
    if (isNaN(date.getTime())) return String(isoString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function statusBadgeHtml(status) {
    var key = String(status || "Pending").toLowerCase();
    var cls = "badge-pending";
    if (key === "assigned") cls = "badge-assigned";
    else if (key === "in progress") cls = "badge-in-progress";
    else if (key === "resolved") cls = "badge-resolved";
    return '<span class="badge ' + cls + '">' + escapeHtml(status) + "</span>";
  }

  function severityBadgeHtml(severity) {
    var key = String(severity || "Medium").toLowerCase();
    var cls = "sev-medium";
    if (key === "high") cls = "sev-high";
    else if (key === "low") cls = "sev-low";
    return '<span class="badge ' + cls + '">' + escapeHtml(severity) + "</span>";
  }

  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById("gs-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "gs-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
    }, 3000);
  }

  function initNavbar() {
    var toggle = document.getElementById("nav-toggle");
    var links = document.getElementById("nav-links");
    if (!toggle || !links) return;

    toggle.addEventListener("click", function () {
      var isOpen = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    /* Close menu when clicking a link on mobile */
    links.querySelectorAll("a").forEach(function (anchor) {
      anchor.addEventListener("click", function () {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* Populate sample preview strip on index.html if present */
  function initLandingPreviews() {
    var container = document.getElementById("landing-recent-list");
    if (!container || !global.GunasoData) return;

    Promise.resolve(global.GunasoData.getAllComplaints()).then(function (all) {
      var items = (all || []).slice(0, 3);
      container.innerHTML = items.length ? items
      .map(function (c) {
        return (
          '<article class="card sample-card">' +
          '<div class="sample-card-top">' +
          '<span class="code-id">' + escapeHtml(c.complaintCode || c.id) + "</span>" +
          statusBadgeHtml(c.status) +
          "</div>" +
          '<h3 style="font-size:1rem;margin:0;color:var(--navy-800);">' + escapeHtml(c.title || c.category) + "</h3>" +
          '<p style="font-size:0.86rem;color:var(--text-secondary);margin:0;">' +
          escapeHtml(c.category) + " • " + escapeHtml(c.location && c.location.address ? c.location.address : "") +
          "</p>" +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:0.35rem;">' +
          severityBadgeHtml(c.severity) +
          '<a class="btn btn-sm btn-secondary" href="track.html?id=' + encodeURIComponent(c.complaintCode || c.id) + '">View Status</a>' +
          "</div>" +
          "</article>"
        );
      }).join("") : '<article class="card sample-card"><h3 style="margin:0">No complaints yet</h3><p style="margin:0.35rem 0 0;color:var(--text-secondary)">Citizen reports will appear after the first submission.</p></article>';
    }).catch(function () {
      container.innerHTML = '<article class="card sample-card"><h3 style="margin:0">Complaints unavailable</h3><p style="margin:0.35rem 0 0;color:var(--text-secondary)">Check Supabase configuration and connection.</p></article>';
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initNavbar();
    initLandingPreviews();
  });

  global.GunasoUI = {
    escapeHtml: escapeHtml,
    formatDate: formatDate,
    formatDateTime: formatDateTime,
    statusBadgeHtml: statusBadgeHtml,
    severityBadgeHtml: severityBadgeHtml,
    showToast: showToast
  };
})(window);
