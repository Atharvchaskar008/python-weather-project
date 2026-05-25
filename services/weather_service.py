import os
import requests
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY", "").strip()

def wmo_code_to_description_and_icon(code, is_day=1):
    """
    Maps WMO weather codes (Open-Meteo) to descriptions and standard OpenWeatherMap icons.
    """
    suffix = "d" if is_day else "n"
    
    # Mapping based on WMO Weather Interpretation Codes
    mapping = {
        0: ("Clear sky", f"01{suffix}"),
        1: ("Mainly clear", f"02{suffix}"),
        2: ("Partly cloudy", f"02{suffix}"),
        3: ("Overcast", f"04{suffix}"),
        45: ("Fog", f"50{suffix}"),
        48: ("Depositing rime fog", f"50{suffix}"),
        51: ("Light drizzle", f"09{suffix}"),
        53: ("Moderate drizzle", f"09{suffix}"),
        55: ("Dense drizzle", f"09{suffix}"),
        56: ("Light freezing drizzle", f"09{suffix}"),
        57: ("Dense freezing drizzle", f"09{suffix}"),
        61: ("Slight rain", f"10{suffix}"),
        63: ("Moderate rain", f"10{suffix}"),
        65: ("Heavy rain", f"10{suffix}"),
        66: ("Light freezing rain", f"10{suffix}"),
        67: ("Heavy freezing rain", f"10{suffix}"),
        71: ("Slight snowfall", f"13{suffix}"),
        73: ("Moderate snowfall", f"13{suffix}"),
        75: ("Heavy snowfall", f"13{suffix}"),
        77: ("Snow grains", f"13{suffix}"),
        80: ("Slight rain showers", f"09{suffix}"),
        81: ("Moderate rain showers", f"09{suffix}"),
        82: ("Violent rain showers", f"09{suffix}"),
        85: ("Slight snow showers", f"13{suffix}"),
        86: ("Heavy snow showers", f"13{suffix}"),
        95: ("Thunderstorm", f"11{suffix}"),
        96: ("Thunderstorm with slight hail", f"11{suffix}"),
        99: ("Thunderstorm with heavy hail", f"11{suffix}")
    }
    
    return mapping.get(code, ("Unknown", f"03{suffix}"))

def get_day_name(date_str):
    """Converts a YYYY-MM-DD string to a short day name, e.g., 'Mon'"""
    try:
        dt = datetime.strptime(date_str, "%Y-%m-%d")
        return dt.strftime("%a")
    except Exception:
        return ""

def format_hour(time_str):
    """Converts YYYY-MM-DDTHH:MM to HH:MM format"""
    try:
        dt = datetime.strptime(time_str, "%Y-%m-%dT%H:%M")
        return dt.strftime("%I %p")
    except Exception:
        return time_str.split("T")[-1][:5]

class WeatherService:
    @staticmethod
    def geocode_city(city_name):
        """
        Geocodes a city name to latitude, longitude, and other metadata.
        Tries OpenWeatherMap geocoding first (if key is set), then falls back to Open-Meteo Geocoding.
        """
        # Try OpenWeatherMap first if key exists
        if OPENWEATHER_API_KEY:
            try:
                url = f"https://api.openweathermap.org/geo/1.0/direct?q={city_name}&limit=1&appid={OPENWEATHER_API_KEY}"
                res = requests.get(url, timeout=5)
                if res.status_code == 200 and len(res.json()) > 0:
                    data = res.json()[0]
                    return {
                        "lat": data.get("lat"),
                        "lon": data.get("lon"),
                        "name": data.get("name"),
                        "country": data.get("country"),
                        "state": data.get("state", "")
                    }
            except Exception as e:
                print(f"OpenWeatherMap Geocoding failed: {e}. Falling back to Open-Meteo...")

        # Fallback to Open-Meteo Geocoding (always free, no key needed)
        try:
            url = f"https://geocoding-api.open-meteo.com/v1/search?name={city_name}&count=1&language=en&format=json"
            res = requests.get(url, timeout=5)
            if res.status_code == 200:
                results = res.json().get("results")
                if results and len(results) > 0:
                    data = results[0]
                    return {
                        "lat": data.get("latitude"),
                        "lon": data.get("longitude"),
                        "name": data.get("name"),
                        "country": data.get("country_code", ""),
                        "state": data.get("admin1", "")
                    }
        except Exception as e:
            print(f"Open-Meteo Geocoding failed: {e}")
            
        return None

    @staticmethod
    def reverse_geocode(lat, lon):
        """
        Performs reverse geocoding to find city name from coordinates.
        """
        # Try OpenWeatherMap first if key exists
        if OPENWEATHER_API_KEY:
            try:
                url = f"https://api.openweathermap.org/geo/1.0/reverse?lat={lat}&lon={lon}&limit=1&appid={OPENWEATHER_API_KEY}"
                res = requests.get(url, timeout=5)
                if res.status_code == 200 and len(res.json()) > 0:
                    data = res.json()[0]
                    return {
                        "name": data.get("name"),
                        "country": data.get("country")
                    }
            except Exception as e:
                print(f"OpenWeatherMap Reverse Geocoding failed: {e}. Falling back to Open-Meteo style...")

        # Fallback using open-source nominatim or simply return placeholder, or use bigdatacloud
        try:
            url = f"https://nominatim.openstreetmap.org/reverse?lat={lat}&lon={lon}&format=json&zoom=10"
            headers = {"User-Agent": "WeatherAppFuturistic/1.0"}
            res = requests.get(url, headers=headers, timeout=5)
            if res.status_code == 200:
                data = res.json()
                address = data.get("address", {})
                city = address.get("city") or address.get("town") or address.get("village") or address.get("suburb") or "Current Location"
                return {
                    "name": city,
                    "country": address.get("country_code", "").upper()
                }
        except Exception as e:
            print(f"Nominatim Reverse Geocoding failed: {e}")
            
        return {"name": "Current Location", "country": ""}

    @classmethod
    def get_weather_data(cls, city_name=None, lat=None, lon=None, units='metric'):
        """
        Fetches current weather, 24-hour forecast, and 5-day forecast.
        Accepts either a city_name or lat/lon coordinates.
        Returns a single unified dictionary structure containing all required data.
        """
        # Resolve coordinates first
        if city_name:
            geo = cls.geocode_city(city_name)
            if not geo:
                return {"error": "City not found or geocoding failed."}
            lat = geo["lat"]
            lon = geo["lon"]
            resolved_city = geo["name"]
            resolved_country = geo["country"]
        elif lat is not None and lon is not None:
            geo = cls.reverse_geocode(lat, lon)
            resolved_city = geo["name"]
            resolved_country = geo["country"]
        else:
            return {"error": "Invalid search parameters. Provide a city or coordinates."}

        # Try to fetch using OpenWeatherMap if key is available
        if OPENWEATHER_API_KEY:
            try:
                # Get current weather
                curr_url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={OPENWEATHER_API_KEY}&units={units}"
                curr_res = requests.get(curr_url, timeout=5)
                
                # Get forecast (5 days / 3 hours)
                fore_url = f"https://api.openweathermap.org/data/2.5/forecast?lat={lat}&lon={lon}&appid={OPENWEATHER_API_KEY}&units={units}"
                fore_res = requests.get(fore_url, timeout=5)
                
                if curr_res.status_code == 200 and fore_res.status_code == 200:
                    curr_data = curr_res.json()
                    fore_data = fore_res.json()
                    
                    return cls._format_openweathermap_response(curr_data, fore_data, resolved_city, resolved_country, units)
            except Exception as e:
                print(f"OpenWeatherMap API request failed: {e}. Falling back to Open-Meteo...")

        # Fallback to Open-Meteo (completely free, no API key, extremely fast)
        try:
            return cls._fetch_open_meteo_data(lat, lon, resolved_city, resolved_country, units)
        except Exception as e:
            return {"error": f"Failed to retrieve weather data: {str(e)}"}

    @classmethod
    def _fetch_open_meteo_data(cls, lat, lon, city, country, units):
        """
        Fetches and formats weather data from Open-Meteo.
        """
        temp_unit = "fahrenheit" if units == "imperial" else "celsius"
        wind_unit = "mph" if units == "imperial" else "ms"
        
        url = (
            f"https://api.open-meteo.com/v1/forecast?"
            f"latitude={lat}&longitude={lon}"
            f"&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,wind_speed_10m"
            f"&hourly=temperature_2m,weather_code,is_day"
            f"&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max"
            f"&temperature_unit={temp_unit}"
            f"&wind_speed_unit={wind_unit}"
            f"&timezone=auto"
        )
        
        res = requests.get(url, timeout=5)
        if res.status_code != 200:
            raise Exception(f"Open-Meteo returned status code {res.status_code}")
            
        data = res.json()
        current = data.get("current", {})
        daily = data.get("daily", {})
        hourly = data.get("hourly", {})
        
        # Format sunrise/sunset to epoch timestamps
        # Open-Meteo returns ISO strings e.g. "2026-05-25T05:32"
        sunrise_str = daily.get("sunrise", [None])[0]
        sunset_str = daily.get("sunset", [None])[0]
        
        def to_epoch(iso_str):
            if not iso_str:
                return 0
            try:
                dt = datetime.strptime(iso_str, "%Y-%m-%dT%H:%M")
                return int(dt.timestamp())
            except Exception:
                return 0
                
        sunrise_epoch = to_epoch(sunrise_str)
        sunset_epoch = to_epoch(sunset_str)
        
        # Get current description and icon
        wmo_code = current.get("weather_code", 0)
        is_day = current.get("is_day", 1)
        description, icon = wmo_code_to_description_and_icon(wmo_code, is_day)
        
        # Format 5-day daily forecast
        forecast_list = []
        for i in range(min(5, len(daily.get("time", [])))):
            day_wmo = daily.get("weather_code", [])[i]
            day_desc, day_icon = wmo_code_to_description_and_icon(day_wmo, 1) # default to day icons for forecast list
            
            forecast_list.append({
                "date": daily.get("time", [])[i],
                "day_name": get_day_name(daily.get("time", [])[i]),
                "temp_min": round(daily.get("temperature_2m_min", [])[i]),
                "temp_max": round(daily.get("temperature_2m_max", [])[i]),
                "description": day_desc,
                "icon": day_icon,
                "uv_index": daily.get("uv_index_max", [0]*5)[i]
            })
            
        # Format 24-hour hourly forecast
        # We start from the current hour matching the API index or just take the next 24 elements
        hourly_list = []
        now_hour = datetime.now().hour
        # Let's find the starting index corresponding to roughly now
        time_list = hourly.get("time", [])
        start_idx = 0
        now_str = datetime.now().strftime("%Y-%m-%dT%H:00")
        
        for idx, t in enumerate(time_list):
            if t >= now_str:
                start_idx = idx
                break
                
        for i in range(start_idx, min(start_idx + 24, len(time_list))):
            h_time = time_list[i]
            h_temp = hourly.get("temperature_2m", [])[i]
            h_code = hourly.get("weather_code", [])[i]
            h_is_day = hourly.get("is_day", [])[i]
            h_desc, h_icon = wmo_code_to_description_and_icon(h_code, h_is_day)
            
            hourly_list.append({
                "time": format_hour(h_time),
                "temp": round(h_temp),
                "description": h_desc,
                "icon": h_icon
            })

        unified_data = {
            "city": city,
            "country": country,
            "lat": lat,
            "lon": lon,
            "temperature": round(current.get("temperature_2m")),
            "feels_like": round(current.get("apparent_temperature")),
            "temp_min": round(daily.get("temperature_2m_min", [current.get("temperature_2m")])[0]),
            "temp_max": round(daily.get("temperature_2m_max", [current.get("temperature_2m")])[0]),
            "humidity": current.get("relative_humidity_2m"),
            "wind_speed": current.get("wind_speed_10m"),
            "pressure": current.get("pressure_msl"),
            "description": description,
            "icon": icon,
            "sunrise": sunrise_epoch,
            "sunset": sunset_epoch,
            "forecast": forecast_list,
            "hourly": hourly_list,
            "provider": "open-meteo"
        }
        
        return unified_data

    @classmethod
    def _format_openweathermap_response(cls, curr, fore, city, country, units):
        """
        Formated response for OpenWeatherMap data.
        """
        # Current weather details
        main = curr.get("main", {})
        wind = curr.get("wind", {})
        sys = curr.get("sys", {})
        weather = curr.get("weather", [{}])[0]
        
        # Process hourly (first 8 intervals, which is 24 hours of 3-hour steps)
        hourly_list = []
        list_data = fore.get("list", [])
        
        for item in list_data[:8]:
            dt_txt = item.get("dt_txt", "")
            h_main = item.get("main", {})
            h_weather = item.get("weather", [{}])[0]
            
            hourly_list.append({
                "time": datetime.strptime(dt_txt, "%Y-%m-%d %H:%M:%S").strftime("%I %p") if dt_txt else "",
                "temp": round(h_main.get("temp")),
                "description": h_weather.get("description", "").capitalize(),
                "icon": h_weather.get("icon")
            })

        # Process 5-day daily forecast
        # OpenWeatherMap returns 3-hour intervals. We aggregate them per day.
        daily_agg = {}
        for item in list_data:
            dt_txt = item.get("dt_txt", "")
            if not dt_txt:
                continue
            date_part = dt_txt.split(" ")[0] # YYYY-MM-DD
            
            if date_part not in daily_agg:
                daily_agg[date_part] = {
                    "temps": [],
                    "humidities": [],
                    "winds": [],
                    "weathers": []
                }
                
            h_main = item.get("main", {})
            daily_agg[date_part]["temps"].append(h_main.get("temp"))
            daily_agg[date_part]["humidities"].append(h_main.get("humidity"))
            daily_agg[date_part]["winds"].append(item.get("wind", {}).get("speed", 0))
            daily_agg[date_part]["weathers"].append(item.get("weather", [{}])[0])

        forecast_list = []
        # Sort dates to ensure chronological order
        for date_str in sorted(daily_agg.keys())[:5]:
            vals = daily_agg[date_str]
            # Find the weather description that appeared most frequently
            desc_counts = {}
            for w in vals["weathers"]:
                d = (w.get("description", "clear"), w.get("icon", "01d"))
                desc_counts[d] = desc_counts.get(d, 0) + 1
            most_common = max(desc_counts, key=desc_counts.get)
            
            forecast_list.append({
                "date": date_str,
                "day_name": get_day_name(date_str),
                "temp_min": round(min(vals["temps"])),
                "temp_max": round(max(vals["temps"])),
                "description": most_common[0].capitalize(),
                "icon": most_common[1],
                "uv_index": 0 # OpenWeatherMap 5-day doesn't include UV directly without OneCall
            })

        unified_data = {
            "city": city,
            "country": country,
            "lat": curr.get("coord", {}).get("lat", 0),
            "lon": curr.get("coord", {}).get("lon", 0),
            "temperature": round(main.get("temp")),
            "feels_like": round(main.get("feels_like")),
            "temp_min": round(main.get("temp_min")),
            "temp_max": round(main.get("temp_max")),
            "humidity": main.get("humidity"),
            "wind_speed": wind.get("speed"),
            "pressure": main.get("pressure"),
            "description": weather.get("description", "").capitalize(),
            "icon": weather.get("icon"),
            "sunrise": sys.get("sunrise", 0),
            "sunset": sys.get("sunset", 0),
            "forecast": forecast_list,
            "hourly": hourly_list,
            "provider": "openweathermap"
        }
        
        return unified_data
