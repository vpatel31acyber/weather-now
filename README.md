# WeatherNow

WeatherNow is a simple weather website. You can search for any city in the world and see the current weather and a 5-day forecast. I built it for my college web development class.

**Live website:** https://vpatel31acyber.github.io/weather-now/

## Features

- Search for any city worldwide (you can also type "Paris, France" to pick the right one)
- City and country name
- Current temperature, weather condition and a weather icon
- Feels-like temperature, humidity and wind speed
- 5-day forecast with high and low temperatures
- Fahrenheit / Celsius toggle
- "Use my location" button (the browser asks for permission)
- Loading spinner and clear error messages
- Los Angeles is the default city
- Works on phones, tablets and computers

## Technologies

| Technology | What it is used for |
| --- | --- |
| HTML | The structure of the page (search box, buttons, cards) |
| CSS | Colors, layout, rounded cards, animations and the responsive design |
| JavaScript | Reads the search, calls the API, and updates the page |
| Open-Meteo API | The real weather data and the city search (free, no API key) |

No frameworks or libraries are used.

## How it works

1. The user types a city and presses Search.
2. JavaScript sends the city name to the Open-Meteo **Geocoding API**, which returns the latitude and longitude.
3. JavaScript sends the latitude and longitude to the Open-Meteo **Forecast API**, which returns the current weather and the daily forecast.
4. JavaScript puts the numbers into the page. The API sends Celsius, so the Fahrenheit button converts the numbers in the browser.

## Files

- `index.html` - page structure
- `style.css` - design
- `script.js` - all the logic
- `README.md` - this file

## Run it on your computer

Download the files and open `index.html` in a browser. You need an internet connection because the weather comes from the API.

## Credits

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).
