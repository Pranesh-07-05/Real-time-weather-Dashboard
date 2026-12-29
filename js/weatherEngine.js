// weatherEngine.js — OpenWeatherMap API integration
window.WeatherEngine = (function() {
  const BASE_URL = 'https://api.openweathermap.org/data/2.5';

  function unitLabel() { return AppState.unit === 'metric' ? '°C' : '°F'; }
  function speedLabel() { return AppState.unit === 'metric' ? 'km/h' : 'mph'; }
  function cToF(c) { return Math.round(c * 9 / 5 + 32); }
  function kmhToMph(k) { return Math.round(k * 0.621371); }

  async function fetchWeather(city) {
    const key = AppState.apiKey;
    if (!key) {
      showToast('No API key — loading demo data', 'warn');
      loadDemo();
      return;
    }
    showToast('Fetching weather');
    try {
      const res = await fetch(`${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${key}&units=${AppState.unit}`);
      if (!res.ok) throw new Error(res.status === 404 ? 'City not found' : 'API error ' + res.status);
      const data = await res.json();
      const parsed = parseWeather(data);
      AppState.setWeather(parsed);
      AppState.location = { lat: data.coord.lat, lon: data.coord.lon, city: parsed.city, country: parsed.country };
      renderWeatherCard(parsed);
      // Fire async tasks
      fetchForecast(city, key);
      fetchAqi(data.coord.lat, data.coord.lon, key);
      showToast(`Weather loaded for ${parsed.city}`, 'success');
    } catch (e) {
      showToast(e.message || 'Failed to fetch weather', 'error');
      console.error(e);
    }
  }

  async function fetchWeatherByCoords(lat, lon) {
    const key = AppState.apiKey;
    if (!key) { loadDemo(); return; }
    try {
      const res = await fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${key}&units=${AppState.unit}`);
      if (!res.ok) throw new Error('API error ' + res.status);
      const data = await res.json();
      const parsed = parseWeather(data);
      AppState.setWeather(parsed);
      AppState.location = { lat, lon, city: parsed.city, country: parsed.country };
      renderWeatherCard(parsed);
      fetchForecast(parsed.city, key);
      fetchAqi(lat, lon, key);
    } catch(e) { console.error(e); }
  }

  async function fetchForecast(city, key) {
    try {
      const res = await fetch(`${BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${key}&units=${AppState.unit}&cnt=40`);
      if (!res.ok) return;
      const data = await res.json();
      const daily = parseForecast(data.list);
      AppState.setForecast(daily);
      renderForecastStrip(daily);
      renderForecastChart(daily);
    } catch(e) { console.error('Forecast error:', e); }
  }

  async function fetchAqi(lat, lon, key) {
    try {
      const res = await fetch(`${BASE_URL}/air_pollution?lat=${lat}&lon=${lon}&appid=${key}`);
      if (!res.ok) return;
      const data = await res.json();
      const comp = data.list[0].components;
      const aqiVal = data.list[0].main.aqi;
      const labels = ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
      const parsed = {
        value: aqiVal * 50,
        index: aqiVal,
        label: labels[aqiVal] || 'Unknown',
        pm25: comp.pm2_5.toFixed(1),
        pm10: comp.pm10.toFixed(1),
        o3: comp.o3.toFixed(1),
        no2: comp.no2.toFixed(1)
      };
      AppState.setAqi(parsed);
      renderAqi(parsed);
    } catch(e) { console.error('AQI error:', e); }
  }

  function parseWeather(d) {
    const now = Date.now() / 1000;
    const isNight = now < d.sys.sunrise || now > d.sys.sunset;
    return {
      city: d.name,
      country: d.sys.country,
      temp: Math.round(d.main.temp),
      feelsLike: Math.round(d.main.feels_like),
      humidity: d.main.humidity,
      wind: Math.round(d.wind.speed * (AppState.unit === 'metric' ? 3.6 : 1)),
      windDir: getWindDir(d.wind.deg),
      visibility: ((d.visibility || 10000) / 1000).toFixed(1),
      pressure: d.main.pressure,
      condition: d.weather[0].description,
      conditionId: d.weather[0].id,
      isNight,
      sunrise: d.sys.sunrise,
      sunset: d.sys.sunset,
      lat: d.coord.lat,
      lon: d.coord.lon
    };
  }

  function parseForecast(list) {
    // Group by day, pick noon reading
    const days = {};
    list.forEach(item => {
      const date = new Date(item.dt * 1000);
      const dayKey = date.toDateString();
      const hour = date.getHours();
      if (!days[dayKey] || Math.abs(hour - 12) < Math.abs(new Date(days[dayKey].dt * 1000).getHours() - 12)) {
        days[dayKey] = item;
      }
    });
    return Object.values(days).slice(0, 5).map(item => {
      const date = new Date(item.dt * 1000);
      return {
        day: date.toLocaleDateString('en', { weekday: 'short' }),
        date: date.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        icon: ThemeEngine.getEmoji(item.weather[0].id),
        conditionId: item.weather[0].id,
        hi: Math.round(item.main.temp_max),
        lo: Math.round(item.main.temp_min),
        desc: item.weather[0].description,
        rain: item.pop ? Math.round(item.pop * 100) + '%' : '0%',
        humidity: item.main.humidity,
        wind: Math.round(item.wind.speed * (AppState.unit === 'metric' ? 3.6 : 1))
      };
    });
  }

  function getWindDir(deg) {
    const dirs = ['N','NE','E','SE','S','SW','W','NW'];
    return dirs[Math.round(deg / 45) % 8];
  }

  function renderWeatherCard(w) {
    document.getElementById('weather-loading').classList.add('hidden');
    const wc = document.getElementById('weather-content');
    wc.classList.remove('hidden');

    document.getElementById('wc-city').textContent = w.city;
    document.getElementById('wc-country').textContent = w.country;
    document.getElementById('wc-date').textContent = new Date().toLocaleDateString('en', { weekday:'long', month:'long', day:'numeric' });
    document.getElementById('wc-temp').textContent = w.temp + unitLabel();
    document.getElementById('wc-feels').textContent = w.feelsLike + unitLabel();
    document.getElementById('wc-humidity').textContent = w.humidity + '%';
    document.getElementById('wc-wind').textContent = w.wind + ' ' + speedLabel();
    document.getElementById('wc-visibility').textContent = w.visibility + ' km';
    document.getElementById('wc-pressure').textContent = w.pressure + ' hPa';
    document.getElementById('wc-desc').textContent = w.condition;

    const emoji = ThemeEngine.getEmoji(w.conditionId, w.isNight);
    document.getElementById('wc-icon').textContent = emoji;

    // Sun times
    renderSunTimes(w.sunrise, w.sunset);

    // Theme
    const theme = ThemeEngine.update(w.conditionId, w.isNight);
    AppState.emit('themeChanged', theme);
  }

  function renderSunTimes(riseTs, setTs) {
    const toTime = ts => new Date(ts * 1000).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('sunrise-time').textContent = toTime(riseTs);
    document.getElementById('sunset-time').textContent = toTime(setTs);

    // Animate sun arc
    const now = Date.now() / 1000;
    const total = setTs - riseTs;
    const elapsed = Math.max(0, Math.min(1, (now - riseTs) / total));
    const arcEl = document.getElementById('sun-arc-progress');
    const dotEl = document.getElementById('sun-position');
    if (arcEl) {
      const dashTotal = 260;
      arcEl.style.strokeDashoffset = dashTotal * (1 - elapsed);
      // Position dot on parabolic arc
      const t = elapsed;
      const x = 10 + t * 180;
      const y = 100 - 90 * Math.sin(t * Math.PI);
      if (dotEl) { dotEl.setAttribute('cx', x); dotEl.setAttribute('cy', y); }
    }
    document.getElementById('sun-card').classList.remove('hidden');
  }

  function renderForecastStrip(days) {
    const strip = document.getElementById('forecast-strip');
    if (!strip) return;
    strip.innerHTML = days.map(d => `
      <div class="fc-day">
        <div class="fc-day-name">${d.day}</div>
        <div class="fc-day-icon">${d.icon}</div>
        <div class="fc-day-hi">${d.hi}${unitLabel()}</div>
        <div class="fc-day-lo">${d.lo}${unitLabel()}</div>
        <div class="fc-day-rain"> ${d.rain}</div>
      </div>
    `).join('');
  }

  function renderForecastChart(days) {
    const chart = document.getElementById('forecast-chart');
    if (!chart) return;
    const maxTemp = Math.max(...days.map(d => d.hi));
    const minTemp = Math.min(...days.map(d => d.lo));
    const range = maxTemp - minTemp || 1;
    chart.innerHTML = days.map((d, i) => {
      const barH = Math.round(((d.hi - minTemp) / range) * 50 + 10);
      return `
        <div class="fc-bar-item" style="animation-delay:${i * 0.1}s">
          <div class="fc-bar-day">${d.day}</div>
          <div class="fc-bar-icon">${d.icon}</div>
          <div class="fc-bar-temp-hi">${d.hi}${unitLabel()}</div>
          <div class="fc-temp-bar-wrap">
            <div class="fc-temp-bar" style="height:${barH}px"></div>
          </div>
          <div class="fc-bar-temp-lo">${d.lo}${unitLabel()}</div>
          <div class="fc-bar-desc">${d.desc}</div>
          <div class="fc-bar-rain"> ${d.rain}</div>
        </div>
      `;
    }).join('');
  }

  function renderAqi(aqi) {
    document.getElementById('aqi-card').classList.remove('hidden');
    document.getElementById('aqi-value').textContent = aqi.value;
    document.getElementById('aqi-label').textContent = aqi.label;

    // Color by level
    const colors = { 'Good':'#66BB6A','Fair':'#FFA726','Moderate':'#FF7043','Poor':'#EF5350','Very Poor':'#B71C1C' };
    const color = colors[aqi.label] || '#66BB6A';
    const arcEl = document.getElementById('aqi-arc');
    if (arcEl) {
      const totalDash = 157;
      const offset = totalDash * (1 - Math.min(aqi.value, 300) / 300);
      arcEl.style.strokeDashoffset = offset;
      arcEl.style.stroke = color;
    }
    document.querySelector('.aqi-value').style.color = color;
    document.querySelector('.aqi-label').style.color = color;

    const pills = document.getElementById('aqi-pills');
    if (pills) pills.innerHTML = [
      { l: 'PM2.5', v: aqi.pm25 + ' μg/m' },
      { l: 'PM10', v: aqi.pm10 + ' μg/m' },
      { l: 'O3', v: aqi.o3 + ' μg/m' },
      { l: 'NO2', v: aqi.no2 + ' μg/m' }
    ].map(p => `<div class="aqi-pill"><strong>${p.l}</strong> ${p.v}</div>`).join('');
  }

  function loadDemo() {
    const w = DEMO_WEATHER;
    const isImp = AppState.unit === 'imperial';
    const mockWeather = {
      city: w.city, country: w.country,
      temp: isImp ? cToF(w.temp) : w.temp,
      feelsLike: isImp ? cToF(w.feelsLike) : w.feelsLike,
      humidity: w.humidity,
      wind: isImp ? kmhToMph(w.wind) : w.wind,
      windDir: w.windDir,
      visibility: w.visibility, pressure: w.pressure,
      condition: w.condition, conditionId: w.conditionId,
      isNight: false, sunrise: w.sunrise, sunset: w.sunset,
      lat: w.lat, lon: w.lon
    };
    const mockForecast = DEMO_FORECAST.map(d => ({
      ...d,
      hi: isImp ? cToF(d.hi) : d.hi,
      lo: isImp ? cToF(d.lo) : d.lo
    }));
    AppState.setWeather(mockWeather);
    AppState.location = { lat: w.lat, lon: w.lon, city: w.city, country: w.country };
    renderWeatherCard(mockWeather);
    AppState.setForecast(mockForecast);
    renderForecastStrip(mockForecast);
    renderForecastChart(mockForecast);
    AppState.setAqi(DEMO_AQI);
    renderAqi(DEMO_AQI);
    showToast('Demo data loaded!', 'success');
  }

  return { fetchWeather, fetchWeatherByCoords, loadDemo, renderWeatherCard };
})();
console.log('[WeatherSphere] WeatherEngine loaded');
