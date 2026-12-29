// app.js — WeatherSphere Main Bootstrap (Enhanced with geolocation, mobile nav, language-aware voice)

// ===== GLOBAL UTILITIES =====
window.showToast = function(msg, type, duration) {
  type = type || 'info';
  duration = duration || 3000;
  var toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = 'toast ' + (type === 'success' ? 'success' : type === 'error' ? 'error' : '');
  toast.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(function() { toast.classList.add('hidden'); }, duration);
};

window.closeModal = function(id) {
  var el = document.getElementById(id);
  if (el) el.classList.add('hidden');
};

window.openSettings = function() {
  var modal = document.getElementById('settings-modal');
  if (modal) modal.classList.remove('hidden');
  var inp = document.getElementById('api-key-input');
  if (inp) inp.value = (window.AppState && AppState.apiKey) ? AppState.apiKey : (localStorage.getItem('ws_api_key') || '');
  var unit = (window.AppState && AppState.unit) ? AppState.unit : (localStorage.getItem('ws_unit') || 'metric');
  var btnC = document.getElementById('unit-c');
  var btnF = document.getElementById('unit-f');
  if (btnC && btnF) {
    btnC.classList.toggle('active', unit !== 'imperial');
    btnF.classList.toggle('active', unit === 'imperial');
  }
};

// ===== SAFE INIT WRAPPER =====
function safeInit(name, fn) {
  try { fn(); console.log('[WeatherSphere] ' + name + ' initialized'); }
  catch(e) { console.error('[WeatherSphere] ' + name + ' FAILED:', e); }
}


// ===== DYNAMIC VOICE COMMAND HINTS =====
// Updates the voice command example panel based on selected language
function updateVoiceHints(lang) {
  var cmds = document.querySelectorAll('.voice-cmd');
  if (!cmds || cmds.length < 4) return;

  var hints = {
    ta: [
      '<i class="fa-solid fa-cloud-sun"></i> "வானிலை Chennai"',
      '<i class="fa-solid fa-globe"></i> "ஆங்கிலம் / தமிழ்"',
      '<i class="fa-solid fa-power-off"></i> "AC இயக்கு / நிறுத்து"',
      '<i class="fa-solid fa-location-dot"></i> "என் இடம்"'
    ],
    hi: [
      '<i class="fa-solid fa-cloud-sun"></i> "मौसम Mumbai"',
      '<i class="fa-solid fa-globe"></i> "switch to English"',
      '<i class="fa-solid fa-power-off"></i> "turn on / off AC"',
      '<i class="fa-solid fa-location-dot"></i> "मेरा स्थान"'
    ],
    en: [
      '<i class="fa-solid fa-cloud-sun"></i> "weather in [city]"',
      '<i class="fa-solid fa-globe"></i> "switch to [language]"',
      '<i class="fa-solid fa-power-off"></i> "turn on/off [device]"',
      '<i class="fa-solid fa-location-dot"></i> "my location"'
    ],
    es: [
      '<i class="fa-solid fa-cloud-sun"></i> "clima en Madrid"',
      '<i class="fa-solid fa-globe"></i> "cambiar a inglés"',
      '<i class="fa-solid fa-power-off"></i> "encender / apagar"',
      '<i class="fa-solid fa-location-dot"></i> "mi ubicación"'
    ],
    fr: [
      '<i class="fa-solid fa-cloud-sun"></i> "météo à Paris"',
      '<i class="fa-solid fa-globe"></i> "switch to English"',
      '<i class="fa-solid fa-power-off"></i> "allumer / éteindre"',
      '<i class="fa-solid fa-location-dot"></i> "ma position"'
    ]
  };

  var selected = hints[lang] || hints['en'];
  cmds.forEach(function(el, i) {
    if (selected[i]) el.innerHTML = selected[i];
  });
}
// ===== GEOLOCATION =====
function detectLocation(silent) {
  if (!navigator.geolocation) {
    if (!silent) showToast('Geolocation not supported', 'error');
    return;
  }
  if (!silent) showToast(' Detecting your location...', 'info', 5000);
  navigator.geolocation.getCurrentPosition(
    function(pos) {
      var lat = pos.coords.latitude;
      var lon = pos.coords.longitude;
      // Reverse geocode using OpenWeatherMap
      var key = window.AppState ? AppState.apiKey : '';
      if (key) {
        var url = 'https://api.openweathermap.org/geo/1.0/reverse?lat=' + lat + '&lon=' + lon + '&limit=1&appid=' + key;
        fetch(url)
          .then(function(r) { return r.json(); })
          .then(function(data) {
            if (data && data.length > 0) {
              var city = data[0].name;
              showLocationSplash(city, lat, lon);
            } else {
              showLocationSplash('Lat: ' + lat.toFixed(2) + ', Lon: ' + lon.toFixed(2), lat, lon);
            }
          })
          .catch(function() {
            showLocationSplash('Lat: ' + lat.toFixed(2) + ', Lon: ' + lon.toFixed(2), lat, lon);
          });
      } else {
        // No API key: use nominatim for reverse geocode
        fetch('https://nominatim.openstreetmap.org/reverse?lat=' + lat + '&lon=' + lon + '&format=json', {headers:{'Accept-Language':'en'}})
          .then(function(r) { return r.json(); })
          .then(function(d) {
            var city = (d.address && (d.address.city || d.address.town || d.address.village)) || d.display_name.split(',')[0];
            showLocationSplash(city, lat, lon);
          })
          .catch(function() {
            showLocationSplash('Your Location', lat, lon);
          });
      }
    },
    function(err) {
      var msgs = { 1: 'Location permission denied', 2: 'Location unavailable', 3: 'Location timed out' };
      if (!silent) showToast(' ' + (msgs[err.code] || 'Location error'), 'error');
    },
    { timeout: 10000, maximumAge: 300000 }
  );
}

function showLocationSplash(cityName, lat, lon) {
  var splash = document.getElementById('location-splash');
  var cityEl = document.getElementById('splash-city');
  var loadBtn = document.getElementById('splash-load-btn');
  if (!splash || !cityEl) return;

  cityEl.textContent = cityName;
  splash.classList.remove('hidden');

  // Auto-hide after 8s
  clearTimeout(window._splashTimer);
  window._splashTimer = setTimeout(function() {
    splash.classList.add('hidden');
  }, 8000);

  // Remove old listener, add new
  var newLoadBtn = loadBtn.cloneNode(true);
  loadBtn.parentNode.replaceChild(newLoadBtn, loadBtn);
  newLoadBtn.addEventListener('click', function() {
    splash.classList.add('hidden');
    if (window.WeatherEngine) {
      if (AppState.apiKey) {
        WeatherEngine.fetchWeather(cityName);
        var inp = document.getElementById('city-search');
        if (inp) inp.value = cityName;
      } else {
        // Load by coordinates via demo or show toast
        WeatherEngine.fetchWeather(cityName);
        var inp = document.getElementById('city-search');
        if (inp) inp.value = cityName;
      }
    }
    // Center map on location
    if (window.MapEngine && lat && lon) MapEngine.setView(lat, lon, 10);
  });
}

// ===== MOBILE PANEL ROUTING =====
function activatePanel(panelName) {
  var allPanels = document.querySelectorAll('.panel');
  var allBtns = document.querySelectorAll('.bottom-nav-btn');

  allPanels.forEach(function(p) { p.dataset.active = 'false'; });
  allBtns.forEach(function(b) { b.classList.remove('active'); });

  // Map panel names to which aside/section to show
  var panelMap = {
    'weather': 'panel-left',
    'map':     'panel-center',
    'devices': 'panel-right',
    'more':    'panel-right'
  };

  var targetId = panelMap[panelName];
  if (targetId) {
    var panel = document.getElementById(targetId);
    if (panel) {
      panel.dataset.active = 'true';
      // For "more", scroll to playlist card
      if (panelName === 'more') {
        var playlistCard = document.getElementById('playlist-card');
        if (playlistCard) setTimeout(function() { playlistCard.scrollIntoView({behavior:'smooth'}); }, 100);
      }
      if (panelName === 'map' && window.MapEngine && typeof MapEngine.refresh === 'function') {
        setTimeout(function() { MapEngine.refresh(); }, 80);
      }
    }
  }

  // Activate matching bottom nav btn
  document.querySelectorAll('.bottom-nav-btn[data-panel="' + panelName + '"]').forEach(function(btn) {
    btn.classList.add('active');
  });
}

// ===== MAIN BOOTSTRAP =====
// ===== SEARCH HISTORY =====
window.SearchHistory = (function() {
  var STORAGE_KEY = 'ws_search_history';
  var MAX_ITEMS = 15;

  function getHistory() {
    try {
      var data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch(e) { return []; }
  }

  function saveHistory(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_ITEMS))); }
    catch(e) {}
  }

  function addEntry(city, country, temp, conditionId) {
    var list = getHistory();
    // Remove existing entry for same city (case-insensitive)
    var lc = city.toLowerCase();
    list = list.filter(function(item) { return item.city.toLowerCase() !== lc; });
    // Add new entry at the top
    list.unshift({
      city: city,
      country: country || '',
      temp: temp || '',
      conditionId: conditionId || 800,
      timestamp: Date.now()
    });
    saveHistory(list);
  }

  function removeEntry(city) {
    var list = getHistory();
    var lc = city.toLowerCase();
    list = list.filter(function(item) { return item.city.toLowerCase() !== lc; });
    saveHistory(list);
  }

  function clearAll() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function renderDropdown(containerId, onSelect) {
    var container = document.getElementById(containerId);
    if (!container) return;
    var list = getHistory();

    if (list.length === 0) {
      container.innerHTML = '<div class="search-history-empty"><i class="fa-solid fa-clock-rotate-left"></i>No search history yet</div>';
      container.classList.remove('hidden');
      return;
    }

    var html = '<div class="search-history-header"><span><i class="fa-solid fa-clock-rotate-left"></i> Recent Searches</span><button class="search-history-clear" data-action="clear-all">Clear All</button></div>';

    list.forEach(function(item, idx) {
      var emoji = (window.ThemeEngine && window.ThemeEngine.getEmoji) ? ThemeEngine.getEmoji(item.conditionId) : '\u{1F321}';
      var timeAgo = getTimeAgo(item.timestamp);
      html += '<div class="search-history-item" data-city="' + escapeAttr(item.city) + '">';
      html += '  <span class="sh-icon"><i class="fa-solid fa-clock-rotate-left"></i></span>';
      html += '  <span class="sh-city">' + escapeHtml(item.city) + '</span>';
      if (item.country) html += '  <span class="sh-country">' + escapeHtml(item.country) + '</span>';
      if (item.temp) html += '  <span class="sh-temp">' + escapeHtml(String(item.temp)) + '</span>';
      html += '  <button class="sh-delete" data-delete="' + escapeAttr(item.city) + '" title="Remove"><i class="fa-solid fa-xmark"></i></button>';
      html += '</div>';
    });

    container.innerHTML = html;
    container.classList.remove('hidden');

    // Event delegation
    container.onclick = function(e) {
      var clearBtn = e.target.closest('[data-action="clear-all"]');
      if (clearBtn) {
        e.stopPropagation();
        clearAll();
        container.classList.add('hidden');
        return;
      }
      var delBtn = e.target.closest('[data-delete]');
      if (delBtn) {
        e.stopPropagation();
        removeEntry(delBtn.getAttribute('data-delete'));
        renderDropdown(containerId, onSelect);
        return;
      }
      var item = e.target.closest('.search-history-item');
      if (item) {
        var city = item.getAttribute('data-city');
        container.classList.add('hidden');
        if (onSelect) onSelect(city);
      }
    };
  }

  function hide(containerId) {
    var el = document.getElementById(containerId);
    if (el) el.classList.add('hidden');
  }

  function getTimeAgo(ts) {
    var diff = Date.now() - ts;
    var mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + 'm ago';
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + 'h ago';
    var days = Math.floor(hrs / 24);
    return days + 'd ago';
  }

  function escapeHtml(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function escapeAttr(s) { return s.replace(/"/g,'&quot;').replace(/'/g, '&#39;'); }

  return { getHistory: getHistory, addEntry: addEntry, removeEntry: removeEntry, clearAll: clearAll, renderDropdown: renderDropdown, hide: hide };
})();

document.addEventListener('DOMContentLoaded', function() {
  console.log('%c WeatherSphere Loading... ', 'background:#0a1628;color:#4fc3f7;font-size:14px;font-weight:bold;');

  // Load saved settings
  if (window.AppState) {
    AppState.apiKey   = localStorage.getItem('ws_api_key') || '';
    AppState.unit     = localStorage.getItem('ws_unit')    || 'metric';
    AppState.language = localStorage.getItem('ws_lang')    || 'en';
  }

  // Expose detectLocation globally for voice
  window.app = { detectLocation: function() { detectLocation(false); } };

  // ---- Language ----
  safeInit('LanguageEngine', function() {
    if (window.LanguageEngine) LanguageEngine.init();
  });

  // ---- Map ----
  safeInit('MapEngine', function() {
    if (window.MapEngine && typeof L !== 'undefined') MapEngine.init();
    else if (typeof L === 'undefined') {
      console.warn('Leaflet not loaded — map disabled');
      var mapEl = document.getElementById('map');
      if (mapEl) mapEl.innerHTML = '<div class="card-empty-sm" style="height:100%;display:flex;align-items:center;justify-content:center;">Map requires internet connection</div>';
    }
  });

  // ---- Device Engine ----
  safeInit('DeviceEngine', function() {
    if (window.DeviceEngine) DeviceEngine.init();
  });

  // ---- Playlist Engine ----
  safeInit('PlaylistEngine', function() {
    if (window.PlaylistEngine) PlaylistEngine.init();
  });

  // ---- Voice Engine ----
  safeInit('VoiceEngine', function() {
    if (window.VoiceEngine) VoiceEngine.init();
  });

  // ---- AI Advice on weather update ----
  if (window.AppState && window.AIAdviceEngine) {
    AppState.on('weatherUpdated', function(weather) {
      safeInit('AIAdvice render', function() { AIAdviceEngine.update(weather, AppState.aqi); });
    });
    AppState.on('aqiUpdated', function(aqi) {
      if (AppState.weather) AIAdviceEngine.update(AppState.weather, aqi);
    });
  }

  // ===== SETTINGS =====
  var settingsBtn = document.getElementById('settings-btn');
  if (settingsBtn) settingsBtn.addEventListener('click', window.openSettings);

  var saveKeyBtn = document.getElementById('save-key-btn');
  if (saveKeyBtn) saveKeyBtn.addEventListener('click', function() {
    var key = (document.getElementById('api-key-input') || {}).value || '';
    key = key.trim();
    if (window.AppState) AppState.apiKey = key;
    localStorage.setItem('ws_api_key', key);
    showToast(key ? 'API key saved!' : 'API key cleared', 'success');
    closeModal('settings-modal');
  });

  var demoBtn = document.getElementById('demo-btn');
  if (demoBtn) demoBtn.addEventListener('click', function() {
    closeModal('settings-modal');
    if (window.WeatherEngine) WeatherEngine.loadDemo();
  });

  var demoQuickBtn = document.getElementById('demo-quick-btn');
  if (demoQuickBtn) demoQuickBtn.addEventListener('click', function() {
    if (window.WeatherEngine) WeatherEngine.loadDemo();
    else showToast('WeatherEngine not loaded', 'error');
  });

  // ===== UNIT TOGGLE =====
  var unitC = document.getElementById('unit-c');
  var unitF = document.getElementById('unit-f');
  if (unitC) unitC.addEventListener('click', function() {
    if (window.AppState) AppState.unit = 'metric';
    localStorage.setItem('ws_unit', 'metric');
    unitC.classList.add('active');
    if (unitF) unitF.classList.remove('active');
    if (window.AppState && AppState.location && AppState.location.city && window.WeatherEngine) WeatherEngine.fetchWeather(AppState.location.city);
  });
  if (unitF) unitF.addEventListener('click', function() {
    if (window.AppState) AppState.unit = 'imperial';
    localStorage.setItem('ws_unit', 'imperial');
    unitF.classList.add('active');
    if (unitC) unitC.classList.remove('active');
    if (window.AppState && AppState.location && AppState.location.city && window.WeatherEngine) WeatherEngine.fetchWeather(AppState.location.city);
  });
  if (localStorage.getItem('ws_unit') === 'imperial' && unitF && unitC) {
    unitF.classList.add('active'); unitC.classList.remove('active');
  }

  // ===== CLOSE MODALS ON OVERLAY CLICK =====
  document.querySelectorAll('.modal-overlay').forEach(function(el) {
    el.addEventListener('click', function(e) { if (e.target === el) el.classList.add('hidden'); });
  });

  // ===== SEARCH (desktop) =====
  var searchInput = document.getElementById('city-search');
  var searchBtn   = document.getElementById('search-btn');

  function doSearch(city) {
    city = city || (searchInput ? searchInput.value.trim() : '');
    if (!city) { showToast('Enter a city name', 'error'); return; }
    if (!window.WeatherEngine) { showToast('Weather engine not ready', 'error'); return; }
    var key = window.AppState ? AppState.apiKey : '';
    if (!key) {
      showToast('No API key — loading demo. Add key in Settings.', 'warn', 4000);
      WeatherEngine.loadDemo(); return;
    }
    WeatherEngine.fetchWeather(city);
  }

  if (searchBtn) searchBtn.addEventListener('click', function() { doSearch(); });
  if (searchInput) searchInput.addEventListener('keydown', function(e) { if (e.key === 'Enter') doSearch(); });

  // ===== MOBILE SEARCH =====
  var mobileSearchToggle = document.getElementById('mobile-search-toggle');
  var mobileSearchBar = document.getElementById('mobile-search-bar');
  var mobileSearchInput = document.getElementById('city-search-mobile');
  var mobileSearchBtn = document.getElementById('search-btn-mobile');

  if (mobileSearchToggle) mobileSearchToggle.addEventListener('click', function() {
    if (mobileSearchBar) {
      mobileSearchBar.classList.toggle('hidden');
      if (!mobileSearchBar.classList.contains('hidden') && mobileSearchInput) mobileSearchInput.focus();
    }
  });
  if (mobileSearchBtn) mobileSearchBtn.addEventListener('click', function() {
    doSearch(mobileSearchInput ? mobileSearchInput.value.trim() : '');
    if (mobileSearchBar) mobileSearchBar.classList.add('hidden');
  });
  if (mobileSearchInput) mobileSearchInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      doSearch(mobileSearchInput.value.trim());
      if (mobileSearchBar) mobileSearchBar.classList.add('hidden');
    }
  });

  // ===== SEARCH HISTORY HOOKS =====
  // Save to history when weather is successfully fetched
  if (window.AppState && window.SearchHistory) {
    AppState.on('weatherUpdated', function(w) {
      if (w && w.city) {
        var unitL = (AppState.unit === 'metric') ? '\u00B0C' : '\u00B0F';
        SearchHistory.addEntry(w.city, w.country || '', w.temp + unitL, w.conditionId || 800);
      }
    });
  }

  // Show history dropdown on focus
  if (searchInput && window.SearchHistory) {
    searchInput.addEventListener('focus', function() {
      SearchHistory.renderDropdown('search-history', function(city) {
        searchInput.value = city;
        doSearch(city);
      });
    });
    // Hide on outside click
    document.addEventListener('click', function(e) {
      var historyEl = document.getElementById('search-history');
      var wrap = document.getElementById('search-wrap');
      if (historyEl && wrap && !wrap.contains(e.target)) {
        historyEl.classList.add('hidden');
      }
    });
  }

  // Mobile search history
  if (mobileSearchInput && window.SearchHistory) {
    mobileSearchInput.addEventListener('focus', function() {
      SearchHistory.renderDropdown('search-history-mobile', function(city) {
        mobileSearchInput.value = city;
        doSearch(city);
        if (mobileSearchBar) mobileSearchBar.classList.add('hidden');
      });
    });
    document.addEventListener('click', function(e) {
      var historyEl = document.getElementById('search-history-mobile');
      var bar = document.getElementById('mobile-search-bar');
      if (historyEl && bar && !bar.contains(e.target)) {
        historyEl.classList.add('hidden');
      }
    });
  }

  // ===== LOCATION BUTTON =====
  var locationBtn = document.getElementById('location-btn');
  if (locationBtn) locationBtn.addEventListener('click', function() { detectLocation(false); });

  // ===== MOBILE BOTTOM NAV =====
  document.querySelectorAll('.bottom-nav-btn[data-panel]').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var panel = btn.getAttribute('data-panel');
      if (panel) activatePanel(panel);
    });
  });

  // Default mobile panel
  if (window.matchMedia('(max-width: 960px)').matches) {
    activatePanel('weather');
  }

  // ===== KEYBOARD SHORTCUTS =====
  document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === '/') {
      if (searchInput) { searchInput.focus(); e.preventDefault(); }
    }
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay').forEach(function(el) { el.classList.add('hidden'); });
      if (mobileSearchBar) mobileSearchBar.classList.add('hidden');
    }
  });

  // ===== AUTO-DETECT LOCATION ON FIRST OPEN =====
  var hasDetectedLocation = sessionStorage.getItem('ws_location_detected');
  if (!hasDetectedLocation) {
    sessionStorage.setItem('ws_location_detected', '1');
    setTimeout(function() {
      detectLocation(true); // Silent mode — only shows splash, no "detecting" toast
    }, 1200);
  }

  // ===== LANGUAGE CHANGE -> UPDATE VOICE HINTS =====
  if (window.AppState) {
    AppState.on('languageChanged', function(lang) {
      updateVoiceHints(lang);
    });
    // Apply on load too
    updateVoiceHints(AppState.language || 'en');
  }

  // ===== FIRST-RUN HINT =====
  var storedKey = localStorage.getItem('ws_api_key');
  setTimeout(function() {
    if (!storedKey) {
      showToast('Welcome!  Location detected. Click Settings to add API key, or Try Demo!', 'info', 7000);
    }
  }, 2500);

  
  // ===== VOICE AUTO-SUGGEST DEVICES ON WEATHER UPDATE =====
  var _pageOpenTime = Date.now();
  if (window.AppState && window.DeviceEngine) {
    AppState.on('weatherUpdated', function(weather) {
      // Only trigger if page open >5s (needs user gesture for audio) and devices exist
      if (Date.now() - _pageOpenTime < 5000) return;
      if (!AppState.devices || AppState.devices.length === 0) return;
      if (DeviceEngine.voiceAutoSuggest) {
        setTimeout(function() { DeviceEngine.voiceAutoSuggest(weather); }, 2000);
      }
    });
  }

  console.log('%c WeatherSphere Ready! 9 Engines Active ', 'background:#0a1628;color:#4fc3f7;font-size:12px;');
});
