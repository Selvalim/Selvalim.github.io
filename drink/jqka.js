function createJQKA({pourControl,root,get,cards,page,shuffled,reduced,wake}){
  const key='drink.jqka.round',prefs='drink.jqka.options'
  const validCard=id=>Number.isInteger(id)&&cards[id]&&[0,10,11,12].includes(cards[id].r)
  const running=()=>!!state&&state.aces<4
  const amount=units=>Number((units/10).toFixed(2))+' 杯'
  const fill=units=>Math.min(100,Math.max(0,units*10))
  const glass=units=>`<div class="jqGlass" aria-hidden="true"><div style="height:${fill(units)}%"></div></div>`
  const rules=`<div class="jqRules"><p><b>J</b>立即反转出牌方向。</p>
    <p><b>Q</b>留到自己回合跳过一次，未用又抽到则两张作废。</p>
    <p><b>K</b>自己决定往公杯加多少。</p>
    <p><b>A</b>前三张安全，第四张喝公杯，本局结束。</p></div>`
  let state,players=4,virtual=true
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}
  }
  function open(count){
    if(root.open)return
    if(!state){
      try{
        const data=JSON.parse(sessionStorage.getItem(key))
        if(data?.deck?.length===16&&data.deck.every(validCard)&&new Set(data.deck).size===16&&
          data.players>=2&&data.players<=12&&data.held.length===data.players)state=data
      }catch{}
      try{
        const opts=JSON.parse(localStorage.getItem(prefs))
        if(opts?.players>=2&&opts.players<=12){players=opts.players;virtual=opts.virtual}
      }catch{}
    }
    root.dataset.variant='jqka'
    root.setAttribute('aria-label','JQKA')
    root.showModal()
    if(state){
      players=state.players
      virtual=state.virtual
      board()
    }else{
      if(count>=2)players=count
      setup()
    }
  }
  function setup(){
    page('jqSetup','JQKA',`<div class="jqHero">${[10,24,38,39].map(id=>`<img alt="${cards[id].name}" src="${cards[id].src}">`).join('')}</div>
      <div><h1>谁会翻到最后一张 A？</h1><p>16 张牌 · 从 1 号开始，按座号轮流翻牌</p></div>
      <div class="jqOptions"><div><strong>玩家人数</strong><div class="jqStep"><button id="jqLess" aria-label="减少人数">−</button>
      <select id="jqPlayers" aria-label="玩家人数">${Array.from({length:11},(_,i)=>`<option value="${i+2}" ${players===i+2?'selected':''}>${i+2} 人</option>`).join('')}</select>
      <button id="jqMore" aria-label="增加人数">＋</button></div></div>
      <div class="jqModes"><button id="jqReal">实物公杯</button><button id="jqVirtual">模拟公杯</button></div><p id="jqHint"></p></div>
      ${rules}<button class="pMain" id="jqStart">${running()?'结束当前局，重新发牌':'洗牌开局'}</button>`)
    if(!state)get('#pBack').textContent='‹ 游戏库'
    const select=get('#jqPlayers')
    let simulated=virtual
    function sync(){
      get('#jqReal').setAttribute('aria-pressed',!simulated)
      get('#jqVirtual').setAttribute('aria-pressed',simulated)
      get('#jqHint').textContent=simulated?'翻到 K 后长按杯子或随机加酒，确认后累计。':'翻到 K 后自己往桌上的公杯加酒。'
      get('#jqLess').disabled=+select.value===2
      get('#jqMore').disabled=+select.value===12
    }
    select.onchange=sync
    get('#jqReal').onclick=()=>{simulated=false;sync()}
    get('#jqVirtual').onclick=()=>{simulated=true;sync()}
    get('#jqLess').onclick=()=>{select.selectedIndex--;sync()}
    get('#jqMore').onclick=()=>{select.selectedIndex++;sync()}
    sync()
    get('#jqStart').onclick=()=>{
      players=+select.value
      virtual=simulated
      try{localStorage.setItem(prefs,JSON.stringify({players,virtual}))}catch{}
      begin()
    }
  }
  function begin(){
    state={players,virtual,deck:shuffled().deck.filter(validCard),revealed:[],held:Array(players).fill(false),
      actor:0,direction:1,aces:0,units:0,kings:0,pending:false,history:[]}
    save()
    board('deal')
  }
  function advance(){
    state.actor=(state.actor+state.direction+players)%players
  }
  function act(index){
    if(!running()||state.pending||state.revealed.includes(index))return
    const {actor,held,deck}=state
    const event={actor,index}
    if(index===null){
      if(!held[actor])return
      held[actor]=false
      event.text='使用 Q，跳过翻牌'
    }else{
      state.revealed.push(index)
      const rank=cards[deck[index]].r
      if(rank===10){
        state.direction*=-1
        event.text=state.direction===1?'反转为顺时针':'反转为逆时针'
      }else if(rank===11){
        held[actor]=!held[actor]
        event.text=held[actor]?'获得一张跳过牌':'两张 Q 一起作废'
      }else if(rank===12){
        state.pending=true
        state.kings++
        event.text='请往公杯加酒'
      }else{
        state.aces++
        event.text=state.aces<4?`第 ${state.aces} 张 A，安全`:!(virtual?state.units:state.kings)?'公杯是空的，安全！':'最后一张 A，喝公杯'
      }
    }
    state.history.push(event)
    if(!state.pending&&running())advance()
    save()
    board(index===null?'':'flip')
  }
  const describe=e=>`${e.actor+1} 号${e.index===null?'':' · '+cards[state.deck[e.index]].symbol} · ${e.text}`
  function replay(){
    addReplay(root,()=>{pourControl.pause();begin()},'沿用人数和公杯模式，重新洗牌。公杯、持有的 Q 和本局记录都会清空。')
  }
  function board(animation=''){
    const {deck,actor,direction,held,aces,units,revealed,history,pending,kings}=state
    const last=history.at(-1),done=!running(),motion=!!animation&&!reduced()
    const tiles=deck.map((id,i)=>{
      const up=revealed.includes(i),recent=last?.index===i
      return `<button class="jqTile ${recent?'jqLast':''} ${recent&&motion?'jqFlip':''}" style="--i:${i}" ${up||pending||done?'disabled':''} aria-label="${up?cards[id].name:'翻第 '+(i+1)+' 张牌'}">
        <span class="pFlip ${up?'up':''}"><img class="pBack" src="cards/pal.svg" alt="">
        ${up?`<img class="pFront" src="${cards[id].src}" alt="">`:''}</span></button>`
    }).join('')
    const owners=held.flatMap((has,i)=>has?[i+1]:[])
    const msg=done?(!(virtual?units:kings)?'公杯为空，安全过关！':`${actor+1} 号喝${virtual?amount(units):'公杯'}`):`${actor+1} 号翻牌`
    page('jqBoard','JQKA',`
      <div class="jqStatus"><button id="jqSettings">设置</button>
      <div class="jqAces" aria-label="已翻 ${aces} 张 A">${[1,2,3,4].map(i=>`<span class="${i<=aces?'hit':''}">A</span>`).join('')}</div>
      <button id="jqLog">${virtual?glass(units):''}<span>${virtual?amount(units):'公杯 '+kings+' 次'}<small>查看记录 ›</small></span></button></div>
      <div class="jqGrid ${animation==='deal'?'jqDeal':''}">${tiles}</div>
      <div class="jqFoot"><div class="jqEvent" aria-live="polite">${last?describe(last):'点选任意一张暗牌'}</div>
      <div class="jqNow"><div><h1>${msg}</h1>${done?'':`<p>${direction===1?'↻ 顺时针':'↺ 逆时针'} · 下一位 ${(actor+direction+players)%players+1} 号</p>`}</div>
      ${done?'<button id="jqAgain">再来一局</button>':held[actor]&&!pending?'<button id="jqSkip">用 Q 跳过</button>':'<button id="jqRules">规则</button>'}</div>
      <small>${owners.length?'持有 Q · '+owners.join('、')+' 号':'暂无人持有 Q'}　·　剩 ${16-revealed.length} 张</small></div>`)
    get('#pBack').textContent='‹ 游戏库'
    if(!done&&!pending)replay()
    get('#jqSettings').onclick=setup
    get('#jqLog').onclick=log
    root.querySelectorAll('.jqTile').forEach((b,i)=>b.onclick=()=>act(i))
    if(get('#jqSkip'))get('#jqSkip').onclick=()=>act(null)
    if(get('#jqAgain'))get('#jqAgain').onclick=begin
    if(get('#jqRules'))get('#jqRules').onclick=()=>{
      page('jqRules','玩法规则',`<div class="pBox">${rules}<button class="pMain" id="jqResume">继续本局</button></div>`)
      get('#jqResume').onclick=()=>board()
    }
    const wrap=get('.pWrap')
    if(animation==='flip'){
      wrap.inert=true
      const card=cards[deck[last.index]]
      const effect=done?msg:last.text
      const tile=root.querySelectorAll('.jqTile')[last.index].getBoundingClientRect()
      root.insertAdjacentHTML('beforeend',`<button id="jqReveal" aria-label="收起${card.name}，${effect}">
        <span class="jqSpot"><span class="pFlip up"><img class="pBack" src="cards/pal.svg" alt=""><img class="pFront" src="${card.src}" alt="${card.name}"></span></span>
        <span class="jqRevealText"><small>${last.actor+1} 号 · ${card.name}</small><strong>${effect}</strong>
        <span>${pending?'轻点屏幕去加酒':'轻点屏幕返回牌桌'}</span></span></button>`)
      if(done){
        root.insertAdjacentHTML('beforeend','<button id="jqWinAgain" class="pMain">再来一局</button>')
        get('#jqWinAgain').onclick=begin
      }
      const overlay=get('#jqReveal'),spot=get('.jqSpot')
      const rect=spot.getBoundingClientRect()
      if(motion&&spot.animate){
        spot.animate([{transform:`translate(${tile.left+tile.width/2-rect.left-rect.width/2}px,${tile.top+tile.height/2-rect.top-rect.height/2}px) scale(${tile.width/rect.width}) rotate(-10deg)`},
          {transform:'scale(1.05) rotate(3deg)',offset:.77},{transform:'none'}],{duration:570,easing:'ease-out'})
      }
      overlay.focus({preventScroll:true})
      overlay.onclick=()=>{
        get('#jqWinAgain')?.remove()
        overlay.remove()
        wrap.inert=false
        if(pending)pour()
      }
    }else if(motion){
      wrap.inert=true
      setTimeout(()=>{wrap.inert=false},570)
    }else if(pending)pour()
    wake()
  }
  function pour(){
    const {actor,units,deck,revealed}=state
    const card=cards[deck[revealed.at(-1)]]
    function commit(value){
      if(!state.pending)return
      const add=value/10
      state.units=Number((units+add).toFixed(1))
      state.history.at(-1).text=virtual?'公杯加 '+amount(add):'已往公杯加酒'
      state.pending=false
      advance()
      save()
      board()
    }
    if(virtual){
      pourControl.editor({title:'公杯加酒',caption:`${actor+1} 号 · ${card.name}　公杯已有 ${amount(units)}`,
        summary:v=>'确认后公杯共 '+amount(units+v/10),confirm:commit,button:'确认加入公杯',leave:'‹ 游戏库'})
    }else{
      page('jqPour','公杯加酒',`<div class="pBox">
        <div class="jqPourArt"><img src="${card.src}" alt="${card.name}"></div>
        <h1>${actor+1} 号 · ${card.name}</h1><p id="jqSuggestion">请自己往桌上的公杯加酒。</p>
        <button id="jqRandom">随机加酒 · 0～1 杯</button>
        <button class="pMain" id="jqConfirm">已加好，继续</button></div>`)
      get('#pBack').textContent='‹ 游戏库'
      get('#jqRandom').onclick=()=>get('#jqSuggestion').textContent='本次随机加 '+amount(Math.floor(Math.random()*101)/10)
      get('#jqConfirm').onclick=()=>commit(0)
    }
    replay()
  }
  function log(){
    page('jqLog','翻牌记录',`<p>${virtual?'公杯累计 '+amount(state.units):'实物公杯'} · 翻出 ${state.aces} 张 A</p>
      <div class="jqHistory">${state.history.slice().reverse().map(e=>`<div>${describe(e)}</div>`).join('')||'还没有翻牌'}</div>`)
  }
  function back(view){
    if(get('#jqReveal'))return get('#jqReveal').click()
    if(view==='pourEdit'){pourControl.pause();return root.close()}
    if(!state||view==='jqBoard'||view==='jqPour')root.close()
    else board()
  }
  return {open,back,running}
}
