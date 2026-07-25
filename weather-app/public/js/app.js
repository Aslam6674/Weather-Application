const $ = id => document.getElementById(id);

let currentUnit = 'metric';
let currentWeather = null;
let currentCoords = null;
let recentSearches = JSON.parse(localStorage.getItem('nimbus_recent') || '[]');
let searchTimer = null;

const weatherIconMap = {
  '01d':'☀️','01n':'🌙','02d':'⛅','02n':'🌤',
  '03d':'☁️','03n':'☁️','04d':'☁️','04n':'☁️',
  '09d':'🌧','09n':'🌧','10d':'🌦','10n':'🌧',
  '11d':'⛈','11n':'⛈','13d':'❄️','13n':'❄️',
  '50d':'🌫','50n':'🌫'
};

const weatherClass = code => {
  if (code >= 200 && code < 300) return 'weather-storm';
  if (code >= 300 && code < 600) return 'weather-rain';
  if (code >= 600 && code < 700) return 'weather-snow';
  if (code >= 700 && code < 800) return 'weather-fog';
  if (code === 800) return 'weather-clear';
  if (code > 800) return 'weather-clouds';
  return 'weather-clear';
};

function showLoader() {
  $('loader').classList.add('show');
  $('content').classList.remove('visible');
  $('emptyState').style.display = 'none';
}

function hideLoader() { $('loader').classList.remove('show'); }

function showError(msg) {
  const t = $('errorToast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3500);
}

function showContent() {
  $('content').classList.add('visible');
  $('emptyState').style.display = 'none';
}

async function fetchWeather(city, lat, lon) {
  showLoader();
  try {
    let wUrl = '/api/weather?units=' + currentUnit;
    let fUrl = '/api/forecast?units=' + currentUnit;
    if (lat && lon) {
      wUrl += `&lat=${lat}&lon=${lon}`;
      fUrl += `&lat=${lat}&lon=${lon}`;
    } else {
      wUrl += `&city=${encodeURIComponent(city)}`;
      fUrl += `&city=${encodeURIComponent(city)}`;
    }
    const [wRes, fRes] = await Promise.all([fetch(wUrl), fetch(fUrl)]);
    const wData = await wRes.json();
    const fData = await fRes.json();
    if (wData.error) { showError(wData.error); hideLoader(); $('emptyState').style.display = 'flex'; return; }
    currentWeather = wData;
    currentCoords = { lat: wData.coord.lat, lon: wData.coord.lon };
    renderWeather(wData);
    renderForecast(fData);
    renderHourly(fData);
    fetchAQI(wData.coord.lat, wData.coord.lon);
    updateBackground(wData.weather[0].id);
    updateParticles(wData.weather[0].id);
    saveRecent(wData);
    startClock(wData.timezone);
    hideLoader();
    showContent();
  } catch {
    showError('Network error. Please try again.');
    hideLoader();
    $('emptyState').style.display = 'flex';
  }
}

function renderWeather(d) {
  $('cityName').textContent = d.name;
  $('cityCountry').textContent = d.sys.country;
  $('tempBig').textContent = Math.round(d.main.temp);
  $('tempUnitLabel').textContent = currentUnit === 'metric' ? '°C' : '°F';
  $('weatherIcon').textContent = weatherIconMap[d.weather[0].icon] || '🌡';
  $('conditionText').textContent = d.weather[0].description;
  $('feelsLike').textContent = `Feels like ${Math.round(d.main.feels_like)}°`;
  $('humidity').textContent = d.main.humidity + '%';
  $('windSpeed').textContent = currentUnit === 'metric' ? Math.round(d.wind.speed) + ' m/s' : Math.round(d.wind.speed) + ' mph';
  $('visibility').textContent = (d.visibility / 1000).toFixed(1) + ' km';
  $('pressure').textContent = d.main.pressure + ' hPa';
  $('sunrise').textContent = formatTime(d.sys.sunrise, d.timezone);
  $('sunset').textContent = formatTime(d.sys.sunset, d.timezone);
}

function renderForecast(data) {
  const days = {};
  data.list.forEach(item => {
    const key = new Date(item.dt * 1000).toDateString();
    if (!days[key]) days[key] = { highs: [], lows: [], icons: [], rain: 0 };
    days[key].highs.push(item.main.temp_max);
    days[key].lows.push(item.main.temp_min);
    days[key].icons.push(item.weather[0].icon);
    days[key].rain += (item.pop || 0);
  });
  const strip = $('forecastStrip');
  strip.innerHTML = '';
  const today = new Date().toDateString();
  let count = 0;
  Object.entries(days).forEach(([dateStr, vals]) => {
    if (dateStr === today || count >= 5) return;
    const d = new Date(dateStr);
    const dayName = d.toLocaleDateString('en', { weekday: 'short' });
    const icon = weatherIconMap[vals.icons[Math.floor(vals.icons.length / 2)]] || '🌡';
    const high = Math.round(Math.max(...vals.highs));
    const low = Math.round(Math.min(...vals.lows));
    const rainPct = Math.round((vals.rain / vals.icons.length) * 100);
    const card = document.createElement('div');
    card.className = 'forecast-card';
    card.innerHTML = `
      <div class="forecast-day">${dayName}</div>
      <div class="forecast-icon">${icon}</div>
      <div class="forecast-high">${high}°</div>
      <div class="forecast-low">${low}°</div>
      ${rainPct > 10 ? `<div class="forecast-rain">💧${rainPct}%</div>` : ''}
    `;
    strip.appendChild(card);
    count++;
  });
}

function renderHourly(data) {
  const scroll = $('hourlyScroll');
  scroll.innerHTML = '';
  data.list.slice(0, 12).forEach((item, i) => {
    const isNow = i === 0;
    const time = new Date(item.dt * 1000);
    const label = isNow ? 'Now' : time.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit', hour12: true });
    const icon = weatherIconMap[item.weather[0].icon] || '🌡';
    const rainPct = Math.round((item.pop || 0) * 100);
    const card = document.createElement('div');
    card.className = `hourly-card${isNow ? ' now' : ''}`;
    card.innerHTML = `
      <div class="hourly-time">${label}</div>
      <div class="hourly-icon">${icon}</div>
      <div class="hourly-temp">${Math.round(item.main.temp)}°</div>
      ${rainPct > 10 ? `<div class="hourly-rain">💧${rainPct}%</div>` : ''}
    `;
    scroll.appendChild(card);
  });
}

async function fetchAQI(lat, lon) {
  try {
    const res = await fetch(`/api/air-quality?lat=${lat}&lon=${lon}`);
    const data = await res.json();
    if (data.error) return;
    const aqi = data.list[0].main.aqi;
    const comp = data.list[0].components;
    const labels = ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
    const classes = ['', 'good', 'fair', 'moderate', 'poor', 'verypoor'];
    const pct = ((aqi - 1) / 4) * 100;
    $('aqiThumb').style.left = pct + '%';
    $('aqiFill').style.transform = `scaleX(${(100 - pct) / 100})`;
    $('aqiBadge').textContent = labels[aqi];
    $('aqiBadge').className = `aqi-badge ${classes[aqi]}`;
    $('aqiPollutants').innerHTML = [
      { name: 'PM2.5', val: comp.pm2_5 },
      { name: 'PM10',  val: comp.pm10  },
      { name: 'O₃',   val: comp.o3    },
      { name: 'NO₂',  val: comp.no2   },
    ].map(p => `<div class="pollutant-item">${p.name} <span>${p.val.toFixed(1)}</span></div>`).join('');
  } catch {}
}

function updateBackground(code) {
  document.body.className = weatherClass(code);
}

function formatTime(unix, offset) {
  const d = new Date((unix + offset) * 1000);
  return d.toUTCString().match(/(\d{2}:\d{2})/)?.[0] || '--:--';
}

let clockInterval = null;
function startClock(offset) {
  if (clockInterval) clearInterval(clockInterval);
  const tick = () => {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const local = new Date(utc + offset * 1000);
    $('localTime').textContent = local.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };
  tick();
  clockInterval = setInterval(tick, 1000);
}

function saveRecent(d) {
  const entry = { name: d.name, country: d.sys.country, temp: Math.round(d.main.temp), unit: currentUnit, lat: d.coord.lat, lon: d.coord.lon };
  recentSearches = recentSearches.filter(r => r.name !== d.name);
  recentSearches.unshift(entry);
  if (recentSearches.length > 5) recentSearches.pop();
  localStorage.setItem('nimbus_recent', JSON.stringify(recentSearches));
  renderRecent();
}

function renderRecent() {
  const container = $('recentCities');
  container.innerHTML = '';
  recentSearches.forEach(r => {
    const chip = document.createElement('div');
    chip.className = 'recent-chip';
    chip.innerHTML = `<span>${r.name}</span><span class="recent-chip-temp">${r.temp}${r.unit === 'metric' ? '°C' : '°F'}</span>`;
    chip.addEventListener('click', () => fetchWeather(null, r.lat, r.lon));
    container.appendChild(chip);
  });
}

async function searchSuggestions(q) {
  if (q.length < 2) { hideSuggestions(); return; }
  try {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (!data.length) { hideSuggestions(); return; }
    const box = $('suggestions');
    box.innerHTML = data.map(c =>
      `<div class="suggestion-item" data-lat="${c.lat}" data-lon="${c.lon}">
        <span class="sug-name">${c.name}</span>
        <span class="sug-country">${c.state ? c.state + ', ' : ''}${c.country}</span>
      </div>`
    ).join('');
    box.classList.add('show');
    box.querySelectorAll('.suggestion-item').forEach(el => {
      el.addEventListener('click', () => {
        fetchWeather(null, el.dataset.lat, el.dataset.lon);
        $('searchInput').value = '';
        hideSuggestions();
      });
    });
  } catch {}
}

function hideSuggestions() { $('suggestions').classList.remove('show'); }

function useLocation() {
  if (!navigator.geolocation) { showError('Geolocation not supported'); return; }
  showLoader();
  navigator.geolocation.getCurrentPosition(
    pos => fetchWeather(null, pos.coords.latitude, pos.coords.longitude),
    () => { showError('Location access denied'); hideLoader(); $('emptyState').style.display = 'flex'; }
  );
}

const canvas = $('particleCanvas');
const ctx = canvas.getContext('2d');
let particles = [];
let particleType = null;
let animFrame = null;

function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function createParticle(type) {
  return {
    x: Math.random() * canvas.width,
    y: type === 'snow' ? Math.random() * canvas.height : -10,
    size: type === 'rain' ? Math.random() * 1.5 + 0.5 : Math.random() * 4 + 2,
    speedX: type === 'rain' ? Math.random() * 2 - 1 : Math.random() * 1 - 0.5,
    speedY: type === 'rain' ? Math.random() * 8 + 6 : Math.random() * 2 + 1,
    opacity: Math.random() * 0.6 + 0.2,
    type, angle: 0,
    angleSpeed: (Math.random() - 0.5) * 0.02
  };
}

function updateParticles(weatherCode) {
  cancelAnimationFrame(animFrame);
  particles = [];
  if (weatherCode >= 300 && weatherCode < 600) particleType = 'rain';
  else if (weatherCode >= 600 && weatherCode < 700) particleType = 'snow';
  else { particleType = null; ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
  const count = particleType === 'rain' ? 150 : 80;
  for (let i = 0; i < count; i++) particles.push(createParticle(particleType));
  animateParticles();
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => {
    p.x += p.speedX; p.y += p.speedY; p.angle += p.angleSpeed;
    if (p.y > canvas.height) { Object.assign(p, createParticle(particleType)); p.y = -10; }
    ctx.save();
    ctx.globalAlpha = p.opacity;
    if (p.type === 'rain') {
      ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = p.size;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.speedX * 2, p.y - 12); ctx.stroke();
    } else {
      ctx.fillStyle = '#e0f2fe';
      ctx.translate(p.x, p.y); ctx.rotate(p.angle);
      ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  });
  animFrame = requestAnimationFrame(animateParticles);
}

$('searchInput').addEventListener('input', e => {
  clearTimeout(searchTimer);
  const q = e.target.value.trim();
  if (!q) { hideSuggestions(); return; }
  searchTimer = setTimeout(() => searchSuggestions(q), 350);
});

$('searchInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const q = $('searchInput').value.trim();
    if (q) { fetchWeather(q); $('searchInput').value = ''; hideSuggestions(); }
  }
  if (e.key === 'Escape') hideSuggestions();
});

document.addEventListener('click', e => { if (!e.target.closest('.search-wrap')) hideSuggestions(); });

$('locateBtn').addEventListener('click', useLocation);
$('emptyLocateBtn').addEventListener('click', useLocation);

document.querySelectorAll('.unit-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.unit-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentUnit = btn.dataset.unit;
    if (currentCoords) fetchWeather(null, currentCoords.lat, currentCoords.lon);
  });
});

renderRecent();
