const {openDice,openShowdown,openWind,openPull,openRoller,openGhost,openSnake,diceTools} = (() => {
  const root = document.querySelector('#dice')
  const get = selector => root.querySelector(selector)
  const range = length => Array.from({length}, (_,i) => i+1)
  const cup = '<div class="cup"><div class="solid">' + range(24).map(i =>
    `<div class="facet" style="--a:${15*i}deg;--light:${.84+.31*Math.cos(i*Math.PI/12+.9)+.18*Math.cos(i*Math.PI/6+1)}"></div>`
  ).join('') + '<div class="disk"></div></div></div>'
  const pips = [[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]]
  function die(v){
    return `<span role="img" aria-label="${v} 点" class="die ${[1,4].includes(v)?'red':''}">${pips[v].map(p=>`<i style="grid-area:${Math.ceil(p/3)}/${(p-1)%3+1}"></i>`).join('')}</span>`
  }
  let people=4, amount=5, wild=false, round, hands, views, face, reroll=true, leopard=true, screen, hide
  let fourWay=false, sorted=true, sound=true
  let picked, opened, active=false, wake, pendingWake=false, audio, ownedFullscreen=false
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
  const prefsKey='drink.preferences.v2', gameKey='drink.round.v2'
  function preferences(){
    return {people,amount,wild,reroll,leopard,fourWay,sorted,sound}
  }
  function loadPreferences(data){
    if(!data||!range(12).includes(data.people)||data.people<2||!range(6).includes(data.amount))return
    ;({people,amount,wild,reroll,leopard,fourWay,sorted,sound}={...preferences(),...data})
  }
  function savePreferences(){
    try{localStorage.setItem(prefsKey,JSON.stringify(preferences()))}catch{}
  }
  function save(){
    if(!active)return
    try{sessionStorage.setItem(gameKey,JSON.stringify({prefs:preferences(),round,hands,views,face,picked,opened}))}catch{}
  }
  function restore(){
    try{
      loadPreferences(JSON.parse(localStorage.getItem(prefsKey)))
      const data=JSON.parse(sessionStorage.getItem(gameKey))
      if(!data||data.hands.length!==data.prefs.people||data.views.length!==data.prefs.people||
        data.hands.some(h=>h.length!==data.prefs.amount||h.some(v=>!range(6).includes(v))))return
      loadPreferences(data.prefs)
      ;({round,hands,views,face,picked,opened}=data)
      active=true
      table()
      root.showModal()
      syncWake()
    }catch{}
  }
  function endRound(){
    active=false
    try{sessionStorage.removeItem(gameKey)}catch{}
    syncWake()
  }
  async function syncWake(){
    if(!active||document.hidden){
      const old=wake
      wake=null
      await old?.release().catch(()=>{})
      return
    }
    if(wake||pendingWake||!navigator.wakeLock)return
    pendingWake=true
    try{
      const lock=await navigator.wakeLock.request('screen')
      wake=lock
      lock.addEventListener('release',()=>{if(wake===lock)wake=null})
      if(!active||document.hidden)syncWake()
    }catch{}finally{pendingWake=false}
  }
  const fullscreenButton=()=>document.fullscreenEnabled?'<button id="full">'+(document.fullscreenElement?'退出全屏':'全屏')+'</button>':''
  document.addEventListener('fullscreenchange',()=>{
    if(!document.fullscreenElement)ownedFullscreen=false
    if(get('#full'))get('#full').textContent=document.fullscreenElement?'退出全屏':'全屏'
  })
  root.addEventListener('click',async e=>{
    if(e.target.id!=='full')return
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else{await document.documentElement.requestFullscreen();ownedFullscreen=true}
    }catch{e.target.textContent='全屏不可用'}
  })
  // Short filtered noise bursts with a resonant impact, generated entirely offline.
  function rattle(enabled=sound){
    if(!enabled)return
    try{
      audio??=new (window.AudioContext||window.webkitAudioContext)()
      audio.resume().catch(()=>{})
      const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.055),audio.sampleRate)
      const samples=buffer.getChannelData(0)
      for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
      for(let i=0;i<26;i++){
        const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
        const t=audio.currentTime+i*.028+Math.random()*.021
        source.buffer=buffer
        filter.type='bandpass'
        filter.frequency.value=i===25?460:900+Math.random()*3000
        filter.Q.value=1.4
        gain.gain.setValueAtTime(i===25 ? .52 : .11+Math.random()*.19,t)
        gain.gain.exponentialRampToValueAtTime(.0001,t+.052)
        source.connect(filter).connect(gain).connect(audio.destination)
        source.start(t)
      }
    }catch{}
  }
  function option(id,label,checked){
    return `<label class="line">${label}<input type="checkbox" role="switch" id="${id}" ${checked?'checked':''}></label>`
  }
  function page(name, content){
    stopPress?.()
    screen=name
    root.dataset.screen=name
    root.innerHTML='<div class="frame">'+content+'</div>'
    root.scrollTop=0
  }
  function step(id,label,max,value,min=1){
    return `<div class="line">${label}<div class="step"><button data-step="-1" aria-label="减少${label}">−</button><select id="${id}" aria-label="${label}">${range(max).slice(min-1).map(x=>`<option ${value===x?'selected':''}>${x}</option>`).join('')}</select><button data-step="1" aria-label="增加${label}">＋</button></div></div>`
  }
  function rules(){
    return `<div class="line">1 点规则<select id="wild" aria-label="1 点规则"><option value="0">只算自己</option><option value="1" ${wild?'selected':''}>万能点</option></select></div>`
  }
  root.addEventListener('click',e=>{
    const btn=e.target.closest('[data-step]')
    if(!btn)return
    const select=btn.parentElement.querySelector('select')
    const index=select.selectedIndex+Number(btn.dataset.step)
    if(index>=0 && index<select.length){
      select.selectedIndex=index
      select.dispatchEvent(new Event('change'))
    }
  })
  function setup(){
    endRound()
    page('setup',`<div class="bar"><button id="leave">‹ 游戏库</button><h2>大话骰</h2>${fullscreenButton()}</div>
      <p class="tag">开局设置 · 自动记住上次配置</p>
      <div class="panel">${step('people','玩家人数',12,people,2)}${step('amount','每人骰数',6,amount)}${rules()}
      <label class="line"><span>顺子重摇<small id="rerollHint"></small></span><input type="checkbox" role="switch" id="reroll" aria-label="顺子重摇" ${reroll?'checked':''}></label>
      <label class="line"><span>豹子<small id="leopardHint"></small></span><input type="checkbox" role="switch" id="leopard" aria-label="豹子"></label></div>
      <div class="panel">
      ${option('fourWay','四向看骰',fourWay)}
      <p>按座位转向。轻点骰盅后，从自己这侧往里滑。</p>
      ${option('sorted','骰子自动排序',sorted)}
      ${option('sound','摇骰音效',sound)}</div>
      <div class="startBar"><button class="cta" id="start">摇骰开局</button></div>`)
    const toggle=get('#reroll')
    const special=get('#leopard')
    function syncRules(){
      const size=+get('#amount').value
      toggle.disabled=special.disabled=size===1
      special.checked=!special.disabled&&leopard
      get('#leopardHint').textContent=size===1?'每人只有一颗时不算豹子':`含 1 凑齐算 ${size+1} 个，纯豹子算 ${size+2} 个`
      toggle.checked=!toggle.disabled&&reroll
      get('#rerollHint').textContent=toggle.disabled?'每人只有一颗时不重摇':'一盅内点数全不同就重摇该盅'
    }
    special.onchange=()=>{leopard=special.checked}
    toggle.onchange=()=>{reroll=toggle.checked}
    get('#amount').onchange=syncRules
    syncRules()
    get('#leave').onclick=()=>root.close()
    function readSettings(){
      people=+get('#people').value
      amount=+get('#amount').value
      wild=!!+get('#wild').value
      fourWay=get('#fourWay').checked
      sorted=get('#sorted').checked
      sound=get('#sound').checked
      savePreferences()
    }
    get('.frame').addEventListener('change',readSettings)
    get('#start').onclick=()=>{
      readSettings()
      round=0
      roll()
    }
  }
  function rollHand(){
    let hand
    do {
      hand=range(amount).map(()=>1+Math.floor(Math.random()*6))
    } while(reroll && amount>1 && new Set(hand).size===amount)
    return sorted?hand.sort((a,b)=>a-b):hand
  }
  function roll(){
    active=true
    syncWake()
    round++
    picked=null
    opened=false
    hands=range(people).map(rollHand)
    views=Array(people).fill(0)
    face=null
    save()
    table('shake')
    rattle()
  }
  const viewedCount=()=>views.filter(Boolean).length
  const angleFor=i=>i*Math.PI*2/people
  const sideFor=i=>fourWay?Math.round(i*4/people)%4:0
  function seatStyle(i,radius=37){
    const angle=angleFor(i)
    return `left:${50-radius*Math.sin(angle)}%;top:${50+radius*Math.cos(angle)}%;--turn:${sideFor(i)*90}deg;--delay:${i*320/people}ms`
  }
  function seats(){
    return range(people).map(no=>{
      const count=views[no-1]
      return `<button class="seat ${count>1?'seen repeat':count?'seen':''} ${no===picked?'first':''}" aria-label="${no} 号骰盅，已查看 ${count} 次" style="${seatStyle(no-1)}">${cup}<span>${no}</span><small class="views">${count} 次</small></button>`
    }).join('')
  }
  function revealedSeats(){
    return hands.map((hand,i)=>{
      const score=face&&scoreHand(hand,face)
      const tiles=hand.map(v=>`<div class="${v===face?'hit':v===1&&score?.substitutes?'sub':''}">${die(v)}</div>`).join('')
      return `<div class="shown" style="${seatStyle(i,people>=10?39:37)}"><div class="tiles">${tiles}</div><small>${i+1}号${face?' · +'+score.count:''}${score?.extra?'★':''}</small></div>`
    }).join('')
  }
  function collectDice(felt,animation){
    const number=get('#countUp')
    const scores=hands.map(hand=>scoreHand(hand,face))
    const total=scores.reduce((sum,row)=>sum+row.count,0)
    number.parentElement.setAttribute('aria-label',`${face} 点共 ${total} 个`)
    if(!animation||reduced()||!felt.animate){
      number.textContent=total
      return
    }
    // Wait until every hand has landed before measuring the rotated seats.
    setTimeout(()=>{
      if(!felt.isConnected)return
      const box=felt.getBoundingClientRect()
      const flights=[]
      felt.querySelectorAll('.shown').forEach((seat,i)=>{
        const {extra}=scores[i]
        seat.querySelectorAll('.hit,.sub').forEach(tile=>{
          flights.push({source:tile,token:tile.cloneNode(true),points:1})
        })
        if(extra){
          const token=document.createElement('div')
          token.className='bonus'
          token.textContent='★ +'+extra
          flights.push({source:seat.querySelector('small'),token,points:extra})
        }
      })
      const step=Math.min(94,900/Math.max(1,flights.length-1))
      let count=0, pulse
      function finish(){
        number.textContent=total
        pulse?.cancel()
        number.animate([{transform:'scale(.9)'},{transform:'scale(1.2)',offset:.4},{transform:'scale(1)'}],{duration:360})
      }
      if(!flights.length)return finish()
      const origins=flights.map(f=>f.source.getBoundingClientRect())
      flights.forEach(({token,points},i)=>{
        const origin=origins[i]
        const x=origin.left+origin.width/2-box.left-box.width/2
        const y=origin.top+origin.height/2-box.top-box.height/2
        const angle=Math.atan2(y,x)
        const arc=box.width*.06
        token.classList.add('flying')
        token.setAttribute('aria-hidden','true')
        felt.append(token)
        const move=(dx,dy,scale,turn)=>`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(${scale}) rotate(${turn}deg)`
        const motion=token.animate([
          {transform:move(x,y,.76,0),opacity:0},
          {transform:move(x*.94,y*.94,1.05,-8),opacity:1,offset:.16},
          {transform:move(x*.52-Math.sin(angle)*arc,y*.52+Math.cos(angle)*arc,1.16,12),opacity:1,offset:.6},
          {transform:move(0,0,.22,0),opacity:0}
        ],{duration:455,delay:step*i,easing:'ease-in-out',fill:'both'})
        motion.onfinish=()=>{
          token.remove()
          if(!felt.isConnected)return
          count+=points
          number.textContent=count
          if(count===total)return finish()
          pulse?.cancel()
          pulse=number.animate([{transform:'scale(1.1)'},{transform:'scale(1)'}],{duration:145})
        }
      })
    },animation==='opening'?780:0)
  }
  function table(animation=''){
    const center=opened?
      (face?`<div class="tally" role="status"><div class="target">${die(face)} ${face} 点</div><strong id="countUp">0</strong><div>个</div></div>`:
        '<strong>已开盅</strong><p>点下方查看合计</p>'):
      `<strong id="picked" aria-live="polite">${picked?picked+' 号先手':''}</strong><button id="drawFirst">随机先手</button><p>${viewedCount()} / ${people} 已看</p>`
    const tip=viewedCount()===people?'口头叫数 · 长按下方点数直接开盅':'轻点盅可滑动 · 长按盅看骰，松手盖回'
    const controls=opened?
      `<div class="bar"><button id="detail">统计明细</button><button class="cta" id="next">再摇一局</button></div>`:
      `<div class="bar"><button id="switchWild" aria-pressed="${wild}">${wild?'1 万能':'1 只算自己'}</button><button class="cta" id="reveal"></button></div>`
    page('table',`<div class="bar"><button id="exitGame">‹ 设置</button><h2>第 ${round} 局</h2>${fullscreenButton()}</div>
      <div><p>${people} 人 · 每人 ${amount} 颗 · ${wild?'1 万能':'1 只算自己'}${leopard&&amount>1?' · 豹子':''}</p>
      <div class="felt ${animation}" style="--sz:${Math.min(fourWay?16:18,148/people)}cqw;--tile:${Math.min(7.5,50/people)}cqw">
      ${opened?revealedSeats():seats()}${animation==='opening'?seats():''}<div class="center">${center}</div></div></div>
      <div class="actions"><p id="help">${opened?'金色命中 · 蓝色代点 · ★ 豹子':tip}</p>
      <div class="faces">${range(6).map(x=>`<button aria-label="统计 ${x} 点" aria-pressed="${x===face}" class="${x===face?'chosen':''}">${die(x)}</button>`).join('')}</div>
      ${controls}</div>`)
    if(!opened)addReplay(root,roll)
    get('#exitGame').onclick=()=>{
      if(opened)return setup()
      page('exit','<div class="sheet"><h2>结束本局并返回设置？</h2><p>本局骰子将清空。</p><button id="stay" class="cta">继续本局</button><button id="quit">结束本局</button></div>')
      get('#stay').onclick=()=>table()
      get('#quit').onclick=setup
    }
    let armed=false, disarmTimer
    const faces=root.querySelectorAll('.faces button')
    function refreshChoice(){
      faces.forEach((button,i)=>{
        button.classList.toggle('chosen',face===i+1)
        button.setAttribute('aria-pressed',face===i+1)
      })
      get('#reveal').textContent=face?`开盅 · 数 ${face} 点`:'全部开盅'
    }
    faces.forEach((button,i)=>button.onclick=()=>{
      face=face===i+1&&!opened?null:i+1
      save()
      if(opened)table('count')
      else {armed=false;get('#help').textContent=tip;refreshChoice()}
    })
    if(opened){
      get('#next').onclick=roll
      get('#detail').onclick=result
      const felt=get('.felt')
      if(animation==='opening'){
        felt.querySelectorAll('.seat').forEach(el=>el.inert=true)
        setTimeout(()=>felt.querySelectorAll('.seat').forEach(el=>el.remove()),reduced()?0:1000)
      }
      if(face)collectDice(felt,animation)
      return
    }
    refreshChoice()
    root.querySelectorAll('.seat').forEach((el,i)=>bindSeat(el,i))
    get('#drawFirst').onclick=()=>{
      picked=1+Math.floor(Math.random()*people)
      get('#picked').textContent=picked+' 号先手'
      root.querySelectorAll('.seat').forEach((el,i)=>el.classList.toggle('first',i+1===picked))
      save()
    }
    get('#switchWild').onclick=()=>{wild=!wild;savePreferences();save();table()}
    const reveal=()=>{
      opened=true
      save()
      table('opening')
    }
    const button=get('#reveal')
    button.onclick=()=>{
      if(armed)return reveal()
      clearTimeout(disarmTimer)
      armed=true
      get('#help').textContent=(people-viewedCount()?'还有 '+(people-viewedCount())+' 盅未看，':'')+'再次点击确认公开全部骰子'
      button.textContent=face?`确认开 ${face} 点`:'确认全部开盅'
      disarmTimer=setTimeout(()=>{
        if(button.isConnected){
          armed=false
          refreshChoice()
          get('#help').textContent=tip
        }
      },3000)
    }
    hold(button,500,reveal)
    faces.forEach((el,i)=>hold(el,500,()=>{face=i+1;reveal()}))
  }
  // Track release on the window because opening a private view makes the seat inert.
  let stopPress
  function hold(el,delay,action){
    el.oncontextmenu=e=>e.preventDefault()
    el.onpointerdown=e=>{
      if(stopPress||hide||e.button!==0||!e.isPrimary)return
      const id=e.pointerId
      let release, fired=false
      const timer=setTimeout(()=>{
        if(!el.isConnected)return cancel()
        fired=true
        release=action()
      },delay)
      function finish(cancelled){
        clearTimeout(timer)
        window.removeEventListener('pointerup',up,true)
        window.removeEventListener('pointercancel',cancel,true)
        window.removeEventListener('pointermove',move,true)
        stopPress=null
        if(fired||cancelled){
          const block=event=>{event.stopImmediatePropagation();event.preventDefault()}
          el.addEventListener('click',block,true)
          setTimeout(()=>el.removeEventListener('click',block,true),100)
        }
        release?.(cancelled)
      }
      function up(ev){if(ev.pointerId===id)finish(false)}
      function cancel(ev){if(!ev||ev.pointerId===id)finish(true)}
      function move(ev){
        if(ev.pointerId===id&&!fired&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)>14)cancel()
      }
      stopPress=cancel
      window.addEventListener('pointerup',up,true)
      window.addEventListener('pointercancel',cancel,true)
      window.addEventListener('pointermove',move,true)
    }
  }
  function bindSeat(el,i){
    el.onclick=()=>{if(!hide)peek(i)}
    hold(el,340,()=>peek(i,true))
  }
  function peek(i,quick=false){
    const veil=document.createElement('div')
    const side=sideFor(i)
    veil.className='veil'
    veil.style.setProperty('--turn',side*90+'deg')
    if(side%2)veil.classList.add('sideways')
    if(quick)veil.classList.add('quick')
    veil.innerHTML=`<div class="orient"><div><div class="tag">仅自己查看</div><h2>${i+1} 号玩家</h2></div>
      <div class="stage" tabindex="0" role="button" aria-label="按住向上滑动或按住空格看骰">
        <div aria-hidden="true" class="tray ${amount<=3?'few':''}" style="--cols:${amount}"></div>${cup}
      </div><div><p>${quick?'松手盖回':'按住向上滑 · 松手盖回'}</p><button id="back">盖回桌面</button></div></div>`
    root.scrollTop=0
    get('.frame').inert=true
    root.append(veil)
    root.style.overflow='hidden'
    const stage=get('.stage'),tray=get('.tray'),lid=get('.stage .cup')
    stage.focus({preventScroll:true})
    let pointer=null, startX, startY, progress=0, closing=false
    function lift(value){
      if(closing)return
      progress=Math.min(1,Math.max(0,value))
      // Count once per opening, before even a partial peek can show dice.
      if(progress>=.08&&!tray.childElementCount){
        views[i]++
        save()
        tray.innerHTML=hands[i].map(die).join('')
      }
      stage.style.setProperty('--lift',(-62*progress)+'%')
    }
    function close(immediate=false){
      if(!veil.isConnected)return
      const finish=()=>{
        if(!veil.isConnected)return
        hide=null
        root.style.overflow=''
        table()
      }
      if(immediate)return finish()
      if(closing)return
      closing=true
      lid.style.transition='transform 150ms ease-out'
      stage.style.setProperty('--lift','0%')
      setTimeout(finish,155)
    }
    hide=()=>close(true)
    get('#back').onclick=()=>close()
    if(quick){
      lid.style.transition='transform 230ms ease-out'
      stage.getBoundingClientRect()
      lift(1)
      return close
    }
    stage.onpointerdown=e=>{
      if(pointer!==null||closing||e.button!==0)return
      e.preventDefault()
      pointer=e.pointerId
      startX=e.clientX
      startY=e.clientY
      stage.setPointerCapture(pointer)
    }
    stage.onpointermove=e=>{
      if(e.pointerId!==pointer)return
      const dx=e.clientX-startX,dy=e.clientY-startY
      lift([-dy,dx,dy,-dx][side]/(stage.clientHeight*.52))
      if(progress===0&&tray.childElementCount)close()
    }
    stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
      if(e.pointerId===pointer)close(e.type!=='pointerup')
    }
    stage.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();lift(1)}}
    stage.onkeyup=e=>{if(e.code==='Space')close()}
    stage.onblur=()=>{if(progress>0&&!closing)close(true)}
  }
  function scoreHand(hand,target){
    const hits=hand.filter(v=>v===target).length
    const ones=target===1?0:hand.filter(v=>v===1).length
    const enabled=leopard&&hand.length>1
    const pure=enabled&&hits===hand.length
    const mixed=enabled&&hits>0&&ones>0&&hits+ones===hand.length
    const substitutes=wild||mixed?ones:0
    const extra=pure?2:mixed?1:0
    return {count:hits+substitutes+extra,substitutes,extra}
  }
  function result(){
    const totals=range(6).map(x=>hands.flat().filter(v=>v===x).length)
    const scores=range(6).map(target=>hands.map(hand=>scoreHand(hand,target)))
    const counts=scores.map(rows=>rows.reduce((sum,row)=>sum+row.count,0))
    page('result',`<div class="bar"><button id="settings">‹ 桌面</button><div class="tag">第 ${round} 局 · 已开盅</div></div>
      <div><p>全桌 ${people*amount} 颗 · ${wild?'1 万能':'1 只算自己'}${leopard&&amount>1?' · 豹子':''}</p>
      <div id="summary" aria-live="polite"></div></div>
      <div>各点合计（含规则加成）<div class="faces">${counts.map((t,i)=>`<button aria-label="统计 ${i+1} 点">${die(i+1)}<strong>× ${t}</strong></button>`).join('')}</div>
      <div class="panel">${hands.map((hand,i)=>`<div class="line"><div>${i+1} 号<small class="view-total">看过 ${views[i]} 次</small><small class="extra"></small></div><div class="hand">${hand.map(die).join('')}</div></div>`).join('')}</div></div>
      <button id="next" class="cta">再摇一局</button>`)
    const buttons=root.querySelectorAll('.faces button')
    function summarize(){
      buttons.forEach((button,i)=>{
        button.classList.toggle('chosen',face===i+1)
        button.setAttribute('aria-pressed',face===i+1)
      })
      root.querySelectorAll('.extra').forEach((label,i)=>{
        const {extra,count}=face?scores[face-1][i]:{}
        label.textContent=extra?`${extra===2?'纯豹子':'含 1 豹子'} · 计 ${count}`:''
      })
      if(!face){
        get('#summary').innerHTML='<h2>全桌点数</h2><p>点击下方骰子查看该点数的合计</p>'
        return
      }
      const rows=scores[face-1]
      const ones=rows.reduce((sum,row)=>sum+row.substitutes,0)
      const extra=rows.reduce((sum,row)=>sum+row.extra,0)
      get('#summary').innerHTML=`<strong class="score">${face} 点共 ${counts[face-1]} 个</strong>
        <p>${face} 点 × ${totals[face-1]}${ones?' ＋ 1 点 × '+ones:''}${extra?' ＋ 豹子加成 '+extra:''}</p>`
    }
    buttons.forEach((button,i)=>button.onclick=()=>{face=i+1;save();summarize()})
    summarize()
    get('#next').onclick=roll
    get('#settings').onclick=()=>table()
  }
  function cover(){
    stopPress?.()
    hide?.()
  }
  window.addEventListener('blur',cover)
  window.addEventListener('pagehide',cover)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)cover()
    syncWake()
  })
  root.onclose=()=>{
    cover()
    endRound()
    if(ownedFullscreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  }
  const sharedDice={...createDiceBowl({die,range}),root,get,range,cup,die,page,step,option,fullscreenButton,reduced,rattle,
    setActive(value){active=value;syncWake()}}
  const showdown=createShowdown(sharedDice)
  const wind=createWind(sharedDice)
  const pull=createPull(sharedDice)
  const roller=createRoller(sharedDice)
  const ghost=createGhost(sharedDice)
  const snake=createSnake(sharedDice)
  root.oncancel=e=>{
    if(screen?.startsWith('snake')){e.preventDefault();return snake.back()}
    if(screen?.startsWith('ghost')){e.preventDefault();return ghost.back()}
    if(screen==='roller'){e.preventDefault();return roller.close()}
    if(screen?.startsWith('pull')){e.preventDefault();return pull.back()}
    if(screen?.startsWith('shWind')){e.preventDefault();return wind.back()}
    if(screen?.startsWith('sh')){
      e.preventDefault()
      showdown.back()
      return
    }
    if(screen==='setup')return
    e.preventDefault()
    if(hide||stopPress)cover()
    else if(screen==='table')get('#exitGame').click()
    else table()
  }
  restore()
  if(!root.open)showdown.restore()
  if(!root.open)wind.restore()
  if(!root.open)pull.restore()
  if(!root.open)ghost.restore()
  if(!root.open)snake.restore()
  function openDice(count){
    if(count)people=count
    setup()
    root.showModal()
  }
  return {openDice,openShowdown:showdown.open,openWind:wind.open,openPull:pull.open,openRoller:roller.open,openGhost:ghost.open,openSnake:snake.open,diceTools:{die,cube:sharedDice.cube,settle:sharedDice.settle,rattle}}
})()
