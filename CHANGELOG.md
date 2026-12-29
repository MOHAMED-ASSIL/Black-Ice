# Changelog

## 2.0.0

The first public release.

- Saving a photo works the same way wherever the game is hosted
- Released under the MIT licence
- Faster, steadier automated tests, and a new one for the piano

## 1.8.3

- The snake keeps leaving its track during the sunrise, and no false groove appears when you go on
- The constellation respects the "reduce motion" setting

## 1.8.2

- The picture stays sharp on phones that save battery by showing fewer frames
- Snow covers old tracks equally fast on every screen
- A close call interrupted by the sunrise is no longer paid afterwards
- The game starts correctly even when its window is hidden at first

## 1.8.1

- Visitors finish their journey when you lose, and stay on course when the window changes size

## 1.8.0

- **Start again** in the pause menu begins a new game in one click
- **Erase all progress** in the album makes the game new again, after asking first

## 1.7.0

- The seven dots are now a constellation: each light becomes a star, and the seventh completes the Big Dipper
- The glow no longer shows hairlines at the snake's neck

## 1.6.0

- Rare visitors: a shooting star, a snowy owl, an arctic fox, a narwhal and a flock of cranes, one for each world
- An album on the title screen keeps your photo of each visitor

## 1.5.0

- An ending: finish Dawn and the sun comes up over the ice, then the night can begin again
- A ghost: a faint streak repeats the course of your best game while you play
- A quieter screen: the score appears when it changes and fades again, and seven dots stay at the top

## 1.4.0

Mostly fixes.

- Holding an arrow key when you lose no longer skips the ending
- Holding Space no longer flickers between pause and play, and M and P work with Caps Lock on
- Leaving zen mode while the snake crosses itself can no longer end the next game at once
- Turning the phone or resizing the window keeps the snake's shape, so it can no longer cause a loss
- A best score is kept even if the page is closed in the middle of a game
- Continuing right after taking a photo no longer leaves the photo on top of the game
- The snow no longer jumps when the game lowers its resolution on slower devices
- The scales stay sharp in very long games
- The score stays visible while paused, and long results fit on small screens
- Panels can be used with the keyboard straight away
- The typeface is included, so the game looks the same offline and loads nothing from the internet
- The piano uses about half the memory
- A tab icon, and tidier styles and code

## 1.3.3

- Fixed: continuing after a pause sent you back to the starting world until the next light
- Seven dots under the score show how close the next world is

## 1.3.2

- Recovers by itself when the graphics restart, for example after the computer sleeps
- Damaged saved progress no longer announces the starter snake as new
- The snake stops growing at a very large size, so drawing always keeps up
- New robustness tests

## 1.3.1

- Earning a snake now changes yours at once, in the middle of the game, with a message
- Lights and close calls count toward snakes immediately, even if you leave or close the game
- Clearer wording for how to earn the blue viper

## 1.3.0

- Three snakes to earn: ivory python, coral snake and blue viper, each with its own glow
- Zen mode: no score and no losing
- Photo mode: save a large, clean picture from the pause menu
- A small menu for choosing your world and snake, and a way to leave a game
- The head is now always drawn on top of the body
- The "Moonlight" Sonata now comes from a public domain edition, like the other pieces

## 1.2.0

- The night now changes every seven lights: black ice, northern lights, blizzard, frozen lake and dawn
- Each world has its own piano piece, its own light and one small twist
- Fish swim under the frozen lake, follow the lights and dart away from the snake
- Worlds you have reached can be chosen as a starting point
- Music now starts sooner, and pieces fade into each other

## 1.1.0

- New music: the first movement of Beethoven's "Moonlight" Sonata, with strings and glass that grow as you play well
- Close calls: skim past your own body for slow motion and 2 points
- Flow: quick lights make the snake glow; at full glow, ordinary lights are worth double
- New ending: the ice spreads, the camera leans in, and the snake shatters
- The snake looks toward lights, opens its mouth to swallow and breathes in the cold
- Smoother opening, faster restart, and no hitch while the piano loads

## 1.0.1

- The swallowed light now passes the neck smoothly, without a hard edge
- Code split into a structured project with automated tests

## 1.0.0

- Free-moving, realistically lit snake on black ice, with snow that holds its track
- Lights to swallow, with a blue bonus light after every sixth
- Bach's Prelude in C major on a synthesised piano, with chimes that follow its harmony
- Mouse, touch and keyboard controls
