const {openPoker,openSurf,openWave,openDraw,openRace,openJQKA,openPour,openRoulette,openDeal,openDream,openTen,openCompare,openLucky,openCatch,openLinks}=(()=>{
  const root=document.querySelector('#poker')
  const get=s=>root.querySelector(s)
  const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K']
  const suits=['黑桃','红桃','梅花','方块']
  const classic=[
    ["上蒙下指", "上家蒙住你的眼睛，下家指着一人问你“喝不喝？喝多少？”你来决定，被指的人照做。"],
    ["小姐牌", "你是本轮小姐。有人受罚时可以喊你一起，直到下一张 2 出现。"],
    ["逛三园", "你定一个任意主题，比如电影、城市或宵夜。大家轮流说一个符合主题的答案，重复或卡壳的人受罚。"],
    ["单挑", "你指定一人单挑，由被指定的人决定玩什么游戏，输的人受罚。"],
    ["照相机", "保留一次喊“照相”的机会。大家立刻定格，最后停下的人受罚。"],
    ["几棵柳树扭几扭", "从你开始轮流接龙：“一棵柳树扭一扭、两棵柳树扭两扭、三棵柳树扭三扭……”说错或卡壳的人受罚。"],
    ["逢七过", "从你开始报数，含 7 或 7 的倍数拍手代替。也可以自定规则，比如拍 7、抖 3、5 摇头。做错的人受罚。"],
    ["厕所牌", "获得一张可转赠的厕所牌。不玩厕所牌时，可切换为铁锁连环，绑定两人一起喝或解除绑定。"],
    ["自罚牌", "自己接受一次约定的小惩罚。"],
    ["神经病", "想办法引人接话。第一个回应你的人受罚，本轮结束后失效。"],
    ["左边牌", "你左手边的朋友接受一次小惩罚。"],
    ["右边牌", "你右手边的朋友接受一次小惩罚。"],
    ["K 牌定量", "第一张 K 不用喝。之后抽到 K 的人按上一张 K 指定的量喝，再决定下一张 K 喝多少。第四张只喝，不再指定。"]
  ]
  // Variant reference: https://zh.wikipedia.org/wiki/陪酒員#變體
  const oldBigRules=classic.slice()
  oldBigRules[1]=['大姐牌','你成为大姐。有人请你陪喝时，你可以再点一位朋友，商量一种陪喝方式。下一张 2 换人。']
  oldBigRules[3]=['撕纸条','轮流撕下一小截纸，把剩下的传给下一位。谁撕完后没法再传，谁受罚。没纸可以用手机模拟。']
  const bigRules=classic.slice()
  bigRules[0]=['指定牌','你指定谁，谁就喝。']
  bigRules[1]=['大姐牌','大姐最大！你可以提出任何合理要求，大家照做。下一张 2 出现时换大姐。']
  bigRules[2]=['滚雪球逛三园','你定主题，先说一个词。下一位按顺序复述前面所有词，再加一个新词。漏说、说错或重复添加的人受罚。']
  bigRules[3]=['双人决斗','你指定两个人玩一场游戏，输的人受罚。']
  bigRules[4]=['摄像机','你随时喊“摄像机”并做一串动作。其他人要按顺序重复你的动作，做错或漏做的人受罚。']
  bigRules[5]=['几棵柳树扭几扭','按 1→2→3→4→3→2→1 循环。喊几棵，就从自己起依次站起几人。比如到 3，你和后两人一起站起来喊“三棵柳树扭三扭”。后面第一个没站的人接着喊下一个数。']
  bigRules[8]=['全桌喝','除了你，其他人都喝。']
  bigRules[12]=['公杯牌','前三张 K 的抽牌人各往公杯加酒。抽到第四张 K 的人喝公杯。']
  bigRules[6]=['逢七不过','从 1 开始，只有个位是 7 或 7 的倍数才报数，其余拍手。比如 6 拍、7 喊、8 拍。出错的人受罚。']
  bigRules[9]=['美杜莎','你是美杜莎。谁先和你对视，谁受罚，本次效果结束。']
  bigRules[10]=['右边牌','你右手边的朋友接受一次小惩罚。']
  bigRules[11]=['左边牌','你左手边的朋友接受一次小惩罚。']
  const chain=['铁锁连环','指定两人绑定。此后其中一人喝，另一人也一起喝。也可以用这张牌解除一组已有的绑定。']
  const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
  // Earlier versions stored the entire rule sheet, even when only one row changed.
  const previousDefaults=new Map([
    [0,["点名牌", "指定一位朋友完成一个小挑战。"]],
    [2,["逛三园", "选动物园、植物园或水果园。轮流说一样园里的东西，重复或卡壳的人受罚。"]],
    [3,["安全牌", "平安过关，直接交给下一位。"]],
    [5,["摸鼻子", "你可以随时偷偷摸鼻子，大家跟着做。最后摸鼻子的人受罚。"]],
    [6,["逢七过", "从你开始报数，遇到含 7 或 7 的倍数就拍手。第一个出错的人受罚。"]],
    [7,["厕所牌", "获得一张可以转赠的休息券。任何人需要离席都可以随时离开。"]],
    [12,["国王牌", "加一条全桌都同意的新规则，持续到下一张 K 出现。"]]
  ])
  const cards=Array.from({length:52},(_,id)=>{
    const suit=Math.floor(id/13),r=id%13
    return {r,name:suits[suit]+ranks[r],symbol:'♠♥♣♦'[suit]+ranks[r],red:suit%2===1,src:'cards/'+'SHCD'[suit]+ranks[r].toLowerCase()+'.svg'}
  })
  let deckKey,ruleKey,defaults,role,big
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
  let rules,game,view,busy=false,owned=false,wakeLock,requesting=false
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  const validRules=data=>Array.isArray(data)&&data.length===13&&data.every(row=>Array.isArray(row)&&row.length===2&&row.every(x=>typeof x==='string'))
  function save(){
    try{sessionStorage.setItem(deckKey,JSON.stringify(game))}catch{}
  }
  function shuffled(pack=cards){
    const deck=pack.map((_,i)=>i)
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[deck[i],deck[j]]=[deck[j],deck[i]]
    }
    return {deck,drawn:0,history:[],miss:''}
  }
  function deal(){
    game=shuffled()
    save()
    table('shuffle')
    wake()
  }
  function deckEmpty(){
    if(['pour','roulette','deal','dream','ten','compare','lucky','catch','links'].includes(root.dataset.variant))return false
    if(root.dataset.variant==='jqka')return !jqka.running()
    if(root.dataset.variant==='race')return !race.running()
    if(root.dataset.variant==='draw')return !drawState.replace&&drawState.used===drawState.deck.length
    if(view?.startsWith('wave'))return !wave||wave.progress===wave.size
    return root.dataset.variant==='surf'?(!surf||surf.drawn===52):game?.drawn===52
  }
  async function wake(){
    if(!root.open||document.hidden||deckEmpty()){
      const lock=wakeLock
      wakeLock=null
      await lock?.release().catch(()=>{})
    }else if(navigator.wakeLock&&!wakeLock&&!requesting){
      requesting=true
      try{
        const lock=await navigator.wakeLock.request('screen')
        wakeLock=lock
        lock.onrelease=()=>{if(wakeLock===lock)wakeLock=null}
        if(!root.open||document.hidden||deckEmpty())wake()
      }catch{}finally{requesting=false}
    }
  }
  document.addEventListener('visibilitychange',wake)
  function fullText(){return document.fullscreenElement?'退出全屏':'全屏'}
  document.addEventListener('fullscreenchange',()=>{
    if(!document.fullscreenElement)owned=false
    if(get('#pFull'))get('#pFull').textContent=fullText()
  })
  let releaseRail
  const boardOptions={
    catch:[['.ctSizes','头像数量 · 切换后重新开局']],
    links:[['.llModes','计分方式 · 从下一手生效']],
    roulette:[['#rrPlayers','轮流人数'],['#rrAudio']],
    drawTable:[['.drawModes','抽牌方式'],['#drawJokers'],['.drawTools']],
    table:[['.pTools']],
    surfBoard:[['#sSettings']],waveBoard:[['#wSettings']],waveChoose:[['#wSettings']],waveCount:[['#wSettings']],
    raceBoard:[['#raceReset'],['#raceLog']],
    cmpBoard:[['#cmpChange','人数与比大小规则']],
    dealTable:[['#dealChange','人数与发牌方式']],
    dreamTable:[['#dmSettings','人数与庄家']],
    tenBoard:[['#tenSettings','人数与公牌数量']],
    jqBoard:[['#jqSettings','人数与公杯模式'],['#jqRules']],
    luckyWheel:[['.lkTop','数字范围与抽取方式']],luckyNumber:[['.lkTop','数字范围与抽取方式']]
  }
  function page(name,title,html){
    releaseRail?.()
    releaseRail=null
    view=name
    root.dataset.view=name
    root.innerHTML=`<div class="pWrap"><div class="pTop"><button id="pBack">‹ ${name==='table'?'游戏库':'牌桌'}</button>
      <h2>${title}</h2><div>${document.fullscreenEnabled?'<button id="pFull">'+fullText()+'</button>':''}</div></div>${html}</div>`
    if(boardOptions[name])boardSettings(root,boardOptions[name])
    root.scrollTop=0
    get('#pBack').onclick=back
    if(get('#pFull'))get('#pFull').onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen()
        else{await document.documentElement.requestFullscreen();owned=true}
      }catch{get('#pFull').textContent='不可用'}
    }
  }
  function back(){
    if(['links','catch'].includes(root.dataset.variant))return root.close()
    if(root.dataset.variant==='lucky')return lucky.back()
    if(root.dataset.variant==='compare')return compare.back(view)
    if(root.dataset.variant==='ten')return ten.back(view)
    if(root.dataset.variant==='dream')return dream.back(view)
    if(root.dataset.variant==='deal')return dealer.back(view)
    if(root.dataset.variant==='roulette')return roulette.back(view)
    if(root.dataset.variant==='pour')return pour.back(view)
    if(root.dataset.variant==='jqka')return jqka.back(view)
    if(root.dataset.variant==='race')return race.back(view)
    if(root.dataset.variant==='draw'){
      if(view==='drawTable')root.close()
      else drawTable()
      return
    }
    if(view?.startsWith('wave')){
      if(view==='waveSetup'&&wave)waveBoard()
      else root.close()
      return
    }
    if(root.dataset.variant==='surf'){
      if(view==='surfSetup'&&surf)surfBoard()
      else root.close()
      return
    }
    if(view==='table')root.close()
    else table()
  }
  root.oncancel=e=>{e.preventDefault();back()}
  root.onclose=()=>{
    if(root.open)return
    pour.pause()
    wake()
    if(owned&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
    releaseRail?.()
    root.innerHTML=''
  }
  function table(animation='',previous){
    const {drawn,history}=game
    const current=history.at(-1),card=current&&cards[current.id],left=52-drawn
    const lastTwo=history.filter(x=>cards[x.id].r===1).at(-1)
    const [title,task]=!current&&big?['大姐坐镇','2 当大姐，4 指定两人决斗，K 玩公杯。轮流抽牌，任务可以跳过。']:current?current.rule:['轮流抽一张牌','不限人数，按座位顺序抽牌。翻开后照牌面提示玩，任务可以跳过。']
    const button=left?drawn?'下一位抽牌':'抽第一张牌':'整副已抽完 · 再洗一副'
    const front=card?`<img class="pFront" src="${card.src}" alt="${card.name}">`:''
    const old=previous?`<img class="pOld" src="${previous.src}" alt="">`:''
    const showRole=lastTwo&&lastTwo.rule[0]===defaults[1][0]
    page('table',role+'牌',`<div class="pMeter"><div><span>${drawn?'第 '+drawn+' 张':'已洗牌'}</span>
      <span>剩余 <strong>${left}</strong> / 52 张</span></div><div class="pTrack"><i style="width:${left/52*100}%"></i></div></div>
      <div class="pMat ${animation}">
        <button class="pDeck" aria-label="${left?button:'查看抽牌记录'}">
          ${left?'<img class="pBase" src="cards/pal.svg" alt="">':''}
          ${old}<div class="pFlip ${card?'up':''}"><img class="pBack" src="cards/pal.svg" alt="">${front}</div>
        </button>
      </div>
      <div class="pInfo" aria-live="polite">
        <div class="pTitle">${card?`<span class="pFace ${card.red?'red':''}">${card.symbol}</span>`:''}<h1>${escape(title)}</h1></div>
        <p>${escape(task)}</p>
        ${!big&&current?.king&&current.king<4?`<button class="pChoice" id="pKing">${current.amount?'下一张 K · '+escape(current.amount)+'　✎':'记下下一张 K 的量（可选）'}</button>`:''}
        ${current?.eight?`<button class="pChoice" id="pEight">切换为${game.chain?'厕所牌':'铁锁连环'}</button>`:''}
      </div>
      <div class="pActions">
        ${showRole?`<button id="pMiss">${big?'♛':'♥'} 当前${role} · ${escape(game.miss)||'第 '+lastTwo.turn+' 张的玩家'}　✎</button>`:''}
        <button class="pMain" id="pDraw">${button}</button>
        <div class="pTools"><button id="pRules">酒令表</button><button id="pLog">记录 · ${drawn}</button><button id="pNew">重新洗牌</button></div>
      </div>`)
    if(!big&&current?.king && current.king<4){
      get('#pKing').onclick=()=>{
        page('king','K 牌定量',`<form class="pBox"><p>下一位抽到 K 的人喝多少？</p><input aria-label="下一张 K 的指定量" maxlength="16" placeholder="可选，留空按口头约定" value="${escape(current.amount||'')}"><button class="pMain">保存</button></form>`)
        get('form').onsubmit=e=>{
          e.preventDefault()
          current.amount=get('input').value.trim()
          save()
          table()
        }
        get('input').focus()
      }
    }
    if(get('#pEight'))get('#pEight').onclick=()=>{
      game.chain=!game.chain
      current.rule=game.chain?chain:defaults[7]
      save()
      table()
    }
    if(animation==='flip'&&!reduced()){
      busy=true
      setTimeout(()=>{busy=false},650)
    }
    function draw(){
      if(busy||view!=='table'||!left)return
      const id=game.deck[drawn],r=cards[id].r
      game.drawn++
      const entry={turn:game.drawn,id,rule:rules[r]}
      if(r===7&&same(rules[r],defaults[r])){
        entry.eight=true
        if(game.chain)entry.rule=chain
      }
      if(big&&r===12&&same(rules[r],bigRules[r])){
        const number=history.filter(item=>cards[item.id].r===12).length+1
        entry.rule=[`公杯 · 第 ${number} 张 K`,number===4?
          '这是最后一张 K，你喝公杯。':'往公杯里加酒，抽到第四张 K 的人喝公杯。']
      }else if(!big&&r===12&&same(rules[r],classic[r])){
        const kings=history.filter(item=>cards[item.id].r===12)
        entry.king=kings.length+1
        const amount=kings.at(-1)?.amount
        const action=amount?'按上一张 K 的约定喝 '+amount+'。':'按上一张 K 指定的量喝。'
        entry.rule=[`第 ${entry.king} 张 K`,entry.king===1?'你不用喝。指定下一位抽到 K 的人喝多少。':
          action+(entry.king===4?'这是最后一张 K，不用再指定。':'再指定下一位抽到 K 的人喝多少。')]
      }
      game.history.push(entry)
      if(r===1)game.miss=''
      save()
      table('flip',card)
      if(game.drawn===52)wake()
    }
    const deck=get('.pDeck')
    deck.onclick=left?draw:log
    let start
    deck.onpointerdown=e=>{if(e.isPrimary){start=e.clientY;deck.setPointerCapture(e.pointerId)}}
    deck.onpointerup=e=>{if(e.isPrimary&&start-e.clientY>35&&left)draw()}
    get('#pDraw').onclick=left?draw:()=>{if(!busy)deal()}
    get('#pNew').onclick=()=>{
      if(!drawn||!left)return deal()
      page('reset','重新洗牌',`<div class="pBox"><h1>换一副新牌？</h1><p>还剩 ${left} 张。重新洗牌会清空这局的抽牌记录。</p>
        <button class="pMain" id="pContinue">继续这局</button><button id="pConfirm">清空并洗牌</button></div>`)
      get('#pContinue').onclick=back
      get('#pConfirm').onclick=deal
    }
    get('#pRules').onclick=()=>edit(rules)
    get('#pLog').onclick=log
    if(showRole)get('#pMiss').onclick=()=>{
      page('miss','当前'+role,`<form class="pBox"><p>第 ${lastTwo.turn} 张抽到 2 的玩家</p><input aria-label="玩家昵称" placeholder="输入昵称，选填" maxlength="12" value="${escape(game.miss)}"><button class="pMain">保存昵称</button></form>`)
      get('form').onsubmit=e=>{e.preventDefault();game.miss=get('input').value.trim();save();table()}
      get('input').focus()
    }
    if(left){
      const preload=new Image()
      preload.src=cards[game.deck[drawn]].src
    }
  }
  function log(){
    const rows=game.history.slice().reverse().map(({turn,id,rule,amount})=>{
      const c=cards[id]
      return `<div class="pRow"><img src="${c.src}" alt="${c.name}"><div><small>第 ${turn} 张 · ${c.name}</small><h3>${escape(rule[0])}</h3><p>${escape(rule[1])}</p>${amount?'<small>下一张 K · '+escape(amount)+'</small>':''}</div></div>`
    }).join('')
    page('history','抽牌记录',`<div>${rows||'<p>还没有抽牌，回到牌桌抽第一张吧。</p>'}</div>`)
  }
  function edit(data){
    const fields=data.map(([title,task],i)=>`<div class="pRule"><div><span>${ranks[i]}</span><input aria-label="${ranks[i]} 酒令名" required maxlength="12" value="${escape(title)}"></div>
      <textarea aria-label="${ranks[i]} 玩法" required maxlength="96" rows="2">${escape(task)}</textarea></div>`).join('')
    page('rules',role+'酒令表',`<form><p>每个点数有 4 张。修改后对接下来抽的牌生效，已抽的记录保持原样。</p>${fields}
      <div class="pSave"><button type="button" id="pDefault">恢复默认</button><button class="pMain">保存酒令</button></div></form>`)
    get('#pDefault').onclick=()=>edit(defaults)
    get('form').onsubmit=e=>{
      e.preventDefault()
      rules=Array.from(root.querySelectorAll('.pRule'),(row,i)=>['input','textarea'].map((tag,j)=>row.querySelector(tag).value.trim()||defaults[i][j]))
      try{localStorage.setItem(ruleKey,JSON.stringify(rules))}catch{}
      table()
    }
  }
  // Surf shares the card art, shuffle, dialog and fullscreen controls with the other decks.
  const surfKey='drink.surf.round',surfPrefs='drink.surf.settings'
  let surf=null,options={colors:true,goal:3,aceHigh:false}
  const calls={high:'大',low:'小',black:'黑',red:'红'}
  function persistSurf(){
    try{sessionStorage.setItem(surfKey,JSON.stringify(surf))}catch{}
    try{localStorage.setItem(surfPrefs,JSON.stringify(options))}catch{}
  }
  function openSurf(){
    if(root.open)return
    root.dataset.variant='surf'
    root.setAttribute('aria-label','冲浪 · 连猜过关')
    try{
      const prefs=JSON.parse(localStorage.getItem(surfPrefs))
      if(prefs&&Number.isInteger(prefs.goal)&&prefs.goal>=1&&prefs.goal<=51)options={aceHigh:false,...prefs}
      const last=JSON.parse(sessionStorage.getItem(surfKey))
      if(last?.deck?.length===52&&last.drawn>=1&&last.drawn<=52)surf={drinks:0,...last}
    }catch{}
    root.showModal()
    if(surf)surfBoard()
    else surfSetup()
    wake()
  }
  function surfSetup(){
    page('surfSetup','冲浪',`
      <div class="sIntro">
        <div class="sFan" aria-hidden="true"><img src="cards/Sa.svg"><img src="cards/Hq.svg"><img src="cards/pal.svg"></div>
        <h1>连猜过关</h1>
        <p>第一张亮牌是目标。猜下一张，翻开后它就成为新目标。过关再换人。</p>
      </div>
      <div class="sPanel">
        <div class="sModes"><button data-mode="size">只喊大小</button><button data-mode="color">大小或黑红</button></div>
        <div class="sModes" role="group" aria-label="点数顺序"><button data-high="K">K 最大</button><button data-high="A">A 最大</button></div>
        <div class="sGoal">连续猜对几次过关<div><button id="sMinus" aria-label="减少次数">−</button><select id="sGoal" aria-label="过关次数">${Array.from({length:51},(_,i)=>`<option value="${i+1}">${i+1} 次</option>`).join('')}</select><button id="sPlus" aria-label="增加次数">＋</button></div></div>
      </div>
      <div class="sNotes"><p><span id="sOrder"></span>。猜错喝一份，连胜清零。</p>
        <p class="sWarn">同点优先，喝双份并清零，猜颜色也一样。</p></div>
      <button class="pMain" id="sStart">${surf?'重新开局 · 清空累计':'洗牌开局 · 52 张'}</button>
      ${surf?'<button id="sReturn">不改设置，继续本局</button>':''}`)
    get('#pBack').textContent=surf?'‹ 牌桌':'‹ 游戏库'
    let {colors,aceHigh}=options
    const goal=get('#sGoal')
    goal.value=options.goal
    const modes=root.querySelectorAll('[data-mode]')
    const orders=root.querySelectorAll('[data-high]')
    function sync(){
      orders.forEach(b=>b.setAttribute('aria-pressed',aceHigh===(b.dataset.high==='A')))
      get('#sOrder').textContent=aceHigh?'2 最小，A 最大':'A 最小，K 最大'
      modes.forEach(b=>b.setAttribute('aria-pressed',colors===(b.dataset.mode==='color')))
      get('#sMinus').disabled=goal.value==='1'
      get('#sPlus').disabled=goal.value==='51'
    }
    orders.forEach(b=>b.onclick=()=>{aceHigh=b.dataset.high==='A';sync()})
    modes.forEach(b=>b.onclick=()=>{colors=b.dataset.mode==='color';sync()})
    get('#sMinus').onclick=()=>{goal.selectedIndex--;sync()}
    get('#sPlus').onclick=()=>{goal.selectedIndex++;sync()}
    goal.onchange=sync
    sync()
    if(surf)get('#sReturn').onclick=()=>surfBoard()
    get('#sStart').onclick=()=>{
      options={colors,aceHigh,goal:+goal.value}
      surfDeal()
    }
  }
  function surfDeal(continuePlayer=false,passed=0){
    const drinks=continuePlayer?surf.drinks:0
    const streak=continuePlayer?surf.streak:0
    surf={deck:shuffled().deck,drawn:1,streak,drinks,passed,last:null}
    persistSurf()
    surfBoard('deal')
    wake()
  }
  function compareGuess(before,next,call,aceHigh){
    const value=card=>aceHigh&&card.r===0?13:card.r
    const diff=value(next)-value(before)
    const correct={high:diff>0,low:diff<0,red:next.red,black:!next.red}[call]
    return diff===0?'double':correct?'right':'wrong'
  }
  function surfGuess(call){
    if(view!=='surfBoard'||surf.drawn>=52||surf.streak===options.goal)return
    const before=cards[surf.deck[surf.drawn-1]]
    const next=cards[surf.deck[surf.drawn++]]
    const outcome=compareGuess(before,next,call,options.aceHigh)
    surf.drinks+=outcome==='double'?2:outcome==='wrong'?1:0
    surf.streak=outcome==='right'?surf.streak+1:0
    if(surf.streak===options.goal)surf.passed++
    surf.last={call,outcome}
    persistSurf()
    surfBoard('flip')
    if(surf.drawn===52)wake()
  }
  function surfBoard(animation=''){
    const pendingStatus=animation==='flip'&&!reduced()?get('.sStatus'):null
    const {deck,drawn,streak,passed,last,drinks}=surf
    const left=52-drawn,win=streak===options.goal,current=cards[deck[drawn-1]]
    const previous=last&&cards[deck[drawn-2]]
    const result=last?.outcome
    const banner=win?'过关！换下一位':result==='double'?'同点！喝双份':result==='wrong'?'猜错，喝一份':result==='right'?'猜对了！':'猜下一张牌'
    const line=last?`${previous.symbol} → ${current.symbol}　喊${calls[last.call]} · ${streak?win?'达成连胜':'继续猜':'连胜清零'}`:
      `${options.aceHigh?'2 最小，A 最大':'A 最小，K 最大'} · 同点喝双份`
    const labels={high:'↑ 大',low:'↓ 小',black:'♠ 黑',red:'♥ 红'}
    const choices=Object.keys(labels).slice(0,options.colors?4:2)
    const face=c=>`<img src="${c.src}" alt="${c.name}">`
    const back='<img class="sBack" src="cards/pal.svg" alt="未翻开">'
    const slots=options.goal<=12?Array.from({length:options.goal},(_,i)=>`<i class="${i<streak?'lit':''}"></i>`).join(''):`<i class="lit" style="flex:${streak}"></i><i style="flex:${options.goal-streak}"></i>`
    page('surfBoard','冲浪',`
      <div class="sStatus"><div><span>连胜 <strong>${streak}</strong> / ${options.goal}</span><span class="sDrinks" aria-live="polite">累计 <strong>${drinks}</strong> 份</span><span>剩 ${left} 张</span></div>
      <div class="sProgress">${slots}</div></div>
      <div class="sCards ${animation}">
        <div class="sSlot"><div class="sCard">${face(current)}</div><span>目标牌</span></div>
        <div class="sSlot"><div class="sCard">${left?back:'<span>牌已用完</span>'}</div><span>${left?'下一张':'本副结束'}</span></div>
        ${animation==='flip'?`<div class="sShow"><div class="sOld">${face(previous)}</div><div class="sMove"><div class="sRotate">${back}${face(current)}</div></div></div>`:''}
      </div>
      <div class="sFeedback ${win?'won':result||''}" aria-live="polite">
        <h1>${banner}</h1><p>${line}</p>
      </div>
      <div class="sBottom">
        ${!left||win?`<button class="pMain" id="sNext">${!left?(win?'换人 · 再洗一副':'续一副 · 保留累计和连胜'):'下一位接着猜'}</button>`:
        `<div class="sCalls">${choices.map(key=>`<button data-call="${key}">${labels[key]}</button>`).join('')}</div>`}
        <small>已过关 ${passed} 人 · ${options.aceHigh?'A':'K'} 最大</small><button id="sSettings">玩法设置</button>
      </div>`)
    get('#pBack').textContent='‹ 游戏库'
    addReplay(root,()=>surfDeal(),'重新洗牌，清空连胜、过关人数和累计罚酒。')
    get('#sSettings').onclick=surfSetup
    root.querySelectorAll('[data-call]').forEach(button=>button.onclick=()=>surfGuess(button.dataset.call))
    if(get('#sNext'))get('#sNext').onclick=()=>{
      if(!left)return surfDeal(!win,passed)
      surf.drinks=0
      surf.streak=0
      surf.last=null
      persistSurf()
      surfBoard()
    }
    if(animation&&!reduced()){
      const actions=get('.sBottom')
      actions.inert=true
      const overlay=get('.sShow')
      const updated=get('.sStatus')
      if(pendingStatus)updated.replaceWith(pendingStatus)
      const showResult=()=>{if(pendingStatus?.isConnected)pendingStatus.replaceWith(updated)}
      const flip=overlay?.querySelector('.sRotate').getAnimations()[0]
      flip?.finished.then(showResult,showResult)
      setTimeout(()=>{showResult();overlay?.remove();actions.inert=false},animation==='flip'?880:390)
    }
    if(left){
      const image=new Image()
      image.src=cards[deck[drawn]].src
    }
  }
  const waveKey='drink.wave.round',wavePrefs='drink.wave.settings'
  const waveDefaults={count:5,random:false,colors:true,aceHigh:false,restart:true}
  let wave=null,waveOptions={...waveDefaults}
  function saveWave(){
    try{sessionStorage.setItem(waveKey,JSON.stringify(wave))}catch{}
    try{localStorage.setItem(wavePrefs,JSON.stringify(waveOptions))}catch{}
  }
  function openWave(){
    if(root.open)return
    root.dataset.variant='surf'
    root.setAttribute('aria-label','冲大浪')
    try{
      const previous=JSON.parse(sessionStorage.getItem(waveKey))
      if(previous?.config&&Array.isArray(previous.deck))wave=previous
      const saved=wave?.config||JSON.parse(localStorage.getItem(wavePrefs))
      if(saved&&Number.isInteger(saved.count)&&saved.count>=1&&saved.count<=13)waveOptions={...waveDefaults,...saved}
    }catch{}
    if(wave&&wave.reverse===undefined)wave.reverse=wave.last?!!waveOptions.reverse:wave.size===1?false:null
    delete waveOptions.reverse
    root.showModal()
    wave?waveBoard():waveSetup()
    wake()
  }
  function waveSetup(){
    const draft={...waveOptions}
    function pair(name,label,a,b){
      return `<div class="wField"><p>${label}</p><div class="sModes" role="group" aria-label="${label}">
        <button data-setting="${name}" data-value="0">${a}</button><button data-setting="${name}" data-value="1">${b}</button></div></div>`
    }
    page('waveSetup','冲大浪',`
      <div class="sPanel">
        ${pair('random','关数','固定张数','抽牌决定')}
        <div class="sGoal" id="wCountLine">明牌数量<div><button id="wMinus" aria-label="减少张数">−</button>
        <select id="wCount" aria-label="明牌数量">${ranks.map((_,i)=>`<option value="${i+1}">${i+1} 张</option>`).join('')}</select>
        <button id="wPlus" aria-label="增加张数">＋</button></div></div>
        <p id="wHint">A 算 1 张，J、Q、K 分别算 11、12、13 张。</p>
        ${pair('colors','猜法','只喊大小','大小或黑红')}
        ${pair('aceHigh','点数顺序','K 最大','A 最大')}
        ${pair('restart','猜错后','留在本关','退回起点')}
      </div>
      <p class="wNote">猜错加 1 份，同点优先加 2 份。换人前一直累计。</p>
      <button class="pMain" id="wStart"></button>
      ${wave?'<button id="wResume">保留进度，继续本局</button>':''}`)
    get('#pBack').textContent=wave?'‹ 牌桌':'‹ 游戏库'
    const count=get('#wCount'),buttons=root.querySelectorAll('[data-setting]')
    function sync(){
      buttons.forEach(b=>b.setAttribute('aria-pressed',draft[b.dataset.setting]===Boolean(+b.dataset.value)))
      count.value=draft.count
      get('#wCountLine').style.display=draft.random?'none':'flex'
      get('#wHint').hidden=!draft.random
      get('#wMinus').disabled=draft.count===1
      get('#wPlus').disabled=draft.count===13
      get('#wStart').textContent=wave?'重新开局 · 清空累计':draft.random?'抽一张决定关数':'发 '+draft.count+' 张明牌'
    }
    buttons.forEach(b=>b.onclick=()=>{draft[b.dataset.setting]=Boolean(+b.dataset.value);sync()})
    count.onchange=()=>{draft.count=+count.value;sync()}
    get('#wMinus').onclick=()=>{draft.count--;sync()}
    get('#wPlus').onclick=()=>{draft.count++;sync()}
    if(wave)get('#wResume').onclick=()=>waveBoard()
    get('#wStart').onclick=()=>{waveOptions=draft;startWave()}
    sync()
  }
  function startWave(){
    const deck=shuffled().deck
    const marker=waveOptions.random?deck.shift():null
    const size=marker===null?waveOptions.count:cards[marker].r+1
    wave={config:waveOptions,deck,marker,size,row:[],progress:0,drinks:0,last:null,reverse:size===1?false:null}
    if(marker===null)dealWave()
    else {saveWave();waveBoard();wake()}
  }
  function dealWave(){
    wave.row=wave.deck.splice(0,wave.size)
    saveWave()
    waveBoard('deal')
    wake()
  }
  function waveIndex(progress){
    return wave.reverse?wave.size-1-progress:progress
  }
  const waveImage=id=>`<img draggable="false" src="${cards[id].src}" alt="${cards[id].name}">`
  function waveStartAt(reverse){
    if(wave.reverse!==null)return
    wave.reverse=reverse
    saveWave()
    waveBoard('deal')
  }
  function guessWave(call){
    if(view!=='waveBoard'||wave.progress===wave.size||wave.reverse===null||get('.dueling'))return
    if(!wave.deck.length){
      wave.deck=shuffled().deck.filter(id=>!wave.row.includes(id)&&id!==wave.marker)
    }
    const i=waveIndex(wave.progress)
    const before=wave.row[i],after=wave.deck.shift()
    const outcome=compareGuess(cards[before],cards[after],call,waveOptions.aceHigh)
    wave.row[i]=after
    wave.last={before,after,call,outcome,i}
    wave.drinks+=outcome==='double'?2:outcome==='wrong'?1:0
    if(outcome==='right')wave.progress++
    else if(waveOptions.restart)wave.progress=0
    saveWave()
    if(wave.progress===wave.size)wake()
    if(reduced())return waveBoard()
    const stage=get('.wStage'),rail=get('.wRail'),slot=get('.wTile.active')
    const to=slot.getBoundingClientRect()
    const width=Math.min(rail.clientWidth*.405,to.width*.88)
    const offset=width*.56,scale=width/to.width
    const original=document.createElement('div')
    original.className='wOriginal'
    original.innerHTML=waveImage(before)
    const flying=document.createElement('div')
    flying.className='wFlying'
    flying.innerHTML=`<div><img class="sBack" src="cards/pal.svg" alt="">${waveImage(after)}</div>`
    stage.append(original,flying)
    get('#wFocus').textContent='第 '+(i+1)+' 张 · 喊'+calls[call]
    get('#wFocus').inert=true
    stage.classList.add('dueling')
    get('.wControls').inert=true
    get('.wFoot').inert=true
    get('.wPreview').inert=true
    get('[data-call="'+call+'"]').classList.add('chosen')
    const pose=(x,y,s)=>`translate(${x}px,${y}px) scale(${s})`
    const timing={duration:1250,fill:'forwards',easing:'ease-in-out'}
    original.animate([{transform:'none'},{transform:pose(-offset,0,scale),offset:.25},{transform:pose(-offset,0,scale),offset:.74},{transform:'none'}],timing)
    flying.animate([{transform:pose(rail.clientWidth*.78,-to.height*.18,.55)},{transform:pose(offset,0,scale),offset:.25},{transform:pose(offset,0,scale),offset:.74},{transform:'none'}],timing)
    setTimeout(()=>{
      if(!stage.isConnected)return
      get('.wFeedback').innerHTML=waveMessage()
      get('.sDrinks strong').textContent=wave.drinks
      stage.classList.add(outcome)
    },350)
    setTimeout(()=>{if(stage.isConnected)waveBoard('slide')},1270)
  }
  function waveMessage(){
    const {last,progress,size}=wave
    if(!last)return '<h1>猜新牌</h1><p>点下方按钮，自动发牌比对</p>'
    const won=progress===size
    const title=won?'全部通过！':last.outcome==='right'?'猜对了！':last.outcome==='double'?'同点 · 加 2 份':'猜错 · 加 1 份'
    const note=won?'已过关':last.outcome==='right'?'继续下一关':waveOptions.restart?'退回起点':'本关重试'
    return `<h1 class="${last.outcome}">${title}</h1><p>${cards[last.before].symbol} → ${cards[last.after].symbol}　喊${calls[last.call]} · ${note}</p>`
  }
  function waveCarousel(active,animation){
    const mini=root.querySelectorAll('.wPreview button')
    const rail=get('.wRail'),tiles=Array.from(rail.children)
    const hint=get('#wFocus'),controls=get('.wControls')
    const center=i=>tiles[i].offsetLeft+tiles[i].offsetWidth/2-rail.clientWidth/2
    function focus(i,smooth=true){
      rail.scrollTo({left:center(i),behavior:smooth&&!reduced()?'smooth':'instant'})
    }
    let previewIndex=-1
    function paint(){
      if(!rail.isConnected||rail.parentElement.classList.contains('dueling'))return
      let nearest=0,min=Infinity
      const distances=tiles.map((tile,i)=>Math.abs(center(i)-rail.scrollLeft))
      const width=tiles[0].offsetWidth
      distances.forEach((distance,i)=>{
        if(distance<min){min=distance;nearest=i}
        const ratio=Math.min(distance/width,1)
        tiles[i].style.setProperty('--zoom',1-.22*ratio)
        tiles[i].style.opacity=1-.47*ratio
      })
      if(previewIndex!==nearest){
        previewIndex=nearest
        const strip=mini[nearest].parentElement
        if(strip.scrollWidth>strip.clientWidth)strip.scrollLeft+=mini[nearest].getBoundingClientRect().left-strip.getBoundingClientRect().left+(mini[nearest].offsetWidth-strip.clientWidth)/2
      }
      const browsing=distances[active]>3
      mini.forEach((b,i)=>b.classList.toggle('inspecting',browsing&&i===nearest))
      hint.textContent=browsing?`浏览第 ${nearest+1} 张 · 点此回到第 ${active+1} 张`:`目标牌 · 第 ${active+1} 张　${cards[wave.row[active]].symbol}`
      controls.inert=browsing
      controls.classList.toggle('browsing',browsing)
    }
    mini.forEach((button,i)=>button.onclick=()=>focus(i))
    hint.onclick=()=>focus(active)
    tiles.forEach((tile,i)=>tile.onclick=()=>focus(i))
    rail.onscroll=paint
    const previous=animation==='slide'&&!reduced()?wave.last.i:active
    focus(previous,false)
    paint()
    if(previous!==active)requestAnimationFrame(()=>{if(rail.isConnected)focus(active)})
    const resize=()=>{
      if(!rail.isConnected)return
      focus(active,false)
      paint()
    }
    window.addEventListener('resize',resize)
    releaseRail=()=>window.removeEventListener('resize',resize)
  }
  function waveBoard(animation=''){
    const {size,row,marker,progress,drinks,last,reverse}=wave
    const {colors,restart,aceHigh}=waveOptions
    const settings='<button id="wSettings">玩法设置</button>'
    if(!row.length){
      page('waveCount','冲大浪',`<div class="wMarker">${waveImage(marker)}<h1>${cards[marker].name} · 冲 ${size} 张</h1>
        <p>这张牌只决定关数，不参与后面的比牌。</p></div>
        <button id="wDeal" class="pMain">发 ${size} 张明牌</button>${settings}`)
      get('#wDeal').onclick=dealWave
    }else if(reverse===null){
      const end=(i,caption)=>`<button class="wEnd" data-index="${i}">${waveImage(row[i])}<span>${caption}</span></button>`
      const list=row.map(id=>`<span class="${cards[id].red?'red':''}" aria-label="${cards[id].name}">${ranks[cards[id].r]}<i>${cards[id].symbol[0]}</i></span>`).join('')
      page('waveChoose','冲大浪',`
        <div class="wLead"><h1>从哪头开始？</h1><p>点一张起始牌，沿箭头方向冲完 ${size} 关。</p></div>
        <div class="wEnds">${end(0,'首张 →')}${end(size-1,'← 末张')}</div>
        <div><p>本局明牌 · 从左到右</p><div class="wList" style="--cols:${size<=7?size:Math.ceil(size/2)}">${list}</div></div>
        ${settings}`)
      root.querySelectorAll('.wEnd').forEach(el=>el.onclick=()=>waveStartAt(+el.dataset.index!==0))
    }else{
      const won=progress===size,active=waveIndex(Math.min(progress,size-1))
      const buttons=[['high','↑ 大'],['low','↓ 小'],['black','♠ 黑'],['red','♥ 红']]
      const choices=buttons.slice(0,colors?4:2).map(([id,label])=>`<button data-call="${id}">${label}</button>`).join('')
      const stage=row.map((id,i)=>`<button class="wTile ${waveIndex(i)<progress?'done':''} ${i===active?'active':''}" aria-label="第 ${i+1} 张，${cards[id].name}">${waveImage(id)}</button>`).join('')
      const preview=row.map((id,i)=>{
        const card=cards[id],done=waveIndex(i)<progress
        const state=done?'passed':i===active?'now':''
        return `<button class="${state} ${card.red?'red':''}" aria-label="查看第 ${i+1} 张，${card.name}${done?'，已过':i===active?'，当前目标':''}"><span>${ranks[card.r]}</span><span>${card.symbol[0]}</span></button>`
      }).join('')
      page('waveBoard','冲大浪',`
        <div class="sStatus"><div><span>已过 <strong>${progress}</strong> / ${size}</span><span class="sDrinks">累计 <strong>${drinks}</strong> 份</span><span>${reverse?'← 逆向':'正向 →'}</span></div>
        <div class="wPreview" role="group" aria-label="全部明牌">${preview}</div></div>
        <div class="wStage ${animation}"><div class="wRail">${stage}</div></div>
        <button id="wFocus"></button>
        <div class="wFeedback" aria-live="polite">${waveMessage()}</div>
        <div class="wControls">
          ${won?'<button class="pMain" id="wNext">下一位 · 重新发牌</button>':`<div class="sCalls">${choices}</div>`}
        </div>
        <div class="wFoot"><small>${aceHigh?'A':'K'} 最大 · 错了${restart?'重来':'留在本关'}</small>${settings}</div>`)
      waveCarousel(active,animation)
      if(won)get('#wNext').onclick=startWave
      root.querySelectorAll('[data-call]').forEach(btn=>btn.onclick=()=>guessWave(btn.dataset.call))
      if(wave.deck.length){
        const preload=new Image()
        preload.src=cards[wave.deck[0]].src
      }
    }
    get('#pBack').textContent='‹ 游戏库'
    addReplay(root,startWave,'沿用玩法设置，重新发牌并清空累计罚酒。')
    get('#wSettings').onclick=waveSetup
  }
  const drawKey='drink.draw.v1'
  const withJokers=[...cards,{name:'小王',src:'cards/joker-small.svg'},{name:'大王',src:'cards/joker-big.svg'}]
  const drawSessions=new Map()
  let drawState,pack
  const packKey=()=>pack===cards?drawKey:drawKey+'.54'
  function saveDraw(){
    try{
      sessionStorage.setItem(packKey(),JSON.stringify(drawState))
      sessionStorage.setItem(drawKey+'.size',String(pack.length))
    }catch{}
    try{
      localStorage.setItem(drawKey+'.mode',drawState.replace?'replace':'keep')
      localStorage.setItem(drawKey+'.size',String(pack.length))
    }catch{}
  }
  function selectPack(next,replace){
    pack=next
    const size=pack.length
    let saved=drawSessions.get(size)
    if(!saved){
      try{saved=JSON.parse(sessionStorage.getItem(packKey()))}catch{}
      const valid=list=>Array.isArray(list)&&list.every(id=>Number.isInteger(id)&&pack[id])
      if(!(valid(saved?.deck)&&saved.deck.length===size&&new Set(saved.deck).size===size&&
        Number.isInteger(saved.used)&&saved.used>=0&&saved.used<=size&&valid(saved.history))){
        saved={deck:shuffled(pack).deck,used:0,history:[]}
      }
      drawSessions.set(size,saved)
    }
    drawState=saved
    drawState.replace=replace??saved.replace??false
  }
  function openDraw(){
    if(root.open)return
    if(!drawState){
      let size,replace
      try{
        size=sessionStorage.getItem(drawKey+'.size')||localStorage.getItem(drawKey+'.size')
        const mode=localStorage.getItem(drawKey+'.mode')
        if(mode)replace=mode==='replace'
      }catch{}
      selectPack(size==='54'?withJokers:cards,replace)
    }
    root.dataset.variant='draw'
    root.setAttribute('aria-label','模拟抽牌')
    root.showModal()
    drawTable()
  }
  function drawTable(animation='',previous){
    const {replace,deck,used,history}=drawState
    const count=replace?history.length:used
    const card=pack[replace?history.at(-1):deck[used-1]]
    const size=pack.length,left=replace?size:size-used
    const label=!left?'重新洗牌':count?'再抽一张':'抽第一张牌'
    page('drawTable','模拟抽牌',`
      <div class="drawModes" role="group" aria-label="抽牌方式">
        <button aria-pressed="${!replace}">抽后不放回</button><button aria-pressed="${replace}">每次放回</button>
      </div>
      <div class="pMeter"><div><button id="drawJokers" role="switch" aria-checked="${pack===withJokers}">保留大小王</button><span>已抽 ${count} 张</span><span>${replace?'共 '+size+' 张':'剩余 <strong>'+left+'</strong> / '+size+' 张'}</span></div>
      ${replace?'':'<div class="pTrack"><i style="width:'+left/size*100+'%"></i></div>'}</div>
      <div class="pMat ${animation}"><button class="pDeck" aria-label="${left?label:'查看抽牌记录'}">
        ${left?'<img class="pBase" src="cards/pal.svg" alt="">':''}
        ${previous?`<img class="pOld" src="${previous.src}" alt="">`:''}
        <div class="pFlip ${card?'up':''}"><img class="pBack" src="cards/pal.svg" alt="">
        ${card?`<img class="pFront" src="${card.src}" alt="${card.name}">`:''}</div></button></div>
      <div class="drawInfo" aria-live="polite"><h1>${card?card.name:'点牌背抽一张'}</h1>
      <p>${!left?'整副牌已抽完':replace?'抽完放回，可能连续抽到同一张':'抽过的牌留在桌外，本副不重复'}</p></div>
      <div class="pActions"><button class="pMain" id="drawOne">${label}</button>
      <div class="drawTools"><button id="drawLog" ${count?'':'disabled'}>抽牌记录 · ${count}</button>
      <button id="drawReset">${replace?'清空记录':'重新洗牌'}</button></div></div>`)
    get('#pBack').textContent='‹ 游戏库'
    get('#drawJokers').onclick=()=>{
      selectPack(pack===cards?withJokers:cards,replace)
      saveDraw()
      drawTable()
    }
    root.querySelectorAll('.drawModes button').forEach((b,i)=>b.onclick=()=>{
      if(replace===!!i)return
      drawState.replace=!!i
      saveDraw()
      drawTable()
    })
    const pile=get('.pDeck'),draw=get('#drawOne')
    if(animation==='flip'&&!reduced()){
      pile.disabled=draw.disabled=true
      setTimeout(()=>{pile.disabled=draw.disabled=false},620)
    }
    function next(){
      if(replace)history.push(Math.floor(Math.random()*size))
      else drawState.used++
      saveDraw()
      drawTable('flip',card)
    }
    pile.onclick=left?next:drawLog
    draw.onclick=left?next:reset
    get('#drawLog').onclick=drawLog
    get('#drawReset').onclick=reset
    function reset(){
      function fresh(){
        if(replace)drawState.history=[]
        else{drawState.deck=shuffled(pack).deck;drawState.used=0}
        saveDraw()
        drawTable('shuffle')
      }
      if(!count)return fresh()
      page('drawReset',replace?'清空记录':'重新洗牌',`<div class="pBox">
        <h1>清空这 ${count} 张抽牌记录？</h1><p>只重置当前牌组和抽牌模式，其他记录会保留。</p>
        <button class="pMain" id="drawConfirm">${replace?'确认清空':'清空并洗牌'}</button><button id="drawCancel">取消</button></div>`)
      get('#drawCancel').onclick=()=>drawTable()
      get('#drawConfirm').onclick=fresh
    }
    wake()
  }
  function drawLog(){
    const {replace,deck,used,history}=drawState
    const list=replace?history:deck.slice(0,used)
    page('drawLog','抽牌记录',`<p>${pack.length} 张牌 · ${replace?'每次放回':'抽后不放回'} · 共 ${list.length} 张 · 最新在前</p>
      <div class="drawHistory">${list.slice().reverse().map((id,i)=>`<div><img loading="lazy" src="${pack[id].src}" alt="${pack[id].name}"><small>第 ${list.length-i} 张</small></div>`).join('')}</div>`)
  }
  const sessions=new Map()
  function openPoker(showRules=false,bigSister=false){
    if(root.open)return
    if(game)sessions.set(big,{game,rules})
    big=bigSister
    role=big?'大姐':'小姐'
    root.dataset.variant=big?'big':'classic'
    root.setAttribute('aria-label',role+'牌')
    deckKey=big?'drink.poker.big.deck':'drink.poker.deck'
    ruleKey=big?'drink.poker.big.rules.v2':'drink.poker.rules.v2'
    defaults=big?bigRules:classic
    busy=false
    if(sessions.has(big)){
      ;({game,rules}=sessions.get(big))
    }else{
      game=null
      rules=defaults
      try{
        const custom=JSON.parse(localStorage.getItem(ruleKey))
        if(validRules(custom))rules=custom
        else if(big){
          const old=JSON.parse(localStorage.getItem('drink.poker.big.rules'))
          if(validRules(old))rules=old.map((row,i)=>same(row,oldBigRules[i])?defaults[i]:row)
        }else{
          const old=JSON.parse(localStorage.getItem('drink.poker.rules'))
          if(validRules(old))rules=old.map((row,i)=>
            previousDefaults.has(i)&&same(row,previousDefaults.get(i))?defaults[i]:row)
        }
        const saved=JSON.parse(sessionStorage.getItem(deckKey))
        if(saved?.deck.length===52&&new Set(saved.deck).size===52&&saved.deck.every(id=>Number.isInteger(id)&&cards[id])&&saved.history.length===saved.drawn)game=saved
      }catch{}
    }
    root.showModal()
    if(!game)deal()
    else table()
    if(showRules)edit(rules)
    wake()
  }
  const pour=createPour({root,get,page,wake,reduced})
  const catcher=createCatch({root,get,page,wake})
  const links=createLinks({root,get,page,wake,reduced,cards,shuffled})
  const lucky=createLucky({root,get,page,wake,reduced})
  const compare=createCompare({root,get,page,wake,reduced,cards,shuffled,...diceTools})
  const ten=createTen({root,get,page,wake,cards,shuffled})
  const dream=createDream({root,get,page,wake,cards,shuffled})
  const dealer=createDealer({root,get,page,wake,cards,withJokers,shuffled})
  const roulette=createRoulette({root,get,page,wake,reduced,pour,...diceTools})
  const jqka=createJQKA({pourControl:pour,root,get,cards,page,shuffled,reduced,wake})
  const race=createRace({root,get,cards,suits,page,shuffled,reduced,wake})
  return {openPoker,openSurf,openWave,openDraw,openRace:race.open,openJQKA:jqka.open,openPour:pour.open,openRoulette:roulette.open,openDeal:dealer.open,openDream:dream.open,openTen:ten.open,openCompare:compare.open,openLucky:lucky.open,openCatch:catcher.open,openLinks:links.open}
})()
