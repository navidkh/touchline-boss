# Touchline Boss

A football manager game for one player, self-hosted on CasaOS. Works on phone and computer.

Two worlds to choose from:

- **Iran 2026-27:** the 18-club Persian Gulf Pro League, a second tier, the Hazfi Cup and the AFC Champions League Elite
- **Invented Nordic league:** two divisions of 12 and a cup

`web/iran.js` holds the Iranian clubs and squads. Squads for 14 clubs come from Wikipedia, read in December 2026.
Chadormalou, Esteghlal Khuzestan, Shams Azar and Mes Shahr-e Babak have only a few real names; add the rest there.
Second-tier squads, nearly all foreign squads, and all ratings are invented or estimated. Changes apply to new careers.

This is an unofficial fan project with no link to any club, league or player.

## Offline play

Over HTTPS (for example behind Cloudflare) the game installs as an app and works offline.
Offline progress stays on that device and goes to the server at your next save online. Plain `http://` on the local network can't work offline.

## Install on CasaOS

1. Open **App Store**, choose **Custom Install**, then **Import**, and paste [`casaos/docker-compose.yml`](casaos/docker-compose.yml).
2. Set `PASSWORD` if the game can be reached from the internet. Install, then open port 8195.

Careers are saved in `/DATA/AppData/touchline-boss`. Keep that folder when you reinstall or update.

## Release a new version

1. Raise the number in [`VERSION`](VERSION), for example `1.0.0` to `1.0.1`, and commit to `main`.
2. Wait for the **Image** workflow to turn green. It tests the game and publishes `ghcr.io/navidkh/touchline-boss:1.0.1`.
3. In CasaOS, open the app's settings, change **Tag** to `1.0.1` and save.

A push that leaves `VERSION` alone is tested but not published, so a published number never changes.
To go back, set **Tag** to an older number. The game shows its version on the Club page.

## Code

- `web/engine.js`: rules, match engine, transfers, seasons
- `web/ui.js`, `web/style.css`: screens and match view
- `web/iran.js`: Iranian clubs, squads and the Asian clubs
- `web/sw.js`: offline copy
- `server.js`: web server, password, saves (no dependencies)
- `test.js`: plays seasons and checks the results

Run it locally with `DATA_DIR=./data node server.js` and open port 8080.
