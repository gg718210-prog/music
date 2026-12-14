albums.push({
  name: 'for nargizell',
  artist: 'whatsaheart',
  title: 'nargizell',
  art: 'assets/nargizell-bear.png',
  edition: 'whatsaheart / personal mix',
  duration: '9 tracks / 25 min 28 sec',
  tracks: [
    'locked in', 'vxlentine', 'ferris wheel', 'cut me up', 'Whxre',
    'sky', 'drown', 'snakelike', 'for her'
  ].map(name => ({
    name,
    local: 'songs1/whatsaheart - ' + name + ' (hitmos.fm).mp3',
    link: 'local:nargizell/' + encodeURIComponent(name)
  }))
})
