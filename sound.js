// Original ambient sketches. Schedule short phrases against the audio clock,
// so the transport can jump to any beat without downloading audio files.
class Soundtrack {
  constructor() {
    this.position = 0
    this.playing = false
    this.length = 1
  }

  init() {
    if (this.ctx) return
    const ctx = this.ctx = new AudioContext()
    const master = ctx.createGain()
    master.gain.value = .62
    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
    this.master = master
    const noise = this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1
    this.reverb = ctx.createConvolver()
    const impulse = ctx.createBuffer(2, ctx.sampleRate*3, ctx.sampleRate)
    for (let c=0;c<2;c++) {
      const data = impulse.getChannelData(c)
      for (let i=0;i<data.length;i++) data[i] = (Math.random()*2-1)*(1-i/data.length)**3
    }
    this.reverb.buffer = impulse
    this.reverb.connect(master)
    setInterval(() => this.schedule(), 40)
  }

  get time() {
    return this.playing ? Math.min(this.length, this.ctx.currentTime-this.origin) : this.position
  }

  pause() {
    this.position = this.time
    this.playing = false
    if (!this.bus) return
    const old = this.bus
    old.gain.setTargetAtTime(0,this.ctx.currentTime,.017)
    setTimeout(() => old.disconnect(),120)
    this.bus = null
  }

  start(seed, length, offset = 0, play = true) {
    this.pause()
    this.seed = seed
    this.position = offset
    this.length = length
    if (!play) return
    this.init()
    const ctx = this.ctx
    ctx.resume().catch(() => this.pause())
    this.bus = ctx.createGain()
    this.bus.connect(this.master)
    this.bus.connect(this.reverb)
    this.playing = true
    this.origin = ctx.currentTime-offset
    this.tick = 30 / (68 + (seed*7)%29)
    this.index = Math.floor(offset/this.tick)
    this.schedule()
  }

  note(midi, when, attack, decay, level, type='sine', pan=0) {
    const ctx = this.ctx
    const env = ctx.createGain(), stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    env.connect(stereo).connect(this.bus)
    env.gain.setValueAtTime(0,when)
    env.gain.linearRampToValueAtTime(level,when+attack)
    env.gain.exponentialRampToValueAtTime(.00001,when+attack+decay)
    let source
    if (type === 'noise') {
      source = ctx.createBufferSource()
      source.buffer = this.noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.value = midi
      source.connect(filter).connect(env)
    } else {
      source = ctx.createOscillator()
      source.type = type
      source.frequency.value = 440 * 2 ** ((midi-69)/12)
      if (midi === 24) {
        source.frequency.setValueAtTime(132,when)
        source.frequency.exponentialRampToValueAtTime(46,when+.08)
      }
      source.connect(env)
    }
    source.start(when)
    source.stop(when+attack+decay+.02)
  }

  schedule() {
    if (!this.playing) return
    const t = this.time
    if (t >= this.length) { this.pause(); this.onEnd(); return }
    this.index = Math.max(this.index,Math.floor(t/this.tick))
    while (this.index * this.tick < Math.min(t+.2,this.length)) {
      const i = this.index++, beat = i%8, bar = Math.floor(i/8)
      const seed = this.seed, late = seed>12
      const when = Math.max(this.origin+i*this.tick,this.ctx.currentTime+.006)
      const progression = [[0,5,3,6],[3,0,5,4],[5,4,0,2],[0,2,5,3]][seed%4]
      const root = 45 + (seed*5)%9
      const degree = progression[bar%4]
      const scale = [0,2,3,5,7,8,10]
      const pitch = n => root + scale[(degree+n)%7] + 12*Math.floor((degree+n)/7)
      const section = Math.floor(bar/4)%8
      if (beat===0) {
        for(const n of [0,2,4,6,8]) {
          this.note(pitch(n),when+n*.013,.31,5.6,.057,'sine',n/6-.66)
          this.note(pitch(n)+.07,when+n*.012,.47,4.7,.015,'triangle',.66-n/6)
        }
        this.note(pitch(0)-12,when,.06,3.8,.21)
      }
      const pattern = [0,4,6,2,8,4,9,6]
      const key = pitch(pattern[(seed+beat*(seed%2?3:1)+Math.floor(bar/2))%8]+7)
      if ((beat===0 || beat===3 || beat===6 || (i*seed+bar)%5===1) && section!==6) {
        this.note(key,when,.021,2.4,.093,'sine',.36)
        this.note(key+12,when,.01,.58,.021)
        this.note(key,when+this.tick*1.5,.04,1.8,.023,'sine',-.54)
      }
      if (section!==3 && section!==6 && bar>=(late?4:1)) {
        if (beat===0 || beat===(seed%3===0?6:5)) this.note(24,when,.004,.62,.34)
        if (beat===4) this.note(1600,when,.005,.27,.078,'noise',-.16)
        if (beat%2) this.note(7600,when+.022,.002,beat===7?.19:.09,.038,'noise',.32)
      }
    }
  }
}
