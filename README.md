# Joe's Party Room

Jackbox-style party room: the TV shows a QR code and a 4-letter room code, and players join on their phones with no sign-in.

- `index.html` – the phone page (join with a room code, buzzer)
- `host.html` – the TV page (QR code, players, buzzes, host controls)
- `common.js` – shared helpers; live messages go through a free public MQTT relay (HiveMQ, backup EMQX)
- `vendor/` – mqtt.js 5.18.0 and qrcode-generator 2.0.4

Hosted with GitHub Pages from the `main` branch.
