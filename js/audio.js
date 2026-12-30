function buildExtraTracks() {
  const tracks = ['avaria.mp3', 'last.mp3'];
  if (Math.random() < 0.10) {
    const replaceIdx = Math.floor(Math.random() * tracks.length);
    tracks[replaceIdx] = 'jbr.mp3';
  }
  return tracks;
}

export function startPlaylist() {
  const bgAudio = document.getElementById('bgMusic');
  if (!bgAudio) return;

  let extraTracks = buildExtraTracks();
  bgAudio.src = 'music.mp3';

  bgAudio.onended = () => {
    if (extraTracks.length > 0) {
      const rIdx = Math.floor(Math.random() * extraTracks.length);
      const nextSrc = extraTracks.splice(rIdx, 1)[0];
      bgAudio.src = nextSrc;
    } else {
      extraTracks = buildExtraTracks();
      bgAudio.src = 'music.mp3';
    }
    bgAudio.play().catch(() => {});
  };

  bgAudio.play().catch(() => {});
}
