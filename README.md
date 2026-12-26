![Tiny Tarmac: Movie Studio, a red truck piled with film props outside a soundstage, with the red light on](public/assets/img/og-image.jpg)

# Tiny Tarmac: Movie Studio

> **Quiet on set.**

[![Play Tiny Tarmac: Movie Studio](play-the-game.svg)](https://tiny-tarmac-movie.games.trovster.com)
<br>
[Find out more](https://games.trovster.com/tiny-tarmac-movie/)

The truck from [Tiny Tarmac](https://github.com/trovster/tiny-tarmac) and its sequels has got into the pictures. It is running errands round a film studio's back lot: a western town, a space set, a haunted house and the soundstages. Deliver the props before the director notices.

## How to play

Follow the arrow: white means something to pick up, yellow means somewhere to take it. Stop in the yellow ring. There are three kinds of job.

- **Props.** Stop outside the prop store while five crates are loaded. Each has the number and colour of its set, and there are five sets.
- **Costumes.** Five have run away about the lot. Catch them in any order and take them back to wardrobe.
- **The star's trailer.** Stop in front of it in the trailer park to hitch up, then tow it to the red carpet. Mind what it clips.

**The red light.** Every so often the cameras roll. You get three seconds of warning, then the edges of the picture turn red: stop, or creep. Going faster, sounding the horn or crashing fills the noise meter, and a full meter is a ruined take, which costs ten seconds.

A hard knock throws your top crate or costume on to the road, or breaks the trailer loose, and you have to go back for it. Whatever you flatten goes on the bill: a cone is £5, a painted flat £100, a studio light £250, a camera £400 and a dented trailer £500.

There are three stars a shift: finish it, beat the bot's time, and lose nothing with no ruined takes. There are five shifts, and finishing one opens the next.

| Shift | Jobs | Green / red light (s) |
| --- | --- | --- |
| First Take | Costumes, first thing in the morning | 22 / 6 |
| Props Dept | Props, then costumes | 20 / 7 |
| Golden Hour | A tow, props and another tow, at sunset | 18 / 7 |
| Night Shoot | Costumes, a tow and props, at night | 17 / 8 |
| Snow Scene | Props, a tow, costumes and another tow, in the snow | 16 / 8 |

| | Keyboard | Touch |
| --- | --- | --- |
| Steer | ← → or A D | Pads, bottom left (or a thumbstick, in the pause menu) |
| Drive / brake and reverse | ↑ ↓ or W S | Pedals, bottom right |
| Handbrake | Space | Pedal |
| Horn | H | Tap the screen |
| Lights on or off | L | – |
| Reset to the nearest road | R | Button |
| Pause / mute | P or Escape / M | Buttons |

It plays on iPhones, iPads and desktops, and works offline once it has loaded.

## Develop

```bash
npm install
npm run dev          # http://localhost:5173/
npm test             # the lot, the truck, the three jobs, the red light, the traffic and the bot
npm run build
node tests/play.mjs  # the bot works every shift and reports its time
```

`?unlock` opens every shift, `?shift=3` starts one, and `?touch=1` shows the touch controls on a desktop.

Three.js, TypeScript and Vite; every model is built in code. The simulation draws nothing, so the tests replay whole shifts:

- `src/world/Lot.ts` is the map, one character for each 10 m tile, with the walls, bays, lights, flats, cameras and cones.
- `src/game/Shift.ts` has the shifts and the rules, red light included, `Tow.ts` the trailer behind the truck, `Traffic.ts` the crew, and `Bot.ts` the driver who sets the times to beat and plays behind the title.
- `src/world/Scenery.ts`, `Sets.ts` and `Trailers.ts` draw the studio, and `src/models.ts` the truck, the traffic and what they carry.

Where the costumes blow to and the order of the props come from each shift's `seed`. After changing a seed, a light's timing or the map, run `node tests/play.mjs` and set the shift's `par` a little above the bot's time.

See `docs/artwork.md` to regenerate the icons, logo and launch images (`npm run artwork`).
