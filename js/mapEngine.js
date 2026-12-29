// mapEngine.js — Leaflet.js Interactive Map Engine (with defensive checks)
window.MapEngine = (function() {
  var map = null;
  var marker = null;
  var windLayerEnabled = false;
  var windArrows = [];

  function init() {
    // Defensive: check Leaflet is loaded
    if (typeof L === 'undefined') {
      console.warn('[MapEngine] Leaflet not available');
      return;
    }
    var mapEl = document.getElementById('map');
    if (!mapEl) return;

    map = L.map('map', {
      center: [20, 77],
      zoom: 4,
      zoomControl: true
    });

    // Free OpenStreetMap tile layer (no API key required)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors | Weather: OpenWeatherMap',
      maxZoom: 19
    }).addTo(map);

    // Click on map => fetch weather
    map.on('click', function(e) {
      var lat = e.latlng.lat;
      var lng = e.latlng.lng;
      if (window.AppState && AppState.apiKey && window.WeatherEngine) {
        showToast('Fetching weather for this location...');
        WeatherEngine.fetchWeatherByCoords(lat, lng);
        placeMarker(lat, lng);
      } else {
        showToast('Add an API key in Settings to use map click', 'warn');
      }
    });

    // Locate me button
    var locateBtn = document.getElementById('map-locate-btn');
    if (locateBtn) locateBtn.addEventListener('click', function() {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function(pos) {
          var lat = pos.coords.latitude;
          var lng = pos.coords.longitude;
          map.setView([lat, lng], 10);
          placeMarker(lat, lng);
          if (window.AppState && AppState.apiKey && window.WeatherEngine) {
            WeatherEngine.fetchWeatherByCoords(lat, lng);
          } else {
            showToast('Add API key in Settings to fetch weather', 'warn');
          }
        }, function() {
          showToast('Location access denied', 'error');
        });
      } else {
        showToast('Geolocation not supported', 'error');
      }
    });

    // Wind layer toggle
    var windBtn = document.getElementById('map-wind-btn');
    if (windBtn) windBtn.addEventListener('click', function() {
      windLayerEnabled = !windLayerEnabled;
      windBtn.classList.toggle('active', windLayerEnabled);
      if (windLayerEnabled) showWindLayer();
      else clearWindLayer();
    });

    // Listen for weather updates => fly to city
    if (window.AppState) {
      AppState.on('weatherUpdated', function(weather) {
        if (weather.lat && weather.lon) {
          map.setView([weather.lat, weather.lon], 10, { animate: true });
          placeMarker(weather.lat, weather.lon);
          if (windLayerEnabled) showWindLayer();
          showMapPopup(weather);
        }
      });
    }

    console.log('[MapEngine] Leaflet map initialized');
  }

  function placeMarker(lat, lng) {
    if (!map) return;
    if (marker) map.removeLayer(marker);
    var iconHtml = '<div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#4fc3f7,#81d4fa);border:3px solid white;box-shadow:0 0 20px rgba(79,195,247,0.8);display:flex;align-items:center;justify-content:center;font-size:16px;">&#128205;</div>';
    var icon = L.divIcon({ className:'', html: iconHtml, iconSize:[36,36], iconAnchor:[18,36] });
    marker = L.marker([lat, lng], { icon: icon }).addTo(map);
  }

  function showMapPopup(weather) {
    if (!map) return;
    var emoji = (window.ThemeEngine) ? ThemeEngine.getEmoji(weather.conditionId, weather.isNight) : '';
    var speedUnit = (window.AppState && AppState.unit === 'imperial') ? 'mph' : 'km/h';
    L.popup({ closeButton: true, className: 'ws-map-popup' })
      .setLatLng([weather.lat, weather.lon])
      .setContent(
        '<div style="font-family:Inter,sans-serif;min-width:140px;color:#e8f4fd;">' +
        '<div style="font-weight:700;font-size:1rem;">' + weather.city + ', ' + weather.country + '</div>' +
        '<div style="font-size:1.8rem;margin:4px 0;">' + emoji + '</div>' +
        '<div style="font-size:1.6rem;font-weight:800;">' + weather.temp + '&deg;</div>' +
        '<div style="font-size:0.8rem;opacity:0.7;text-transform:capitalize;">' + weather.condition + '</div>' +
        '<div style="font-size:0.75rem;margin-top:6px;opacity:0.6;">&#128167; ' + weather.humidity + '% &nbsp; &#127788; ' + weather.wind + ' ' + speedUnit + '</div>' +
        '</div>'
      )
      .openOn(map);
  }

  function showWindLayer() {
    clearWindLayer();
    if (!map || !window.AppState) return;
    var w = AppState.weather;
    var center = AppState.location;
    if (!center || !center.lat || !w) return;

    var count = Math.min(Math.ceil(w.wind / 10) + 4, 20);
    for (var i = 0; i < count; i++) {
      var lat = center.lat + (Math.random() - 0.5) * 4;
      var lng = center.lon + (Math.random() - 0.5) * 4;
      var deg = Math.floor(Math.random() * 360);
      var iconHtml = '<div style="color:rgba(79,195,247,0.7);font-size:18px;transform:rotate(' + deg + 'deg);">&#10148;</div>';
      var icon = L.divIcon({ className:'', html: iconHtml, iconSize:[20,20], iconAnchor:[10,10] });
      var a = L.marker([lat, lng], { icon: icon }).addTo(map);
      windArrows.push(a);
    }
  }

  function clearWindLayer() {
    windArrows.forEach(function(a) { if (map) map.removeLayer(a); });
    windArrows = [];
  }

  function setView(lat, lon, zoom) { if (map) map.setView([lat, lon], zoom || 10, {animate:true}); }
  function refresh() { if (map) map.invalidateSize(); }
  return { init: init, setView: setView, refresh: refresh };
})();
console.log('[WeatherSphere] MapEngine loaded');


