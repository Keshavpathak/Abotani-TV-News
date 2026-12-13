# Abotani TV News — Windows App v1.0.2
Voice of the Northeast. Live news from abotanitv.in / hindi.abotanitv.in via WP REST API.
Founder & Chairman-cum-Managing Director: Dr. Tony Koyu. Editor: Keshav Pathak.

## Features
Splash, onboarding (interests/language/notifications/city), Home Top Story slider,
category pills + sidebar (Arunachal, Northeast, India, World, Politics, Business,
Sports, Entertainment, Technology), Live TV/videos, Trending, breaking ticker,
Ctrl+K search, article reader (font size, reading mode, listen/TTS, save/offline,
share, WhatsApp, print, related), Saved/Downloads/History, Settings (EN/HI,
dark/light, notifications, city weather), Open-Meteo weather, 5-min auto-refresh
+ breaking notification.

## Run (dev)
npm install && npm start
Or open index.html in a browser (all features work; notifications need permission).

## Windows portable .exe
npm install && npm run dist   (electron-builder, Windows target)
On Linux VM cross-build needs Wine; recommended: run on Windows PC or GitHub Actions
windows-latest, same route as TaniDoc. Microsoft Store: package as MSIX via Partner Center.
