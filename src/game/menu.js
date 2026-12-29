// The small menu under the main button, the panels, and choosing a world or a snake.
'use strict';

const menuButton = (label, onclick) => {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = onclick;
  return button;
};

// Only one view covers the game at a time: 'chooser', 'album', 'erase', 'photo' or none.
const openView = () => document.body.dataset.view;
function setView(view) {
  if (view) document.body.dataset.view = view;
  else {
    delete document.body.dataset.view;
    $('play-button').focus();
  }
}

function showMenu() {
  const buttons =
    state === 'pause' || state === 'sunrise'
      ? [
          ...(state === 'pause' ? [menuButton('Start again', restartGame)] : []),
          menuButton('Take a photo', takePhoto),
          menuButton('Leave game', leaveGame),
        ]
      : [
          menuButton(`World: ${WORLDS[startWorld].name}`, () => showChooser('world')),
          menuButton(`Snake: ${SNAKES[chosenSnake].name}`, () => showChooser('snake')),
          menuButton(`Zen mode: ${zen ? 'on' : 'off'}`, () => {
            zen = !zen;
            showMenu();
            $('menu').children[2].focus();
          }),
          menuButton(`Album: ${albumCount()} of ${VISITORS.length}`, showAlbum),
        ];
  $('menu').replaceChildren(...buttons);
  $('zen-note').textContent =
    zen && (state === 'ready' || state === 'over') ? 'No score and no losing. Just drift.' : '';
}

function showChooser(kind) {
  if (state === 'over') goToTitle(); // brings the snake back, so you can see what you choose
  const worlds = kind === 'world';
  const options = (worlds ? WORLDS : SNAKES).map((option, index) => {
    const open = worlds ? index <= furthestWorld : option.earned();
    const button = menuButton(option.name, () => {
      if (worlds) {
        startWorld = index;
        enterWorld(index);
      } else {
        chosenSnake = index;
        saveSetting('blackice.snake', index);
      }
      showMenu();
      showChooser(kind);
    });
    const note = document.createElement('small');
    if (worlds) note.textContent = open ? option.note : 'Not reached yet';
    else note.textContent = open ? 'Yours' : option.goal();
    button.append(note);
    button.disabled = !open;
    button.setAttribute('aria-pressed', index === (worlds ? startWorld : chosenSnake));
    return button;
  });
  $('chooser-title').textContent = worlds ? 'Where to begin' : 'Choose your snake';
  $('chooser-options').replaceChildren(...options);
  setView('chooser');
  options[worlds ? startWorld : chosenSnake].focus();
}

$('chooser-done').onclick = () => setView(null);
