Put your recorded .mp3 files in this voices folder, next to manifest.json.
For random clips per character, add to manifest.json: {"warden": ["warden1.mp3", "warden2.mp3"]}
For one exact subtitle line, use the English caption as the key: {"ID card, ID card. Face is not enough.": "guard1.mp3"}
Character ids and lines are in js/lines.js; record only voices you have permission to use.
Reload the game; anything without a clip uses the browser's built-in speech voice.
