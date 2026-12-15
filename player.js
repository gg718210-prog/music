// SoundCloud's official widget streams the track and owns its media controls.
class DiscPlayer {
  constructor() {
    this.audio = new Audio()
    for (const event of ['timeupdate','loadedmetadata','play','pause','error','playing','ended']) {
      this.audio.addEventListener(event,()=>{
        if (!this.cloud && this.song) this['on'+event]?.()
      })
    }
  }
  get paused(){return this.cloud ? !this.running : this.audio.paused}
  get currentTime(){return this.cloud ? this.position : this.audio.currentTime}
  set currentTime(seconds){
    if (!this.cloud) {this.audio.currentTime=seconds;return}
    this.position=seconds
    this.widget?.seekTo(Math.round(seconds*1000))
  }
  get duration(){return this.cloud ? this.length : this.audio.duration}
  get error(){return !this.cloud && this.audio.error}
  load(){this.audio.load()}
  prepare(){
    if(!this.sdk) this.sdk=new Promise(resolve=>{
      const script=document.createElement('script')
      script.src='https://w.soundcloud.com/player/api.js'
      script.onload=()=>resolve(window.SC?.Widget)
      script.onerror=()=>resolve(null)
      document.head.append(script)
    })
    return this.sdk
  }
  pause(){
    this.requested=false
    this.audio.pause()
    this.widget?.pause()
    this.running=false
    this.onpause?.()
  }
  async play(){
    if(!this.cloud) return this.audio.play()
    this.requested=true
    if(this.ready) this.widget.play()
  }
  reset(){
    this.pause()
    clearTimeout(this.timer)
    this.song=null
    this.widget=null
    this.cloud=false
    this.ready=false
    this.position=this.length=0
    $('cloud').replaceChildren()
    $('cloud').hidden=true
  }
  choose(song){
    this.reset()
    this.song=song
    if(song.fileURL || song.local) {
      this.audio.src=song.fileURL || song.local
      $('source').textContent='Local audio'
      return
    }
    this.cloud=true
    const box=$('cloud')
    box.hidden=false
    $('source').textContent='SoundCloud'
    const frame=document.createElement('iframe')
    frame.title='SoundCloud · '+song.name
    frame.allow='autoplay'
    frame.src='https://w.soundcloud.com/player/?'+new URLSearchParams({
      url:'https://api.soundcloud.com/tracks/'+song.soundcloud,
      color:'#39463a',auto_play:false,show_teaser:false,show_comments:false,
      show_reposts:false,show_artwork:false,show_user:true,visual:false
    })
    box.append(frame)
    const active=()=>frame.parentElement===box
    const fallback=()=>{
      if(!active())return
      const play=this.requested
      if(!song.src) {
        this.reset()
        $('source').textContent='SoundCloud'
        this.onerror?.()
        return
      }
      this.reset()
      this.song=song
      $('source').textContent='30s preview'
      this.audio.src=song.src
      if(play)this.audio.play().catch(()=>this.onerror?.())
      this.ontimeupdate?.()
    }
    this.timer=setTimeout(fallback,17000)
    this.prepare().then(Widget=>{
      if(!active())return
      if(!Widget)return fallback()
      const widget=this.widget=Widget(frame)
      const listen=(key,fn)=>widget.bind(Widget.Events[key],data=>{if(active())fn(data)})
      listen('ERROR',fallback)
      listen('READY',()=>{
        clearTimeout(this.timer)
        this.ready=true
        widget.getDuration(ms=>{
          if(!active())return
          this.length=ms/1000
          if(ms>0 && ms<35000)$('source').textContent='SoundCloud preview'
          this.onloadedmetadata?.()
        })
        if(this.requested)widget.play()
      })
      listen('PLAY',()=>{
        this.running=this.requested=true
        this.onplay?.()
        this.onplaying?.()
      })
      listen('PAUSE',()=>{
        this.running=false
        this.onpause?.()
      })
      listen('PLAY_PROGRESS',data=>{
        this.position=data.currentPosition/1000
        this.ontimeupdate?.()
      })
      listen('FINISH',()=>this.onended?.())
    })
  }
}
