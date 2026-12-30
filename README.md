# Black Ice

A slow, quiet take on Snake. You guide a snake across black ice at night, swallow the lights, and try not to touch yourself. There are five worlds to cross, and if you make it through all of them the sun comes up.

**[Play it in your browser](https://mohamed-assil.github.io/Black-Ice/)**

<p>
  <img src="docs/gameplay.gif" width="100%" alt="The snake swallows lights on black ice, under the northern lights and at dawn, where it turns into the blue viper" />
</p>

It's plain JavaScript and WebGL 2, with no libraries. The snake, the snow and the animals are all drawn by shaders, and the piano is synthesised in the browser, so the game ships without a single image or audio file. Download it and it works offline too.

## Playing

Play it [online](https://mohamed-assil.github.io/Black-Ice/), or download the repository and open `index.html`. It runs in any recent Chrome, Edge, Firefox or Safari, and there's nothing to install.

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Steer | Mouse, arrow keys or WASD | Drag anywhere |
| Pause | Space, P or Escape | Pause button |
| Sound on or off | M | Sound button |

- A light is worth 1 point. After every sixth one, a blue light worth 5 shows up for a few seconds.
- Swallow lights quickly and the snake starts to glow. While the glow is strong, ordinary lights are worth 2.
- Skim past your own body and time slows down. Get clear again and you earn 2 points.
- The edges of the screen are safe. You come out on the other side.
- The faint streak on the ice is the ghost of your best game. It can't hurt you.

The score only appears when it changes. Pause if you want to check it.

## Worlds

![The five worlds: northern lights, black ice, blizzard, frozen lake and dawn](docs/worlds.jpg)

Every seven lights, the night changes. Each light fills in one star of the Big Dipper at the top of the screen, so you can see how close the next world is. Once you've reached a world, you can start from it.

| World | What's different | Music |
| --- | --- | --- |
| Black ice | Nothing, the night begins | Beethoven, "Moonlight" Sonata, first movement |
| Northern lights | Your glow lasts twice as long | Debussy, Clair de lune |
| Blizzard | Gusts push you sideways | Bach, Prelude in C minor, BWV 847 |
| Frozen lake | Lights slide across the ice | Satie, Gymnopédie No. 1 |
| Dawn | Blue lights come twice as often | Debussy, Arabesque No. 1 |

The first time you finish Dawn, you get the sunrise. You can stop there or carry on into the next night. After that, it takes a game through all five worlds to see it again.

![The blue viper crossing the ice as the sun rises](docs/sunrise.jpg)

## Snakes

![The green tree python, ivory python, coral snake and blue viper](docs/snakes.jpg)

| Snake | How to get it |
| --- | --- |
| Green tree python | Yours from the start |
| Ivory python | Swallow 75 lights over all your games |
| Coral snake | Make 3 close calls in one game |
| Blue viper | Reach the last world, Dawn |

You turn into a new snake the moment you earn it. To switch back, use **Snake** on the title screen.

## Visitors

![A shooting star, a snowy owl, an arctic fox, a narwhal and cranes](docs/visitors.jpg)

Each world has a rare visitor that sometimes passes through. A few glassy notes tell you it's there. Pause while it's on screen and choose **Take a photo** to add it to the **Album** on the title screen.

## Zen mode, photos and progress

- **Zen mode** has no score and no losing. You won't earn snakes or worlds in it, but the visitors still come.
- You can take a photo whenever the game is paused, and save it as a picture.
- Progress is stored in your browser and never leaves it. To start from scratch, use **Erase all progress** at the bottom of the album.

## The code

```text
index.html          The page, and the order the scripts load in
styles/main.css     Title, score, buttons and panels
fonts/              The Jost typeface and its licence
src/core/           Helpers and shared game state
src/game/           Snake, lights, worlds, ghost, visitors, scoring, menus and controls
src/render/         WebGL drawing, with the shaders in shaders/
src/audio/          Piano, music and sound effects, with the notes in scores/
src/main.js         Main loop
tests/              Browser tests
tools/build.js      Packs the game into a single file
docs/               Pictures for this page and for link previews
```

The scripts are ordinary files rather than modules, because browsers refuse to load modules from a page you open by double-clicking. The catch is that they all share one scope, so top-level names have to be unique.

If you want to change something, start here:

| What | Where |
| --- | --- |
| Speed and steering | `src/game/snake.js` |
| Points, growth, glow and close calls | `src/game/flow.js` |
| Worlds and their colours | `src/game/worlds.js` |
| Snakes and how to earn them | `src/game/snakes.js` |
| Snake patterns | `skin` in `src/render/shaders/snake.js` |
| Visitors | `src/game/visitors.js` |

### Building and testing

You only need this if you're changing the code. It takes Node.js 20.10 or later.

```bash
npm ci
npx playwright install chromium
npm test
```

The tests play the game in a real browser and take a couple of minutes. `npm run build` packs everything into `dist/black-ice.html`, and `npm run format` runs Prettier.

### Hosting

The folder is already a complete website, so any static host will do. The online version runs on GitHub Pages, straight from the `main` branch.

## Licence

Made by MOHAMED-ASSIL. The code is under the [MIT licence](LICENSE).

The music is in the public domain. The Jost typeface comes with its own licence, the [SIL Open Font License](fonts/LICENSE.txt).
