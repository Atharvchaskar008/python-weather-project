import os
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from services.weather_service import WeatherService

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "super-secret-key-12345")

@app.route("/")
def index():
    """
    Renders the futuristic weather application homepage.
    """
    return render_template("index.html")

@app.route("/api/weather", methods=["GET"])
def get_weather():
    """
    API endpoint that returns the unified weather data.
    Accepts:
      - city (optional): The city name to search
      - lat (optional): Latitude (for geolocation)
      - lon (optional): Longitude (for geolocation)
      - units (optional): 'metric' (default) or 'imperial'
    """
    city = request.args.get("city")
    lat = request.args.get("lat")
    lon = request.args.get("lon")
    units = request.args.get("units", "metric")

    if not city and (lat is None or lon is None):
        return jsonify({"error": "Missing parameters. Provide 'city' or 'lat' and 'lon'."}), 400

    # Parse coordinates if provided
    try:
        if lat is not None:
            lat = float(lat)
        if lon is not None:
            lon = float(lon)
    except ValueError:
        return jsonify({"error": "Invalid latitude or longitude format."}), 400

    data = WeatherService.get_weather_data(city_name=city, lat=lat, lon=lon, units=units)
    
    if "error" in data:
        return jsonify(data), 404
        
    return jsonify(data)

@app.route("/api/config", methods=["GET"])
def get_config():
    """
    Returns public frontend configuration keys, like Google Maps API Key.
    This protects keys from being hardcoded directly in public frontend static JS files.
    """
    return jsonify({
        "google_maps_api_key": os.getenv("GOOGLE_MAPS_API_KEY", "")
    })

if __name__ == "__main__":
    # Get port from environment or fallback to 5000
    port = int(os.getenv("PORT", 5000))
    # Run server locally (host '0.0.0.0' for external network access if desired)
    app.run(host="0.0.0.0", port=port, debug=os.getenv("FLASK_ENV") == "development")
