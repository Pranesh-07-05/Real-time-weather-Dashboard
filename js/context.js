// context.js — Global App State (WeatherContext, DeviceContext, UserContext)
window.AppState = {
  weather: null,
  forecast: [],
  aqi: null,
  location: { lat: 0, lon: 0, city: '', country: '' },
  unit: localStorage.getItem('ws_unit') || 'metric',
  apiKey: localStorage.getItem('ws_api_key') || '',
  language: localStorage.getItem('ws_lang') || 'en',
  theme: 'clear',
  devices: JSON.parse(localStorage.getItem('ws_devices') || '[]'),
  listeners: {}
};

window.AppState.on = function(event, cb) {
  if (!this.listeners[event]) this.listeners[event] = [];
  this.listeners[event].push(cb);
};
window.AppState.emit = function(event, data) {
  const cbs = this.listeners[event] || [];
  cbs.forEach(cb => cb(data));
};
window.AppState.setWeather = function(data) {
  this.weather = data;
  this.emit('weatherUpdated', data);
};
window.AppState.setForecast = function(data) {
  this.forecast = data;
  this.emit('forecastUpdated', data);
};
window.AppState.setAqi = function(data) {
  this.aqi = data;
  this.emit('aqiUpdated', data);
};
window.AppState.saveDevices = function() {
  localStorage.setItem('ws_devices', JSON.stringify(this.devices));
  this.emit('devicesUpdated', this.devices);
};

// Demo weather data (used when no API key)
window.DEMO_WEATHER = {
  city: 'Chennai',
  country: 'IN',
  temp: 34,
  feelsLike: 39,
  humidity: 72,
  wind: 18,
  windDir: 'SW',
  visibility: 8,
  pressure: 1008,
  condition: 'Haze',
  conditionId: 721,
  icon: '',
  sunrise: 1708572600,
  sunset: 1708616400,
  lat: 13.0827,
  lon: 80.2707
};
window.DEMO_FORECAST = [
  { day: 'Mon', icon: '', hi: 35, lo: 27, desc: 'Partly Cloudy', rain: '15%' },
  { day: 'Tue', icon: '', hi: 31, lo: 26, desc: 'Rain Showers', rain: '80%' },
  { day: 'Wed', icon: '', hi: 30, lo: 25, desc: 'Light Rain', rain: '60%' },
  { day: 'Thu', icon: '', hi: 33, lo: 27, desc: 'Mostly Cloudy', rain: '20%' },
  { day: 'Fri', icon: '', hi: 36, lo: 28, desc: 'Sunny', rain: '5%' },
];
window.DEMO_AQI = { value: 87, label: 'Moderate', pm25: 28, pm10: 45, o3: 44, no2: 22 };

console.log('[WeatherSphere] Context initialized');
