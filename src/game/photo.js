// Photo mode: draws the paused game once more, larger and without buttons, and offers it as a picture.
'use strict';

const PHOTO_LONG_SIDE = 2560;
let photoNews = '';

function takePhoto() {
  setResolution(PHOTO_LONG_SIDE / Math.max(innerWidth, innerHeight));
  drawScene(sampleBody(), false);
  const caught = addToAlbum();
  photoNews = caught ? `${caught}, now in your album.` : '';
  canvas.toBlob(showPhoto, 'image/jpeg', 0.93);
  setResolution(screenResolution());
}

function showPhoto(blob) {
  if (!blob || (state !== 'pause' && state !== 'sunrise')) return; // the game may have gone on meanwhile
  URL.revokeObjectURL($('photo-image').src);
  $('photo-image').src = URL.createObjectURL(blob);
  $('photo-note').textContent = photoNews;
  setView('photo');
  $('photo-save').focus();
}

function savePhoto() {
  const link = document.createElement('a');
  link.href = $('photo-image').src;
  link.download = 'black-ice.jpg';
  link.click();
}

$('photo-save').onclick = savePhoto;
$('photo-back').onclick = () => setView(null);
