// Erases all saved progress, after asking.
'use strict';

const hasProgress = () => bestScore > 0 || totalLights > 0 || furthestWorld > 0 || albumCount() > 0;

$('erase-open').onclick = () => {
  setView('erase');
  $('erase-keep').focus();
};

$('erase-keep').onclick = showAlbum;

// Loading again is the surest way back to the very beginning. Only the sound setting stays.
$('erase-confirm').onclick = () => {
  eraseSettings('blackice.mute');
  location.reload();
};
