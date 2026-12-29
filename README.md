# Arise Weather – Real-Time Weather Dashboard

## Project Overview
**Arise Weather** (also referenced in internal comments as WeatherSphere) is a responsive client-side weather dashboard built with HTML5, CSS3, and Vanilla JavaScript. It integrates with the **OpenWeatherMap API** for real-time weather, forecasts, and air quality data, while automatically falling back to built-in demo data when no API key is configured. Additional modules include an interactive Leaflet map, mood-based playlists, simulated smart device controls, AI-style weather advice, voice commands, and multilingual UI support.

## Problem Statement
Users checking weather often switch between multiple apps for current conditions, AQI, maps, clothing/travel tips, and home automation suggestions. Arise Weather unifies these into a single browser-based dashboard with voice and multilingual accessibility.

## Key Features
- Live weather, forecast, and AQI lookup via OpenWeatherMap API (`js/weatherEngine.js`), with automatic demo-data fallback if no API key is entered.
- Geolocation detection with reverse geocoding (OpenWeatherMap Geo API when keyed, OpenStreetMap Nominatim otherwise).
- Interactive map powered by **Leaflet 1.9.4** with free **OpenStreetMap** tiles (`js/mapEngine.js`, dark-themed CSS filter, zero map API key needed).
- Unit switching (`°C` metric / `°F` imperial) persisted in `localStorage`.
- Simulated smart home device controls (`js/deviceEngine.js`), weather-based playlists (`js/playlistEngine.js`), advice engine (`js/aiAdviceEngine.js`), and dynamic themes (`js/themeEngine.js`).
- Voice command support (`js/voiceEngine.js`, Web Speech API) with language-aware hints (English, Tamil, Hindi, Spanish, French).
- Multilingual translation module (`js/languageEngine.js`, `js/translations.js`).
- Separate demo login page (`login.html` / `js/loginAuth.js`).

> **Security & Auth Notice:** `login.html` and `js/loginAuth.js` provide a **client-side demo-only** login screen containing placeholder demo accounts. It is **not** real authentication and must be replaced with a server-side auth service before any production deployment.

## Technology Stack
- **Frontend:** HTML5, CSS3 (`css/style.css`, `css/login.css`), Vanilla JavaScript
- **Mapping:** Leaflet `1.9.4` (CDN)
- **Icons & Fonts:** Font Awesome `6.5.1` (CDN), Google Fonts (`Inter`, `Space Grotesk`, `Noto Sans Tamil`, `Noto Sans Devanagari`)
- **External API:** OpenWeatherMap REST API (`data/2.5`, `geo/1.0`) + OpenStreetMap Nominatim reverse geocoding
- **Persistence:** Browser `localStorage` (`ws_api_key`, `ws_unit`)

## Project Architecture
```text
index.html / login.html
   ├── css/style.css, css/login.css
   └── js/
       ├── context.js          → Shared AppState & localStorage config
       ├── weatherEngine.js    → OpenWeatherMap fetch + demo fallback
       ├── mapEngine.js        → Leaflet map controller
       ├── aiAdviceEngine.js   → Rule-based weather advice
       ├── deviceEngine.js     → Simulated smart-device panel
       ├── playlistEngine.js   → Weather-mood playlist module
       ├── themeEngine.js      → Dynamic visual themes
       ├── languageEngine.js   → Multilingual switching
       ├── translations.js     → Translation strings
       ├── voiceEngine.js      → Web Speech API commands
       ├── loginAuth.js        → Client-side demo login UI
       └── app.js              → Main bootstrap, geolocation, mobile nav
```

## Folder Structure
```text
Real-time-weather-Dashboard/
├── css/
│   ├── login.css
│   └── style.css
├── js/
│   ├── aiAdviceEngine.js
│   ├── app.js
│   ├── context.js
│   ├── deviceEngine.js
│   ├── languageEngine.js
│   ├── loginAuth.js
│   ├── mapEngine.js
│   ├── playlistEngine.js
│   ├── themeEngine.js
│   ├── translations.js
│   ├── voiceEngine.js
│   └── weatherEngine.js
├── scripts/
│   └── archive/                # Historical one-off build/patch scripts (not loaded by app)
├── .gitignore
├── index.html
├── login.html
└── README.md
```

## Installation Instructions
No npm installation or build step is required:
```bash
git clone https://github.com/Pranesh-07-05/Real-time-weather-Dashboard.git
cd Real-time-weather-Dashboard
```

## Environment Variable Setup
No `.env` file is needed for this static frontend. To enable live weather data:
1. Sign up for a free API key at [OpenWeatherMap](https://openweathermap.org/api).
2. Open the dashboard, click **Settings**, and paste your key into the API Key field.
3. The key is stored locally in your browser's `localStorage` under `ws_api_key` — never commit an API key to source code.

*(Without an API key, the app automatically loads demo weather data.)*

## How to Run the Application
Serve the directory with any static HTTP server (recommended for geolocation and voice APIs):
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` (or `http://localhost:8000/login.html`).

*(Internet access is required for CDN assets, map tiles, and live OpenWeatherMap/Nominatim requests.)*

## Screenshots
*No screenshots are currently committed to this repository.*

## API Documentation
External endpoints called directly from the browser (`js/weatherEngine.js`, `js/app.js`):
- `GET https://api.openweathermap.org/data/2.5/weather?q={city}&appid={key}&units={metric|imperial}`
- `GET https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={key}&units={metric|imperial}`
- `GET https://api.openweathermap.org/geo/1.0/reverse?lat={lat}&lon={lon}&limit=1&appid={key}`
- `GET https://nominatim.openstreetmap.org/reverse?lat={lat}&lon={lon}&format=json` (fallback when no API key is set)

## Future Improvements
- Route OpenWeatherMap requests through a small backend proxy so API keys are never stored in the browser.
- Replace client-side demo login (`js/loginAuth.js`) with real backend authentication.
- Remove the duplicate inline `openSettings`/`closeModal` helper block in `index.html` now that `js/app.js` handles unit syncing.
- Add automated unit/UI tests and clean up archived one-off scripts in `scripts/archive/` once no longer needed for history.
