# ⚡ AETHER — Futuristic Glassmorphic Weather Forecast Hub

Aether is a premium, state-of-the-art weather forecast web application designed with a high-fidelity **Glassmorphic Cyberpunk UI** inspired by Apple Weather and Tesla dashboards. Powered by a robust **Flask (Python) backend** and vanilla JS frontend, Aether offers smooth canvas-based micro-animations, dynamic ambient soundscapes, voice search, geolocated auto-detection, and a fully interactive **Google Weather Maps visualizer**.

---

## 🚀 Key Features

*   **Premium Glassmorphic UI**: Gorgeous translucent cards, smooth neon blur backdrops, responsive grid layouts, and highly interactive hover scales.
*   **Dual-API Geolocation Engine**: Seamlessly integrates OpenWeatherMap APIs with a keyless, high-reliability fallback to **Open-Meteo API**—ensuring the application works 100% out of the box.
*   **Canvas Weather Animation Engine**: Active 60 FPS real-time particle simulations mapping weather states:
    *   *Clear*: Glowing solar rays and starry sparkles.
    *   *Clouds / Overcast*: Floating ambient cloud mist.
    *   *Rain*: Angle-adjusted falling rain lines.
    *   *Thunderstorm*: Turbulent rain storms with randomized lightning flash effects.
    *   *Snow*: Fluffy drifting snow circles.
*   **Dynamic Ambient Soundscapes**: Weather-triggered atmospheric audio tracks (gentle rain, birds in sun, blowing wind) to immerse users, with an instant mute controller.
*   **Interactive Geospatial Map**: Cyberpunk-styled **Google Map** that tracks and centers on your active searched location, placing a glowing marker detailing current weather conditions.
*   **Progressive Web App (PWA)**: Fully installable as a standalone app on iOS, Android, and Desktop with offline capability.
*   **Voice Search**: High-accuracy vocal command input using the standard Web Speech API.
*   **Celsius & Fahrenheit Toggle**: Persistent preference stored locally in the browser's `localStorage`.
*   **Recent Searches Tracker**: Smart chips tracking recent city inputs with single-click re-fetching.

---

## 🛠️ Technology Stack

*   **Backend**: Python, Flask, `python-dotenv`, `requests`, `gunicorn`
*   **Frontend**: Semantic HTML5, Custom HSL Vanilla CSS, Modern ES6+ JavaScript, Lucide Vector Icons
*   **APIs**: Google Maps JavaScript API (geospatial rendering), OpenWeatherMap / Open-Meteo (meteorological feeds), Nominatim (reverse geocoding)
*   **PWA**: Service Workers, Cache API, Web Manifest

---

## 📂 Project Structure

```text
weather-app/
│
├── app.py                  # Main Flask application & API route handlers
├── requirements.txt        # Production & local Python dependencies
├── Procfile                # Gunicorn deployment configuration for Render/Railway
├── runtime.txt             # Python runtime specification (python-3.11.9)
├── .env                    # Configured environment variables (ignored by git)
├── .env.example            # Environment variables template
├── README.md               # Documentation
│
├── services/
│   └── weather_service.py  # Meteorological fetch engine (OpenWeatherMap + Open-Meteo fallback)
│
├── static/
│   ├── css/
│   │   └── styles.css      # Custom HSL responsive styling & keyframes
│   ├── js/
│   │   ├── app.js          # Core JavaScript engine (canvas particles, maps, geolocate)
│   │   └── sw.js           # PWA service worker cache shell assets
│   ├── images/
│   │   └── weather_bg.png  # Premium generated dark atmospheric background asset
│   └── animations/         # Animations folder placeholder
│
└── templates/
    └── index.html          # Jinja2 template index structure
```

---

## 💻 Local Installation & Run

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/Atharvchaskar008/python-weather-project.git
    cd python-weather-project
    ```

2.  **Set Up Virtual Environment (Optional but recommended)**:
    ```bash
    python -m venv venv
    # On Windows:
    venv\Scripts\activate
    # On macOS/Linux:
    source venv/bin/activate
    ```

3.  **Install Dependencies**:
    ```bash
    pip install -r requirements.txt
    ```

4.  **Configure Environment Variables**:
    Copy the example template and input your keys:
    ```bash
    cp .env.example .env
    ```
    *Open `.env` in a text editor:*
    ```env
    # Put your Google Maps API Key here (or use the pre-configured demo key)
    GOOGLE_MAPS_API_KEY=AIzaSyCvOMi_DjJ4RXPaTlkb8fWVVyHavRhkcMQ

    # Optional: Fill if you have an active OpenWeatherMap API Key
    OPENWEATHER_API_KEY=
    ```

5.  **Run the Server**:
    ```bash
    python app.py
    ```
    *Open your browser and navigate to:* [http://localhost:5000](http://localhost:5000)

---

## ☁️ Deployment Guide

### Deploying to Render (Recommended)

1.  Create a free account on [Render.com](https://render.com).
2.  Click **New +** and select **Web Service**.
3.  Connect this GitHub Repository.
4.  Configure the following settings:
    *   **Name**: `aether-weather-hub`
    *   **Language**: `Python 3`
    *   **Region**: Select the closest to your users.
    *   **Branch**: `main` (or active development branch)
    *   **Build Command**: `pip install -r requirements.txt`
    *   **Start Command**: `gunicorn app:app`
5.  Under **Advanced -> Environment Variables**, add:
    *   `GOOGLE_MAPS_API_KEY`: `AIzaSyCvOMi_DjJ4RXPaTlkb8fWVVyHavRhkcMQ`
    *   `FLASK_ENV`: `production`
6.  Click **Deploy Web Service**. Render will automatically build the service worker, verify configurations, and launch the server in under 2 minutes.

---

## 🗝️ API Keys Procurement Guide

### 1. Google Maps JavaScript API (Included Demo Key)
A pre-authorized Google Maps key has been configured for this project to render the interactive geospatial viewer out-of-the-box:
`AIzaSyCvOMi_DjJ4RXPaTlkb8fWVVyHavRhkcMQ`

To set up a custom key:
1.  Go to the [Google Cloud Console](https://console.cloud.google.com/).
2.  Create a project and enable the **Maps JavaScript API**.
3.  Navigate to **APIs & Services -> Credentials** and generate an API key.

### 2. OpenWeatherMap API (Optional Fallback)
If you wish to use standard OpenWeatherMap feeds instead of Open-Meteo:
1.  Sign up at [OpenWeatherMap](https://openweathermap.org/).
2.  Go to the API keys page and copy your key.
3.  Add it to your `.env` file under `OPENWEATHER_API_KEY`.

---

## 🛡️ License & Copyright

Designed & developed for the Weather Hub App. Synchronized in real-time. © 2026 AETHER Inc. All rights reserved.
