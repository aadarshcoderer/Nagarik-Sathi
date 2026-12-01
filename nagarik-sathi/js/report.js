/* ==========================================================================
   Gunaso Sathi — Multi-Step Citizen Reporting & Simulated AI Engine
   --------------------------------------------------------------------------
   ARCHITECTURE NOTE:
   All AI image analysis is encapsulated inside the `AIService` object below.
   To integrate a real backend vision API later (e.g., Gemini Vision or a
   custom FastAPI classifier), replace `AIService.analyzeImage(imageDataUrl, meta)`
   with an async `fetch("/api/analyze", ...)` call returning:
     { category, severity, observation, complaints: [ ... ], confidence }
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Simulated AI Vision Engine (Frontend Prototype Only)
     ------------------------------------------------------------------------ */
  var AIService = {
    TEMPLATES: {
      "Road Damage": {
        High: {
          title: "Large pothole damaging roadway lane",
          observation:
            "Simulated AI detected dark, irregular asphalt depression and fractured pavement edges consistent with a deep roadway pothole.",
          complaints: [
            "A large pothole has been identified on the roadway. It may create difficulty and safety risks for vehicles. Please inspect and repair the affected area.",
            "Severe asphalt surface damage and a deep pothole have been observed on the main road lane, posing hazards to two-wheelers and pedestrians. Kindly schedule urgent repair."
          ]
        },
        Medium: {
          title: "Cracked pavement and surface erosion",
          observation:
            "Simulated AI detected uneven road surface cracks and loose aggregate along the roadside shoulder.",
          complaints: [
            "Noticeable road surface cracking and erosion have been observed along this street section. Timely maintenance is requested before traffic worsens the damage.",
            "A damaged pavement section has been reported on the roadway, causing difficulty for commuters and pedestrians. Please inspect and resurface."
          ]
        },
        Low: {
          title: "Minor road edge wear and slab gap",
          observation:
            "Simulated AI detected minor edge wear along the curb and drainage cover alignment.",
          complaints: [
            "Minor surface wear along the roadside curb has been observed. Please inspect during the next routine Road Division maintenance round."
          ]
        }
      },
      "Water Leakage": {
        High: {
          title: "Burst municipal water supply pipe",
          observation:
            "Simulated AI detected continuous water pooling and surface runoff indicative of a pressurized supply line leak.",
          complaints: [
            "A leaking municipal water supply pipe has been identified along the roadside, causing continuous clean water wastage and road flooding. Please dispatch a repair team urgently.",
            "Significant water leakage from an underground supply joint is flowing across the road surface. Kindly inspect and seal the pipeline immediately."
          ]
        },
        Medium: {
          title: "Continuous roadside pipe seepage",
          observation:
            "Simulated AI detected persistent wet pavement around a roadside valve or joint.",
          complaints: [
            "Steady water seepage has been observed near a roadside supply pipe junction, creating slippery conditions for pedestrians. Please inspect and repair."
          ]
        },
        Low: {
          title: "Slow drip at municipal water meter box",
          observation:
            "Simulated AI detected localized dampness near a street-side water connection.",
          complaints: [
            "A minor water leak has been noticed near a roadside valve chamber. Kindly schedule maintenance to prevent further wastage."
          ]
        }
      },
      Electricity: {
        High: {
          title: "Low-hanging electricity cable hazard",
          observation:
            "Simulated AI detected overhead utility lines and pole hardware with potential sag or insulation risk.",
          complaints: [
            "A low-hanging electricity distribution cable has been observed above the public walkway, posing a serious safety hazard to residents and vehicles. Immediate inspection is requested.",
            "Damaged electrical pole wiring has been spotted in this area. Please send the Electricity maintenance unit urgently to secure the lines."
          ]
        },
        Medium: {
          title: "Non-functioning streetlight and loose wire",
          observation:
            "Simulated AI detected street lighting pole infrastructure requiring electrical maintenance.",
          complaints: [
            "A streetlighting fixture and attached distribution cable appear damaged in this area, reducing nighttime visibility. Kindly inspect and restore power safely."
          ]
        },
        Low: {
          title: "Flickering streetlamp on local lane",
          observation:
            "Simulated AI detected pole-mounted lighting infrastructure flagged for routine check.",
          complaints: [
            "A public streetlight in this neighborhood is flickering and needs bulb or relay replacement. Please arrange routine electrical servicing."
          ]
        }
      },
      Garbage: {
        High: {
          title: "Large uncollected waste pile blocking path",
          observation:
            "Simulated AI detected high-density mixed waste accumulation spilling beyond containment onto the street.",
          complaints: [
            "A large pile of uncollected municipal garbage is accumulating beside the road, obstructing pedestrian movement and creating a sanitation hazard. Urgent waste collection is requested.",
            "Overflowing solid waste has been observed at this collection point, causing foul odor and hygiene concerns for nearby households. Please clear and sanitize the area."
          ]
        },
        Medium: {
          title: "Overflowing roadside garbage bin",
          observation:
            "Simulated AI detected overflowing waste bags around a public collection point.",
          complaints: [
            "The roadside waste bin in this area is overflowing and requires municipal sanitation pickup to keep the neighborhood clean."
          ]
        },
        Low: {
          title: "Scattered litter along street drain",
          observation:
            "Simulated AI detected light scattered solid waste along the street edge.",
          complaints: [
            "Scattered garbage near the roadside drain requires sweeping and scheduled sanitation collection."
          ]
        }
      },
      Other: {
        High: {
          title: "Urgent civic infrastructure hazard",
          observation:
            "Simulated AI analyzed the uploaded image and flagged a general civic safety concern requiring human inspection.",
          complaints: [
            "A civic infrastructure hazard has been observed at this location that may affect public safety and daily movement. Kindly inspect and take necessary action."
          ]
        },
        Medium: {
          title: "Public civic maintenance issue",
          observation:
            "Simulated AI identified a general municipal maintenance issue from the submitted photo.",
          complaints: [
            "A public civic maintenance issue has been observed at this location. Please inspect the site and coordinate appropriate municipal action."
          ]
        },
        Low: {
          title: "Minor civic upkeep request",
          observation:
            "Simulated AI flagged a minor neighborhood upkeep request.",
          complaints: [
            "A minor civic upkeep issue has been reported at this location for review by the general municipal maintenance team."
          ]
        }
      }
    },

    /* Inspect image filename + optional URL category hint + subtle pixel color
       averages (computed on an offscreen canvas) for realistic prototype output. */
    analyzeImage: function (imageDataUrl, meta) {
      return new Promise(function (resolve) {
        var filename = String((meta && meta.filename) || "").toLowerCase();
        var hintCategory = (meta && meta.categoryHint) || "";

        function pickFromKeywords() {
          if (/pothole|road|asphalt|crack|street|footpath|drain/.test(filename)) return "Road Damage";
          if (/water|pipe|leak|flood|tap|tank/.test(filename)) return "Water Leakage";
          if (/wire|pole|electric|power|light|spark|transformer/.test(filename)) return "Electricity";
          if (/garbage|trash|waste|litter|bin|dump/.test(filename)) return "Garbage";
          return "";
        }

        function classifyByColor(callback) {
          var img = new Image();
          img.onload = function () {
            try {
              var canvas = document.createElement("canvas");
              canvas.width = 24;
              canvas.height = 24;
              var ctx = canvas.getContext("2d");
              ctx.drawImage(img, 0, 0, 24, 24);
              var data = ctx.getImageData(0, 0, 24, 24).data;
              var rSum = 0, gSum = 0, bSum = 0, count = data.length / 4;
              for (var i = 0; i < data.length; i += 4) {
                rSum += data[i];
                gSum += data[i + 1];
                bSum += data[i + 2];
              }
              var rAvg = rSum / count;
              var gAvg = gSum / count;
              var bAvg = bSum / count;

              if (bAvg > rAvg + 15 && bAvg > gAvg + 5) return callback("Water Leakage");
              if (gAvg > rAvg + 10 && gAvg > bAvg + 5) return callback("Garbage");
              if (rAvg < 95 && gAvg < 95 && bAvg < 95) return callback("Road Damage");
              if (rAvg > 150 && gAvg > 110 && bAvg < 95) return callback("Electricity");
              return callback("Road Damage");
            } catch (e) {
              return callback("Road Damage");
            }
          };
          img.onerror = function () {
            callback("Road Damage");
          };
          img.src = imageDataUrl;
        }

        setTimeout(function () {
          var detectedCategory = pickFromKeywords() || hintCategory;
          var finish = function (finalCategory) {
            if (!AIService.TEMPLATES[finalCategory]) finalCategory = "Road Damage";
            var severity = "High";
            if (/minor|small|low|flicker/.test(filename)) severity = "Low";
            else if (/crack|seep|bin|medium|drain/.test(filename)) severity = "Medium";

            var tpl = AIService.TEMPLATES[finalCategory][severity];
            resolve({
              category: finalCategory,
              severity: severity,
              title: tpl.title,
              observation: tpl.observation,
              complaints: tpl.complaints,
              confidence: Math.floor(87 + Math.random() * 8)
            });
          };

          if (detectedCategory) {
            finish(detectedCategory);
          } else {
            classifyByColor(finish);
          }
        }, 1450);
      });
    },

    getComplaintDrafts: function (category, severity) {
      var catBlock = this.TEMPLATES[category] || this.TEMPLATES.Other;
      return (catBlock[severity] || catBlock.Medium || catBlock.High);
    }
  };

  /* ------------------------------------------------------------------------
     Wizard State
     ------------------------------------------------------------------------ */
  var state = {
    currentStep: 1,
    maxUnlockedStep: 1,
    photoDataUrl: "",
    photoFilename: "",
    categoryHint: "",
    aiAnalyzed: false,
    category: "Road Damage",
    severity: "High",
    complaintIndex: 0,
    title: "",
    description: "",
    citizenName: "",
    location: {
      ward: "Ward 10",
      address: "New Baneshwor Chowk, Ward 10, Kathmandu Metro",
      lat: 27.6915,
      lng: 85.3366,
      x: 60,
      y: 78
    }
  };

  var cameraStream = null;

  /* ------------------------------------------------------------------------
     Step Navigation Helpers
     ------------------------------------------------------------------------ */
  function goToStep(stepNumber) {
    state.currentStep = stepNumber;
    if (stepNumber > state.maxUnlockedStep && typeof stepNumber === "number") {
      state.maxUnlockedStep = stepNumber;
    }

    document.querySelectorAll(".wizard-panel").forEach(function (panel) {
      panel.classList.remove("active");
    });

    if (stepNumber === "success") {
      document.getElementById("step-panel-success").classList.add("active");
    } else {
      var target = document.getElementById("step-panel-" + stepNumber);
      if (target) target.classList.add("active");
    }

    /* Update Stepper Pills */
    document.querySelectorAll(".wizard-step-pill").forEach(function (pill) {
      var s = parseInt(pill.getAttribute("data-step"), 10);
      pill.classList.remove("active", "completed");
      if (stepNumber === "success" || s < stepNumber) {
        pill.classList.add("completed");
        pill.disabled = stepNumber === "success";
      } else if (s === stepNumber) {
        pill.classList.add("active");
        pill.disabled = false;
      } else {
        pill.disabled = s > state.maxUnlockedStep;
      }
    });

    if (stepNumber === 2) syncStep2Preview();
    if (stepNumber === 3) syncStep3Fields();
    if (stepNumber === 5) syncStep5Review();
    window.scrollTo({ top: 110, behavior: "smooth" });
  }

  /* ------------------------------------------------------------------------
     Step 1: Photo Upload, Resize Compression & Camera Capture
     ------------------------------------------------------------------------ */
  function compressImageDataUrl(dataUrl, callback) {
    var img = new Image();
    img.onload = function () {
      var maxW = 900;
      var scale = img.width > maxW ? maxW / img.width : 1;
      var w = Math.round(img.width * scale);
      var h = Math.round(img.height * scale);
      var canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      try {
        callback(canvas.toDataURL("image/jpeg", 0.78), w + "×" + h);
      } catch (e) {
        callback(dataUrl, img.width + "×" + img.height);
      }
    };
    img.onerror = function () {
      callback(dataUrl, "image");
    };
    img.src = dataUrl;
  }

  function setSelectedPhoto(dataUrl, filename, optionalCategoryHint) {
    state.photoDataUrl = dataUrl;
    state.photoFilename = filename || "captured-issue.jpg";
    if (optionalCategoryHint) {
      state.categoryHint = optionalCategoryHint;
    }
    state.aiAnalyzed = false;

    var previewBox = document.getElementById("photo-preview-box");
    var previewImg = document.getElementById("photo-preview-img");
    var metaText = document.getElementById("photo-meta-text");
    previewImg.src = dataUrl;
    metaText.textContent = state.photoFilename + " • Ready for AI analysis";
    previewBox.style.display = "block";
    document.getElementById("step1-next-btn").disabled = false;
  }

  function handleFileInput(file) {
    if (!file || !file.type.startsWith("image/")) {
      GunasoUI.showToast("Please select a valid image file (JPG, PNG, WebP).");
      return;
    }
    var reader = new FileReader();
    reader.onload = function (evt) {
      compressImageDataUrl(evt.target.result, function (compressedUrl) {
        setSelectedPhoto(compressedUrl, file.name);
      });
    };
    reader.readAsDataURL(file);
  }

  function renderDemoSampleButtons() {
    var grid = document.getElementById("demo-samples-grid");
    var samples = [
      { label: "Road Pothole", sub: "Road Damage", filename: "road-pothole-sample.jpg", src: GunasoData.SAMPLE_PHOTOS.road, category: "Road Damage" },
      { label: "Pipe Leakage", sub: "Water Leakage", filename: "water-pipe-leak.jpg", src: GunasoData.SAMPLE_PHOTOS.water, category: "Water Leakage" },
      { label: "Hanging Wire", sub: "Electricity", filename: "electric-pole-wire.jpg", src: GunasoData.SAMPLE_PHOTOS.electricity, category: "Electricity" },
      { label: "Waste Pile", sub: "Garbage", filename: "garbage-waste-pile.jpg", src: GunasoData.SAMPLE_PHOTOS.garbage, category: "Garbage" }
    ];

    grid.innerHTML = samples
      .map(function (s, idx) {
        return (
          '<button type="button" class="demo-sample-btn" data-sample-idx="' + idx + '">' +
          '<img class="demo-sample-thumb" src="' + s.src + '" alt="' + GunasoUI.escapeHtml(s.label) + '">' +
          '<span class="demo-sample-text">' +
          GunasoUI.escapeHtml(s.label) +
          '<span class="demo-sample-sub">' + GunasoUI.escapeHtml(s.sub) + "</span>" +
          "</span></button>"
        );
      })
      .join("");

    grid.querySelectorAll(".demo-sample-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-sample-idx"), 10);
        var sample = samples[idx];
        setSelectedPhoto(sample.src, sample.filename, sample.category);
        GunasoUI.showToast("Loaded sample photo: " + sample.label);
      });
    });
  }

  function stopCameraStream() {
    if (cameraStream) {
      cameraStream.getTracks().forEach(function (t) { t.stop(); });
      cameraStream = null;
    }
    document.getElementById("camera-modal").classList.remove("open");
  }

  function openCamera() {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: "environment" }, audio: false })
        .then(function (stream) {
          cameraStream = stream;
          var video = document.getElementById("camera-video");
          video.srcObject = stream;
          document.getElementById("camera-modal").classList.add("open");
        })
        .catch(function () {
          /* Fallback to native mobile capture input */
          GunasoUI.showToast("Camera permission unavailable — opening device photo capture.");
          document.getElementById("camera-file-input").click();
        });
    } else {
      document.getElementById("camera-file-input").click();
    }
  }

  /* ------------------------------------------------------------------------
     Step 2: Simulated AI Analysis
     ------------------------------------------------------------------------ */
  function syncStep2Preview() {
    document.getElementById("step2-thumb").src = state.photoDataUrl;
    document.getElementById("step2-filename").textContent = state.photoFilename;
    if (state.aiAnalyzed) {
      document.getElementById("ai-result-panel").style.display = "block";
      document.getElementById("step2-next-btn").disabled = false;
    } else {
      document.getElementById("ai-result-panel").style.display = "none";
      document.getElementById("step2-next-btn").disabled = true;
    }
  }

  function runSimulatedAI() {
    var analyzeBtn = document.getElementById("analyze-ai-btn");
    var loadingBox = document.getElementById("ai-loading-box");
    var resultPanel = document.getElementById("ai-result-panel");

    analyzeBtn.disabled = true;
    resultPanel.style.display = "none";
    loadingBox.style.display = "block";

    var s1 = document.getElementById("ai-step-scan");
    var s2 = document.getElementById("ai-step-cat");
    var s3 = document.getElementById("ai-step-sev");
    s1.textContent = "● Inspecting visual surface patterns...";
    s2.textContent = "○ Identifying civic issue category";
    s3.textContent = "○ Estimating public safety severity";

    setTimeout(function () {
      s1.textContent = "✓ Visual surface patterns inspected";
      s2.textContent = "● Identifying civic issue category...";
    }, 450);

    setTimeout(function () {
      s2.textContent = "✓ Civic issue category identified";
      s3.textContent = "● Estimating public safety severity...";
    }, 950);

    AIService.analyzeImage(state.photoDataUrl, {
      filename: state.photoFilename,
      categoryHint: state.categoryHint
    }).then(function (res) {
      s3.textContent = "✓ Public safety severity estimated";
      loadingBox.style.display = "none";
      resultPanel.style.display = "block";
      analyzeBtn.disabled = false;
      analyzeBtn.textContent = "Re-run AI Analysis";

      state.aiAnalyzed = true;
      state.category = res.category;
      state.severity = res.severity;
      state.title = res.title;
      state.complaintIndex = 0;
      state.description = res.complaints[0];

      document.getElementById("ai-category-select").value = res.category;
      document.getElementById("ai-severity-select").value = res.severity;
      document.getElementById("ai-observation-text").textContent = res.observation;
      document.getElementById("ai-confidence-badge").textContent =
        "Confidence: " + res.confidence + "% (Simulated)";

      document.getElementById("step2-next-btn").disabled = false;
      state.maxUnlockedStep = Math.max(state.maxUnlockedStep, 3);
    });
  }

  /* ------------------------------------------------------------------------
     Step 3: Complaint Generation & Editing
     ------------------------------------------------------------------------ */
  function syncStep3Fields() {
    var titleInput = document.getElementById("complaint-title-input");
    var textInput = document.getElementById("complaint-text-input");
    if (!state.title || !state.description) {
      var draft = AIService.getComplaintDrafts(state.category, state.severity);
      state.title = draft.title;
      state.description = draft.complaints[0];
    }
    titleInput.value = state.title;
    textInput.value = state.description;
    updateCharCount();
  }

  function updateCharCount() {
    var val = document.getElementById("complaint-text-input").value;
    document.getElementById("complaint-char-count").textContent = val.length + " characters";
  }

  /* ------------------------------------------------------------------------
     Step 4: Location Selection (Browser Geolocation + Interactive Ward Map)
     ------------------------------------------------------------------------ */
  function initLocationControls() {
    var wardSelect = document.getElementById("ward-select");
    wardSelect.innerHTML = GunasoData.WARD_LOCATIONS.map(function (w) {
      return (
        '<option value="' + GunasoUI.escapeHtml(w.ward) + '">' +
        GunasoUI.escapeHtml(w.ward + " — " + w.area) +
        "</option>"
      );
    }).join("");
    wardSelect.value = state.location.ward;
    document.getElementById("landmark-input").value = "New Baneshwor Chowk";
    updateLocationDisplay();

    wardSelect.addEventListener("change", function () {
      var found = GunasoData.WARD_LOCATIONS.find(function (w) {
        return w.ward === wardSelect.value;
      });
      if (found) {
        applyWardLocation(found, found.area);
      }
    });

    document.getElementById("landmark-input").addEventListener("input", function (e) {
      var landmark = e.target.value.trim() || state.location.ward;
      state.location.address = landmark + ", " + state.location.ward + ", Kathmandu Metro";
      updateLocationDisplay();
    });

    /* Interactive Map Click */
    var mapWrap = document.getElementById("map-canvas-wrap");
    mapWrap.addEventListener("click", function (e) {
      var rect = mapWrap.getBoundingClientRect();
      var xPct = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
      var yPct = Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100));

      /* Find nearest ward center on our SVG map */
      var nearest = GunasoData.WARD_LOCATIONS[0];
      var bestDist = Infinity;
      GunasoData.WARD_LOCATIONS.forEach(function (w) {
        var d = Math.hypot(w.x - xPct, w.y - yPct);
        if (d < bestDist) {
          bestDist = d;
          nearest = w;
        }
      });

      /* Compute fine-grained coordinates near that ward */
      var lat = nearest.lat + ((50 - yPct) * 0.00045);
      var lng = nearest.lng + ((xPct - 50) * 0.00055);
      state.location = {
        ward: nearest.ward,
        address: nearest.area + ", " + nearest.ward + ", Kathmandu Metro",
        lat: Number(lat.toFixed(4)),
        lng: Number(lng.toFixed(4)),
        x: xPct,
        y: yPct
      };

      wardSelect.value = nearest.ward;
      document.getElementById("landmark-input").value = nearest.area;
      updateLocationDisplay();
      GunasoUI.showToast("Pinned location in " + nearest.ward + " (" + nearest.area + ")");
    });

    /* Browser Geolocation API */
    document.getElementById("use-gps-btn").addEventListener("click", function () {
      var notice = document.getElementById("location-status-notice");
      if (!navigator.geolocation) {
        notice.className = "notice-box notice-warn";
        notice.textContent = "Geolocation is not supported in this browser. Please click on the map below to choose a location.";
        return;
      }

      notice.className = "notice-box";
      notice.textContent = "Requesting your current coordinates from browser...";

      navigator.geolocation.getCurrentPosition(
        function (pos) {
          var lat = Number(pos.coords.latitude.toFixed(4));
          var lng = Number(pos.coords.longitude.toFixed(4));

          /* Match nearest demo ward if within Kathmandu valley, else use current ward label */
          var nearest = GunasoData.WARD_LOCATIONS[0];
          var bestDist = Infinity;
          GunasoData.WARD_LOCATIONS.forEach(function (w) {
            var d = Math.hypot(w.lat - lat, w.lng - lng);
            if (d < bestDist) {
              bestDist = d;
              nearest = w;
            }
          });

          state.location = {
            ward: nearest.ward,
            address: "GPS Location (" + nearest.area + "), " + nearest.ward,
            lat: lat,
            lng: lng,
            x: nearest.x,
            y: nearest.y
          };
          wardSelect.value = nearest.ward;
          document.getElementById("landmark-input").value = "GPS Pin near " + nearest.area;
          updateLocationDisplay();

          notice.className = "notice-box notice-success";
          notice.textContent = "GPS location captured (" + lat + "°, " + lng + "°). You can refine the ward or street below.";
        },
        function () {
          notice.className = "notice-box notice-warn";
          notice.textContent = "Location permission was denied or unavailable. Click anywhere on the map below to choose a demo location.";
        },
        { timeout: 6000 }
      );
    });

    document.getElementById("choose-map-btn").addEventListener("click", function () {
      document.getElementById("map-picker-container").scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  function applyWardLocation(wardObj, landmark) {
    state.location = {
      ward: wardObj.ward,
      address: (landmark || wardObj.area) + ", " + wardObj.ward + ", Kathmandu Metro",
      lat: wardObj.lat,
      lng: wardObj.lng,
      x: wardObj.x,
      y: wardObj.y
    };
    document.getElementById("landmark-input").value = landmark || wardObj.area;
    updateLocationDisplay();
  }

  function updateLocationDisplay() {
    var pin = document.getElementById("map-pin");
    pin.style.left = state.location.x + "%";
    pin.style.top = state.location.y + "%";
    document.getElementById("map-ward-pill").textContent = "Selected: " + state.location.ward;
    document.getElementById("coord-display").textContent =
      Number(state.location.lat).toFixed(4) + "° N, " + Number(state.location.lng).toFixed(4) + "° E";
    document.getElementById("address-display").textContent = state.location.address;
  }

  /* ------------------------------------------------------------------------
     Step 5: Review & Submit to LocalStorage
     ------------------------------------------------------------------------ */
  function syncStep5Review() {
    state.title = document.getElementById("complaint-title-input").value.trim() || state.category + " Issue";
    state.description = document.getElementById("complaint-text-input").value.trim();
    state.citizenName = document.getElementById("citizen-name-input").value.trim() || "Anonymous Citizen";

    document.getElementById("review-photo").src = state.photoDataUrl;
    document.getElementById("review-category").textContent = state.category;
    document.getElementById("review-severity").innerHTML = GunasoUI.severityBadgeHtml(state.severity);
    document.getElementById("review-title").textContent = state.title;
    document.getElementById("review-complaint").textContent = state.description;
    document.getElementById("review-location").textContent =
      state.location.address + " (" + state.location.lat + "°, " + state.location.lng + "°)";
    document.getElementById("review-citizen").textContent = state.citizenName;
  }

  function submitComplaint() {
    var result = GunasoData.saveNewComplaint({
      title: state.title,
      category: state.category,
      severity: state.severity,
      description: state.description,
      citizenName: state.citizenName,
      location: {
        ward: state.location.ward,
        address: state.location.address,
        lat: state.location.lat,
        lng: state.location.lng
      },
      photo: state.photoDataUrl
    });

    if (!result.ok) {
      GunasoUI.showToast("Could not save to LocalStorage (storage may be full).");
      return;
    }

    var newId = result.complaint.id;
    document.getElementById("success-complaint-id").textContent = newId;
    document.getElementById("success-track-link").href = "track.html?id=" + encodeURIComponent(newId);
    goToStep("success");
    GunasoUI.showToast("Complaint " + newId + " submitted!");
  }

  function resetWizard() {
    state.currentStep = 1;
    state.maxUnlockedStep = 1;
    state.photoDataUrl = "";
    state.photoFilename = "";
    state.aiAnalyzed = false;
    state.title = "";
    state.description = "";
    document.getElementById("photo-preview-box").style.display = "none";
    document.getElementById("step1-next-btn").disabled = true;
    document.getElementById("analyze-ai-btn").textContent = "Analyze with AI";
    document.getElementById("citizen-name-input").value = "";
    goToStep(1);
  }

  /* ------------------------------------------------------------------------
     Wire Events on DOMContentLoaded
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    /* Read optional ?category= from landing page */
    var params = new URLSearchParams(window.location.search);
    var catParam = params.get("category");
    if (catParam && GunasoData.CATEGORIES.indexOf(catParam) !== -1) {
      state.categoryHint = catParam;
      var badge = document.getElementById("preselected-cat-badge");
      badge.textContent = "Category Hint: " + catParam;
      badge.style.display = "inline-flex";
    }

    renderDemoSampleButtons();
    initLocationControls();

    /* Stepper click navigation */
    document.querySelectorAll(".wizard-step-pill").forEach(function (pill) {
      pill.addEventListener("click", function () {
        var targetStep = parseInt(pill.getAttribute("data-step"), 10);
        if (!pill.disabled && targetStep <= state.maxUnlockedStep) {
          goToStep(targetStep);
        }
      });
    });

    /* Step 1 file & drag-drop */
    var photoInput = document.getElementById("photo-file-input");
    var cameraFileInput = document.getElementById("camera-file-input");
    var uploadZone = document.getElementById("upload-zone");

    document.getElementById("choose-photo-btn").addEventListener("click", function () {
      photoInput.click();
    });
    document.getElementById("use-camera-btn").addEventListener("click", openCamera);

    photoInput.addEventListener("change", function () {
      if (this.files && this.files[0]) handleFileInput(this.files[0]);
      this.value = "";
    });
    cameraFileInput.addEventListener("change", function () {
      if (this.files && this.files[0]) handleFileInput(this.files[0]);
      this.value = "";
    });

    uploadZone.addEventListener("dragover", function (e) {
      e.preventDefault();
      uploadZone.classList.add("dragover");
    });
    uploadZone.addEventListener("dragleave", function () {
      uploadZone.classList.remove("dragover");
    });
    uploadZone.addEventListener("drop", function (e) {
      e.preventDefault();
      uploadZone.classList.remove("dragover");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFileInput(e.dataTransfer.files[0]);
      }
    });

    document.getElementById("remove-photo-btn").addEventListener("click", function () {
      state.photoDataUrl = "";
      state.aiAnalyzed = false;
      document.getElementById("photo-preview-box").style.display = "none";
      document.getElementById("step1-next-btn").disabled = true;
    });

    /* Camera modal controls */
    document.getElementById("close-camera-modal").addEventListener("click", stopCameraStream);
    document.getElementById("cancel-camera-btn").addEventListener("click", stopCameraStream);
    document.getElementById("snap-photo-btn").addEventListener("click", function () {
      var video = document.getElementById("camera-video");
      var canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
      var dataUrl = canvas.toDataURL("image/jpeg", 0.8);
      stopCameraStream();
      setSelectedPhoto(dataUrl, "camera-capture.jpg");
    });

    /* Step transitions */
    document.getElementById("step1-next-btn").addEventListener("click", function () {
      goToStep(2);
    });
    document.getElementById("step2-back-btn").addEventListener("click", function () {
      goToStep(1);
    });
    document.getElementById("analyze-ai-btn").addEventListener("click", runSimulatedAI);

    document.getElementById("ai-category-select").addEventListener("change", function (e) {
      state.category = e.target.value;
      var draft = AIService.getComplaintDrafts(state.category, state.severity);
      state.title = draft.title;
      state.description = draft.complaints[0];
    });
    document.getElementById("ai-severity-select").addEventListener("change", function (e) {
      state.severity = e.target.value;
      var draft = AIService.getComplaintDrafts(state.category, state.severity);
      state.title = draft.title;
      state.description = draft.complaints[0];
    });

    document.getElementById("step2-next-btn").addEventListener("click", function () {
      goToStep(3);
    });
    document.getElementById("step3-back-btn").addEventListener("click", function () {
      goToStep(2);
    });

    /* Step 3 complaint actions */
    document.getElementById("complaint-text-input").addEventListener("input", function (e) {
      state.description = e.target.value;
      updateCharCount();
    });
    document.getElementById("complaint-title-input").addEventListener("input", function (e) {
      state.title = e.target.value;
    });
    document.getElementById("regenerate-complaint-btn").addEventListener("click", function () {
      var draft = AIService.getComplaintDrafts(state.category, state.severity);
      state.complaintIndex = (state.complaintIndex + 1) % draft.complaints.length;
      state.description = draft.complaints[state.complaintIndex];
      document.getElementById("complaint-text-input").value = state.description;
      updateCharCount();
      GunasoUI.showToast("Generated alternate formal complaint draft.");
    });
    document.getElementById("edit-complaint-btn").addEventListener("click", function () {
      var textarea = document.getElementById("complaint-text-input");
      textarea.focus();
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
      document.getElementById("edit-status-hint").textContent = "Editing mode active — modify any details above.";
    });

    document.getElementById("step3-next-btn").addEventListener("click", function () {
      if (!document.getElementById("complaint-text-input").value.trim()) {
        GunasoUI.showToast("Please enter a complaint description.");
        return;
      }
      goToStep(4);
    });
    document.getElementById("step4-back-btn").addEventListener("click", function () {
      goToStep(3);
    });
    document.getElementById("step4-next-btn").addEventListener("click", function () {
      goToStep(5);
    });
    document.getElementById("step5-back-btn").addEventListener("click", function () {
      goToStep(4);
    });
    document.getElementById("submit-complaint-btn").addEventListener("click", submitComplaint);

    /* Success buttons */
    document.getElementById("copy-id-btn").addEventListener("click", function () {
      var idText = document.getElementById("success-complaint-id").textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(idText).then(function () {
          GunasoUI.showToast("Copied " + idText + " to clipboard.");
        });
      } else {
        GunasoUI.showToast("Complaint ID: " + idText);
      }
    });
    document.getElementById("report-another-btn").addEventListener("click", resetWizard);
  });
})();
