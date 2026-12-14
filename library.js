'use strict'

// The Apple player owns its sign-in and audio. Never play two sources at once.
$('stream').onclick=()=>{
  sound.pause()
  $('status').textContent=''
  const release=track<0?activeSong():albums[current]
  const url=new URL(release.link)
  url.hostname='embed.music.apple.com'
  url.search=''
  sheet('Apple Music','<p>Sign in with an Apple Music subscription for full playback. Otherwise, you’ll hear previews.</p>')
  const frame=document.createElement('iframe')
  frame.title=release.name
  frame.allow='autoplay *; encrypted-media *; fullscreen *'
  frame.src=url.href
  $('content').append(frame)
}

const library=albums.flatMap(a=>[...a.tracks,a.hidden].filter(Boolean))
const storageReady=new Promise(resolve=>{
  try {
    const request=indexedDB.open('helw3zz-library',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('tracks')
    request.onerror=request.onblocked=()=>resolve(null)
    request.onsuccess=()=>{
      const db=request.result
      const read=db.transaction('tracks').objectStore('tracks').openCursor()
      read.onerror=()=>resolve(null)
      read.onsuccess=()=>{
        const cursor=read.result
        if(!cursor) return resolve(db)
        const song=library.find(t=>t.link===cursor.key)
        if(song) song.fileURL=URL.createObjectURL(cursor.value)
        cursor.continue()
      }
    }
  } catch {resolve(null)}
})
async function attachFile(song,file) {
  const db=await storageReady
  if(song.fileURL) URL.revokeObjectURL(song.fileURL)
  song.fileURL=file?URL.createObjectURL(file):null
  if(activeSong()===song) {
    sound.choose(song)
    refresh()
  }
  if(!db) return false
  return new Promise(resolve=>{
    try {
      const tx=db.transaction('tracks','readwrite')
      const store=tx.objectStore('tracks')
      if(file) store.put(file,song.link)
      else store.delete(song.link)
      tx.oncomplete=()=>resolve(true)
      tx.onabort=tx.onerror=()=>resolve(false)
    } catch {resolve(false)}
  })
}
function key(text) {
  return text.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'')
}
function pick(song) {
  const input=document.createElement('input')
  input.type='file'
  input.accept='audio/*,.mp3,.flac,.wav,.m4a,.ogg'
  input.multiple=!song
  input.onchange=async()=>{
    let added=0, saved=true
    const used=new Set()
    for(const file of input.files) {
      const title=key(file.name.replace(/\.[^.]+$/,''))
      const matches=library.filter(t=>title.includes(key(t.name.replace(' (bonus track)',''))))
      const target=song||(matches.length===1?matches[0]:null)
      if(!target||used.has(target)) continue
      used.add(target)
      if(!await attachFile(target,file)) saved=false
      added++
    }
    if(dialog.open && $('importStatus')) showLibrary(added+' of '+input.files.length+' matched. '+(saved?'':'Browser storage unavailable. Changes last for this session.'))
  }
  input.click()
}
function showLibrary(message='') {
  sheet('My files','<p>Choose audio files to match by track name, or select a title below to assign one file. Files stay in this browser.</p><button class="primary" id="import">Choose files</button><small id="importStatus"></small>')
  $('import').onclick=()=>pick(null)
  $('importStatus').textContent=message
  const album=albums[current]
  for(const [i,song] of [album.hidden,...album.tracks].entries()){
    if(!song)continue
    const row=document.createElement('div')
    row.className='file-row'
    const assign=document.createElement('button')
    assign.textContent=String(i).padStart(2,'0')+' '+song.name
    assign.onclick=()=>pick(song)
    const action=document.createElement('button')
    action.textContent=song.fileURL?'Remove':song.local?'Replace':'Add'
    action.onclick=async()=>{
      if(!song.fileURL)return pick(song)
      const saved=await attachFile(song,null)
      if(dialog.open && $('importStatus')) showLibrary(saved?'':'Change applies to this session only.')
    }
    row.append(assign,action)
    $('content').append(row)
  }
}
$('files').onclick=async()=>{
  sound.pause()
  $('status').textContent=''
  await storageReady
  showLibrary()
}
