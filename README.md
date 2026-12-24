# Ironball

A brutal future-sport for the browser, built with Three.js. Two armoured teams of five fight over a steel ball in a smelting-pit arena: pass, throw, dive-tackle, score, and leave the floor red.

## Play

Open `index.html` in a modern browser (Chrome, Firefox, Edge, Safari). There is no build step, and Three.js r160 is bundled in `vendor/`, so it also works offline. Keep `league.js`, `gfx.js` and the `vendor/` folder next to `index.html`. Only the title fonts come from the web, with system fallbacks.

You can also serve the folder, for example `npx serve .` or `python3 -m http.server`, and open the printed address.

## Controls

| Key | Action |
| --- | --- |
| WASD or arrow keys | Run (you control the red player with the yellow ring) |
| Space | With the ball: pass. Without: dive tackle |
| Hold J (or K) | Charge a throw, release to fire. Aim roughly at the goal and the throw locks on |
| Shift or L | Switch to the teammate nearest the ball |
| 1 / 2 / 3 | Difficulty on the start screen: Easy, Normal, Hard |
| P or Esc | Pause (the game also pauses when you leave the tab) |
| G | Gore on or off |
| M | Sound on or off |
| Enter | League from the start screen, then play / continue / kick off through its screens. Rematch after a quick match |
| Q | Quick match from the start screen |

Phones and tablets get an on-screen stick and two buttons.

## Rules (v0.1)

- Two 90-second halves, 5 v 5 (keeper, two defenders, two forwards).
- Goal: 10 points. Killing an opponent: 10 points. No fouls.
- Players are loud about it: battle cries on a dive, grunts on contact, an "oof" on a whiffed dive, screams on big hits, shrieks when a limb comes off, and death wails that get cut short when the head (or everything) goes. All voices are synthesised live with Web Audio, so there are no sound files, and each player has their own pitch and timbre.
- Hard tackles and fast throws injure. Big hits can tear off limbs (a missing leg slows the player, a missing arm weakens throws). Dead players are dropped through the floor and a substitute comes on after a few seconds.

## Arena toys (v0.2)

| Toy | What it does |
| --- | --- |
| Bumpers | Four steel domes. The ball rebounds faster; the throwing team gets 2 points once per throw. Bodies sliding into them take wall-slam damage. |
| Wall stars | Four on each side wall. Hit one with a thrown ball to claim it in your colour (+2). Own all four on a wall for a star sweep (+10), then they reset. |
| Warp chutes | A teal slot in the middle of each side wall. The ball comes out of the opposite wall with the same speed. |
| Shock pads | Two floor grids. They flicker as a warning, then electrocute anyone on them for about 2.5 seconds. Kills count for the other team. |
| Power-up tokens | One at a time, every 10 seconds or so. Shield (8 s, immune, tacklers bounce off), Frenzy (8 s, faster and 1.7x tackle damage), Freeze (opponents slowed and can't tackle for 3.5 s), Medkit (+50 health to your team). |

## Ragdolls (v0.3)

Knocked-down and dead players go limp and are thrown by the actual hit: the direction and force of a tackle, a throw or a wall slam decide how they tumble and where they land.

- Bodies slide on the steel, bounce off walls and bumpers, and pile up on each other. A body slammed into a wall or bumper takes slam damage from its real impact speed.
- Bumpers are sprung, so bodies come off them faster than they arrive. Bodies that slide into a warp chute come out of the opposite wall.
- Torn-off limbs and heads leave the body where it is, mid-flop, and the stumps keep bleeding. Bleeding bodies leave smears as they slide, and a pool spreads under a fresh corpse.
- Corpses stay on the pitch until they sink away: the ball bounces off them, runners kick them around and can trip over them (and drop the ball), and a hard throw can knock a limb off one.
- Ground and pound: diving onto an opponent who is already down does 30% extra damage, and the AI will do it to you. Diving onto a corpse shoves it and can tear bits off.
- Shock pads keep frying whatever lies on them, corpses included.

## Players (v0.3)

Every player has an old-school Finnish first name (Jorma, Erkki, Väinö and 53 more, drawn fresh each match), five stats from 1 to 10 and a body weight. Before each match a team sheet shows both line-ups, freshly rolled around each position's archetype, and a card in the corner shows the player you control.

| Stat | What it changes |
| --- | --- |
| SPD | Top speed and acceleration |
| POW | Throw and pass speed, tackle damage |
| TGH | Damage taken, how easily limbs come off, and the size of the stamina tank |
| ACC | Aim error on throws, passes and shots |
| AGG | How eagerly the AI dives in, including onto players who are already down |

- Keepers are big and tough, defenders are heavy hitters, forwards are light, fast and accurate.
- Weight is real: hits trade momentum by mass, so a 140 kg defender hitting a 75 kg forward does more damage and throws them much further than the other way round. Heavier players also shoulder lighter ones aside.
- Stamina: running flat out and diving drain it, easing off refills it, half time tops it up. Below about a third, a player runs and dives slower and goes down harder and for longer. It shows as the yellow bar under each health bar.
- Difficulty now lowers the Wardens' stats (most of all their speed) as well as dimming their AI.

## Goals and full time

A goal freezes the action for a beat, then cuts to a low camera on the scorer while the furnace erupts behind them, their team piles in and the crowd goes off. The lettering names the scorer and what the goal means (takes the lead, all square, hat-trick, own goal). Full time gets the same treatment for the winners, with fireworks, the score counting up and the star of the match. If your device asks for reduced motion, the camera moves, flashes and shaking are left out.

## Graphics

Everything you see is made in code when the page loads (`gfx.js`): there are no image or model files.

- Bolted steel deck with worn paint and rust, riveted walls with LED boards, stands with a crowd, floodlights and a burning furnace behind each goal. Each goal area is stained in the colour of the team defending it.
- Players wear rounded armour with shirt numbers, and lean and bob as they run. Metal reflects the hall around it, and blood is glossy and splatters in ragged shapes.
- Bright things glow, fast balls leave a streak, and steel on steel throws sparks.
- **GRAPHICS** on the start screen: AUTO starts from a level that suits the device and steps down (sharpness first, then the glow) while frames are slow. HIGH and LOW fix it. The choice is saved in your browser.

## The league (v0.4)

LEAGUE on the start screen starts a career, or continues the one saved in your browser. QUICK MATCH is the old one-off game with fresh random line-ups.

- **Six teams, five rounds.** Your Crimson Hounds play the Cobalt Wardens (balanced), Rust Jackals (small, fast, accurate), Ashen Mauls (huge, slow, hit like trucks), Venom Saints (vicious, love ground and pound) and Bone Smelters (tough and dirty, the champions) once each. Win 3, draw 1. The other fixtures are simulated, kills and all, and reported in the news.
- **Squads persist.** You own up to eight players: five start, the rest wait on the bench. Names, stats, weight, experience and wounds carry over.
- **Most hits only knock a player out.** In a league match, a lethal hit usually leaves the player out cold and carried off: they still score 10 for the other team, and the player comes round on the bench about 20 seconds later (straight back on if the team is a man down). A team down to its last three players only loses them to knockouts, never deaths, so no team gets wiped out. About a third of lethal hits kill (more for the biggest hits, fewer for your Hounds on Easy and Normal).
- **The dead stay dead.** A player killed in a match is gone for good. The best fit from the bench comes on; with nobody left on the bench, the team plays a man down. A torn-off arm or leg stays lost.
- **Experience.** Goals, kills, bumper and star hits, surviving and winning all earn experience. Each level gives a point to spend on any stat (up to 10) on the SQUAD screen.
- **Credits.** Every match pays: an appearance fee of 50, a fifth of your match points, 50 for a win (20 for a draw), 15 per kill and 5 per knockout. The final table pays a season prize, from 300 for the champions down to 50. You start with 200 and a squad of seven.
- **Market.** Four free agents are for hire each round, priced by stats and level; some are levelled-up veterans. Sell your own players for half their worth on the SQUAD screen (tap a player, then SELL twice). The squad holds eight, and you can't sell below five. If deaths leave you with fewer than five, the league sends free conscripts.
- **Chrome.** A lost arm or leg can be replaced with a chrome one (arm 110, leg 150). It works like the real thing, adds +1 POW (arm) or +1 SPD (leg), and shines like steel on the pitch. A big hit can still rip it off, in a shower of sparks and bolts instead of blood, and the bonus goes with it.
- **House rules.** Each rival's home arena twists one toy: Wardens, the warp chutes fire the ball out faster; Jackals, the shock pads cycle twice as fast; Mauls, the bumpers are extra springy for the ball and for bodies; Saints, power-up tokens come twice as often and Frenzy more often; Smelters, wall stars are worth double and a star sweep pays 25 credits. The Hounds' home is the normal pit. The rule shows on the hub and the fixture sheet.
- Rival teams sign free agents up to eight.
- **Between matches**: a match report (with obituaries and the purse), then the hub: TABLE (standings, next fixture, news), SQUAD (tap two players to swap them between the line-up and the bench, spend level-up points, sell, fit chrome), MARKET and THE FALLEN (every death of the career).
- The career saves to your browser after every match. NEW CAREER under the start buttons wipes it (tap twice).
- Difficulty still weakens whoever you play against.

## Roadmap

v0.4 is complete. Next ideas: a longer home-and-away season, promotion and relegation, new arena toys.
