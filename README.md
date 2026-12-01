# Shivasha TV Serials

A worldwide TV-series discovery app for shows across countries, cultures and languages.

## Global catalogue
- Live search across the TVmaze show database.
- Browse the paginated worldwide show index (250 entries per page).
- Filter the currently loaded catalogue by language, country/network and genre.
- Open show details, synopsis and episode metadata.
- Save favourites locally on the device.
- Open the listed official website or the TVmaze show page where available.
- Android debug APK build through GitHub Actions.

## Data source and attribution
Show metadata and episode lists are retrieved from the public [TVmaze API](https://www.tvmaze.com/api). TVmaze data is licensed under **CC BY-SA**. The app links back to TVmaze and must preserve the applicable attribution and ShareAlike obligations for reused TVmaze data. Images are loaded from the image URLs supplied by TVmaze.

The catalogue is not a complete census of every television serial ever made. Coverage depends on titles listed in TVmaze and can be expanded with additional verified regional databases and broadcaster partnerships.

## Viewing and copyright policy
This is a discovery and metadata app, not a library of copied television episodes. It does not scrape piracy sites, rehost copyrighted programmes, bypass subscriptions, or promise that every country/channel has a free stream. Direct playback and downloads may be added only where the broadcaster or rights holder explicitly authorizes them. A listed official site may have territory restrictions or require a subscription.

## Run locally
```bash
npm install
npm run dev
```

## Android APK
Open **Actions → Build Android APK → Run workflow**. When the workflow succeeds, download the `shivasha-tv-serials-debug-apk` artifact and install the APK.

## Roadmap
- Add more verified regional and national catalogue sources.
- Improve title search with alternate scripts and transliteration.
- Persistent watch history and richer saved-show details.
- Admin-managed verified broadcaster directory.
- Licensed episode playback integrations and territory-aware availability.
- Signed release APK/AAB after release signing credentials are configured.

## Disclaimer
Availability, language, territory restrictions and playback are controlled by the relevant broadcaster or rights holder. Shivasha does not grant viewing rights.
