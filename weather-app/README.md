# 🌤 Nimbus — Weather Intelligence App

> A cinematic, real-time weather application with animated particle effects, AQI tracking, 5-day forecast, and live city search.

---

## 📸 Features

- 🔍 **Live City Search** — Autocomplete with geolocation suggestions
- 📍 **GPS Location** — One-click current location weather
- 🌡 **Real-time Weather** — Temperature, humidity, wind, pressure, visibility
- 📅 **5-Day Forecast** — Daily high/low with rain probability
- ⏱ **Hourly Forecast** — 12-hour timeline
- 🌫 **Air Quality Index** — AQI meter with PM2.5, PM10, O₃, NO₂
- 🌧 **Particle Effects** — Animated rain/snow on canvas
- 🎨 **Dynamic Backgrounds** — Sky changes per weather condition
- 🕐 **Live Local Clock** — Real-time clock for searched city
- 🔁 **Recent Searches** — Quick access to last 5 cities
- °C / °F **Unit Toggle** — Switch temperature units instantly

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript, Canvas API |
| Backend | Node.js, Express.js |
| API | OpenWeatherMap (Weather, Forecast, AQI, Geocoding) |
| Security | express-rate-limit, API key hidden server-side |

---

## 📁 Project Structure

```
weather-app/
├── server.js            # Express server + API proxy
├── .env                 # Your secret API key (not on GitHub)
├── .env.example         # Template for others
├── .gitignore
├── package.json
├── README.md
└── public/
    ├── index.html       # Main UI
    ├── css/
    │   └── style.css    # Animations, themes, layout
    └── js/
        └── app.js       # All frontend logic
```

---

## 🚀 Setup in VS Code

### Step 1 — Get a Free API Key

1. Go to **https://openweathermap.org**
2. Click **Sign Up** → create free account
3. Go to **API Keys** tab → copy your key
4. Free tier includes: Current weather, Forecast, Air Pollution, Geocoding

### Step 2 — Open Project in VS Code

```
File → Open Folder → select weather-app folder
```

### Step 3 — Add Your API Key

Open `.env` and paste your key:
```env
OPENWEATHER_API_KEY=paste_your_key_here
PORT=3000
```

### Step 4 — Install & Run

Open terminal (`Ctrl + `` ` ``):
```bash
npm install
npm run dev
```

### Step 5 — Open in Browser
```
http://localhost:3000
```

---

## 🔌 API Endpoints (Backend)

| Method | Route | Description |
|---|---|---|
| GET | `/api/weather?city=London` | Current weather by city |
| GET | `/api/weather?lat=17.38&lon=78.48` | Current weather by coords |
| GET | `/api/forecast?city=London` | 5-day / 3-hour forecast |
| GET | `/api/air-quality?lat=&lon=` | Air quality index |
| GET | `/api/search?q=Hyder` | City autocomplete search |

All endpoints support `&units=metric` or `&units=imperial`.

---

## ⚠️ Troubleshooting

| Error | Fix |
|---|---|
| `401 Unauthorized` | Wrong or missing API key in `.env` |
| API key not working | New keys take ~10 minutes to activate |
| `cd todo-app` error | Make sure you're inside the `weather-app` folder |
| Port in use | Change `PORT=3001` in `.env` |

---

## 👨‍💻 Author

**Aslam** — Internship Project
Built with Node.js · Express · OpenWeatherMap API · Canvas API
