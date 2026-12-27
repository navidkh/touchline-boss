# Touchline Boss

A football manager game for one player, self-hosted on CasaOS. Works on phone and computer.

Leagues to choose from:

- **Asia 2026-27:** Iran, Saudi Arabia, Japan, South Korea, UAE and Qatar, with national cups and the AFC Champions League Elite
- **Europe 2026-27:** England, Spain, Germany, Italy, France, Portugal, Netherlands, Turkey, Belgium, Scotland, Norway and Sweden, with national cups and a European Champions League
- **South America 2026:** Brazil, with the Copa do Brasil and the Copa Libertadores
- **Invented Nordic league:** two divisions of 12 and a cup

Tactics cover formations, player roles, match preparation, set pieces and touchline shouts. There are loans, a squad planner,
player talks, fan support and monthly awards. You can also create your own club.
The coach forecasts your next match, suggests a plan, advises during matches and explains defeats. Difficulty is on the Club page.

Every real league has two divisions with promotion and relegation. Play as a hired manager, or as an owner who can buy and sell clubs.
You can own up to twenty clubs in any country. Hired managers run them while you decide on money, managers, signings, coaches, stadium and shops, and you can coach any one of them yourself.
You earn a salary and bonuses, and can spend them on a home, a car, coaching licences, an agent, squad dinners, charity or shares under Club, My money.
Other clubs, at home and abroad, offer good managers a job, and you can apply for one under Club, Jobs. Only one country is simulated at a time: when you move abroad your record comes along and the old league is dropped.
Matches and the stadium are drawn in 3D with [three.js](https://threejs.org) (MIT), with a flat pitch as the fallback.

`web/iran.js` holds the Iranian clubs and squads. Squads for 14 clubs come from Wikipedia, read in December 2026.
Chadormalou, Esteghlal Khuzestan, Shams Azar and Mes Shahr-e Babak have only a few real names; add the rest there.
`web/leagues.js` holds the other leagues: full Premier League squads (public Fantasy Premier League data), and squads for the
biggest clubs elsewhere from Wikipedia. Club lists come from openfootball (CC0) and Wikipedia; second divisions are partly from memory.
Remaining players, and all ratings, are invented or estimated. Changes apply to new careers.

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

Or update over SSH. Set the command up once, then run `sudo update-touchline` (newest) or `sudo update-touchline 1.0.1`:

```bash
sudo curl -fsSL https://raw.githubusercontent.com/navidkh/touchline-boss/main/casaos/update-touchline -o /usr/local/bin/update-touchline && sudo chmod +x /usr/local/bin/update-touchline
```


A push that leaves `VERSION` alone is tested but not published, so a published number never changes.
To go back, set **Tag** to an older number. The game shows its version on the Club page.

## Code

- `web/engine.js`: rules, match engine, transfers, seasons
- `web/leagues.js`: the other leagues
- `web/ui.js`, `web/style.css`: screens and match flow
- `web/stage.js`: 3D stadium and players
- `web/iran.js`: Iranian clubs, squads and the Asian clubs
- `web/sw.js`: offline copy
- `server.js`: web server, password, saves (no dependencies)
- `test.js`: plays seasons and checks the results

Run it locally with `DATA_DIR=./data node server.js` and open port 8080.
