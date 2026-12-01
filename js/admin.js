/* ==========================================================================
   Gunaso Sathi — Municipality Admin Dashboard & Vanilla JS Analytics
   ========================================================================== */

(function () {
  "use strict";

  var activeComplaintId = null;

  /* ------------------------------------------------------------------------
     Sidebar View Switching
     ------------------------------------------------------------------------ */
  function switchView(viewName) {
    document.querySelectorAll(".admin-nav-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-view") === viewName);
    });
    document.querySelectorAll(".admin-view").forEach(function (section) {
      section.classList.toggle("active", section.id === "view-" + viewName);
    });
  }

  /* ------------------------------------------------------------------------
     KPI Cards & Table Rendering
     ------------------------------------------------------------------------ */
  function renderKPIs(all) {
    var total = all.length;
    var pending = 0;
    var inProgress = 0;
    var assigned = 0;
    var resolved = 0;
    var userCount = 0;

    all.forEach(function (c) {
      if (!c.isDemo) userCount++;
      if (c.status === "Pending") pending++;
      else if (c.status === "Assigned") assigned++;
      else if (c.status === "In Progress") inProgress++;
      else if (c.status === "Resolved") resolved++;
    });

    document.getElementById("kpi-total").textContent = total;
    document.getElementById("kpi-total-sub").textContent =
      userCount > 0 ? userCount + " citizen + " + (total - userCount) + " demo" : "Baseline demo records";
    document.getElementById("kpi-pending").textContent = pending;
    document.getElementById("kpi-progress").textContent = inProgress + assigned;
    document.getElementById("kpi-progress-sub").textContent =
      assigned + " assigned • " + inProgress + " active";
    document.getElementById("kpi-resolved").textContent = resolved;
    document.getElementById("kpi-resolved-sub").textContent =
      total > 0 ? Math.round((resolved / total) * 100) + "% resolution rate" : "0%";
  }

  function buildTableRowHtml(c) {
    var wardText = c.location && c.location.ward ? c.location.ward : "—";
    var tag = c.isDemo ? "" : ' <span class="badge badge-assigned" style="font-size:0.65rem;padding:0.1rem 0.35rem;">New</span>';
    return (
      '<tr data-id="' + GunasoUI.escapeHtml(c.id) + '">' +
      '<td><span class="code-id">' + GunasoUI.escapeHtml(c.id) + "</span>" + tag + "</td>" +
      "<td><strong>" + GunasoUI.escapeHtml(c.title) + "</strong></td>" +
      "<td>" + GunasoUI.escapeHtml(c.category) + "</td>" +
      "<td>" + GunasoUI.escapeHtml(wardText) + "</td>" +
      "<td>" + GunasoUI.severityBadgeHtml(c.severity) + "</td>" +
      "<td>" + GunasoUI.formatDate(c.submittedAt) + "</td>" +
      "<td>" + GunasoUI.statusBadgeHtml(c.status) + "</td>" +
      '<td><button type="button" class="btn btn-sm btn-secondary open-drawer-btn" data-id="' + GunasoUI.escapeHtml(c.id) + '">Manage</button></td>' +
      "</tr>"
    );
  }

  function attachRowListeners(tbody) {
    tbody.querySelectorAll("tr[data-id]").forEach(function (row) {
      row.addEventListener("click", function () {
        openComplaintDrawer(row.getAttribute("data-id"));
      });
    });
  }

  function renderDashboardTable(all) {
    var tbody = document.getElementById("dashboard-table-body");
    var recent = all.slice(0, 6);
    tbody.innerHTML = recent.map(buildTableRowHtml).join("");
    attachRowListeners(tbody);
  }

  function renderFilteredTable(all) {
    var q = document.getElementById("filter-search").value.trim().toLowerCase();
    var cat = document.getElementById("filter-category").value;
    var status = document.getElementById("filter-status").value;
    var sev = document.getElementById("filter-severity").value;
    var dept = document.getElementById("filter-department").value;

    var filtered = all.filter(function (c) {
      if (cat && c.category !== cat) return false;
      if (status && c.status !== status) return false;
      if (sev && c.severity !== sev) return false;
      if (dept && (c.department || "Unassigned") !== dept) return false;
      if (q) {
        var hay = (
          c.id + " " + c.title + " " + c.category + " " +
          (c.location ? c.location.ward + " " + c.location.address : "")
        ).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    document.getElementById("filtered-count-badge").textContent = filtered.length + " shown";
    var tbody = document.getElementById("complaints-table-body");
    if (filtered.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--text-muted);">No complaints match your selected filters.</td></tr>';
      return;
    }
    tbody.innerHTML = filtered.map(buildTableRowHtml).join("");
    attachRowListeners(tbody);
  }

  /* ------------------------------------------------------------------------
     Departments Overview
     ------------------------------------------------------------------------ */
  function renderDepartments(all) {
    var grid = document.getElementById("departments-grid");
    var depts = GunasoData.DEPARTMENTS;

    grid.innerHTML = depts
      .map(function (dept) {
        var assignedItems = all.filter(function (c) { return c.department === dept; });
        var activeCount = assignedItems.filter(function (c) { return c.status !== "Resolved"; }).length;
        var resolvedCount = assignedItems.filter(function (c) { return c.status === "Resolved"; }).length;

        return (
          '<article class="card card-body">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">' +
          '<h3 style="margin:0;font-size:1.05rem;color:var(--navy-800);">' + GunasoUI.escapeHtml(dept) + "</h3>" +
          '<span class="badge badge-assigned">' + assignedItems.length + " total</span>" +
          "</div>" +
          '<p style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:0.9rem;">' +
          activeCount + " active • " + resolvedCount + " resolved" +
          "</p>" +
          '<button type="button" class="btn btn-sm btn-secondary dept-filter-btn" data-dept="' + GunasoUI.escapeHtml(dept) + '">View Assigned Tickets →</button>' +
          "</article>"
        );
      })
      .join("");

    grid.querySelectorAll(".dept-filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.getElementById("filter-department").value = btn.getAttribute("data-dept");
        renderFilteredTable(GunasoData.getAllComplaints());
        switchView("complaints");
      });
    });
  }

  /* ------------------------------------------------------------------------
     Vanilla JS + HTML/CSS Charts (No Libraries)
     ------------------------------------------------------------------------ */
  function renderHorizontalBarChart(containerId, items, total) {
    var container = document.getElementById(containerId);
    if (!container) return;
    var maxCount = items.reduce(function (m, it) { return Math.max(m, it.count); }, 1);

    container.innerHTML = items
      .map(function (it) {
        var pct = total > 0 ? Math.round((it.count / maxCount) * 100) : 0;
        return (
          '<div class="hbar-row">' +
          '<span class="hbar-label" title="' + GunasoUI.escapeHtml(it.label) + '">' + GunasoUI.escapeHtml(it.label) + "</span>" +
          '<div class="hbar-track"><div class="hbar-fill ' + (it.color || "") + '" style="width:' + pct + '%;"></div></div>' +
          '<span class="hbar-value">' + it.count + "</span>" +
          "</div>"
        );
      })
      .join("");
  }

  function renderTimeChart(containerId, all) {
    var container = document.getElementById(containerId);
    if (!container) return;

    /* Group complaints by short date (last 5-6 active dates) */
    var dateMap = {};
    all.forEach(function (c) {
      var d = new Date(c.submittedAt);
      if (isNaN(d.getTime())) return;
      var isoKey = d.toISOString().slice(0, 10);
      var label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      if (!dateMap[isoKey]) dateMap[isoKey] = { key: isoKey, label: label, count: 0 };
      dateMap[isoKey].count++;
    });

    var series = Object.keys(dateMap)
      .sort()
      .slice(-6)
      .map(function (k) { return dateMap[k]; });

    if (series.length === 0) {
      container.innerHTML = '<p style="color:var(--text-muted);font-size:0.86rem;">No timeline data available.</p>';
      return;
    }

    var maxCount = series.reduce(function (m, it) { return Math.max(m, it.count); }, 1);
    var barsHtml = series
      .map(function (pt, idx) {
        var heightPct = Math.max(10, Math.round((pt.count / maxCount) * 82));
        var isLatest = idx === series.length - 1;
        return (
          '<div class="vbar-col">' +
          '<span class="vbar-count">' + pt.count + "</span>" +
          '<div class="vbar-bar ' + (isLatest ? "highlight" : "") + '" style="height:' + heightPct + '%;" title="' + GunasoUI.escapeHtml(pt.label + ": " + pt.count) + '"></div>' +
          "</div>"
        );
      })
      .join("");

    var labelsHtml = series
      .map(function (pt) {
        return '<span class="vbar-label">' + GunasoUI.escapeHtml(pt.label) + "</span>";
      })
      .join("");

    container.innerHTML =
      '<div class="vbar-chart">' + barsHtml + "</div>" +
      '<div class="vbar-labels">' + labelsHtml + "</div>";
  }

  function renderAllCharts(all) {
    var catColors = {
      "Road Damage": "red",
      "Water Leakage": "blue",
      Electricity: "amber",
      Garbage: "green",
      Other: ""
    };

    var catItems = GunasoData.CATEGORIES.map(function (cat) {
      return {
        label: cat,
        color: catColors[cat],
        count: all.filter(function (c) { return c.category === cat; }).length
      };
    });

    var statusColors = {
      Pending: "amber",
      Assigned: "blue",
      "In Progress": "purple",
      Resolved: "green"
    };

    var statusItems = GunasoData.STATUSES.map(function (st) {
      return {
        label: st,
        color: statusColors[st],
        count: all.filter(function (c) { return c.status === st; }).length
      };
    });

    var sevItems = [
      { label: "High", color: "red", count: all.filter(function (c) { return c.severity === "High"; }).length },
      { label: "Medium", color: "amber", count: all.filter(function (c) { return c.severity === "Medium"; }).length },
      { label: "Low", color: "green", count: all.filter(function (c) { return c.severity === "Low"; }).length }
    ];

    renderHorizontalBarChart("chart-category-dash", catItems, all.length);
    renderHorizontalBarChart("chart-status-dash", statusItems, all.length);
    renderTimeChart("chart-time-dash", all);

    renderHorizontalBarChart("chart-category-full", catItems, all.length);
    renderHorizontalBarChart("chart-status-full", statusItems, all.length);
    renderTimeChart("chart-time-full", all);
    renderHorizontalBarChart("chart-severity-full", sevItems, all.length);
  }

  /* ------------------------------------------------------------------------
     Detail Drawer Modal (Inspect, Assign Department, Change Status)
     ------------------------------------------------------------------------ */
  function openComplaintDrawer(id) {
    var c = GunasoData.getComplaintById(id);
    if (!c) return;
    activeComplaintId = c.id;

    document.getElementById("drawer-complaint-id").textContent = c.id;
    document.getElementById("drawer-photo").src = c.photo || GunasoData.SAMPLE_PHOTOS.road;
    document.getElementById("drawer-status-badge").innerHTML = GunasoUI.statusBadgeHtml(c.status);
    document.getElementById("drawer-severity-badge").innerHTML = GunasoUI.severityBadgeHtml(c.severity);
    document.getElementById("drawer-title").textContent = c.title;
    document.getElementById("drawer-description").textContent = c.description;
    document.getElementById("drawer-category").textContent = c.category;
    document.getElementById("drawer-date").textContent = GunasoUI.formatDateTime(c.submittedAt);

    var loc = c.location || {};
    document.getElementById("drawer-location").textContent =
      (loc.address || "Municipality") +
      (loc.lat && loc.lng ? " (" + Number(loc.lat).toFixed(4) + "°, " + Number(loc.lng).toFixed(4) + "°)" : "");
    document.getElementById("drawer-citizen").textContent = c.citizenName || "Anonymous Citizen";

    document.getElementById("drawer-department-select").value = c.department || "Unassigned";
    document.getElementById("drawer-status-select").value = c.status || "Pending";
    document.getElementById("drawer-note-input").value = c.resolutionNote || "";
    document.getElementById("drawer-track-link").href = "track.html?id=" + encodeURIComponent(c.id);

    document.getElementById("complaint-drawer-backdrop").classList.add("open");
  }

  function closeComplaintDrawer() {
    document.getElementById("complaint-drawer-backdrop").classList.remove("open");
    activeComplaintId = null;
  }

  /* ------------------------------------------------------------------------
     Demo Admin Session (Login / Logout Interaction)
     ------------------------------------------------------------------------ */
  function syncAdminSessionUI() {
    var session = GunasoData.getAdminSession();
    document.getElementById("admin-officer-name").textContent = session.officerName || "Demo Officer";
    document.getElementById("admin-officer-role").textContent = session.role || "Municipality Officer";
    document.getElementById("setting-officer-name").value = session.officerName || "Sita Gurung (Demo Officer)";
    document.getElementById("admin-login-modal").classList.toggle("open", !session.loggedIn);
  }

  /* ------------------------------------------------------------------------
     Refresh Everything
     ------------------------------------------------------------------------ */
  function refreshDashboard() {
    var all = GunasoData.getAllComplaints();
    renderKPIs(all);
    renderDashboardTable(all);
    renderFilteredTable(all);
    renderDepartments(all);
    renderAllCharts(all);
  }

  document.addEventListener("DOMContentLoaded", function () {
    syncAdminSessionUI();
    refreshDashboard();

    /* Support #analytics deep-link from footer */
    if (window.location.hash === "#analytics") {
      switchView("analytics");
    }

    /* Sidebar navigation */
    document.querySelectorAll(".admin-nav-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchView(btn.getAttribute("data-view"));
      });
    });

    document.getElementById("goto-all-complaints-btn").addEventListener("click", function () {
      switchView("complaints");
    });

    /* Filters */
    ["filter-search", "filter-category", "filter-status", "filter-severity", "filter-department"].forEach(function (id) {
      var el = document.getElementById(id);
      el.addEventListener(id === "filter-search" ? "input" : "change", function () {
        renderFilteredTable(GunasoData.getAllComplaints());
      });
    });

    document.getElementById("clear-filters-btn").addEventListener("click", function () {
      document.getElementById("filter-search").value = "";
      document.getElementById("filter-category").value = "";
      document.getElementById("filter-status").value = "";
      document.getElementById("filter-severity").value = "";
      document.getElementById("filter-department").value = "";
      renderFilteredTable(GunasoData.getAllComplaints());
    });

    /* Drawer close & update */
    document.getElementById("close-drawer-btn").addEventListener("click", closeComplaintDrawer);
    document.getElementById("drawer-cancel-btn").addEventListener("click", closeComplaintDrawer);
    document.getElementById("complaint-drawer-backdrop").addEventListener("click", function (e) {
      if (e.target === this) closeComplaintDrawer();
    });

    document.getElementById("drawer-update-form").addEventListener("submit", function (e) {
      e.preventDefault();
      if (!activeComplaintId) return;

      var dept = document.getElementById("drawer-department-select").value;
      var status = document.getElementById("drawer-status-select").value;
      var note = document.getElementById("drawer-note-input").value.trim();

      /* Helpful UX: if officer assigns a department while status is still Pending, promote to Assigned unless explicitly kept */
      GunasoData.updateComplaint(activeComplaintId, {
        department: dept,
        status: status,
        resolutionNote: note
      });

      var updatedId = activeComplaintId;
      closeComplaintDrawer();
      refreshDashboard();
      GunasoUI.showToast("Saved updates for " + updatedId + " (" + status + ")");
    });

    /* Demo Logout / Login */
    document.getElementById("admin-logout-btn").addEventListener("click", function () {
      var session = GunasoData.getAdminSession();
      session.loggedIn = false;
      GunasoData.setAdminSession(session);
      syncAdminSessionUI();
      GunasoUI.showToast("Signed out of demo officer session.");
    });

    document.getElementById("admin-login-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("login-officer-input").value.trim() || "Demo Officer";
      var role = document.getElementById("login-role-input").value;
      GunasoData.setAdminSession({ loggedIn: true, officerName: name, role: role });
      syncAdminSessionUI();
      GunasoUI.showToast("Signed in as " + name);
    });

    /* Settings Actions */
    document.getElementById("save-officer-btn").addEventListener("click", function () {
      var name = document.getElementById("setting-officer-name").value.trim();
      if (!name) return;
      var session = GunasoData.getAdminSession();
      session.officerName = name;
      GunasoData.setAdminSession(session);
      syncAdminSessionUI();
      GunasoUI.showToast("Officer display name updated.");
    });

    document.getElementById("reset-demo-btn").addEventListener("click", function () {
      GunasoData.resetDemoOverrides();
      refreshDashboard();
      GunasoUI.showToast("Demo complaints restored to original status.");
    });

    document.getElementById("clear-user-btn").addEventListener("click", function () {
      GunasoData.clearUserComplaints();
      refreshDashboard();
      GunasoUI.showToast("Cleared citizen-submitted complaints from LocalStorage.");
    });

    document.getElementById("export-json-btn").addEventListener("click", function () {
      var data = JSON.stringify(GunasoData.getAllComplaints(), null, 2);
      var blob = new Blob([data], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "gunaso-sathi-complaints.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      GunasoUI.showToast("Exported complaints JSON.");
    });
  });
})();
