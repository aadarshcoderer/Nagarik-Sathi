(function (global) {
  "use strict";

  var map, marker, geocoder, autocomplete, placesService;
  var selected = null;

  function load(callback) {
    if (global.google && global.google.maps) { callback(); return; }
    var key = global.CONFIG && global.CONFIG.GOOGLE_MAPS_API_KEY;
    if (!key || key.indexOf("PASTE_") === 0) { showError("Google Maps API is not configured yet."); return; }
    global.gunasoMapsReady = callback;
    var script = document.createElement("script");
    script.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(key) + "&libraries=places&callback=gunasoMapsReady";
    script.async = true;
    script.defer = true;
    script.onerror = function () { showError("Google Maps could not be loaded. Check your internet connection and API key."); };
    document.head.appendChild(script);
  }

  function showError(message) {
    var el = document.getElementById("location-status-notice");
    if (el) { el.className = "notice-box notice-warn"; el.textContent = message; }
  }

  function setAddress(latLng) {
    if (!geocoder) return;
    selected.address = "Resolving address...";
    updateDisplay();
    geocoder.geocode({ location: latLng }, function (results, status) {
      if (status === "OK" && results && results[0]) selected.address = results[0].formatted_address;
      else selected.address = "Selected location (reverse geocoding unavailable)";
      updateDisplay();
    });
  }

  function updateDisplay() {
    if (!selected) return;
    selected.confirmed = true;
    var coords = document.getElementById("coord-display");
    var address = document.getElementById("address-display");
    var pill = document.getElementById("map-ward-pill");
    if (coords) coords.textContent = "Lat: " + selected.lat.toFixed(6) + "  Lng: " + selected.lng.toFixed(6);
    if (address) address.textContent = selected.address;
    if (pill) pill.textContent = "✓ Location Selected";
    var notice = document.getElementById("location-status-notice");
    if (notice) { notice.className = "notice-box notice-success"; notice.innerHTML = "<div><strong>✓ Location Selected</strong><br>" + escapeHtml(selected.address) + "</div>"; }
  }

  function escapeHtml(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]; }); }

  function selectLatLng(latLng, address) {
    selected = { lat: latLng.lat(), lng: latLng.lng(), address: address || "Selected location", confirmed: true };
    marker.setPosition(latLng);
    map.panTo(latLng);
    if (!address) setAddress(latLng); else updateDisplay();
  }

  function init() {
    var canvas = document.getElementById("google-map-canvas");
    if (!canvas) return;
    if (map) { google.maps.event.trigger(map, "resize"); return; }
    try {
      geocoder = new google.maps.Geocoder();
      // Start in Butwal so reports are useful even when device GPS is unavailable.
      var defaultCenter = { lat: 27.700769, lng: 83.4483 };
      map = new google.maps.Map(canvas, { center: defaultCenter, zoom: 12, mapTypeControl: false, streetViewControl: false, fullscreenControl: false });
      marker = new google.maps.Marker({ map: map, position: defaultCenter, draggable: true });

      map.addListener("click", function (event) { selectLatLng(event.latLng); });
      marker.addListener("dragend", function (event) { selectLatLng(event.latLng); });

      if (navigator.geolocation && global.isSecureContext) {
        navigator.geolocation.getCurrentPosition(function (pos) {
          var latLng = new google.maps.LatLng(pos.coords.latitude, pos.coords.longitude);
          map.setCenter(latLng); map.setZoom(16); selectLatLng(latLng);
        }, function () {}, { enableHighAccuracy: true, timeout: 7000, maximumAge: 300000 });
      }

      var input = document.getElementById("map-place-search");
      var searchButton = document.getElementById("search-map-btn");
      function searchPhoton(query) {
        var url = "https://photon.komoot.io/api/?q=" + encodeURIComponent(query + ", Nepal") + "&countrycode=NP&limit=5&lat=27.700769&lon=83.4483";
        return fetch(url).then(function (response) {
          if (!response.ok) throw new Error("Place search service is unavailable.");
          return response.json();
        }).then(function (data) {
          var feature = data.features && data.features.find(function (item) { return item.geometry && item.geometry.coordinates; });
          if (!feature) throw new Error("No matching place was found in Nepal.");
          var coords = feature.geometry.coordinates;
          var props = feature.properties || {};
          var label = [props.name, props.city || props.district, props.state, props.country].filter(Boolean).filter(function (part, index, all) { return all.indexOf(part) === index; }).join(", ");
          var point = new google.maps.LatLng(coords[1], coords[0]);
          map.setCenter(point);
          map.setZoom(15);
          selectLatLng(point, label || query);
        });
      }
      function searchAddress() {
        var query = input && input.value.trim();
        if (!query) { showError("Enter a place or address to search."); return; }
        geocoder.geocode({ address: query, componentRestrictions: { country: "NP" } }, function (results, status) {
          if (status !== "OK" || !results || !results[0]) {
            searchPhoton(query).catch(function () { showError("Could not find that place. Check your connection, try a nearby landmark, or tap the map."); });
            return;
          }
          var result = results[0];
          map.setCenter(result.geometry.location);
          map.setZoom(15);
          selectLatLng(result.geometry.location, result.formatted_address || query);
        });
      }
      if (searchButton) searchButton.addEventListener("click", searchAddress);
      if (input) input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") { event.preventDefault(); searchAddress(); }
      });
      if (input && google.maps.places) {
        autocomplete = new google.maps.places.Autocomplete(input, { componentRestrictions: { country: "np" }, fields: ["geometry","formatted_address","name"] });
        autocomplete.bindTo("bounds", map);
        autocomplete.addListener("place_changed", function () {
          var place = autocomplete.getPlace();
          if (!place.geometry || !place.geometry.location) { showError("Please choose a suggested place, or tap the map manually."); return; }
          map.fitBounds(place.geometry.viewport || place.geometry.location);
          map.setZoom(place.geometry.viewport ? 16 : 17);
          selectLatLng(place.geometry.location, place.formatted_address || place.name);
        });
      }

      var gps = document.getElementById("use-gps-btn");
      if (gps) gps.addEventListener("click", function () {
        if (!global.isSecureContext) { showError("Current location needs a secure HTTPS page. On this local IP address, search for Butwal or tap the map instead."); return; }
        if (!navigator.geolocation) { showError("Geolocation is unavailable. Please select manually on the map."); return; }
        navigator.geolocation.getCurrentPosition(function (pos) { var latLng = new google.maps.LatLng(pos.coords.latitude, pos.coords.longitude); map.setCenter(latLng); map.setZoom(16); selectLatLng(latLng); }, function () { showError("Location permission was denied. You can still tap or search on the map."); }, { enableHighAccuracy: true, timeout: 7000 });
      });
    } catch (err) { showError("Google Map initialization failed. Check that Maps JavaScript API is enabled."); }
  }

  function getSelected() { return selected; }
  function clearSelected() { selected = null; }

  global.GunasoMap = { load: load, init: init, getSelected: getSelected, clearSelected: clearSelected };
})(window);
