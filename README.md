
After changing any file, reload the app. If an old version sticks, clear the site data for `localhost:8080` in Chrome, or reinstall.

## Touching pixelByte

| Gesture | Result |
|---|---|
| Tap the forehead (above the eyes) | A pat |
| Tap an eye | He squeezes that eye shut |
| Tap between his eyes (the nose) | A boop |
| Tap or slowly stroke just below his eyes | Tickles. They build into a giggle fit, then he begs for mercy |
| Fast flicks or rubbing across his face | Irritated |
| Double-tap anywhere except his face | Start or stop the focus timer |
| Tap his face during a break reminder | Confirms you took a break |
| Hold a finger down | Cycles through every face (a preview) |

All UI overlays (clock, focus timer, status dot, charging icon, and install button) fade away after 5 seconds without touch and reappear on tap. Sound has no in-app switch: use the phone's volume or mute the tab.

## What he does

**Daily rhythm.** He greets you based on how long you were away and the time of day. Every few minutes he cycles through the weather and his built-in remarks. At night he sleeps, with peaceful closed eyes, and the screen dims.

**Focus timer.** Double-tap outside his face to start. The default is 40 minutes of focus, a 5-minute break, and a 15-minute break after every fourth session. A countdown with an hourglass icon shows top-left and he stays quiet.

**Break reminders.** Outside a focus session, he nags every 40 minutes. The screen turns amber and he looks bored, then red from the third reminder and he looks furious, with a faster hum bar. Tap him to confirm. What he says changes with the mood too (`phrases.moods` in `config.js`).

**Weather.** Temperature and conditions from Open-Meteo. Rain, heat and cold trigger their own idle moods (raindrops, sweat, shivering).

**Idle life.** Breathing, blinks, wandering eyes, winks, yawns (more as the day goes on), sneezes, whistling, stretching, a pixel fly he chases, and watching the hum bar. If you ignore him, he sighs, droops, and nods off.

**Bond.** He starts shy. Pats, tickles, focus sessions and daily visits raise the bond, and long absences lower it. The bond shapes his greeting and how he talks to you. He also learns which part of the day you visit most, and which side of his chin is ticklish.

**Phone motion** (processed on the device):
- Shaking the phone makes him dizzy.
- Lying it flat makes him look up at you. Turning it upside down makes him giggle about it.

**Dreams.** At night a small bubble shows what he dreams about. If you open the app in the morning, he tells you.

**Evening send-off.** When night begins, he recaps your focus sessions and pats, and tucks in if the phone is charging.

**Seasons and occasions.** A beanie in winter (Jun–Aug in the southern hemisphere, Dec–Feb in the north), a party hat on his birthday (the anniversary of the day you first opened the app) and on New Year's Day, and special greetings on Christmas and Halloween.

**The hum bar.** He notices it, waves at it once he knows it well, and now and then it glitches: the screen tears, a faint ghost face appears, and he panics.

## Settings

Everything adjustable is in `js/config.js`, with comments:

- `focus`: focus, rest and long-rest lengths
- `breakReminder`: reminder interval and when it turns red
- `themes`: screen colours (`white`, `amber`, `red`) and hum-bar speeds
- `night`: when he sleeps
- `timing`: how often he talks, idle moments, typing speed
- `weather`: units, fixed location, hot and cold thresholds
- `life`: motion reactions on or off, hemisphere for seasons (`'south'` or `'north'`)
- `phrases`: the built-in remarks he says

Some settings can be overridden in the address for one run, for example `?focus=25&rest=5`, `?break=1`, `?bored=0.2`, `?unit=c`, `?lat=..&lon=..`. To make them permanent in the installed app, put them in `start_url` in `manifest.json` and reinstall.

## Privacy

- Weather is the only network request, to Open-Meteo, using your rounded location.
- pixelByte's memory (bond, counts, preferences) is stored in Chrome's local storage on the phone.

## Troubleshooting

- **Blank page from the icon:** the Termux server isn't running. Run `./start.sh`.
- **No weather:** allow location when asked, or set `lat` and `lon` in `js/config.js`.
- **Screen sleeps:** plug the phone in, and in Android set "stay awake while charging" in developer options.
- **Termux gets killed:** turn off battery optimisation for Termux.
- **Old icon or version stuck:** remove the home-screen icon, clear localhost site data in Chrome, and reinstall.
