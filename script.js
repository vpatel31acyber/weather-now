// WeatherNow - script.js
// This file talks to the Open-Meteo API and puts the results on the page.
// Open-Meteo is free and does not need an API key.

// ---------- API addresses ----------
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

const DEFAULT_CITY = "Los Angeles";

// ---------- Page elements ----------
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const locationButton = document.getElementById("location-button");
const celsiusButton = document.getElementById("celsius-button");
const fahrenheitButton = document.getElementById("fahrenheit-button");

const loadingBox = document.getElementById("loading");
const errorMessage = document.getElementById("error-message");
const weatherSection = document.getElementById("weather");

const cityNameText = document.getElementById("city-name");
const dateText = document.getElementById("date-text");
const weatherIcon = document.getElementById("weather-icon");
const temperatureText = document.getElementById("temperature");
const conditionText = document.getElementById("condition");
const feelsLikeText = document.getElementById("feels-like");
const humidityText = document.getElementById("humidity");
const windText = document.getElementById("wind");
const forecastBox = document.getElementById("forecast");

// ---------- Saved data ----------
// The API always gives us Celsius and km/h. We keep the latest result here
// so the C/F toggle can change the numbers without calling the API again.
let currentUnit = "C";
let savedPlaceName = "";
let savedWeather = null;

// ---------- Weather codes ----------
// Open-Meteo sends a number (WMO code) that describes the weather.
// This list turns each number into a description and an icon.
const weatherCodes = {
    0: { text: "Clear sky", day: "☀️", night: "🌙" },
    1: { text: "Mostly clear", day: "🌤️", night: "🌙" },
    2: { text: "Partly cloudy", day: "⛅", night: "☁️" },
    3: { text: "Overcast", day: "☁️", night: "☁️" },
    45: { text: "Foggy", day: "🌫️", night: "🌫️" },
    48: { text: "Freezing fog", day: "🌫️", night: "🌫️" },
    51: { text: "Light drizzle", day: "🌦️", night: "🌧️" },
    53: { text: "Drizzle", day: "🌦️", night: "🌧️" },
    55: { text: "Heavy drizzle", day: "🌧️", night: "🌧️" },
    56: { text: "Freezing drizzle", day: "🌧️", night: "🌧️" },
    57: { text: "Freezing drizzle", day: "🌧️", night: "🌧️" },
    61: { text: "Light rain", day: "🌦️", night: "🌧️" },
    63: { text: "Rain", day: "🌧️", night: "🌧️" },
    65: { text: "Heavy rain", day: "🌧️", night: "🌧️" },
    66: { text: "Freezing rain", day: "🌧️", night: "🌧️" },
    67: { text: "Freezing rain", day: "🌧️", night: "🌧️" },
    71: { text: "Light snow", day: "🌨️", night: "🌨️" },
    73: { text: "Snow", day: "❄️", night: "❄️" },
    75: { text: "Heavy snow", day: "❄️", night: "❄️" },
    77: { text: "Snow grains", day: "❄️", night: "❄️" },
    80: { text: "Rain showers", day: "🌦️", night: "🌧️" },
    81: { text: "Rain showers", day: "🌧️", night: "🌧️" },
    82: { text: "Violent showers", day: "⛈️", night: "⛈️" },
    85: { text: "Snow showers", day: "🌨️", night: "🌨️" },
    86: { text: "Heavy snow showers", day: "🌨️", night: "🌨️" },
    95: { text: "Thunderstorm", day: "⛈️", night: "⛈️" },
    96: { text: "Thunderstorm with hail", day: "⛈️", night: "⛈️" },
    99: { text: "Thunderstorm with hail", day: "⛈️", night: "⛈️" }
};

// Finds the description and icon for a weather code
function getWeatherInfo(code, isDay) {
    const info = weatherCodes[code] || { text: "Unknown", day: "🌡️", night: "🌡️" };
    return {
        text: info.text,
        icon: isDay ? info.day : info.night
    };
}

// ---------- Small helper functions ----------

// Shows or hides the loading spinner
function showLoading(isLoading) {
    loadingBox.hidden = !isLoading;
}

// Shows an error message (or clears it when no text is given)
function showError(message) {
    if (message) {
        errorMessage.textContent = message;
        errorMessage.hidden = false;
    } else {
        errorMessage.hidden = true;
    }
}

// Converts a Celsius number to the unit the user picked
function formatTemperature(celsius) {
    if (currentUnit === "F") {
        return Math.round(celsius * 9 / 5 + 32) + "°F";
    }
    return Math.round(celsius) + "°C";
}

// The API gives wind in km/h, so we convert to mph for Fahrenheit
function formatWind(kmh) {
    if (currentUnit === "F") {
        return Math.round(kmh * 0.621371) + " mph";
    }
    return Math.round(kmh) + " km/h";
}

// ---------- Talking to the API ----------

// Step 1: turn a city name into latitude and longitude
async function findCity(searchText) {
    // People may type "Paris, France", so we split the text at the comma
    const parts = searchText.split(",");
    const cityName = parts[0].trim();
    const extraText = parts.slice(1).join(" ").trim().toLowerCase();

    const url = GEOCODING_URL + "?name=" + encodeURIComponent(cityName) + "&count=5&language=en&format=json";
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("network");
    }
    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("not-found");
    }

    // If the user added a country or state, try to match it
    if (extraText) {
        const match = data.results.find(function (place) {
            const country = (place.country || "").toLowerCase();
            const region = (place.admin1 || "").toLowerCase();
            return country.includes(extraText) || region.includes(extraText);
        });
        if (match) {
            return match;
        }
    }

    // Otherwise use the first (most likely) result
    return data.results[0];
}

// Step 2: get the weather for a latitude and longitude
async function getWeather(latitude, longitude) {
    const url = FORECAST_URL +
        "?latitude=" + latitude +
        "&longitude=" + longitude +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
        "&timezone=auto&forecast_days=6";

    const response = await fetch(url);
    if (!response.ok) {
        throw new Error("network");
    }
    return await response.json();
}

// ---------- Showing the results ----------

// Builds the name shown at the top of the card, e.g. "Los Angeles, California, United States"
function buildPlaceName(place) {
    let name = place.name;
    if (place.admin1 && place.admin1 !== place.name) {
        name += ", " + place.admin1;
    }
    if (place.country) {
        name += ", " + place.country;
    }
    return name;
}

// Fills the big current-weather card
function showCurrentWeather() {
    const current = savedWeather.current;
    const info = getWeatherInfo(current.weather_code, current.is_day === 1);

    cityNameText.textContent = savedPlaceName;

    // current.time is the local time at that place, so we show it as written
    const localTime = new Date(current.time);
    dateText.textContent = localTime.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
    });

    weatherIcon.textContent = info.icon;
    temperatureText.textContent = formatTemperature(current.temperature_2m);
    conditionText.textContent = info.text;
    feelsLikeText.textContent = formatTemperature(current.apparent_temperature);
    humidityText.textContent = current.relative_humidity_2m + "%";
    windText.textContent = formatWind(current.wind_speed_10m);
}

// Builds the 5 forecast cards (we skip index 0 because that is today)
function showForecast() {
    const daily = savedWeather.daily;
    forecastBox.innerHTML = "";

    for (let i = 1; i <= 5; i++) {
        const info = getWeatherInfo(daily.weather_code[i], true);
        const day = new Date(daily.time[i] + "T00:00:00");

        const card = document.createElement("div");
        card.className = "forecast-card";
        card.innerHTML =
            '<p class="forecast-day">' + day.toLocaleDateString("en-US", { weekday: "short" }) + "</p>" +
            '<p class="forecast-date">' + day.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + "</p>" +
            '<p class="forecast-icon">' + info.icon + "</p>" +
            '<p class="forecast-text">' + info.text + "</p>" +
            '<p class="forecast-temps">' + formatTemperature(daily.temperature_2m_max[i]) +
            ' <span class="forecast-low">' + formatTemperature(daily.temperature_2m_min[i]) + "</span></p>";

        forecastBox.appendChild(card);
    }
}

// Updates the whole weather area
function showWeather() {
    showCurrentWeather();
    showForecast();
    weatherSection.hidden = false;
}

// ---------- Main actions ----------

// Search by city name
async function loadCity(searchText) {
    showError("");
    showLoading(true);

    try {
        const place = await findCity(searchText);
        const weather = await getWeather(place.latitude, place.longitude);

        savedPlaceName = buildPlaceName(place);
        savedWeather = weather;
        showWeather();
    } catch (error) {
        if (error.message === "not-found") {
            showError("Sorry, we couldn't find \"" + searchText + "\". Check the spelling and try again.");
        } else {
            showError("Something went wrong while loading the weather. Please check your internet and try again.");
        }
    }

    showLoading(false);
}

// Use the browser's location
function loadMyLocation() {
    if (!navigator.geolocation) {
        showError("Your browser does not support location.");
        return;
    }

    showError("");
    showLoading(true);

    navigator.geolocation.getCurrentPosition(
        async function (position) {
            try {
                const weather = await getWeather(position.coords.latitude, position.coords.longitude);
                // Open-Meteo tells us the time zone, which is a good label for "your location"
                savedPlaceName = "Your Location (" + weather.timezone.replace("_", " ") + ")";
                savedWeather = weather;
                showWeather();
            } catch (error) {
                showError("Something went wrong while loading the weather. Please try again.");
            }
            showLoading(false);
        },
        function () {
            showLoading(false);
            showError("We couldn't get your location. Please allow location access or search for a city instead.");
        }
    );
}

// Switch between Celsius and Fahrenheit
function setUnit(unit) {
    currentUnit = unit;
    celsiusButton.classList.toggle("active", unit === "C");
    fahrenheitButton.classList.toggle("active", unit === "F");

    // Only redraw if we already have weather on the screen
    if (savedWeather) {
        showWeather();
    }
}

// ---------- Events ----------

searchForm.addEventListener("submit", function (event) {
    event.preventDefault(); // stops the page from reloading
    const searchText = cityInput.value.trim();

    if (searchText === "") {
        showError("Please type a city name first.");
        return;
    }
    loadCity(searchText);
});

locationButton.addEventListener("click", loadMyLocation);
celsiusButton.addEventListener("click", function () { setUnit("C"); });
fahrenheitButton.addEventListener("click", function () { setUnit("F"); });

// ---------- Start ----------
// When the page opens, show Fahrenheit/Celsius as selected and load Los Angeles
setUnit("C");
loadCity(DEFAULT_CITY);
