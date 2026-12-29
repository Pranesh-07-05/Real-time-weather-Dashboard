// aiAdviceEngine.js — Rule-based AI advice engine
window.AIAdviceEngine = (function() {
  function generateAdvice(weather, aqi) {
    const advice = [];
    const { humidity, conditionId, wind } = weather;
    const temp = (window.AppState && AppState.unit === 'imperial')
      ? Math.round((weather.temp - 32) * 5 / 9)
      : weather.temp;

    // Temperature rules
    if (temp > 40) {
      advice.push({ icon: '', text: 'Extreme heat! Stay indoors and drink plenty of water.', level: 'danger' });
    } else if (temp > 38) {
      advice.push({ icon: '', text: 'Dangerous heat — avoid going outside between 11am–4pm.', level: 'danger' });
    } else if (temp > 32) {
      advice.push({ icon: '', text: 'Hot weather — stay hydrated and wear light clothing.', level: 'warn' });
    } else if (temp < 0) {
      advice.push({ icon: '', text: 'Freezing temperatures — wear heavy winter clothing.', level: 'danger' });
    } else if (temp < 10) {
      advice.push({ icon: '', text: 'Cold weather — wear layers and a warm jacket.', level: 'warn' });
    } else if (temp >= 18 && temp <= 26) {
      advice.push({ icon: '', text: 'Perfect weather for outdoor activities!', level: 'tip' });
    }

    // Rain / storm rules
    if ([200,201,202,210,211,212,221,230,231,232].includes(conditionId)) {
      advice.push({ icon: '', text: 'Severe thunderstorm! Stay indoors, avoid trees and open areas.', level: 'danger' });
      advice.push({ icon: '', text: 'Avoid biking, motorcycles, and outdoor activities.', level: 'danger' });
    } else if ([500,501,502,503,504].includes(conditionId)) {
      advice.push({ icon: '', text: 'Heavy rain — carry an umbrella and avoid biking.', level: 'warn' });
    } else if ([300,301,302,310,311,312,520,521,522].includes(conditionId)) {
      advice.push({ icon: '', text: 'Light rain expected — keep an umbrella handy.', level: 'info' });
    }

    // Snow rules
    if ([600,601,602,611,612,613,615,616,620,621,622].includes(conditionId)) {
      advice.push({ icon: '', text: 'Snowfall — wear waterproof boots and drive carefully.', level: 'warn' });
      if (conditionId >= 601) advice.push({ icon: '', text: 'Heavy snow — avoid driving if possible.', level: 'danger' });
    }

    // Humidity rules
    if (humidity > 85) {
      advice.push({ icon: '', text: 'Very humid — risk of heat exhaustion. Stay cool.', level: 'warn' });
    } else if (humidity > 70) {
      advice.push({ icon: '', text: 'High humidity — stay hydrated, avoid strenuous activity.', level: 'info' });
    }

    // Wind rules
    if (wind > 60) {
      advice.push({ icon: '', text: 'Very strong winds — avoid outdoor activities and secure loose objects.', level: 'danger' });
    } else if (wind > 40) {
      advice.push({ icon: '', text: 'Strong winds — be careful cycling or driving tall vehicles.', level: 'warn' });
    }

    // Fog / mist
    if ([701,711,721,731,741,751,761,762].includes(conditionId)) {
      advice.push({ icon: '', text: 'Poor visibility — drive slowly with headlights on.', level: 'warn' });
    }

    // AQI rules
    if (aqi) {
      const v = aqi.value;
      if (v > 200) {
        advice.push({ icon: '', text: 'Very poor air quality! Wear N95 mask and minimize time outdoors.', level: 'danger' });
      } else if (v > 150) {
        advice.push({ icon: '', text: 'Poor air quality — sensitive groups should stay indoors.', level: 'warn' });
      } else if (v > 100) {
        advice.push({ icon: '', text: 'Moderate air quality — consider wearing a mask if sensitive.', level: 'info' });
      } else {
        advice.push({ icon: '', text: 'Good air quality — great for outdoor exercise!', level: 'tip' });
      }
    }

    // UV hint for clear sunny days
    if (conditionId === 800 && temp > 25) {
      advice.push({ icon: '', text: 'High UV index likely — apply sunscreen SPF 50+ and wear sunglasses.', level: 'warn' });
    }

    return advice.slice(0, 5); // Max 5 advice items
  }

  function render(advice) {
    const list = document.getElementById('advice-list');
    if (!list) return;
    if (!advice || advice.length === 0) {
      list.innerHTML = '<div class="card-empty-sm">All good — no special advice needed! </div>';
      return;
    }
    list.innerHTML = advice.map((a, i) => `
      <div class="advice-item" style="animation-delay:${i * 0.1}s">
        <span class="advice-icon">${a.icon}</span>
        <span class="advice-text">${a.text}</span>
        <span class="advice-level level-${a.level}">${a.level.toUpperCase()}</span>
      </div>
    `).join('');
  }

  function update(weather, aqi) {
    const advice = generateAdvice(weather, aqi);
    render(advice);
    return advice;
  }

  return { update, generateAdvice, render };
})();
console.log('[WeatherSphere] AIAdviceEngine loaded');
