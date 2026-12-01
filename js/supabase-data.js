(function (global) {
  "use strict";

  var CATEGORIES = ["Road Damage", "Water Leakage", "Electricity", "Garbage", "Other"];
  var SEVERITIES = ["Low", "Medium", "High"];
  var DEPARTMENTS = ["Unassigned", "Road Division", "Water Supply", "Electricity", "Sanitation", "General"];
  var STATUSES = ["Pending", "Assigned", "In Progress", "Resolved"];
  var PLACEHOLDER_IMAGE = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380"><rect width="640" height="380" fill="#e8eef3"/><text x="320" y="190" text-anchor="middle" fill="#486581" font-family="Arial" font-size="22">No complaint photo</text></svg>');

  var client = null;
  function clientReady() {
    if (client) return client;
    var appConfig = global.CONFIG;
    if (!appConfig && typeof CONFIG !== "undefined") appConfig = CONFIG;
    if (!appConfig) throw new Error("Configuration is missing. Check that config.js loads before js/supabase-data.js.");
    if (!global.supabase || !global.supabase.createClient) throw new Error("Supabase library failed to load. Check the Supabase CDN script and network connection.");
    var url = String(appConfig.SUPABASE_URL || "").trim();
    var key = String(appConfig.SUPABASE_PUBLISHABLE_KEY || "").trim();
    if (!/^https:\/\/[^.]+\.supabase\.co\/?$/.test(url)) throw new Error("The Supabase project URL is missing or invalid.");
    if (!key || key.includes("PASTE_") || key.includes("...")) throw new Error("The Supabase publishable key is missing or invalid. Paste the publishable key in config.js.");
    if (!/^(sb_publishable_|eyJ)/.test(key)) throw new Error("The key in config.js is not a Supabase publishable key.");
    client = global.supabase.createClient(url, key);
    global.GunasoSupabaseClient = client;
    return client;
  }

  function normalize(row) {
    if (!row) return null;
    return {
      id: row.id,
      complaintCode: row.complaint_code,
      code: row.complaint_code,
      title: row.description ? row.description.split(".")[0].slice(0, 90) : row.category,
      category: row.category,
      severity: row.severity,
      aiConfidence: row.ai_confidence,
      description: row.description,
      suggestedComplaint: row.suggested_complaint,
      location: {
        address: row.location_text || "Selected location",
        lat: row.latitude,
        lng: row.longitude
      },
      photo: row.image_url,
      imageUrl: row.image_url,
      status: row.status,
      department: row.department,
      resolutionNote: row.resolution_note,
      citizenName: "Citizen",
      submittedAt: row.created_at,
      updatedAt: row.updated_at,
      isDemo: false,
      userId: row.user_id
    };
  }

  async function getAllComplaints() {
    var sb = clientReady();
    var res = await sb.from("complaints").select("*").order("created_at", { ascending: false });
    if (res.error) throw res.error;
    return (res.data || []).map(normalize);
  }

  async function getOwnComplaints() {
    var sb = clientReady();
    var user = await sb.auth.getUser();
    if (user.error || !user.data.user) return [];
    var res = await sb.from("complaints").select("*").eq("user_id", user.data.user.id).order("created_at", { ascending: false });
    if (res.error) throw res.error;
    return (res.data || []).map(normalize);
  }

  async function getComplaintById(id) {
    var sb = clientReady();
    var code = String(id || "").trim().toUpperCase();
    var res = await sb.from("complaints").select("*").or("complaint_code.eq." + code + ",id.eq." + code).maybeSingle();
    if (res.error) throw res.error;
    return normalize(res.data);
  }

  async function uploadComplaintImage(fileOrBlob, filename) {
    var sb = clientReady();
    var user = await sb.auth.getUser();
    if (user.error || !user.data.user) throw new Error("Please sign in before uploading a photo.");
    var safeName = String(filename || "complaint.jpg").replace(/[^a-zA-Z0-9._-]/g, "-");
    var path = user.data.user.id + "/" + Date.now() + "-" + safeName;
    var res = await sb.storage.from("complaint-images").upload(path, fileOrBlob, {
      cacheControl: "3600",
      upsert: false,
      contentType: fileOrBlob.type || "image/jpeg"
    });
    if (res.error) {
      if (/bucket not found/i.test(res.error.message || "")) throw new Error("The complaint-images storage bucket is missing. Run supabase/storage-setup.sql in the Supabase SQL Editor, then retry.");
      throw res.error;
    }
    var publicUrl = sb.storage.from("complaint-images").getPublicUrl(path);
    return { path: path, publicUrl: publicUrl.data.publicUrl };
  }

  async function saveNewComplaint(payload) {
    var sb = clientReady();
    var user = await sb.auth.getUser();
    if (user.error || !user.data.user) throw new Error("Please sign in before submitting.");

    var image = await uploadComplaintImage(payload.imageBlob, payload.imageName);
    var record = {
      user_id: user.data.user.id,
      image_url: image.publicUrl,
      category: payload.category,
      severity: payload.severity,
      ai_confidence: payload.aiConfidence || null,
      description: payload.description,
      suggested_complaint: payload.suggestedComplaint || payload.description,
      latitude: payload.location.lat,
      longitude: payload.location.lng,
      location_text: payload.location.address,
      status: "Pending",
      department: "Unassigned",
      resolution_note: ""
    };

    var res = await sb.from("complaints").insert(record).select("*").single();
    if (res.error) {
      await sb.storage.from("complaint-images").remove([image.path]);
      throw res.error;
    }
    return { ok: true, complaint: normalize(res.data) };
  }

  async function updateComplaint(id, updates) {
    var sb = clientReady();
    var dbUpdates = {
      department: updates.department,
      status: updates.status,
      resolution_note: updates.resolutionNote || "",
      updated_at: new Date().toISOString()
    };
    var res = await sb.from("complaints").update(dbUpdates).eq("id", id).select("*").single();
    if (res.error) throw res.error;
    return normalize(res.data);
  }

  async function deleteComplaint(complaint) {
    var sb = clientReady();
    var id = typeof complaint === "string" ? complaint : complaint.id;
    var record = typeof complaint === "string" ? await getComplaintById(id) : complaint;
    var res = await sb.from("complaints").delete().eq("id", id);
    if (res.error) throw res.error;

    if (record && record.imageUrl) {
      try {
        var marker = "/complaint-images/";
        var publicIndex = record.imageUrl.indexOf(marker);
        var path = publicIndex >= 0 ? record.imageUrl.substring(publicIndex + marker.length) : "";
        if (path) await sb.storage.from("complaint-images").remove([decodeURIComponent(path)]);
      } catch (e) { /* Database deletion succeeded; storage cleanup is best-effort. */ }
    }
  }

  async function signIn(email, password) {
    var sb = clientReady();
    var res = await sb.auth.signInWithPassword({ email: email, password: password });
    if (res.error) throw res.error;
    return res.data;
  }

  async function signUp(name, email, password, username) {
    var sb = clientReady();
    var res = await sb.auth.signUp({ email: email, password: password, options: { data: { name: name, username: username || "" } } });
    if (res.error) throw res.error;
    return res.data;
  }

  async function ensureOwnProfile(user, fallbackRole, fallbackName) {
    var sb = clientReady();
    var existing = await sb.from("profiles").select("id,name,email,username,role").eq("id", user.id).maybeSingle();
    if (existing.error) throw existing.error;
    if (!existing.data) {
      var inserted = await sb.from("profiles").insert({
        id: user.id,
        name: fallbackName || (user.user_metadata && user.user_metadata.name) || "Citizen",
        email: user.email,
        username: (user.user_metadata && user.user_metadata.username) || null,
        role: "citizen"
      }).select("*").single();
      if (inserted.error) throw inserted.error;
      return inserted.data;
    }
    return existing.data;
  }

  async function signOut() { var sb = clientReady(); var r = await sb.auth.signOut(); if (r.error) throw r.error; }
  async function getSession() { var sb = clientReady(); var r = await sb.auth.getSession(); if (r.error) throw r.error; return r.data.session; }
  async function getProfile() { var sb = clientReady(); var u = await sb.auth.getUser(); if (u.error) throw u.error; if (!u.data.user) return null; var r = await sb.from("profiles").select("*").eq("id", u.data.user.id).maybeSingle(); if (r.error) throw r.error; if (!r.data) return ensureOwnProfile(u.data.user, "citizen"); return r.data; }

  global.GunasoData = {
    CATEGORIES: CATEGORIES,
    SEVERITIES: SEVERITIES,
    DEPARTMENTS: DEPARTMENTS,
    STATUSES: STATUSES,
    SAMPLE_PHOTOS: {},
    PLACEHOLDER_IMAGE: PLACEHOLDER_IMAGE,
    getAllComplaints: getAllComplaints,
    getOwnComplaints: getOwnComplaints,
    getComplaintById: getComplaintById,
    saveNewComplaint: saveNewComplaint,
    updateComplaint: updateComplaint,
    deleteComplaint: deleteComplaint,
    signIn: signIn,
    signUp: signUp,
    signOut: signOut,
    getSession: getSession,
    getProfile: getProfile,
    getClient: clientReady
  };
})(window);
