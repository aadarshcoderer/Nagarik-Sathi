(function () {
  "use strict";

  var NEPALI = {
    "Home":"गृहपृष्ठ","Report Issue":"समस्या दर्ता","Track Complaint":"गुनासो अवस्था","Admin":"प्रशासन","Report Now":"अहिले दर्ता गर्नुहोस्","Login / Register":"लगइन / दर्ता","Login":"लगइन","Register":"दर्ता","Logout":"बाहिरिनुहोस्",
    "NAGRIK SATHI • Municipal Civic Grievance Prototype":"नगरपालिका नागरिक गुनासो सेवा","Municipal Civic Grievance Prototype":"नगरपालिका नागरिक गुनासो सेवा","NAGRIK SATHI • AI-Assisted Citizen Issue Reporting":"नगरपालिका नागरिक समस्या सेवा","NAGRIK SATHI • Citizen Grievance Status Tracker":"नागरिक गुनासो स्थिति","Live Civic Complaint Prototype":"नगरपालिका नागरिक सेवा","Live Supabase Status":"लाइभ गुनासो स्थिति","Gemini AI & Supabase Prototype":"नागरिक समस्या सेवा",
    "AI-Assisted Civic Reporting Portal":"AI-सहायक नागरिक समस्या पोर्टल","See it. Report it. Solve it.":"देख्नुहोस्। दर्ता गर्नुहोस्। समाधान गराउनुहोस्।","Report civic problems quickly with AI-assisted complaint generation and location-based reporting.":"फोटोको सहायताले नागरिक समस्या छिटो दर्ता गर्नुहोस् र स्थान सहित नगरपालिकालाई पठाउनुहोस्।","Report an Issue":"समस्या दर्ता गर्नुहोस्","Track Complaint":"गुनासो अवस्था हेर्नुहोस्","Citizen account required. Reports and status updates are saved securely in Supabase.":"गुनासो दर्ता गर्न नागरिक खातामा लगइन गर्नुहोस्। सबै जानकारी सुरक्षित रूपमा संरक्षित हुन्छ।",
    "Citizen Complaint Portal":"नागरिक गुनासो पोर्टल","Supabase Live":"सक्रिय सेवा","Report a real civic issue":"वास्तविक नागरिक समस्या दर्ता गर्नुहोस्","Login, upload a photo, analyze it with Gemini, select the exact location, and submit it securely.":"लगइन गरेर फोटो अपलोड गर्नुहोस्, फोटो विश्लेषण गर्नुहोस्, सही स्थान छान्नुहोस् र गुनासो पेश गर्नुहोस्।",
    "Reportable Civic Issues":"दर्ता गर्न मिल्ने नागरिक समस्याहरू","What would you like to report?":"कुन समस्या दर्ता गर्न चाहनुहुन्छ?","Select an issue category below to start a report, or upload any civic photo and let the AI assistant classify it.":"समस्याको प्रकार छान्नुहोस् वा फोटो अपलोड गरेर सहायक प्रणालीले वर्गीकरणमा मद्दत गराउँनुहोस्।",
    "Road Damage":"सडक क्षति","Potholes, broken asphalt, damaged drainage covers, and unsafe pedestrian footpaths.":"खाल्डो, टुक्रिएको धुलो/कालो पहिरो, सडक ढाक्ने ढकनी वा असुरक्षित पैदल मार्ग।","Report Road Issue →":"सडक समस्या दर्ता गर्नुहोस् →","Water Leakage":"पानी चुहावट","Burst drinking water pipes, leaking valves, road flooding, and damaged supply joints.":"फुटेको खानेपानी पाइप, चुहावट, सडकमा पानी जम्नु वा वितरण जोइन्ट बिग्रनु।","Report Water Issue →":"पानी समस्या दर्ता गर्नुहोस् →","Electricity":"विद्युत","Broken streetlights, leaning utility poles, sparking transformers, and low-hanging cables.":"बिग्रेको स्ट्रीट लाइट, लट्ठी वा झुण्डिएको विद्युत तार।","Report Power Issue →":"विद्युत समस्या दर्ता गर्नुहोस् →","Garbage":"फोहोर व्यवस्थापन","Overflowing waste bins, uncollected roadside garbage piles, and blocked street drains.":"उम्लिएको फोहोर, सडक छेउको थुप्रो वा गारो नाली।","Report Waste Issue →":"फोहोर समस्या दर्ता गर्नुहोस् →",
    "How It Works":"यसरी काम गर्छ","From street photo to municipal action":"सडकको फोटोदेखि नगरपालिकाको समाधानसम्म","Designed so any resident can submit an accurate, department-ready report in under a minute.":"कुनै पनि नागरिकले सजिलै छिटो र स्पष्ट गुनासो पेश गर्न सक्ने गरी तयार गरिएको।","Capture the Problem":"समस्या कैद गर्नुहोस्","Take a photo directly with your phone camera or upload an existing image of the civic issue from your device.":"फोनबाट समस्या फोटो खिच्नुहोस् वा उपकरणमा भएको फोटो अपलोड गर्नुहोस्।","AI Assists Your Report":"AI ले गुनासो तयार गर्न मद्दत गर्छ","Gemini analyzes the uploaded photo and provides an editable category, severity, and complaint draft.":"अपलोड गरिएको फोटो विश्लेषण गरेर प्रकार, गम्भीरता र गुनासो मसौदा तयार गर्छ।","Track Until Resolved":"समाधान नहुन्जेल अवस्था हेर्नुहोस्","Receive a unique tracking ID (such as GS-2026-0047) and monitor municipality assignment and repair progress.":"विशिष्ट गुनासो नम्बर प्राप्त गर्नुहोस् र जिम्मेवारी तथा समाधान अवस्था हेर्नुहोस्।",
    "Recent Municipal Grievances":"हालका नगरपालिका गुनासाहरू","Search All Complaints":"सबै गुनासो खोज्नुहोस्","Citizen Portal":"नागरिक पोर्टल","Municipality":"नगरपालिका","Admin Dashboard":"प्रशासन ड्यासबोर्ड","Ward Analytics":"वडा विश्लेषण","Road Division Demo":"सडक विभाग","No complaints yet":"अहिलेसम्म कुनै गुनासो छैन","Citizen reports will appear after the first submission.":"पहिलो गुनासो दर्ता भएपछि यहाँ देखिनेछ।","Complaints unavailable":"गुनासो उपलब्ध छैन","Check Supabase configuration and connection.":"इन्टरनेट तथा सिस्टम जडान जाँच गर्नुहोस्।","View Status":"स्थिति हेर्नुहोस्",
    "Report a Civic Issue":"नागरिक समस्या दर्ता गर्नुहोस्","Capture a photo, review the Gemini AI analysis, confirm the real location, and submit your report.":"फोटो खिच्नुहोस्, AI विश्लेषण हेर्नुहोस्, स्थान पुष्टि गर्नुहोस् र गुनासो पेश गर्नुहोस्।","Upload or Capture Photo":"फोटो अपलोड वा खिच्नुहोस्","Step 1 — Upload or Capture Photo":"चरण १ — फोटो अपलोड वा खिच्नुहोस्","Upload or capture a photo":"फोटो अपलोड वा खिच्नुहोस्","Drag and drop a photo here, choose from your device, or capture directly with your camera.":"यहाँ फोटो ड्र्याग गर्नुहोस्, उपकरणबाट छान्नुहोस् वा कैमरा प्रयोग गरेर खिच्नुहोस्।","Choose Photo":"फोटो छान्नुहोस्","Use Camera":"कैमरा प्रयोग गर्नुहोस्","Remove Photo":"फोटो हटाउनुहोस्","Supported: JPG, PNG, WebP":"सपोर्ट: JPG, PNG, WebP","Continue to AI Analysis →":"AI विश्लेषणमा जानुहोस् →","Step 2 — AI Issue Analysis":"चरण २ — फोटो विश्लेषण","Gemini Vision AI":"Gemini फोटो विश्लेषण","Analyze with AI":"AI ले विश्लेषण गर्ने","Continue to Complaint →":"गुनासो विवरणमा जानुहोस् →","Step 3 — Review & Edit Complaint":"चरण ३ — गुनासो हेर्नुहोस्/सम्पादन गर्नुहोस्","Issue Summary Title":"समस्याको छोटो शिर्षक","Generated Complaint":"गुनासो विवरण","Citizen Name (Optional)":"नागरिकको नाम (वैकल्पिक)","Continue to Location →":"स्थान चयनमा जानुहोस् →","Step 4 — Where did this happen?":"चरण ४ — यो कहाँ भएको हो?","Use My Current Location":"मेरो हालको स्थान प्रयोग गर्नुहोस्","Choose on Map":"नक्सामा स्थान छान्नुहोस्","Search location":"स्थान खोज्नुहोस्","Search area or address in Nepal...":"नेपालमा इलाका वा ठेगाना खोज्नुहोस्...","Step 5 — Final Review & Submit":"चरण ५ — अन्तिम समीक्षा तथा पेश गर्नुहोस्","Submit Complaint":"गुनासो पेश गर्नुहोस्","Complaint Submitted Successfully":"गुनासो सफलतापूर्वक पेश भयो","Track Complaint Status":"गुनासो अवस्था हेर्नुहोस्","Your Submitted Complaints":"तपाईंका पेश गरिएका गुनासाहरू","Complaint Tracking ID":"गुनासो ट्र्याकिङ नम्बर","Track Status":"स्थिति हेर्नुहोस्","Search/Filter":"खोज/छनाेट","Search ID, issue, or ward...":"नम्बर, समस्या वा वडा खोज्नुहोस्...","No complaints yet. Report your first issue.":"अहिलेसम्म गुनासो छैन। पहिलो समस्या दर्ता गर्नुहोस्।",
    "Login":"लगइन","Register":"दर्ता","Full name":"पूरा नाम","Email":"इमेल","Password":"पासवर्ड","Citizen & Admin Portal":"नागरिक तथा प्रशासन पोर्टल","Create citizen account":"नागरिक खाता खोल्नुहोस्","Login / Register":"लगइन / दर्ता",
    "Municipality Dashboard":"नगरपालिका ड्यासबोर्ड","Municipality Officer":"नगरपालिका कर्मचारी","Total Complaints":"कुल गुनासो","Pending":"पेन्डिङ","Assigned":"तोकिनेको","In Progress":"काम हुँदै","Resolved":"समाधान भएको","Recent Citizen Complaints":"हालका नागरिक गुनासाहरू","All Municipal Complaints":"सबै नगरपालिका गुनासाहरू","Search and filter grievances across wards, categories, and departments.":"वडा, प्रकार तथा विभाग अनुसार गुनासो खोज्नुहोस्।","Municipal Departments":"नगरपालिका विभागहरू","Civic Grievance Analytics":"नागरिक गुनासो विश्लेषण","Complaints by Category":"प्रकारअनुसार गुनासो","Complaints by Status":"स्थितिअनुसार गुनासो","Complaints Over Time":"समयअनुसार गुनासो","Severity Breakdown":"गम्भीरता विवरण","Delete Complaint":"गुनासो हटाउनुहोस्","Save Update":"परिवर्तन सुरक्षित गर्नुहोस्","Assign Department":"विभाग तोक्नुहोस्","Change Status":"स्थिति परिवर्तन गर्नुहोस्","Resolution / Inspection Note":"समाधान / निरीक्षण टिप्पणी","Unassigned":"तोकिएको छैन","Road Division":"सडक विभाग","Water Supply":"पानी आपूर्ति","Sanitation":"सरसफाइ","General":"सामान्य",
    "© 2026 Gunaso Sathi":"© २०२६ गुनासो साथी","Built with HTML5, CSS3 & Vanilla JavaScript":"","Student Hackathon Prototype":"","NAGRIK SATHI":"नागरिक साथी","Nagrik Sathi":"नागरिक साथी","Gunaso Sathi":"गुनासो साथी","See it • Report it • Solve it":"हेर्नुहोस् • दर्ता गर्नुहोस् • समाधान गर्नुहोस्"
  };

  var originals = new WeakMap();
  var enNameBrand = null;

  function walk(node) {
    if (node.nodeType === 3) {
      var text = node.textContent;
      if (!text || !text.trim()) return;
      if (!originals.has(node)) originals.set(node, text);
      var original = originals.get(node);
      var trimmed = original.trim();
      var prefix = original.match(/^\s*/)[0];
      var suffix = original.match(/\s*$/)[0];
      node.textContent = prefix + (NEPALI[trimmed] !== undefined ? NEPALI[trimmed] : trimmed) + suffix;
      if (NEPALI[trimmed] === "") node.textContent = "";
      return;
    }
    for (var child = node.firstChild; child; child = child.nextSibling) walk(child);
  }

  function setBrandNames() {
    var lang = localStorage.getItem("gunaso_lang") || "ne";
    document.querySelectorAll(".brand-name").forEach(function (el) {
      if (lang === "ne") el.innerHTML = '<span class="gunaso-word">Gunaso</span> <span class="sathi-word">Sathi</span>';
      else el.innerHTML = '<span class="gunaso-word">Gunaso</span> <span class="sathi-word">Sathi</span>';
    });
  }

  function restoreEnglish() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var nodes=[];
    while(walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function(node){ if(originals.has(node)) node.textContent=originals.get(node); });
  }

  function applyLanguage(lang) {
    localStorage.setItem("gunaso_lang", lang);
    document.documentElement.lang = lang === "ne" ? "ne" : "en";
    if (lang === "ne") walk(document.body); else restoreEnglish();
    setBrandNames();
    document.querySelectorAll(".language-option").forEach(function(btn){
      var active = btn.getAttribute("data-lang") === lang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    document.querySelectorAll(".demo-samples-bar,.legacy-map-hidden").forEach(function(el){ el.style.display="none"; });
  }

  function ensureToggle() {
    var parent = document.querySelector(".navbar-inner");
    if (!parent || document.querySelector(".language-switch")) return;

    var switcher = document.createElement("div");
    switcher.className = "language-switch";
    switcher.setAttribute("role", "group");
    switcher.setAttribute("aria-label", "Language selector");
    switcher.innerHTML = '<button type="button" class="language-option" data-lang="en">EN</button><button type="button" class="language-option" data-lang="ne">ने</button>';

    switcher.querySelectorAll(".language-option").forEach(function (button) {
      button.addEventListener("click", function () {
        applyLanguage(button.getAttribute("data-lang"));
      });
    });

    parent.appendChild(switcher);
  }

  function replaceBrandMarks() {
    document.querySelectorAll(".brand-mark").forEach(function(mark){
      mark.innerHTML='<img src="img/logo.png" alt="Gunaso Sathi logo">';
      mark.setAttribute("aria-hidden","false");
    });
  }

  document.addEventListener("DOMContentLoaded",function(){
    replaceBrandMarks();
    ensureToggle();
    applyLanguage(localStorage.getItem("gunaso_lang") || "ne");
  });

  window.GunasoI18n = { applyLanguage:applyLanguage };
})();
