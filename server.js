const express = require('express');
const fetch   = require('node-fetch');
const app     = express();

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  next();
});

const MARGE = 0.97;

function parsePreis(raw) {
  const part = raw.split('/')[0].trim();
  const num  = part.replace(',', '.').replace(/[^0-9.]/g, '');
  const val  = parseFloat(num);
  return val > 0 ? val : null;
}

app.get('/goldpreise', async (req, res) => {
  try {
    const r = await fetch('https://scheideanstaltka.de/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
      }
    });
    const html = await r.text();

    const result = {};

    // Gold: alle XYZer Gold Zeilen
    const goldBlock = html.match(/goldpreis-tab_Gold[\s\S]*?goldpreis-tab_Silber/)?.[0] || '';
    const goldRows  = [...goldBlock.matchAll(/(\d{3})er Gold[^<]*<\/td>[\s\S]*?class="preis"[^>]*>([\d.,/g]+)</g)];
    for (const m of goldRows) {
      const key   = m[1];
      const preis = parsePreis(m[2]);
      if (preis) result[key] = Math.round(preis * MARGE * 100) / 100;
    }

    // Silber 999er
    const silberMatch = html.match(/999er Silber[^<]*<\/td>[\s\S]*?class="preis"[^>]*>([\d.,/g]+)</);
    if (silberMatch) {
      const p = parsePreis(silberMatch[1]);
      if (p) result['silber'] = Math.round(p * MARGE * 10000) / 10000;
    }

    // Platin 999er
    const platinMatch = html.match(/999er Platin[^<]*<\/td>[\s\S]*?class="preis"[^>]*>([\d.,/g]+)</);
    if (platinMatch) {
      const p = parsePreis(platinMatch[1]);
      if (p) result['platin'] = Math.round(p * MARGE * 100) / 100;
    }

    // Palladium Schmelzpreis
    const palladiumMatch = html.match(/Schmelzpreis[^<]*<\/td>[\s\S]*?class="preis"[^>]*>([\d.,/g]+)</);
    if (palladiumMatch) {
      const p = parsePreis(palladiumMatch[1]);
      if (p) result['palladium'] = Math.round(p * MARGE * 100) / 100;
    }

    if (!result['999'] || result['999'] < 50) throw new Error('999er Gold nicht gefunden');

    result.source  = 'live';
    result.updated = new Date().toISOString();
    res.json(result);

  } catch(e) {
    res.json({
      "999": 135.80, "750": 101.85, "585": 79.43, "333": 45.20,
      "silber": 2.11, "platin": 58.97, "palladium": 45.36,
      "source": "fallback", "reason": e.message
    });
  }
});

app.listen(process.env.PORT || 3000, () => console.log('Server läuft'));
