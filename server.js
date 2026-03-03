const express = require('express');
const fetch   = require('node-fetch');
const app     = express();

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  next();
});

app.get('/goldpreise', async (req, res) => {
  try {
    const r = await fetch('https://schwabgold.infinityfree.me/goldpreise.php', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Referer': 'https://schwabgold.infinityfree.me/',
      }
    });
    const text = await r.text();
    const data = JSON.parse(text);
    res.json(data);
  } catch(e) {
    res.json({
      "999": 135.80, "750": 101.85, "585": 79.43, "333": 45.20,
      "silber": 2.11, "platin": 58.97, "palladium": 45.36,
      "source": "fallback", "reason": e.message
    });
  }
});

app.listen(process.env.PORT || 3000, () => console.log('Server läuft'));
