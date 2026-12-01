/* ==========================================================================
   Gunaso Sathi — Data & LocalStorage Persistence Layer
   --------------------------------------------------------------------------
   NOTE FOR PROTOTYPE / EVALUATION:
   - Baseline sample records are stored in DEMO_COMPLAINTS (in-memory template).
   - Citizen-submitted complaints are stored separately in LocalStorage under
     "gunaso_sathi_user_complaints".
   - Municipality admin updates to demo complaints are persisted separately
     under "gunaso_sathi_demo_overrides" so changes reflect immediately on
     track.html and survive page reloads.
   ========================================================================== */

(function (global) {
  "use strict";

  var STORAGE_KEYS = {
    USER_COMPLAINTS: "gunaso_sathi_user_complaints",
    DEMO_OVERRIDES: "gunaso_sathi_demo_overrides",
    ADMIN_SESSION: "gunaso_sathi_admin_session"
  };

  var CATEGORIES = [
    "Road Damage",
    "Water Leakage",
    "Electricity",
    "Garbage",
    "Other"
  ];

  var SEVERITIES = ["Low", "Medium", "High"];

  var DEPARTMENTS = [
    "Road Division",
    "Water Supply",
    "Electricity",
    "Sanitation",
    "General"
  ];

  var STATUSES = ["Pending", "Assigned", "In Progress", "Resolved"];

  /* Helper: Create crisp SVG Data URI illustrations for demo items so everything
     works 100% offline over file:// with zero external image dependencies. */
  function makeSvgPhoto(title, subtitle, bgTop, bgBottom, accent, motifSvg) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + bgTop + '"/>' +
      '<stop offset="100%" stop-color="' + bgBottom + '"/>' +
      "</linearGradient></defs>" +
      '<rect width="640" height="380" fill="url(#g)"/>' +
      motifSvg +
      '<rect x="20" y="295" width="600" height="65" rx="6" fill="rgba(9,27,51,0.82)"/>' +
      '<rect x="20" y="295" width="6" height="65" fill="' + accent + '"/>' +
      '<text x="42" y="324" font-family="Arial, sans-serif" font-size="18" font-weight="bold" fill="#FFFFFF">' + title + "</text>" +
      '<text x="42" y="346" font-family="Arial, sans-serif" font-size="13" fill="#CBD5E1">' + subtitle + "</text>" +
      "</svg>";
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  var SAMPLE_PHOTOS = {
    road: makeSvgPhoto(
      "Road Surface Pothole — Sample Capture",
      "Asphalt crater near main intersection lane • Demo Photo",
      "#52606D",
      "#323F4B",
      "#C82333",
      '<rect y="210" width="640" height="170" fill="#3E4C59"/>' +
        '<line x1="0" y1="265" x2="640" y2="265" stroke="#E4E7EB" stroke-width="5" stroke-dasharray="28 18"/>' +
        '<ellipse cx="320" cy="252" rx="115" ry="34" fill="#1F2933" stroke="#616E7C" stroke-width="5"/>' +
        '<ellipse cx="320" cy="256" rx="84" ry="20" fill="#102A43"/>' +
        '<polygon points="480,150 515,245 445,245" fill="#DC3545"/>' +
        '<rect x="462" y="200" width="36" height="12" fill="#FFFFFF"/>'
    ),
    water: makeSvgPhoto(
      "Broken Supply Pipe — Sample Capture",
      "Pressurized water leakage along roadside curb • Demo Photo",
      "#627D98",
      "#486581",
      "#1B4F9C",
      '<rect y="220" width="640" height="160" fill="#52606D"/>' +
        '<rect x="80" y="185" width="480" height="24" rx="4" fill="#9FB3C8"/>' +
        '<path d="M295 190 Q320 95 355 185 T420 235 L250 235 Z" fill="#63B3ED" opacity="0.88"/>' +
        '<ellipse cx="330" cy="258" rx="165" ry="28" fill="#3182CE" opacity="0.72"/>'
    ),
    electricity: makeSvgPhoto(
      "Damaged Pole &amp; Hanging Cable — Sample Capture",
      "Low-hanging distribution wire over pedestrian path • Demo Photo",
      "#334E68",
      "#102A43",
      "#D97706",
      '<rect x="190" y="40" width="22" height="260" fill="#9FB3C8"/>' +
        '<rect x="145" y="75" width="115" height="12" fill="#CBD5E1"/>' +
        '<path d="M150 85 Q340 245 580 120" stroke="#F59E0B" stroke-width="5" fill="none"/>' +
        '<path d="M250 85 Q380 215 580 140" stroke="#E2E8F0" stroke-width="3" fill="none"/>' +
        '<circle cx="355" cy="185" r="14" fill="#DC3545" opacity="0.85"/>'
    ),
    garbage: makeSvgPhoto(
      "Overflowing Waste Collection Point — Sample Capture",
      "Uncollected municipal solid waste beside footpath • Demo Photo",
      "#6B7280",
      "#4B5563",
      "#146C43",
      '<rect y="225" width="640" height="155" fill="#4B5563"/>' +
        '<rect x="210" y="140" width="120" height="105" rx="6" fill="#2F855A"/>' +
        '<circle cx="245" cy="240" r="36" fill="#1F2937"/>' +
        '<circle cx="305" cy="238" r="42" fill="#374151"/>' +
        '<circle cx="365" cy="242" r="32" fill="#92400E"/>' +
        '<circle cx="285" cy="210" r="24" fill="#B45309"/>'
    )
  };

  /* Realistic Nepal Municipality Wards for Map Picker & Fallback */
  var WARD_LOCATIONS = [
    { ward: "Ward 1", area: "Naxal Bhagwati Bahal", lat: 27.7154, lng: 85.3292, x: 54, y: 34 },
    { ward: "Ward 2", area: "Lazimpat Main Road", lat: 27.7218, lng: 85.3204, x: 42, y: 24 },
    { ward: "Ward 3", area: "Maharajgunj Chowk", lat: 27.7362, lng: 85.3311, x: 56, y: 15 },
    { ward: "Ward 4", area: "Baluwatar Corridor", lat: 27.7259, lng: 85.3345, x: 64, y: 26 },
    { ward: "Ward 5", area: "Handigaun Tol", lat: 27.7169, lng: 85.3378, x: 70, y: 38 },
    { ward: "Ward 6", area: "Boudha Stupa Road", lat: 27.7215, lng: 85.3619, x: 86, y: 29 },
    { ward: "Ward 7", area: "Chabahil Mitrapark", lat: 27.7176, lng: 85.3469, x: 78, y: 44 },
    { ward: "Ward 8", area: "Gaushala Ring Road", lat: 27.7082, lng: 85.3455, x: 74, y: 58 },
    { ward: "Ward 9", area: "Sinamangal Chowk", lat: 27.6989, lng: 85.3492, x: 79, y: 74 },
    { ward: "Ward 10", area: "New Baneshwor Chowk", lat: 27.6915, lng: 85.3366, x: 60, y: 78 },
    { ward: "Ward 11", area: "Maitighar Mandala", lat: 27.6939, lng: 85.3219, x: 43, y: 72 },
    { ward: "Ward 14", area: "Kalanki Underpass Area", lat: 27.6933, lng: 85.2814, x: 16, y: 71 }
  ];

  /* ========================================================================
     DEMO / SAMPLE COMPLAINTS (Marked clearly as sample prototype baseline)
     ======================================================================== */
  var DEMO_COMPLAINTS = [
    {
      id: "GS-2026-0047",
      title: "Large pothole near Gaushala main lane",
      category: "Road Damage",
      severity: "High",
      description:
        "A deep asphalt pothole has formed along the northbound lane near Gaushala Ring Road. Two-wheelers and public buses are forced to swerve abruptly, creating significant traffic congestion and safety risks.",
      location: {
        ward: "Ward 8",
        address: "Gaushala Ring Road, Ward 8, Kathmandu Metro",
        lat: 27.7082,
        lng: 85.3455
      },
      photo: SAMPLE_PHOTOS.road,
      status: "Pending",
      department: "Unassigned",
      resolutionNote: "",
      citizenName: "Ramesh Adhikari",
      submittedAt: "2026-11-30T09:15:00+05:45",
      updatedAt: "2026-11-30T09:15:00+05:45",
      isDemo: true
    },
    {
      id: "GS-2026-0046",
      title: "Overflowing garbage container beside footpath",
      category: "Garbage",
      severity: "Medium",
      description:
        "Municipal waste has been spilling out onto the pedestrian walkway near Handigaun Tol for the past two days, causing foul odor and obstructing foot traffic.",
      location: {
        ward: "Ward 5",
        address: "Handigaun Tol, Ward 5, Kathmandu Metro",
        lat: 27.7169,
        lng: 85.3378
      },
      photo: SAMPLE_PHOTOS.garbage,
      status: "In Progress",
      department: "Sanitation",
      resolutionNote: "Sanitation truck #KT-04 dispatched for afternoon collection and bin sanitization.",
      citizenName: "Sunita Shrestha",
      submittedAt: "2026-11-30T08:05:00+05:45",
      updatedAt: "2026-11-30T11:40:00+05:45",
      isDemo: true
    },
    {
      id: "GS-2026-0045",
      title: "Burst drinking water supply pipe",
      category: "Water Leakage",
      severity: "High",
      description:
        "A cracked main water supply joint is leaking clean drinking water continuously onto the roadside, weakening the pavement shoulder and wasting municipal supply.",
      location: {
        ward: "Ward 3",
        address: "Maharajgunj Chowk, Ward 3, Kathmandu Metro",
        lat: 27.7362,
        lng: 85.3311
      },
      photo: SAMPLE_PHOTOS.water,
      status: "Resolved",
      department: "Water Supply",
      resolutionNote: "Damaged HDPE coupling replaced by Water Supply field crew and pressure tested.",
      citizenName: "Bikash Tamang",
      submittedAt: "2026-11-29T14:20:00+05:45",
      updatedAt: "2026-11-30T10:05:00+05:45",
      isDemo: true
    },
    {
      id: "GS-2026-0044",
      title: "Low-hanging electricity cable over footpath",
      category: "Electricity",
      severity: "High",
      description:
        "An overhead distribution cable has sagged dangerously low near the pedestrian crossing at New Baneshwor Chowk, posing an electrical hazard during rain.",
      location: {
        ward: "Ward 10",
        address: "New Baneshwor Chowk, Ward 10, Kathmandu Metro",
        lat: 27.6915,
        lng: 85.3366
      },
      photo: SAMPLE_PHOTOS.electricity,
      status: "Assigned",
      department: "Electricity",
      resolutionNote: "Assigned to Electricity Maintenance Unit for pole bracket re-tensioning.",
      citizenName: "Prakash Gurung",
      submittedAt: "2026-11-28T16:45:00+05:45",
      updatedAt: "2026-11-29T09:30:00+05:45",
      isDemo: true
    },
    {
      id: "GS-2026-0043",
      title: "Cracked drainage slab near Chabahil junction",
      category: "Road Damage",
      severity: "Medium",
      description:
        "Two concrete stormwater drain slabs on the side of Chabahil Mitrapark road have cracked, leaving an exposed gap along the pedestrian edge.",
      location: {
        ward: "Ward 7",
        address: "Chabahil Mitrapark, Ward 7, Kathmandu Metro",
        lat: 27.7176,
        lng: 85.3469
      },
      photo: SAMPLE_PHOTOS.road,
      status: "Resolved",
      department: "Road Division",
      resolutionNote: "Temporary steel plate placed and precast concrete cover slab installed.",
      citizenName: "Anita Maharjan",
      submittedAt: "2026-11-27T11:10:00+05:45",
      updatedAt: "2026-11-28T15:20:00+05:45",
      isDemo: true
    },
    {
      id: "GS-2026-0042",
      title: "Streetlight flickering along Lazimpat lane",
      category: "Electricity",
      severity: "Low",
      description:
        "Two consecutive LED streetlamps along the inner Lazimpat lane turn off intermittently after 8 PM, reducing visibility for evening commuters.",
      location: {
        ward: "Ward 2",
        address: "Lazimpat Main Road, Ward 2, Kathmandu Metro",
        lat: 27.7218,
        lng: 85.3204
      },
      photo: SAMPLE_PHOTOS.electricity,
      status: "In Progress",
      department: "Electricity",
      resolutionNote: "Relay timer inspection scheduled for evening maintenance shift.",
      citizenName: "Dipendra KC",
      submittedAt: "2026-11-26T18:50:00+05:45",
      updatedAt: "2026-11-29T13:10:00+05:45",
      isDemo: true
    }
  ];

  function safeReadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function safeWriteJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function getUserComplaints() {
    var list = safeReadJson(STORAGE_KEYS.USER_COMPLAINTS, []);
    return Array.isArray(list) ? list : [];
  }

  function getDemoOverrides() {
    var obj = safeReadJson(STORAGE_KEYS.DEMO_OVERRIDES, {});
    return obj && typeof obj === "object" ? obj : {};
  }

  /* Returns combined list of user-submitted complaints + baseline demo complaints
     (with any persisted admin updates applied). */
  function getAllComplaints() {
    var userList = getUserComplaints();
    var overrides = getDemoOverrides();

    var mergedDemo = DEMO_COMPLAINTS.map(function (item) {
      var copy = JSON.parse(JSON.stringify(item));
      if (overrides[item.id]) {
        Object.keys(overrides[item.id]).forEach(function (k) {
          copy[k] = overrides[item.id][k];
        });
      }
      return copy;
    });

    var combined = userList.concat(mergedDemo);
    combined.sort(function (a, b) {
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });
    return combined;
  }

  function getComplaintById(id) {
    if (!id) return null;
    var normalized = String(id).trim().toUpperCase();
    var all = getAllComplaints();
    for (var i = 0; i < all.length; i++) {
      if (String(all[i].id).toUpperCase() === normalized) {
        return all[i];
      }
    }
    return null;
  }

  function generateNextComplaintId() {
    var all = getAllComplaints();
    var maxNum = 47;
    all.forEach(function (c) {
      var match = String(c.id).match(/^GS-\d{4}-(\d+)$/i);
      if (match) {
        var num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    });
    var nextNum = String(maxNum + 1);
    while (nextNum.length < 4) {
      nextNum = "0" + nextNum;
    }
    return "GS-2026-" + nextNum;
  }

  function saveNewComplaint(payload) {
    var userList = getUserComplaints();
    var nowIso = new Date().toISOString();
    var newId = generateNextComplaintId();

    var record = {
      id: newId,
      title: payload.title || payload.category + " reported near " + (payload.location ? payload.location.ward : "Municipality"),
      category: payload.category || "Other",
      severity: payload.severity || "Medium",
      description: payload.description || "",
      location: payload.location || {
        ward: "Ward 10",
        address: "New Baneshwor Chowk, Ward 10, Kathmandu Metro",
        lat: 27.6915,
        lng: 85.3366
      },
      photo: payload.photo || SAMPLE_PHOTOS.road,
      status: "Pending",
      department: "Unassigned",
      resolutionNote: "",
      citizenName: payload.citizenName || "Anonymous Citizen",
      submittedAt: nowIso,
      updatedAt: nowIso,
      isDemo: false
    };

    userList.unshift(record);
    var saved = safeWriteJson(STORAGE_KEYS.USER_COMPLAINTS, userList);
    return { ok: saved, complaint: record };
  }

  function updateComplaint(id, updates) {
    var normalized = String(id).trim().toUpperCase();
    var userList = getUserComplaints();
    var nowIso = new Date().toISOString();

    for (var i = 0; i < userList.length; i++) {
      if (String(userList[i].id).toUpperCase() === normalized) {
        Object.keys(updates).forEach(function (k) {
          userList[i][k] = updates[k];
        });
        userList[i].updatedAt = nowIso;
        safeWriteJson(STORAGE_KEYS.USER_COMPLAINTS, userList);
        return userList[i];
      }
    }

    /* Otherwise, persist an override for the matching demo complaint */
    var overrides = getDemoOverrides();
    overrides[normalized] = overrides[normalized] || {};
    Object.keys(updates).forEach(function (k) {
      overrides[normalized][k] = updates[k];
    });
    overrides[normalized].updatedAt = nowIso;
    safeWriteJson(STORAGE_KEYS.DEMO_OVERRIDES, overrides);
    return getComplaintById(normalized);
  }

  function resetDemoOverrides() {
    try {
      localStorage.removeItem(STORAGE_KEYS.DEMO_OVERRIDES);
      return true;
    } catch (err) {
      return false;
    }
  }

  function clearUserComplaints() {
    try {
      localStorage.removeItem(STORAGE_KEYS.USER_COMPLAINTS);
      return true;
    } catch (err) {
      return false;
    }
  }

  function getAdminSession() {
    return safeReadJson(STORAGE_KEYS.ADMIN_SESSION, {
      loggedIn: true,
      officerName: "Sita Gurung (Demo Officer)",
      role: "Municipality Grievance Officer"
    });
  }

  function setAdminSession(sessionObj) {
    return safeWriteJson(STORAGE_KEYS.ADMIN_SESSION, sessionObj);
  }

  global.GunasoData = {
    STORAGE_KEYS: STORAGE_KEYS,
    CATEGORIES: CATEGORIES,
    SEVERITIES: SEVERITIES,
    DEPARTMENTS: DEPARTMENTS,
    STATUSES: STATUSES,
    SAMPLE_PHOTOS: SAMPLE_PHOTOS,
    WARD_LOCATIONS: WARD_LOCATIONS,
    DEMO_COMPLAINTS: DEMO_COMPLAINTS,
    getAllComplaints: getAllComplaints,
    getUserComplaints: getUserComplaints,
    getComplaintById: getComplaintById,
    saveNewComplaint: saveNewComplaint,
    updateComplaint: updateComplaint,
    resetDemoOverrides: resetDemoOverrides,
    clearUserComplaints: clearUserComplaints,
    getAdminSession: getAdminSession,
    setAdminSession: setAdminSession
  };
})(window);
