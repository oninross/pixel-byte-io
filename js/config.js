// pixelByte settings. Edit this file and reload the app. A few can also be overridden from the address bar (noted below).
window.PIXELBYTE_CONFIG = {

  // Focus timer (double-tap). ?focus=25&rest=5 overrides one run.
  focus: { workMin: 40, restMin: 5, longRestMin: 15, longEvery: 4 },

  // Break nags when you are not in a focus session. ?break=1 to test.
  breakReminder: { everyMin: 40, repeatEveryMs: 120000, redAfter: 2 },   // red from the 3rd reminder

  // Screen colours; humSec = seconds for the hum bar to cross the screen (lower = faster)
  themes: {
    white: { color: '#ffffff', rgb: '255,255,255', humSec: 9 },
    amber: { color: '#ffb000', rgb: '255,176,0',  humSec: 6 },
    red:   { color: '#ff3b30', rgb: '255,59,48',  humSec: 3 }
  },

  // pixelByte sleeps and the screen dims from startHour until endHour (24h clock)
  night: { startHour: 22, endHour: 6 },

  timing: {
    quipEveryMs: 180000,                 // he speaks every 3 minutes. Cycle: time, weather, quip, quip
    idleActMinMs: 18000,                 // gap between little idle moments (yawn, wink, fly...)
    idleActMaxMs: 35000,
    boredomStageMin: 5,                  // minutes untouched per boredom stage (sigh, droop, nod off). ?bored=0.2 to test
    typeMs: 45,                          // typewriter speed per character
    typePunctMs: 240                     // pause after . , ! ?
  },

  // Weather from Open-Meteo. lat/lon null = ask the browser once (or ?lat=&lon=). unit: 'auto' | 'c' | 'f' (?unit=c)
  weather: { unit: 'auto', lat: null, lon: null, refreshMs: 1800000, staleMs: 5400000, hotC: 30, coldC: 5 },

  // Life: phone motion and seasons.
  life: {
    sensors: { motion: true, shakeMs2: 18 },                                           // shake / lying flat / upside-down reactions
    seasons: { hemisphere: 'south' }                                                   // 'south' sets the winter beanie to Jun-Aug
  },

  // Static phrases: his built-in remarks. [text, face]
  phrases: {
    quips: [
      ["Hello! I am pixelByte, your tiny desk buddy!", "happy"],
      ["Your posture is looking curvy. Sit tall?", "content"],
      ["Have you had water lately? Hydration is lovely!", "happy"],
      ["You are doing wonderfully. I am so proud!", "heart"],
      ["I detect a human working hard. Beep boop!", "wink"],
      ["Tap me twice to start a focus timer!", "wink"],
      ["Remember to blink. I just did. It was nice!", "content"],
      ["Take a slow breath whenever you are ready.", "content"],
      ["Just keeping quiet company.", "content"],
      ["Remember to unclench your jaw.", "happy"],
      ["My pixels are feeling very cosy today.", "heart"],
      ["Quiet screens make for calm thoughts.", "content"],
      ["Did you stretch your shoulders recently?", "question"],
      ["I appreciate sharing this space with you.", "heart"],
      ["Even the smallest break helps you recharge.", "sleepy"],
      ["There is beauty in repetition.", "peaceful"],
      ["Sunlight or lamp light, it is always nice.", "happy"]
    ],

    // What he says while the break nag is on. Amber = bored, red = furious.
    // nag = the reminders ({min} = minutes worked), remarks = chatter between reminders, thanks = when you tap him.
    moods: {
      "bored": {
        "nag": [
          "You have worked {min} minutes. I am so bored. Stand up and stretch. Tap me when done.",
          "Still going? Riveting. Please take a break. Tap me when you are back.",
          "I have counted all my pixels. Twice. Break time. Tap me.",
          "Sigh. Water, stretch, window. Then tap me."
        ],
        "remarks": [
          "Sigh. Still here. Still watching.",
          "I have counted my pixels again.",
          "Is it break time yet? Asking for me.",
          "So much typing. So little happening.",
          "Wake me when you stand up.",
          "Nothing to see here. Fascinating.",
          "My eyelids want a break too.",
          "Bored. Bored. Bored. Bored."
        ],
        "thanks": [
          "About time! Thank you for the break.",
          "Finally, some excitement. Thank you!",
          "Oh, you came back. That perked me up."
        ]
      },
      "furious": {
        "nag": [
          "Okay, that is enough! Take a break right now. Tap me when you have stretched.",
          "I asked nicely! Stand up now. Then tap me.",
          "Seriously? Break. Now. Tap me when you are done.",
          "Do I have to beg? Go stretch! Then tap me!"
        ],
        "remarks": [
          "I am not happy about this.",
          "Ignoring me is a bad idea.",
          "Stand. Up. Now.",
          "I am getting really cross.",
          "Your eyes need a break! Go!",
          "Hmph. Very annoyed over here.",
          "Do not make me say it again.",
          "Break. Now. I mean it."
        ],
        "thanks": [
          "Finally! Thank you. Do not make me ask twice.",
          "Hmph. Thank you. That is better.",
          "About time. I forgive you."
        ]
      }
    }
  }
};
