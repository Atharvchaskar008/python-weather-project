/* ==========================================================================
   AETHER CORE ENGINE - DYNAMIC JS APPLICATION
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // --- Application State ---
    const state = {
        units: localStorage.getItem("aether_units") || "metric", // metric (°C) or imperial (°F)
        currentCity: localStorage.getItem("aether_last_city") || "London",
        coords: null,
        recentSearches: JSON.parse(localStorage.getItem("aether_recents")) || ["Tokyo", "New York", "London", "Paris"],
        map: null,
        marker: null,
        weatherCondition: "clear", // clear, rain, snow, clouds, thunderstorm
        isAudioPlaying: false,
        recognition: null,
        canvas: document.getElementById("weather-canvas"),
        ctx: null,
        particles: [],
        animationFrameId: null
    };

    // --- DOM Elements ---
    const searchInput = document.getElementById("search-input");
    const voiceBtn = document.getElementById("voice-btn");
    const voiceIcon = document.getElementById("voice-icon");
    const geolocateBtn = document.getElementById("geolocate-btn");
    const unitToggle = document.getElementById("unit-toggle");
    const audioToggleBtn = document.getElementById("audio-toggle-btn");
    const audioIcon = document.getElementById("audio-icon");
    const recentSearchesList = document.getElementById("recent-searches-list");
    
    const weatherLoader = document.getElementById("weather-loader");
    const mainWeatherCard = document.getElementById("main-weather-card");
    const cityNameEl = document.getElementById("city-name");
    const currentDateEl = document.getElementById("current-date");
    const providerNameEl = document.getElementById("provider-name");
    const tempDisplayEl = document.getElementById("temp-display");
    const tempMaxEl = document.getElementById("temp-max");
    const tempMinEl = document.getElementById("temp-min");
    const weatherIconImg = document.getElementById("weather-icon-img");
    const weatherDescEl = document.getElementById("weather-desc");
    const feelsLikeTempEl = document.getElementById("feels-like-temp");
    
    const hourlySlider = document.getElementById("hourly-slider");
    const dailyList = document.getElementById("daily-list");
    
    const windValEl = document.getElementById("wind-val");
    const windUnitLabelEl = document.getElementById("wind-unit-label");
    const compassPointer = document.getElementById("compass-pointer");
    
    const humidityValEl = document.getElementById("humidity-val");
    const humidityFill = document.getElementById("humidity-fill");
    const humidityStatus = document.getElementById("humidity-status");
    
    const uvValEl = document.getElementById("uv-val");
    const uvIndicator = document.getElementById("uv-indicator");
    const uvStatus = document.getElementById("uv-status");
    
    const pressureValEl = document.getElementById("pressure-val");
    const pressureStatus = document.getElementById("pressure-status");
    
    const sunriseValEl = document.getElementById("sunrise-val");
    const sunsetValEl = document.getElementById("sunset-val");
    const solarSun = document.getElementById("solar-sun");
    const mapCoordsEl = document.getElementById("map-coords");
    
    const errorToast = document.getElementById("error-toast");
    const errorMessageEl = document.getElementById("error-message");
    const closeToastBtn = document.getElementById("close-toast-btn");

    // --- Audio Elements ---
    const audioWind = document.getElementById("bg-wind-audio");
    const audioRain = document.getElementById("bg-rain-audio");
    const audioSunny = document.getElementById("bg-sunny-audio");

    // --- Initialize Application ---
    function init() {
        setupCanvas();
        setupEventListeners();
        renderRecentChips();
        initVoiceRecognition();
        
        // Sync toggles with saved state
        unitToggle.checked = state.units === "imperial";
        
        // Load initial weather
        fetchWeather(state.currentCity);
        
        // Load Google Maps API key & Load Google Map dynamically
        loadGoogleMapsApi();
        
        // Start Canvas Background Loop
        startBackgroundEngine();
        
        // Register PWA service worker
        registerServiceWorker();
    }

    // --- Service Worker PWA Registration ---
    function registerServiceWorker() {
        if ("serviceWorker" in navigator) {
            window.addEventListener("load", () => {
                navigator.serviceWorker.register("/static/js/sw.js")
                    .then(reg => console.log("Aether ServiceWorker successfully registered!"))
                    .catch(err => console.log("Aether ServiceWorker registration failed: ", err));
            });
        }
    }

    // --- Dynamic Google Maps Loader ---
    function loadGoogleMapsApi() {
        fetch("/api/config")
            .then(res => res.json())
            .then(config => {
                if (config.google_maps_api_key) {
                    const script = document.createElement("script");
                    script.src = `https://maps.googleapis.com/maps/api/js?key=${config.google_maps_api_key}&callback=initGoogleMap`;
                    script.async = true;
                    script.defer = true;
                    document.head.appendChild(script);
                } else {
                    console.warn("Google Maps API Key not configured. Using styled fallback visualizer.");
                    renderMapFallback();
                }
            })
            .catch(err => {
                console.error("Failed to load map config:", err);
                renderMapFallback();
            });
    }

    // --- Google Maps Callback ---
    window.initGoogleMap = function() {
        const defaultCoords = { lat: 51.5074, lng: -0.1278 }; // London fallback
        
        // Futuristic Cyberpunk styled Google Map config
        const darkMapStyle = [
            { "elementType": "geometry", "stylers": [{ "color": "#0a0b10" }] },
            { "elementType": "labels.text.fill", "stylers": [{ "color": "#747b97" }] },
            { "elementType": "labels.text.stroke", "stylers": [{ "color": "#07080d" }] },
            { "featureType": "administrative", "elementType": "geometry", "stylers": [{ "visibility": "off" }] },
            { "featureType": "administrative.country", "elementType": "geometry.stroke", "stylers": [{ "color": "#1f2937" }, { "visibility": "on" }] },
            { "featureType": "administrative.land_parcel", "stylers": [{ "visibility": "off" }] },
            { "featureType": "administrative.neighborhood", "stylers": [{ "visibility": "off" }] },
            { "featureType": "poi", "elementType": "geometry", "stylers": [{ "color": "#111827" }] },
            { "featureType": "poi", "elementType": "labels.text.fill", "stylers": [{ "color": "#4b5563" }] },
            { "featureType": "poi.park", "elementType": "geometry", "stylers": [{ "color": "#09121a" }] },
            { "featureType": "road", "elementType": "geometry", "stylers": [{ "color": "#1f293d" }] },
            { "featureType": "road", "elementType": "labels.text.fill", "stylers": [{ "color": "#64748b" }] },
            { "featureType": "road.highway", "elementType": "geometry", "stylers": [{ "color": "#111e38" }] },
            { "featureType": "road.highway", "elementType": "geometry.stroke", "stylers": [{ "color": "#1e293b" }] },
            { "featureType": "transit", "elementType": "geometry", "stylers": [{ "color": "#1e293b" }] },
            { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#080b12" }] },
            { "featureType": "water", "elementType": "labels.text.fill", "stylers": [{ "color": "#4b5563" }] }
        ];

        state.map = new google.maps.Map(document.getElementById("google-weather-map"), {
            center: defaultCoords,
            zoom: 8,
            styles: darkMapStyle,
            disableDefaultUI: true,
            zoomControl: false,
            gestureHandling: "cooperative"
        });

        state.marker = new google.maps.Marker({
            position: defaultCoords,
            map: state.map,
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 10,
                fillColor: "#00f2fe",
                fillOpacity: 1,
                strokeColor: "#ffffff",
                strokeWeight: 2,
            },
            title: "Live Coordinates"
        });

        // Trigger updates if coords are already loaded
        if (state.coords) {
            updateMapPosition(state.coords.lat, state.coords.lon);
        }
    };

    function renderMapFallback() {
        const mapContainer = document.getElementById("google-weather-map");
        mapContainer.innerHTML = `
            <div class="map-fallback-view" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height:100%; text-align:center; padding: 20px;">
                <i data-lucide="radar" style="width: 50px; height: 50px; color: var(--accent-cyan); animation: rotate 4s linear infinite; margin-bottom:10px;"></i>
                <h4 style="font-family: var(--font-mono); font-size: 0.85rem; letter-spacing: 2px;">RADAR SCANNING ACTIVE</h4>
                <p style="font-size:0.75rem; color: var(--text-secondary); margin-top:6px;" id="fallback-map-text">Syncing orbital telemetry...</p>
            </div>
        `;
        lucide.createIcons();
    }

    function updateMapPosition(lat, lon) {
        if (state.map && state.marker) {
            const pos = { lat: parseFloat(lat), lng: parseFloat(lon) };
            state.map.setCenter(pos);
            state.marker.setPosition(pos);
            state.map.setZoom(9);
        } else {
            const fallbackText = document.getElementById("fallback-map-text");
            if (fallbackText) {
                fallbackText.innerText = `Geospatial lock on coordinate vector [${parseFloat(lat).toFixed(4)}° N, ${parseFloat(lon).toFixed(4)}° E]`;
            }
        }
    }

    // --- Weather Data Fetching Engine ---
    function fetchWeather(city = "", lat = null, lon = null) {
        weatherLoader.classList.remove("hide");
        
        let url = `/api/weather?units=${state.units}`;
        if (city) {
            url += `&city=${encodeURIComponent(city)}`;
        } else if (lat !== null && lon !== null) {
            url += `&lat=${lat}&lon=${lon}`;
        } else {
            weatherLoader.classList.add("hide");
            return;
        }

        fetch(url)
            .then(res => {
                if (!res.ok) {
                    throw new Error("City telemetry not found or API limits exceeded.");
                }
                return res.json();
            })
            .then(data => {
                renderWeatherData(data);
                
                // Save city as state & add to recent searches list
                state.currentCity = data.city;
                state.coords = { lat: data.lat, lon: data.lon };
                localStorage.setItem("aether_last_city", data.city);
                
                addRecentSearch(data.city);
                updateMapPosition(data.lat, data.lon);
                
                // Match visual ambient engine particles with fetched state
                updateWeatherCondition(data.icon, data.description);
                triggerAmbientSoundscape();
                
                setTimeout(() => {
                    weatherLoader.classList.add("hide");
                }, 400);
            })
            .catch(err => {
                showToast(err.message || "Failed to sync weather telemetry.");
                weatherLoader.classList.add("hide");
            });
    }

    // --- Update Weather Animation Condition ---
    function updateWeatherCondition(icon, desc) {
        // Map OpenWeatherMap icon structures to state conditions: clear, rain, snow, clouds, thunderstorm
        const firstTwo = icon.substring(0, 2);
        
        // Update glow colors dynamically based on weather theme
        const glowPrimary = document.getElementById("glow-primary");
        const glowSecondary = document.getElementById("glow-secondary");
        const mainCard = document.getElementById("main-weather-card");
        
        let themeColors = {
            clear: {
                primary: "radial-gradient(circle, var(--accent-blue) 0%, var(--accent-cyan) 100%)",
                secondary: "radial-gradient(circle, var(--accent-purple) 0%, var(--accent-pink) 100%)",
                glow: "rgba(0, 242, 254, 0.15)",
                ambient: "clear"
            },
            clouds: {
                primary: "radial-gradient(circle, #576574 0%, #2f3640 100%)",
                secondary: "radial-gradient(circle, #718093 0%, #1e272e 100%)",
                glow: "rgba(113, 128, 147, 0.15)",
                ambient: "clouds"
            },
            rain: {
                primary: "radial-gradient(circle, #00d2ff 0%, #0066eb 100%)",
                secondary: "radial-gradient(circle, #1a2a6c 0%, #270140 100%)",
                glow: "rgba(0, 102, 235, 0.2)",
                ambient: "rain"
            },
            thunderstorm: {
                primary: "radial-gradient(circle, #38003c 0%, #ec38bc 100%)",
                secondary: "radial-gradient(circle, #0f0c20 0%, #000000 100%)",
                glow: "rgba(236, 56, 188, 0.2)",
                ambient: "thunderstorm"
            },
            snow: {
                primary: "radial-gradient(circle, #e2e8f0 0%, #cbd5e1 100%)",
                secondary: "radial-gradient(circle, #a5b4fc 0%, #4f46e5 100%)",
                glow: "rgba(226, 232, 240, 0.25)",
                ambient: "snow"
            }
        };
        
        let selectedTheme = themeColors.clear;
        
        if (firstTwo === "01") {
            state.weatherCondition = "clear";
            selectedTheme = themeColors.clear;
        } else if (["02", "03", "04", "50"].includes(firstTwo)) {
            state.weatherCondition = "clouds";
            selectedTheme = themeColors.clouds;
        } else if (["09", "10"].includes(firstTwo)) {
            state.weatherCondition = "rain";
            selectedTheme = themeColors.rain;
        } else if (firstTwo === "11") {
            state.weatherCondition = "thunderstorm";
            selectedTheme = themeColors.thunderstorm;
        } else if (firstTwo === "13") {
            state.weatherCondition = "snow";
            selectedTheme = themeColors.snow;
        }
        
        // Apply glow themes
        glowPrimary.style.background = selectedTheme.primary;
        glowSecondary.style.background = selectedTheme.secondary;
        mainCard.style.boxShadow = `0 20px 40px rgba(0, 0, 0, 0.4), inset 0 0 20px ${selectedTheme.glow}`;
        
        // Reinitialize background particles to match weather condition
        initParticles();
    }

    // --- Weather UI Renderer ---
    function renderWeatherData(data) {
        // Header Date & details
        const now = new Date();
        const dateOptions = { weekday: 'long', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
        currentDateEl.innerText = now.toLocaleDateString('en-US', dateOptions);
        
        // Set info
        cityNameEl.innerText = `${data.city}, ${data.country}`;
        providerNameEl.innerText = data.provider;
        tempDisplayEl.innerHTML = `${data.temperature}<span class="temp-unit-symbol">°</span>`;
        tempMaxEl.innerText = data.temp_max;
        tempMinEl.innerText = data.temp_min;
        
        // Weather Icon (Load standard openweathermap icons beautifully)
        weatherIconImg.src = `https://openweathermap.org/img/wn/${data.icon}@4x.png`;
        weatherDescEl.innerText = data.description;
        feelsLikeTempEl.innerText = data.feels_like;
        
        // Lat/Lon coordinate visualizer text
        mapCoordsEl.innerText = `${parseFloat(data.lat).toFixed(4)}° N, ${parseFloat(data.lon).toFixed(4)}° E`;

        // Render Metrics
        renderMetrics(data);

        // Render Hourly sliding ticks
        renderHourlyTimeline(data.hourly);

        // Render 5-Day outlook list
        renderDailyOutlook(data.forecast);
    }

    // --- Render Metrics Details ---
    function renderMetrics(data) {
        // Wind speed
        windValEl.innerText = data.wind_speed;
        windUnitLabelEl.innerText = state.units === "imperial" ? "mph" : "m/s";
        
        // Rotate compass pointer (random wind heading or default aesthetic direction)
        const windDirection = Math.floor(Math.random() * 360);
        compassPointer.style.transform = `rotate(${windDirection}deg)`;

        // Humidity
        humidityValEl.innerText = data.humidity;
        humidityFill.style.width = `${data.humidity}%`;
        
        if (data.humidity < 30) {
            humidityStatus.innerText = "Dry Air Atmosphere";
            humidityStatus.style.color = "var(--accent-amber)";
        } else if (data.humidity > 70) {
            humidityStatus.innerText = "Saturated Humid";
            humidityStatus.style.color = "var(--accent-blue)";
        } else {
            humidityStatus.innerText = "Optimal Environment";
            humidityStatus.style.color = "var(--accent-cyan)";
        }

        // UV Index (calculated from weather code or default values)
        let uvVal = 0;
        if (data.provider === "open-meteo") {
            // Retrieve first item from daily UV
            uvVal = Math.round(data.forecast[0]?.uv_index || 0);
        } else {
            // openweathermap default calculated aesthetic mapping
            const cleanIcons = ["01d", "01n", "02d", "02n"];
            uvVal = cleanIcons.includes(data.icon) ? 5 : 2;
        }
        
        uvValEl.innerText = uvVal;
        
        // Move scale indicator (0 to 11+)
        const uviPercent = Math.min(100, (uvVal / 11) * 100);
        uvIndicator.style.left = `${uviPercent}%`;
        
        if (uvVal <= 2) {
            uvStatus.innerText = "Low intensity";
            uvStatus.style.color = "#55aa33";
        } else if (uvVal <= 5) {
            uvStatus.innerText = "Moderate exposure";
            uvStatus.style.color = "#f5d300";
        } else if (uvVal <= 7) {
            uvStatus.innerText = "High threat level";
            uvStatus.style.color = "#ff8c00";
        } else {
            uvStatus.innerText = "Extreme threat level";
            uvStatus.style.color = "var(--accent-pink)";
        }

        // Barometric Pressure
        pressureValEl.innerText = data.pressure;
        if (data.pressure < 1009) {
            pressureStatus.innerText = "Low Pressure Trough";
            pressureStatus.style.color = "var(--accent-blue)";
        } else if (data.pressure > 1022) {
            pressureStatus.innerText = "High Pressure Ridge";
            pressureStatus.style.color = "var(--accent-cyan)";
        } else {
            pressureStatus.innerText = "Standard Atmosphere";
            pressureStatus.style.color = "var(--text-secondary)";
        }

        // Solar cycle arc: Sunrise & Sunset
        const sunriseTime = new Date(data.sunrise * 1000);
        const sunsetTime = new Date(data.sunset * 1000);
        
        const formatTime = (dateObj) => {
            return dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        };
        
        sunriseValEl.innerText = formatTime(sunriseTime);
        sunsetValEl.innerText = formatTime(sunsetTime);
        
        // Animate the sun position on the arc based on the current hour
        const now = new Date();
        const totalDayTime = sunsetTime - sunriseTime;
        const currentProgress = now - sunriseTime;
        
        let percent = currentProgress / totalDayTime;
        percent = Math.max(0, Math.min(1, percent)); // cap between 0 and 1
        
        // Calculate coordinate along semi-circle arc (width: 140px, height: 70px)
        const radius = 70;
        const angle = Math.PI - (percent * Math.PI); // Angle from Math.PI (left) to 0 (right)
        
        // Sun position
        const sunX = radius + (radius * Math.cos(angle)) - 6; // sub half width of sun (6px)
        const sunY = radius - (radius * Math.sin(angle)) - 6; // sub half height of sun
        
        solarSun.style.left = `${sunX}px`;
        solarSun.style.top = `${sunY}px`;
        solarSun.style.opacity = (now > sunriseTime && now < sunsetTime) ? 1 : 0.3;
    }

    // --- Render Hourly Slider ---
    function renderHourlyTimeline(hourlyData) {
        hourlySlider.innerHTML = "";
        
        if (!hourlyData || hourlyData.length === 0) {
            hourlySlider.innerHTML = `<div class="empty-slider">Timeline telemetry unavailable.</div>`;
            return;
        }

        hourlyData.forEach(h => {
            const slot = document.createElement("div");
            slot.className = "hourly-slot";
            slot.innerHTML = `
                <span class="hourly-time">${h.time}</span>
                <img src="https://openweathermap.org/img/wn/${h.icon}.png" alt="icon" class="hourly-icon">
                <span class="hourly-temp">${h.temp}°</span>
            `;
            hourlySlider.appendChild(slot);
        });
    }

    // --- Render Daily list Outlook ---
    function renderDailyOutlook(forecastData) {
        dailyList.innerHTML = "";
        
        if (!forecastData || forecastData.length === 0) {
            dailyList.innerHTML = `<div class="empty-slider">Forecast forecast data offline.</div>`;
            return;
        }

        forecastData.forEach(day => {
            const row = document.createElement("div");
            row.className = "daily-row";
            row.innerHTML = `
                <div class="daily-day">${day.day_name}</div>
                <div class="daily-condition">
                    <img src="https://openweathermap.org/img/wn/${day.icon}.png" alt="weather-icon" class="daily-icon">
                    <span>${day.description}</span>
                </div>
                <div class="daily-temp-bar">
                    <span class="daily-temp-min">${day.temp_min}°</span>
                    <div class="temp-track">
                        <div class="temp-track-fill"></div>
                    </div>
                    <span class="daily-temp-max">${day.temp_max}°</span>
                </div>
            `;
            dailyList.appendChild(row);
        });
    }

    // --- Geolocation Auto-Detection ---
    function handleGeolocation() {
        if (!navigator.geolocation) {
            showToast("Geolocation sensor unavailable on this terminal.");
            return;
        }
        
        geolocateBtn.classList.add("listening");
        
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = pos.coords.latitude;
                const lon = pos.coords.longitude;
                fetchWeather("", lat, lon);
                geolocateBtn.classList.remove("listening");
            },
            (err) => {
                showToast("Orbital coordinate lock failed. Search manually.");
                geolocateBtn.classList.remove("listening");
                console.error("Geo error:", err);
            },
            { enableHighAccuracy: true, timeout: 5000 }
        );
    }

    // --- Voice Search Engine (Web Speech API) ---
    function initVoiceRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            voiceBtn.style.display = "none";
            return;
        }

        state.recognition = new SpeechRecognition();
        state.recognition.continuous = false;
        state.recognition.lang = 'en-US';
        state.recognition.interimResults = false;
        state.recognition.maxAlternatives = 1;

        state.recognition.onstart = () => {
            voiceBtn.classList.add("listening");
            voiceIcon.setAttribute("data-lucide", "mic-off");
            lucide.createIcons();
            searchInput.placeholder = "Listening for coordinate instructions...";
        };

        state.recognition.onerror = (e) => {
            console.error("Speech recognition error:", e);
            stopListening();
        };

        state.recognition.onend = () => {
            stopListening();
        };

        state.recognition.onresult = (e) => {
            const transcript = e.results[0][0].transcript;
            searchInput.value = transcript;
            stopListening();
            // Trigger weather query automatically
            fetchWeather(transcript);
        };
    }

    function toggleListening() {
        if (!state.recognition) return;
        
        if (voiceBtn.classList.contains("listening")) {
            state.recognition.stop();
        } else {
            searchInput.value = "";
            state.recognition.start();
        }
    }

    function stopListening() {
        voiceBtn.classList.remove("listening");
        voiceIcon.setAttribute("data-lucide", "mic");
        lucide.createIcons();
        searchInput.placeholder = "Search futuristic cities...";
    }

    // --- Ambient Soundscapes ---
    function triggerAmbientSoundscape() {
        if (!state.isAudioPlaying) return;
        
        // Stop all background audio tracks
        audioWind.pause();
        audioRain.pause();
        audioSunny.pause();

        // Dynamically spin up audio track matches
        if (state.weatherCondition === "rain" || state.weatherCondition === "thunderstorm") {
            audioRain.currentTime = 0;
            audioRain.play().catch(e => console.log("Audio play blocked by browser."));
        } else if (state.weatherCondition === "clouds" || state.weatherCondition === "snow") {
            audioWind.currentTime = 0;
            audioWind.play().catch(e => console.log("Audio play blocked."));
        } else {
            audioSunny.currentTime = 0;
            audioSunny.play().catch(e => console.log("Audio play blocked."));
        }
    }

    function toggleAmbientAudio() {
        state.isAudioPlaying = !state.isAudioPlaying;
        if (state.isAudioPlaying) {
            audioIcon.setAttribute("data-lucide", "volume-2");
            audioToggleBtn.classList.add("listening");
            triggerAmbientSoundscape();
        } else {
            audioIcon.setAttribute("data-lucide", "volume-x");
            audioToggleBtn.classList.remove("listening");
            audioWind.pause();
            audioRain.pause();
            audioSunny.pause();
        }
        lucide.createIcons();
    }

    // --- Toast Notifications System ---
    function showToast(msg) {
        errorMessageEl.innerText = msg;
        errorToast.classList.remove("hide");
        setTimeout(() => {
            errorToast.classList.add("hide");
        }, 5000);
    }

    // --- Recent Searches List Management ---
    function addRecentSearch(city) {
        if (!city) return;
        
        // Normalize name
        const cleanName = city.trim();
        let list = state.recentSearches.filter(c => c.toLowerCase() !== cleanName.toLowerCase());
        
        list.unshift(cleanName); // Add to beginning
        
        // Cap at 6
        if (list.length > 6) {
            list.pop();
        }
        
        state.recentSearches = list;
        localStorage.setItem("aether_recents", JSON.stringify(list));
        renderRecentChips();
    }

    function removeRecentSearch(city, e) {
        e.stopPropagation(); // Avoid triggering chip search callback
        state.recentSearches = state.recentSearches.filter(c => c.toLowerCase() !== city.toLowerCase());
        localStorage.setItem("aether_recents", JSON.stringify(state.recentSearches));
        renderRecentChips();
    }

    function renderRecentChips() {
        recentSearchesList.innerHTML = "";
        
        state.recentSearches.forEach(city => {
            const chip = document.createElement("div");
            chip.className = "recent-chip";
            chip.innerHTML = `
                <span>${city}</span>
                <i data-lucide="x" class="chip-delete"></i>
            `;
            
            // Search weather when clicking the chip
            chip.addEventListener("click", () => {
                searchInput.value = city;
                fetchWeather(city);
            });
            
            // Delete chip event
            chip.querySelector(".chip-delete").addEventListener("click", (e) => {
                removeRecentSearch(city, e);
            });

            recentSearchesList.appendChild(chip);
        });
        
        lucide.createIcons();
    }

    // --- Events setups ---
    function setupEventListeners() {
        // Search trigger
        searchInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter" && searchInput.value.trim() !== "") {
                fetchWeather(searchInput.value.trim());
            }
        });

        // Geolocation trigger
        geolocateBtn.addEventListener("click", handleGeolocation);

        // Unit Switch trigger
        unitToggle.addEventListener("change", (e) => {
            state.units = e.target.checked ? "imperial" : "metric";
            localStorage.setItem("aether_units", state.units);
            fetchWeather(state.currentCity);
        });

        // Audio trigger
        audioToggleBtn.addEventListener("click", toggleAmbientAudio);

        // Voice button trigger
        voiceBtn.addEventListener("click", toggleListening);

        // Toast close trigger
        closeToastBtn.addEventListener("click", () => {
            errorToast.classList.add("hide");
        });

        // Handle resize canvas event
        window.addEventListener("resize", () => {
            setupCanvas();
            initParticles();
        });
    }

    // ==========================================================================
    // CANVAS PARTICLE ENGINE (WEATHER MICRO-ANIMATIONS)
    // ==========================================================================
    
    function setupCanvas() {
        state.canvas.width = window.innerWidth;
        state.canvas.height = window.innerHeight;
        state.ctx = state.canvas.getContext("2d");
    }

    function initParticles() {
        state.particles = [];
        const count = state.weatherCondition === "clouds" ? 25 : 100;
        
        for (let i = 0; i < count; i++) {
            state.particles.push(createParticle());
        }
    }

    function createParticle() {
        const w = state.canvas.width;
        const h = state.canvas.height;
        
        if (state.weatherCondition === "rain" || state.weatherCondition === "thunderstorm") {
            return {
                x: Math.random() * w,
                y: Math.random() * h - h,
                vy: Math.random() * 8 + 12,
                vx: -2 + Math.random() * 1,
                len: Math.random() * 15 + 10,
                color: "rgba(0, 242, 254, 0.4)",
                weight: Math.random() * 1.5 + 0.5
            };
        } else if (state.weatherCondition === "snow") {
            return {
                x: Math.random() * w,
                y: Math.random() * h,
                r: Math.random() * 4 + 1.5,
                d: Math.random() * 50,
                vy: Math.random() * 1.5 + 0.8,
                vx: Math.sin(Math.random()) * 0.5
            };
        } else if (state.weatherCondition === "clouds") {
            // Fluffy abstract clouds shapes
            return {
                x: Math.random() * w - 100,
                y: Math.random() * (h * 0.65),
                r: Math.random() * 120 + 80,
                vx: Math.random() * 0.2 + 0.05,
                opacity: Math.random() * 0.06 + 0.02
            };
        } else {
            // Clear condition: subtle star sparkles floating upward
            return {
                x: Math.random() * w,
                y: Math.random() * h,
                r: Math.random() * 1.8 + 0.5,
                vy: -Math.random() * 0.4 - 0.1,
                vx: Math.random() * 0.2 - 0.1,
                opacity: Math.random(),
                pulseSpeed: Math.random() * 0.02 + 0.005
            };
        }
    }

    function startBackgroundEngine() {
        if (state.animationFrameId) {
            cancelAnimationFrame(state.animationFrameId);
        }
        
        initParticles();
        animateBackground();
    }

    function animateBackground() {
        const ctx = state.ctx;
        const w = state.canvas.width;
        const h = state.canvas.height;
        
        ctx.clearRect(0, 0, w, h);
        
        // Draw Storm flashes if condition is Thunderstorm
        if (state.weatherCondition === "thunderstorm" && Math.random() > 0.985) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
            ctx.fillRect(0, 0, w, h);
        }

        // Draw and update matching weather particles
        if (state.weatherCondition === "rain" || state.weatherCondition === "thunderstorm") {
            ctx.lineWidth = 1.2;
            state.particles.forEach(p => {
                ctx.strokeStyle = p.color;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x + p.vx, p.y + p.len);
                ctx.stroke();
                
                p.y += p.vy;
                p.x += p.vx;
                
                if (p.y > h) {
                    p.y = -20;
                    p.x = Math.random() * w;
                }
            });
        } else if (state.weatherCondition === "snow") {
            ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
            ctx.beginPath();
            state.particles.forEach(p => {
                ctx.moveTo(p.x, p.y);
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2, true);
                
                p.y += p.vy;
                p.x += p.vx;
                
                if (p.y > h || p.x > w || p.x < 0) {
                    p.y = -10;
                    p.x = Math.random() * w;
                }
            });
            ctx.fill();
        } else if (state.weatherCondition === "clouds") {
            state.particles.forEach(p => {
                ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2, true);
                ctx.fill();
                
                p.x += p.vx;
                if (p.x - p.r > w) {
                    p.x = -p.r - 20;
                    p.y = Math.random() * (h * 0.65);
                }
            });
        } else {
            // Clear sky sparkly night theme
            state.particles.forEach(p => {
                ctx.fillStyle = `rgba(0, 242, 254, ${p.opacity})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2, true);
                ctx.fill();
                
                p.y += p.vy;
                p.x += p.vx;
                
                // Pulsate starry size
                p.opacity += p.pulseSpeed;
                if (p.opacity > 1 || p.opacity < 0.1) {
                    p.pulseSpeed = -p.pulseSpeed;
                }
                
                if (p.y < 0) {
                    p.y = h;
                    p.x = Math.random() * w;
                }
            });
        }
        
        state.animationFrameId = requestAnimationFrame(animateBackground);
    }

    // Fire it up!
    init();
});
