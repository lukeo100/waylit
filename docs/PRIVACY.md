# Privacy

Waylit has no backend and no accounts, and it does not collect data about you.

## Location

- Location is used only when you choose **Phone GPS** in the settings (or open the page with `?gps=live`) and tap **Start ride**. The default is a simulated ride that uses no location.
- Your browser asks for permission at that moment. You can refuse, and the ride still works as a screen with a note.
- The position is used on your device to draw the ride, work out speed, distance and time, and set daylight. It is not stored, not written to the console, and not sent to any server by Waylit.
- Only the latest fix is held in memory, and it is gone when you end the trip or close the page. No trace of where you rode is kept, so the trip summary has distance, time and speed only.
- Map tiles are requested from the map provider for the area on screen, which reveals that area to that provider in the way any map does. Use the Simulator if you do not want that.
- The demo route and the replay trace are made up and are not real places. No personal location is in this repository, and none should be added.

## Saved settings

These are saved in this browser's localStorage so they are remembered. None of them contains a location.

- `waylit:map-settings:v1`: the map, the hologram effect level for each map, the position source and the ground height.
- `waylit:sun-mode:v1`: whether the scene light follows the phone clock or the real sun.
- `waylit:safety-notice-ack:v1`: that the first run safety notice was accepted.
- `waylit:vehicle:v1`: Mock or MAX G3 (Bluetooth).
- `waylit:g3:pairing:v1:` followed by the scooter's advertised Bluetooth name: the random pairing secret made on the phone when you pair a MAX G3. It stays on this phone only. Clearing the site's data removes it, and the scooter then has to be paired again.

The raw readings panel for the MAX G3 (dev controls only) keeps the latest raw value of each scooter register in memory while the page is open, and stores nothing. Copy report only puts text on the clipboard when you tap it. That text holds register names, bytes and numbers, and never the scooter's name, its Bluetooth address, the pairing secret or a location.
