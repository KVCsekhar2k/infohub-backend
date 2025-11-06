// server/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

/* -------------------------
   MOCK QUOTES (can swap to external API later)
   ------------------------- */
const quotes = [
  { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
  { text: "Do something today that your future self will thank you for.", author: "Unknown" },
  { text: "Success is not final; failure is not fatal: It is the courage to continue that counts.", author: "W. Churchill" },
  { text: "Strive not to be a success, but rather to be of value.", author: "Albert Einstein" },
  { text: "The best way to get started is to quit talking and begin doing.", author: "Walt Disney" },
  { text: "Don’t let yesterday take up too much of today.", author: "Will Rogers" },
  { text: "Success is not final; failure is not fatal.", author: "Winston Churchill" }
];



// QUOTES API (API Ninjas) - Fixed Random + Non-Repeating

let lastQuote = null; 

app.get('/api/quote', async (req, res) => {
  try {
    // List of categories
    const categories = [
      "success", "wisdom", "happiness", "inspirational", "life",
      "leadership", "learning", "friendship", "courage"
    ];

    // Pick a random category
    const randomCategory = categories[Math.floor(Math.random() * categories.length)];

    // Make the API call
    const url = `https://api.api-ninjas.com/v2/quotes?category=${randomCategory}`;
    const response = await axios.get(url, {
      headers: { "X-Api-Key": process.env.API_NINJAS_KEY.trim() },
    });

    if (!response.data || !Array.isArray(response.data) || response.data.length === 0) {
      return res.status(404).json({ error: "No quotes found." });
    }

    // Extract the quote
    const newQuote = {
      text: response.data[0].quote,
      author: response.data[0].author || "Unknown",
      category: randomCategory,
    };

    // ✅ Avoid sending same quote twice in a row
    if (lastQuote && lastQuote.text === newQuote.text) {
      // Pick fallback random quote locally to avoid duplicate
      const fallbackQuotes = [
        { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
        { text: "Act as if what you do makes a difference. It does.", author: "William James" },
        { text: "Keep going. Be all in.", author: "Bryan Hutchinson" },
        { text: "Turn your wounds into wisdom.", author: "Oprah Winfrey" },
      ];
      const random = fallbackQuotes[Math.floor(Math.random() * fallbackQuotes.length)];
      lastQuote = random;
      return res.json({ quote: random });
    }

    // Cache the new quote
    lastQuote = newQuote;
    return res.json({ quote: newQuote });

  } catch (err) {
    console.error("Quote API error:", err.message);

    // fallback quotes
    const fallbackQuotes = [
      { text: "The best way to get started is to quit talking and begin doing.", author: "Walt Disney" },
      { text: "Don’t let yesterday take up too much of today.", author: "Will Rogers" },
      { text: "Success is not final; failure is not fatal.", author: "Winston Churchill" },
      { text: "Keep your face always toward the sunshine—and shadows will fall behind you.", author: "Walt Whitman" },
    ];
    const random = fallbackQuotes[Math.floor(Math.random() * fallbackQuotes.length)];
    lastQuote = random;
    res.json({ quote: random });
  }
});


/* -------------------------
   WEATHER: /api/weather?city=London
   Requires OPENWEATHER_API_KEY in .env
   ------------------------- */
app.get('/api/weather', async (req, res) => {
  const city = req.query.city || 'London';
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Server missing OpenWeather API key.' });
  }

  try {
    // Using OpenWeatherMap current weather endpoint (metric)
    const url = `https://api.openweathermap.org/data/2.5/weather`;
    const response = await axios.get(url, {
      params: {
        q: city,
        appid: apiKey,
        units: 'metric'
      }
    });

    const data = response.data;
    const simplified = {
      city: data.name,
      temperature: data.main && data.main.temp,
      description: data.weather && data.weather[0] && data.weather[0].description,
      icon: data.weather && data.weather[0] && data.weather[0].icon
    };
    res.json({ weather: simplified });
  } catch (err) {
    console.error('Weather error:', err.message || err);
    // propagate useful message
    if (err.response && err.response.status === 404) {
      return res.status(404).json({ error: 'City not found.' });
    }
    return res.status(500).json({ error: 'Could not fetch weather data.' });
  }
});

/* -------------------------
   CURRENCY: /api/currency?amount=100
   Converts INR -> USD and EUR
   Using exchangerate.host (free public API)
   ------------------------- */
app.get('/api/currency', async (req, res) => {
  const amount = parseFloat(req.query.amount || '1');
  if (isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }

  try {
    // Using a stable and keyless currency API
    const url = `https://open.er-api.com/v6/latest/INR`;
    const response = await axios.get(url);

    if (!response.data || !response.data.rates) {
      return res.status(500).json({ error: 'No rates returned from API' });
    }

    const rates = response.data.rates;
    const result = {
      amountINR: amount,
      usd: (amount * rates.USD).toFixed(2),
      eur: (amount * rates.EUR).toFixed(2),
      updatedAt: response.data.time_last_update_utc,
    };

    res.json(result);
  } catch (err) {
    console.error("Currency API Error:", err.message);
    res.status(500).json({ error: 'Could not fetch currency data.' });
  }
});

/* 
   Fallback / basic server check
 */
app.get('/', (req, res) => res.json({ status: 'InfoHub API running' }));

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
