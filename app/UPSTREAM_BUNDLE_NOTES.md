# Bundled OverDrive web UI: 64.3 → 69.0

- Previous: `overdrive-release-braveheart-v64.3.apk` (apk_sha256 `2b8a5dcc44f8…`)
- Current: `overdrive-release-braveheart-v69.0.apk` (apk_sha256 `9e71daf46b56…`)
- Upstream versionCode: **238**

## Asset diff
- Added (18)
  - `i18n/af.json`
  - `i18n/ca.json`
  - `i18n/da.json`
  - `i18n/el.json`
  - `i18n/fi.json`
  - `i18n/hu.json`
  - `i18n/no.json`
  - `i18n/pl.json`
  - `i18n/pt.json`
  - `i18n/ro.json`
  - `i18n/sv.json`
  - `i18n/uk.json`
  - `shared/dashboard-builder/car-lamps.json`
  - `shared/dashcam-export.js`
  - `shared/dashcam-view.js`
  - `shared/oem-dashcam-settings.js`
  - `shared/range-calendar.js`
  - `shared/shortcut-tokens.js`
- Removed (3)
  - `shared/icons.js`
  - `shared/pip.js`
  - `shared/utils.js`
- Changed size (141)
  - `i18n/ar.json` (543695 → 551671 bytes)
  - `i18n/cs.json` (114017 → 120423 bytes)
  - `i18n/de.json` (204067 → 211027 bytes)
  - `i18n/en.json` (422451 → 476316 bytes)
  - `i18n/es.json` (380970 → 388681 bytes)
  - `i18n/fr.json` (212766 → 559835 bytes)
  - `i18n/he.json` (546928 → 585605 bytes)
  - `i18n/hi.json` (324848 → 336283 bytes)
  - `i18n/it.json` (202578 → 533486 bytes)
  - `i18n/ja.json` (225097 → 233176 bytes)
  - `i18n/ko.json` (201125 → 235478 bytes)
  - `i18n/nb.json` (189939 → 196226 bytes)
  - `i18n/nl.json` (451064 → 457298 bytes)
  - `i18n/pt-BR.json` (207429 → 458636 bytes)
  - `i18n/ru.json` (460253 → 471378 bytes)
  - `i18n/sr-Latn.json` (445968 → 451891 bytes)
  - `i18n/sr.json` (630454 → 639352 bytes)
  - `i18n/th.json` (468710 → 480087 bytes)
  - `i18n/tr.json` (274321 → 281458 bytes)
  - `i18n/vi.json` (296401 → 496034 bytes)
  - `i18n/zh-CN.json` (176563 → 404558 bytes)
  - `i18n/zh-TW.json` (176237 → 401717 bytes)
  - `local/about.html` (46294 → 46299 bytes)
  - `local/abrp.html` (22522 → 22625 bytes)
  - `local/assistant.html` (96278 → 97773 bytes)
  - `local/automations.html` (38477 → 38482 bytes)
  - `local/byd-cloud.html` (25850 → 27079 bytes)
  - `local/charging.html` (132953 → 133559 bytes)
  - `local/communicate.html` (14708 → 14713 bytes)
  - `local/credits.json` (7566 → 14057 bytes)
  - `local/daemons.html` (7697 → 17383 bytes)
  - `local/dashboard-builder.html` (13690 → 16047 bytes)
  - `local/events.html` (94962 → 98934 bytes)
  - `local/factory-dvr.html` (3802 → 3860 bytes)
  - `local/index.html` (267948 → 283284 bytes)
  - `local/key-mapping.html` (45932 → 55317 bytes)
  - `local/live-view.html` (175779 → 178247 bytes)
  - `local/login.html` (19986 → 20791 bytes)
  - `local/module-faults.html` (7914 → 8013 bytes)
  - `local/mqtt.html` (31255 → 31260 bytes)
  - `local/network.html` (21663 → 21715 bytes)
  - `local/notifications.html` (188974 → 191574 bytes)
  - `local/parking.html` (51633 → 52116 bytes)
  - `local/performance.html` (81132 → 81229 bytes)
  - `local/recording.html` (72256 → 76030 bytes)
  - `local/remote-access.html` (48801 → 55870 bytes)
  - `local/remote-dev-view.html` (13295 → 13300 bytes)
  - `local/road-sense.html` (125170 → 127983 bytes)
  - `local/safekeep.html` (37622 → 37628 bytes)
  - `local/seat-positions.html` (6258 → 6587 bytes)
  - `local/service-mode.html` (19121 → 19126 bytes)
  - `local/sessions.html` (6102 → 11167 bytes)
  - `local/storage.html` (39106 → 39112 bytes)
  - `local/surveillance.html` (152834 → 165697 bytes)
  - `local/sw.js` (10832 → 47995 bytes)
  - `local/telegram.html` (36606 → 36638 bytes)
  - `local/trips.html` (151604 → 152282 bytes)
  - `local/vehicle-control.html` (88072 → 101722 bytes)
  - `local/widget-builder.html` (19192 → 19197 bytes)
  - `local/widgets.html` (24119 → 24124 bytes)
  - … and 81 more

## Upstream release notes (`braveheart`)

## 🇴🇩 Overdrive Update v69.0: Your Car Comes Alive on the Home Screen & 30+ Improvements

### 🚗 Live Car Animations in OverDrive Launcher

The car on the OverDrive Launcher home now moves and lights up with your real car. Which parts move depends on your model.

- **Doors** — Open and close on the picture on the M6, Atto 2, Destroyer and Seal 6 GT (front doors).
- **Bonnet and boot** — Move on the M6, Atto 2, Seal 6 GT, Seagull and Destroyer.
- **Windows follow the car** — Each window shows how far it is open, in 5% steps (every model except the Atto 3 EVO).
- **Lamps** — Headlights, tail and brake lights, indicators, hazards and the reverse light light up as on the car.
- **The car turns to show you** — It rests on the driver's side and turns to whichever side is open.
- **Both sides open** — The picture takes turns showing each side, and says so.
- **Sunroof and top view** — On the Atto 3, Dolphin, Han, Tang, Seal U, Seal U DM-i and Destroyer, the car rises to a top view while the sunroof opens.
- **Charging light** — A glow, pulse rings and a sill light show on the car while it charges.
- **Charging card light** — In layouts without a car, the Charging card's bar lights up instead.
- **DC or AC, correctly** — The home and the widgets overlay now tell DC from AC charging reliably.
- **Light on the system** — Animations are prepared only while parked or charging, never while recording.
- **Off switch** — Turn it off in Customise > My car > Live car animations.

### ✨ New

- **Max seat cooling** — Seats with a fourth cooling level now offer Max in Vehicle Control.
- **Italian** — The app, web pages and launcher are now fully translated into Italian.
- **Hide BYD's music card** — A new Custom Layouts switch keeps BYD's music card off the cluster.
- **Recording chips on the home** — Recording, microphone, clip and trip status now show on the OverDrive home.
- **Navigation keys placement** — Put the navigation keys on the left, the right or the driver's side.
- **Glass follows day and night** — Glass now turns light by day and dark at night.
- **Smarter Auto day/night** — It follows the car's own day/night mode first, then its light sensor.
- **D50F key-departure lock (experimental)** — Seal D50F owners can opt in to lock the car when the key leaves.
- **OverDrive Map, resized** — The turn card, ETA bar and keys now fit full screen, medium and small panes.
- **OverDrive Map in Glass** — Search, route options, stops and the map's buttons get the Glass look, by day and night.

### ⚡ Optimizations

- **Faster colour changes** — A new paint shows on the launcher in about a second, not 20–30 seconds.
- **Fewer air-quality calls** — The Weather card skips the air-quality lookup while you hide air quality.

### 🛠️ Fixes

- **Sealion 7 locking** — The swapped lock/unlock commands now apply only to the firmware confirmed on a car.
- **Home after a reboot** — The OverDrive Launcher comes back as home after a hard reboot.
- **Android 11 and later** — The bar editor and dock app launches now open on DiLink 4 and 5.
- **Add app on DiLink 4 and 5** — Adding an app to the home's own bar works again.
- **Apps in panes** — Apps open in their pane, come back when the pane shows, and restart if closed.
- **Dock and BYD's camera view** — The dock slides aside for reverse, side and radar camera views on DiLink 3.
- **Live PM2.5** — The cabin PM2.5 reading now updates during the drive, not just at start.
- **Air qua

… (truncated)
