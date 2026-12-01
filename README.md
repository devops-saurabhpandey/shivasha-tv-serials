# Shivasha TV Serials

A mobile-first serial discovery app for Hindi, English, Indian regional languages and international mother tongues.

## Current MVP
- Responsive React + Vite interface
- Search, country/language/genre filters
- Saved serials (in-memory for this demo)
- Official-source discovery links
- Android debug APK build using GitHub Actions

## Important content and rights policy
This project is a discovery interface, not a library of copied television episodes. It does not scrape piracy sites, rehost copyrighted programmes, bypass subscriptions, or promise that every country/channel has a free stream. The initial catalogue uses official-source search destinations; verify broadcaster/channel ownership before viewing. Add direct playback only for streams and embeds that the rights holder explicitly authorizes. Downloads must be implemented only where the distributor grants download rights.

## Run locally
```bash
npm install
npm run dev
```

## Android APK
Open **Actions → Build Android APK → Run workflow**. When the workflow succeeds, download the `shivasha-tv-serials-debug-apk` artifact and install the APK. Android may ask you to allow installation from the browser/file manager.

## Roadmap
- Persistent favourites and watch history
- Admin-managed verified broadcaster catalogue
- Official episode feeds and licensed player integrations
- Complete locale names, RTL support and language-specific search
- Rights metadata and per-title availability by territory
- Signed release APK/AAB after release signing credentials are configured

## Disclaimer
Availability, language, territory restrictions and playback are controlled by the relevant broadcaster or rights holder. This app does not grant viewing rights.