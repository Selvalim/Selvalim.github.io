function createDealer({root,get,page,wake,cards,withJokers,shuffled}){
  const key='drink.deal.v1'
  let round
  const peek=createPrivatePeek(root)
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(round))}catch{}
  }
  function open(count){
    if(root.open)return
    if(!round)try{
      const data=JSON.parse(sessionStorage.getItem(key))
      const {players,size,deck,views}=data
      if(Number.isInteger(players)&&players>=2&&players<=12&&Number.isInteger(size)&&size>0&&size*players<=deck.length&&
        [52,54].includes(deck.length)&&new Set(deck).size===deck.length&&deck.every(i=>Number.isInteger(i)&&i>=0&&i<deck.length)&&
        views.length===players&&views.every(i=>Number.isInteger(i)&&i>=0)){
        if(!Array.isArray(data.publicSeats)||data.publicSeats.length!==players)data.publicSeats=Array(players).fill(false)
        if(!Number.isInteger(data.community)||data.community<0||data.community>5||players*size+5>deck.length)data.community=null
        round=data
      }
    }catch{}
    root.dataset.variant='deal'
    root.setAttribute('aria-label','模拟发牌')
    root.showModal()
    if(round)board()
    else setup(count>=2&&count<=12?count:4)
    wake()
  }
  function start(players,size,jokers,shared){
    round={players,size,community:shared?0:null,deck:shuffled(jokers?withJokers:cards).deck,views:Array(players).fill(0),publicSeats:Array(players).fill(false)}
    save()
    board()
  }
  function setup(players,size=3,jokers=false,shared=false){
    const options=(min,max,unit)=>Array.from({length:max-min+1},(_,i)=>`<option value="${min+i}">${min+i} ${unit}</option>`).join('')
    page('dealSetup','模拟发牌',`
      <div class="dealFan" aria-hidden="true">${'<img src="cards/pal.svg" alt="">'.repeat(3)}</div>
      <div class="dealSettings">
        <label>玩家人数<select id="dealPlayers">${options(2,12,'人')}</select></label>
        <label>每人手牌<select id="dealSize"></select></label>
        <label>保留大小王<input type="checkbox" id="dealJokers"></label>
        <label>启用公牌<input type="checkbox" id="dealShared"></label>
      </div>
      <p id="dealTotal"></p>
      <button class="pMain" id="dealStart">${round?'重新洗牌并清零次数':'洗牌发牌'}</button>`)
    get('#pBack').textContent=round?'‹ 牌桌':'‹ 游戏库'
    const people=get('#dealPlayers'),amount=get('#dealSize'),extra=get('#dealJokers')
    const toggle=get('#dealShared')
    toggle.checked=shared
    people.value=players
    extra.checked=jokers
    function update(){
      players=+people.value
      jokers=extra.checked
      shared=toggle.checked
      const total=jokers?54:52,max=Math.floor((total-(shared?5:0))/players)
      size=Math.min(+amount.value||size,max)
      amount.innerHTML=options(1,max,'张')
      amount.value=size
      get('#dealTotal').textContent=`共 ${total} 张 · 发出 ${players*size} 张 · ${shared?'预留 5 张公牌':'剩余 '+(total-players*size)+' 张'}`
    }
    people.onchange=amount.onchange=extra.onchange=toggle.onchange=update
    update()
    get('#dealStart').onclick=()=>start(players,size,jokers,shared)
  }
  function communityFace(i){
    const {deck,players,size,community}=round
    if(i>=community)return '<span aria-hidden="true">◇</span>'
    const card=withJokers[deck[players*size+i]]
    return `<img src="${card.src}" alt="${card.name}" draggable="false">`
  }
  function communityCards(){
    return Array.from({length:5},(_,i)=>communityFace(i)).join('')
  }
  function dealCommunity(advance=false){
    if(advance&&round.community<5){
      round.community++
      save()
    }
    const strip=get('.dealCommunity')
    if(advance){
      const slot=strip.children[round.community-1]
      slot.outerHTML=communityFace(round.community-1)
      strip.children[round.community-1].classList.add('newCard')
    }else strip.innerHTML=communityCards()
    const button=get('#dealCommunity')
    button.disabled=round.community===5
    button.textContent=(button.disabled?'公牌已满':'发公牌')+' '+round.community+'/5'
  }
  function faces(i){
    const {players,size,deck}=round
    return Array.from({length:size},(_,j)=>{
      const card=withJokers[deck[j*players+i]]
      return `<img src="${card.src}" alt="${card.name}" draggable="false">`
    }).join('')
  }
  function show(i,{mask,x,y,button}){
    const {size,views}=round
    const rect=root.getBoundingClientRect()
    const wide=rect.width>rect.height
    mask.className='dealMask '+(wide?(x<rect.left+rect.width/2?'right':'left'):(y<rect.top+rect.height/2?'bottom':'top'))
    mask.innerHTML=`<section><strong>${i+1} 号 · 松手收牌</strong>${round.community?`<aside class="dealCommunity">${communityCards()}</aside>`:''}<div>${faces(i)}</div></section>`
    root.append(mask)
    const grid=mask.querySelector('section div')
    let best=0
    for(let cols=size===3&&grid.clientWidth>300?3:1;cols<=size;cols++){
      const width=Math.min(grid.clientWidth/cols,(grid.clientHeight/Math.ceil(size/cols))*5/7)
      if(width>best)best=width
    }
    grid.style.setProperty('--card',Math.floor(best)+'px')
    button.querySelector('small').textContent='已看 '+(++views[i])+' 次'
    button.classList.toggle('again',views[i]>1)
    get('#dealProgress').textContent=progress()
    save()
  }
  function progress(){
    const shown=round.publicSeats.filter(Boolean).length
    if(shown)return shown+' / '+round.players+' 人已亮牌'
    return round.views.filter(Boolean).length+' / '+round.players+' 人已看'
  }
  function reveal(all){
    const {publicSeats}=round
    const dialog=document.createElement('dialog')
    dialog.className='replayConfirm dealConfirm'
    const choices=publicSeats.map((visible,i)=>`<button type="button" data-seat="${i}" aria-pressed="false" ${visible?'disabled':''}>${i+1}</button>`).join('')
    dialog.innerHTML=`<form method="dialog">
      <h2>${all?'全部亮牌？':'谁要亮牌？'}</h2>
      ${all?'':`<div class="dealChoices">${choices}</div>`}
      <p>${all?'所有人的手牌都将公开。':'选中号码后确认，手牌才会公开。'}</p>
      <button value="cancel" autofocus>取消</button>
      <button value="reveal" ${all?'':'disabled'}>${all?'确认全亮':'确认亮牌'}</button></form>`
    const confirm=dialog.querySelector('[value=reveal]')
    let selected
    dialog.querySelectorAll('[data-seat]').forEach(btn=>{
      btn.onclick=()=>{
        selected=+btn.dataset.seat
        dialog.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
        btn.setAttribute('aria-pressed','true')
        confirm.disabled=false
        confirm.textContent='亮出 '+(selected+1)+' 号'
      }
    })
    dialog.onclose=()=>{
      dialog.remove()
      if(dialog.returnValue!=='reveal'||!root.open)return
      if(all)publicSeats.fill(true)
      else publicSeats[selected]=true
      save()
      board(all?'all':selected)
    }
    document.body.append(dialog)
    dialog.showModal()
  }
  function enlarge(i){
    const dialog=document.createElement('dialog')
    dialog.className='dealZoom'
    dialog.innerHTML=`<strong>${i+1} 号 · 已亮牌</strong>${round.community?`<aside class="dealCommunity">${communityCards()}</aside>`:''}<div>${faces(i)}</div><button>返回牌桌</button>`
    dialog.onclick=()=>dialog.close()
    dialog.onclose=()=>dialog.remove()
    document.body.append(dialog)
    dialog.showModal()
  }
  function board(fresh){
    const {players,size,deck,views,publicSeats}=round
    const count=publicSeats.filter(Boolean).length
    const done=count===players,shared=round.community!==null
    page('dealTable','模拟发牌',`
      <div class="dealInfo"><span>${players} 人 · 每人 ${size} 张</span>${shared?'<button id="dealCommunity"></button>':''}<button id="dealChange">设置</button></div>
      ${shared?'<div class="dealCommunity" aria-label="公牌" aria-live="polite"></div>':''}
      <div class="dealSeats ${count?'dealRows':''}" style="--cols:${players<=4?2:3};--wide:${Math.min(players,players<=6?3:Math.ceil(players/2))}">
        ${views.map((v,i)=>`<button class="${v>1?'again':''} ${publicSeats[i]?'shown':''} ${fresh==='all'||fresh===i?'turnUp':''}">
          <span><b>${i+1}</b><small>${v?'已看 '+v+' 次':'未查看'}</small></span>
          ${count?(publicSeats[i]?`<span class="dealFaces" style="--faceWidth:${size<=3?31:size===5?18:23}%">${faces(i)}</span>`:'<span>长按私看</span>'):''}
        </button>`).join('')}
      </div>
      <div class="dealBottom"><div><strong>${done?'点手牌放大':'长按私看，松手收起'}</strong><p id="dealProgress">${progress()}</p></div>
      ${done?'<button id="dealNext">再发一局</button>':'<button id="dealOne">亮牌</button><button id="dealAll">全亮</button>'}</div>`)
    get('#pBack').textContent='‹ 游戏库'
    if(shared){
      dealCommunity()
      get('#dealCommunity').onclick=()=>dealCommunity(true)
    }
    get('#dealChange').onclick=()=>setup(players,size,deck.length===54,shared)
    addReplay(root,()=>start(players,size,deck.length===54,shared),'重新洗牌发给所有人，本局查看次数将清零。')
    if(done)get('#dealNext').onclick=()=>start(players,size,deck.length===54,shared)
    else{
      get('#dealOne').onclick=()=>reveal(false)
      get('#dealAll').onclick=()=>reveal(true)
    }
    get('.dealSeats').querySelectorAll('button').forEach((button,i)=>{
      if(publicSeats[i]){
        button.onclick=()=>enlarge(i)
        if(i===fresh)button.scrollIntoView({block:'nearest'})
        return
      }
      peek.bind(button,press=>show(i,press))
    })
  }
  function back(view){
    if(peek.hide())return
    if(view==='dealSetup'&&round)board()
    else root.close()
  }
  return {open,back}
}

function createPrivatePeek(root){
  let press
  function hide(){
    if(!press)return
    clearTimeout(press.timer)
    press.button.classList.remove('holding')
    press.mask.remove()
    press=null
    return true
  }
  function bind(button,show,tap){
    button.oncontextmenu=e=>e.preventDefault()
    button.onpointerdown=e=>{
      if(press||!e.isPrimary||e.button!==0)return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      button.classList.add('holding')
      press={button,id:e.pointerId,x:e.clientX,y:e.clientY,mask:document.createElement('div'),timer:setTimeout(()=>show(press),320)}
    }
    button.onpointermove=e=>{
      if(press?.id===e.pointerId&&!press.mask.isConnected&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>16)hide()
    }
    button.onpointerup=e=>{
      if(press?.id!==e.pointerId)return
      const quick=!press.mask.isConnected
      hide()
      if(quick)tap?.()
    }
    button.onpointercancel=button.onlostpointercapture=e=>{if(press?.id===e.pointerId)hide()}
  }
  // Never leave a private hand visible after interruption or a second touch.
  window.addEventListener('pointerdown',()=>{if(press)hide()},true)
  window.addEventListener('blur',hide)
  window.addEventListener('pagehide',hide)
  document.addEventListener('visibilitychange',hide)
  root.addEventListener('close',hide)
  return {bind,hide}
}
