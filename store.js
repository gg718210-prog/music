'use strict'
const $ = id => document.getElementById(id)
const sound = new DiscPlayer()
const film = $('film'), rotor = $('rotor'), dialog = document.querySelector('dialog')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const scene = () => document.body.dataset.scene
const number = i => String(i+1).padStart(2,'0')
const clock = seconds => Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
let current = 0, track = 0, flipped = false, timer, startTimer, wheelTime = 0
const pauseIcon = $('play').querySelector('img')
const bag = albums.map(()=>0)
const bagCount = ()=>bag.reduce((sum,n)=>sum+n,0)
try {
  const saved = JSON.parse(localStorage.getItem('helw3zz-3g0th2002-bag'))
  bag.forEach((_,i) => {if (Number.isSafeInteger(saved?.[i]) && saved[i]>0) bag[i]=saved[i]})
} catch {}
$('count').textContent = bagCount()

// Temporarily render the lettering on a coarse grid during scene changes.
function dissolve(img,enter,duration) {
  if (!img.complete || !img.naturalWidth || reduced.matches) return
  const grid = document.createElement('canvas'), ctx = grid.getContext('2d')
  grid.className = img.className
  grid.setAttribute('aria-hidden','true')
  grid.style.cssText = 'width:'+img.offsetWidth+'px;height:'+img.offsetHeight+'px;left:'+img.offsetLeft+'px;top:'+img.offsetTop+'px;right:auto;bottom:auto'
  img.style.visibility='hidden'
  img.after(grid)
  const begin = performance.now()
  function draw(now) {
    const t = Math.min(1,(now-begin)/duration), amount = enter?1-t:t
    grid.width = Math.max(12,img.naturalWidth/(1+amount*26))
    grid.height = Math.round(grid.width*img.naturalHeight/img.naturalWidth)
    ctx.drawImage(img,0,0,grid.width,grid.height)
    for(let i=0;i<grid.width*grid.height*amount**3*1.6;i++) {
      ctx.clearRect(Math.random()*grid.width|0,Math.random()*grid.height|0,1,1)
    }
    grid.style.opacity = Math.min(1,(1-amount)*3)
    if(t<1) requestAnimationFrame(draw)
    else {grid.remove();img.style.visibility=''}
  }
  requestAnimationFrame(draw)
}

function enter() {
  if (scene()!=='home') return
  document.body.dataset.scene='intro'
  $('landing').inert=true
  if (reduced.matches) return shop(0)
  document.querySelectorAll('#landing .mark').forEach(img=>dissolve(img,false,300))
  sound.prepare()
  startTimer = setTimeout(()=>{
    film.play().catch(()=>shop(0))
  },220)
  timer=setTimeout(()=>shop(0),2900)
}
function shop(index) {
  clearTimeout(timer)
  clearTimeout(startTimer)
  film.pause()
  $('landing').hidden=true
  $('home').hidden=false
  $('catalog').hidden=false
  document.body.dataset.scene='shop'
  loadDisc(index)
  $('flip').focus({preventScroll:true})
}
film.onended = () => {if(scene()==='intro') shop(0)}
$('start').onclick=enter
$('home').onclick=()=>{
  sound.reset()
  $('status').textContent=''
  film.currentTime=0
  $('catalog').hidden=true
  $('landing').hidden=false
  $('landing').inert=false
  $('home').hidden=true
  document.body.dataset.scene='home'
  $('start').focus({preventScroll:true})
}

let spin
function spinDisc(entering=false) {
  if (reduced.matches) return
  if (!entering && spin?.playState==='running') return
  spin?.cancel()
  // Matching transform functions preserve the full turn through 360 degrees.
  if (entering) {
    disc.animate({translate:['-85% 10%','0% 0%']},
      {duration:480,easing:'cubic-bezier(.16,.68,.22,1)'})
  }
  spin = disc.animate([
    {transform:'rotateY(0deg)',easing:'cubic-bezier(.34,0,.62,1)'},
    {transform:'rotateY(425deg)',offset:.69,easing:'cubic-bezier(.36,0,.24,1)'},
    {transform:'rotateY(360deg)'}
  ],{duration:1450})
}
function flyOut(element) {
  if (reduced.matches) return element.remove()
  const keys = [getComputedStyle(disc).transform,'translate(47%,68%) rotateX(63deg) rotateZ(-82deg) scale(.5)','translate(60%,123%) rotateX(82deg) scale(.3)']
  const anim = element.animate({transform:keys},{duration:560,easing:'cubic-bezier(.27,.65,.22,1)'})
  anim.onfinish = ()=>element.remove()
}
function loadDisc(index) {
  current=index
  const data = albums[index]
  $('catalog').dataset.release=data.title
  $('apple').hidden=!data.link
  flip(false,true)
  rotor.dataset.album=index
  rotor.querySelector('.front').style.backgroundImage='url('+data.art+')'
  $('edition').textContent=data.edition
  $('duration').textContent=data.duration
  spinDisc(true)
  const name = $('name')
  name.alt = data.name
  name.classList.toggle('second',index===1)
  name.onload = ()=>dissolve(name,true,660)
  name.src='assets/'+data.title+'.svg'
  $('artist').textContent=data.artist
  $('cover').querySelector('img').src=data.art
  if(!reduced.matches) $('cover').animate([{transform:'rotateY(-90deg)'},{transform:'rotateY(0)'}],{duration:480})
  $('nextDisc').textContent='Disc '+(index+1)+' of '+albums.length
  $('tracks').replaceChildren()
  for (const [i,song] of data.tracks.entries()) {
    const button=document.createElement('button')
    const index=document.createElement('sup')
    index.textContent=number(i)
    const label=current>=4?song.name.replace(/ \(feat\. .*\)$/,''):song.name
    button.append(label,index)
    if(label!==song.name)button.title=song.name
    button.setAttribute('aria-label','Play '+number(i)+' '+song.name)
    button.onclick=()=>select(i)
    $('tracks').append(button)
    if(!reduced.matches) button.animate([{opacity:0,filter:'blur(6px)'},{opacity:1,filter:'blur(0px)'}],{duration:420,delay:i*24,fill:'backwards'})
  }
  select(0)
}
function changeDisc(index=current+1) {
  index=(index+albums.length)%albums.length
  if (scene()!=='shop') return shop(index)
  if (index===current) return
  const prev=$('flip').cloneNode(true)
  prev.inert=true
  prev.removeAttribute('id')
  prev.className='outgoing'
  prev.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'))
  $('stage').append(prev)
  flyOut(prev)
  loadDisc(index)
}
$('cover').onclick=$('nextDisc').onclick=()=>changeDisc()
function flip(back,instant=false) {
  flipped=back
  if(instant) rotor.classList.add('drag')
  rotor.style.setProperty('--angle',back?'180deg':'0deg')
  rotor.dataset.back=String(back)
  if(instant) {void rotor.offsetWidth}
  rotor.classList.remove('drag')
}
let gesture=null, didDrag=false
const disc=$('flip')
disc.onpointerdown=e=>{
  gesture=[e.clientX,e.clientY]
  didDrag=false
  disc.setPointerCapture(e.pointerId)
}
disc.onpointermove=e=>{
  if(reduced.matches) return
  const r=disc.getBoundingClientRect()
  if(gesture) {
    const dx=e.clientX-gesture[0]
    if(Math.abs(dx)>6) {
      didDrag=true
      rotor.classList.add('drag')
      rotor.style.setProperty('--angle',(flipped?180:0)+dx/r.width*190+'deg')
    }
    return
  }
  const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5
  rotor.style.setProperty('--y',x*18+'deg')
  rotor.style.setProperty('--x',-y*18+'deg')
  rotor.style.setProperty('--shine',125+x*80+'deg')
}
disc.onpointerleave=()=>{
  rotor.style.setProperty('--x','0deg')
  rotor.style.setProperty('--y','0deg')
}
disc.onpointercancel=()=>{gesture=null;flip(flipped)}
disc.onpointerup=e=>{
  if(!gesture)return
  const dy=e.clientY-gesture[1], dx=e.clientX-gesture[0]
  gesture=null
  if(Math.abs(dy)>58 && Math.abs(dy)>Math.abs(dx)) {didDrag=true;changeDisc(current-Math.sign(dy))}
  else if(didDrag) flip(Math.abs(dx)>disc.clientWidth*.19?!flipped:flipped)
}
disc.onclick=e=>{if(!didDrag||!e.detail)spinDisc()}
window.addEventListener('wheel',e=>{
  if(scene()!=='shop'||dialog.open||Math.abs(e.deltaY)<20||e.ctrlKey)return
  const now=performance.now()
  if(now-wheelTime>850) changeDisc(current+Math.sign(e.deltaY))
  wheelTime=now
},{passive:true})

function activeSong() {return track<0?albums[current].hidden:albums[current].tracks[track]}
function playbackError() {
  $('status').textContent='Audio unavailable. Choose a different file in My files.'
}
function playAudio() {
  $('status').textContent=''
  if(sound.error) sound.load()
  sound.play().catch(err=>{
    if(err.name==='NotAllowedError') $('status').textContent='Press play to listen.'
    else if(err.name!=='AbortError') playbackError()
  })
}
function select(i) {
  track=i
  const song=activeSong()
  $('now').textContent=number(i)+' '+song.name
  $('now').title=song.name
  $('tracks').querySelectorAll('button').forEach((btn,j)=>btn.setAttribute('aria-current',String(i===j)))
  sound.choose(song)
  playAudio()
  refresh()
}
function refresh() {
  const time=sound.currentTime, seek=$('seek')
  const length=Number.isFinite(sound.duration)?sound.duration:0
  seek.disabled=!length
  seek.max=length||1
  seek.value=time
  seek.style.setProperty('--progress',time/(length||1)*100+'%')
  $('time').textContent=clock(time)
  seek.setAttribute('aria-valuetext',clock(time)+' of '+clock(length))
  const action=sound.paused?'Play':'Pause'
  if($('play').getAttribute('aria-label')!==action) {
    $('play').setAttribute('aria-label',action)
    pauseIcon.src='assets/icons/'+action.toLowerCase()+'.svg'
  }
}
sound.ontimeupdate=sound.onloadedmetadata=sound.onplay=sound.onpause=refresh
sound.onerror=playbackError
sound.onplaying=()=>{$('status').textContent=''}
$('play').onclick=()=>sound.paused?playAudio():sound.pause()
$('next').onclick=sound.onended=()=>select((track+1)%albums[current].tracks.length)
let hold, held=false
function rewind() {
  held=false
  hold=setTimeout(()=>{
    held=true
    if(track===0 && albums[current].hidden) select(-1)
    else sound.currentTime=Math.max(0,sound.currentTime-15)
  },650)
}
$('prev').onpointerdown=e=>{$('prev').setPointerCapture(e.pointerId);rewind()}
$('prev').onpointerup=$('prev').onpointercancel=()=>clearTimeout(hold)
$('prev').onkeydown=e=>{if(e.key===' '&&!e.repeat)rewind()}
$('prev').onkeyup=$('prev').onblur=()=>clearTimeout(hold)
$('prev').oncontextmenu=e=>e.preventDefault()
$('prev').onclick=()=>{if(!held)select(track<=0?albums[current].tracks.length-1:track-1);held=false}
$('seek').oninput=e=>{sound.currentTime=+e.target.value;refresh()}

function sheet(title,html) {
  $('heading').textContent=title
  $('content').innerHTML=html
  if(!dialog.open) dialog.showModal()
}
$('close').onclick=()=>dialog.close()
dialog.addEventListener('close',()=>{if(!dialog.open) $('content').replaceChildren()})
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
$('shipping').onclick=()=>sheet('Shipping',
  '<p>This fan-made collection features music by 3g0th2002, whatsaheart, Пошлая Молли and Lil Peep. The CD designs and prices are illustrative.</p><h3>Delivery</h3><p>This is a demo store. You can save discs in your bag on this device. Orders, payments and shipping are unavailable.</p>')
$('discs').onclick=()=>{
  sheet('Discs', albums.map((album,i)=>
    '<button class="line"><img src="'+album.art+'" alt=""><span>'+album.name+
    '<small>'+album.artist+' · '+album.duration+'</small></span><img src="assets/icons/arrow-right.svg" alt=""></button>').join(''))
  $('content').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{dialog.close();changeDisc(i)})
}
function update(i,step) {
  bag[i]=Math.max(0,bag[i]+step)
  try {localStorage.setItem('helw3zz-3g0th2002-bag',JSON.stringify(bag))} catch {}
  $('count').textContent=bagCount()
  renderBag()
}
function renderBag() {
  const qty=bagCount()
  const items=albums.map((a,i)=>bag[i]? `
    <div class="line">
      <img src="${a.art}" alt="">
      <span>${a.name}<small>${a.artist}</small>
        <span class="counter">
          <button data-id="${i}" data-step="-1" aria-label="Remove one ${a.name}"><img src="assets/icons/minus.svg" alt=""></button>
          ${bag[i]}
          <button data-id="${i}" data-step="1" aria-label="Add one ${a.name}"><img src="assets/icons/plus.svg" alt=""></button>
        </span>
      </span>
      €${bag[i]*38}
    </div>`:'').join('')
  sheet('Bag '+qty,(qty?items+'<div class="total">Subtotal <span>€'+qty*38+'</span></div><small>Demo store. Checkout is unavailable.</small>':'<p>Your bag is empty.</p>')+
    '<button class="primary">'+(qty?'Continue browsing':'Browse discs')+'</button>')
  $('content').querySelectorAll('[data-step]').forEach(btn=>btn.onclick=()=>{
    update(+btn.dataset.id,+btn.dataset.step)
    const replacement=$('content').querySelector('[aria-label="'+btn.getAttribute('aria-label')+'"]')
    ;(replacement||$('close')).focus()
  })
  $('content').querySelector('.primary').onclick=()=>{dialog.close();if(!qty)$('discs').click()}
}
$('add').onclick=()=>update(current,1)
$('bag').onclick=renderBag
window.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
  if(scene()==='intro' && e.key==='Escape') return shop(0)
  if(scene()==='home' && e.code==='Space' && e.target===document.body) {e.preventDefault();enter();return}
  if(scene()!=='shop'||e.target===$('seek'))return
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('play').click()}
  if(e.key==='ArrowRight')$('next').click()
  if(e.key==='ArrowLeft')$('prev').click()
  if(e.key==='ArrowUp')changeDisc(current-1)
  if(e.key==='ArrowDown')changeDisc()
  if(e.key==='Escape')$('home').click()
})
