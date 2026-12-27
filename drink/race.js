// Replaying the dealt cards also reconstructs the exact race after a refresh.
function raceSteps({deck,gates,n}){
  const pos=[0,0,0,0],events=[],order=[],finish=gates.length+1
  let cleared=0
  function move(id,line,turn){
    const suit=Math.floor(id/13)
    const skipped=pos[suit]===finish
    if(!skipped)pos[suit]+=line?-1:1
    const rank=!skipped&&pos[suit]===finish?order.push(suit):0
    const drinkers=skipped?[]:[0,1,2,3].filter(s=>pos[s]<finish&&(line?s===suit:s!==suit))
    events.push({id,line,turn,suit,step:pos[suit],rank,skipped,drinkers})
  }
  for(let t=1;t<=n&&order.length<4;t++){
    move(deck[t-1],0,t)
    if(cleared<gates.length&&pos.every(p=>p>cleared)){
      const id=gates[cleared++]
      move(id,cleared,t)
    }
  }
  return {pos,events,cleared,order}
}

function createRace({root,get,cards,suits,page,shuffled,reduced,wake}){
  const key='drink.race.v2'
  const symbol=s=>'♠♥♣♦'[s]
  const face=id=>`<img src="${cards[id].src}" alt="${cards[id].name}">`
  const choices=[1,2,3,4,5,6,7]
  let state,lines=5
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}
  }
  function running(){return !!state&&raceSteps(state).order.length<4}
  function open(){
    if(root.open)return
    if(!state){
      try{
        const saved=JSON.parse(sessionStorage.getItem(key))
        const size=48-saved.gates.length
        if(!choices.includes(saved.gates.length)||!saved.deck.length||saved.deck.length%size)throw Error()
        for(let offset=0;offset<saved.deck.length;offset+=size){
          const ids=[...saved.gates,...saved.deck.slice(offset,offset+size)]
          if(new Set(ids).size!==48||!ids.every(id=>Number.isInteger(id)&&cards[id]?.r))throw Error()
        }
        if(Number.isInteger(saved.n)&&saved.n>=0&&saved.n<=saved.deck.length)state=saved
      }catch{}
    }
    root.dataset.variant='race'
    root.setAttribute('aria-label','扑克赛马')
    root.showModal()
    if(state)board()
    else setup()
  }
  function setup(){
    if(state)lines=state.gates.length
    else try{const count=+localStorage.getItem(key);if(choices.includes(count))lines=count}catch{}
    page('raceSetup','扑克赛马',`
      <div class="raceFan">${suits.map((_,s)=>face(s*13)).join('')}</div>
      <div><h1>选好花色，准备起跑</h1><p>每人口头押一个花色，可以重复。</p></div>
      <div class="raceSettings">
        <div><strong>退格线</strong><div class="racePick"><button id="raceLess" aria-label="减少退格线">−</button>
        <select id="raceCount" aria-label="退格线数量">${choices.map(v=>`<option value="${v}" ${v===lines?'selected':''}>${v} 条</option>`).join('')}</select>
        <button id="raceMore" aria-label="增加退格线">＋</button></div></div>
        <div id="raceDeal"></div><p id="raceSplit"></p>
      </div>
      <div class="raceIntro"><p><strong>前进</strong>翻到的花色走一格，其他未冲线的花色喝。</p>
      <p><strong>退格</strong>四匹马都过线后翻开该线暗牌，只有对应花色喝并退一格。每条线只翻一次。</p><p><strong>冲线</strong>冲线后免喝、免退，后续翻到自动跳过。四匹马都到终点才结束。</p></div>
      <button class="pMain" id="raceStart">${state&&running()?'重新发牌 · 结束当前局':'发牌上场'}</button>`)
    if(!state)get('#pBack').textContent='‹ 游戏库'
    const count=get('#raceCount')
    count.onchange=()=>{
      lines=+count.value
      get('#raceLess').disabled=lines===1
      get('#raceMore').disabled=lines===7
      get('#raceDeal').innerHTML='<img src="cards/pal.svg" alt="">'.repeat(lines)
      get('#raceSplit').textContent=`4 张 A ＋ ${lines} 张暗牌 ＋ ${48-lines} 张跑马牌`
    }
    count.onchange()
    get('#raceLess').onclick=()=>{count.value=lines-1;count.onchange()}
    get('#raceMore').onclick=()=>{count.value=lines+1;count.onchange()}
    get('#raceStart').onclick=()=>start(lines)
  }
  function start(lines){
      const deck=shuffled().deck.filter(id=>cards[id].r!==0)
      const gates=deck.splice(0,lines)
      state={deck,gates,n:0}
      try{localStorage.setItem(key,String(lines))}catch{}
      save()
      board()
  }
  function track(pos,cleared,event,motion,order){
    const finish=state.gates.length+1
    const marks=state.gates.map((id,i)=>{
      const open=i<cleared
      return `<div class="raceGate ${open?'shownGate':''} ${motion&&event?.line===i+1?'gateFlip':''}" style="--line:${i+1}">
        <span>${i+1}</span><div class="raceSide" aria-label="第 ${i+1} 条线${open?cards[id].name:'暗牌'}">
        <div class="pFlip ${open?'up':''}"><img class="pBack" src="cards/pal.svg" alt="">${open?`<img class="pFront" src="${cards[id].src}" alt="${cards[id].name}">`:''}</div></div></div>`
    }).join('')
    return `<div class="raceTrack" style="--finish:${finish}">
      <div class="raceRibbon">终点 <i></i></div>
      <div class="raceField">${marks}
      <div class="raceLanes">${pos.map((step,s)=>{
        const moved=event?.suit===s&&!event.skipped
        const prev=moved?step+(event.line?1:-1):step
        return `<div class="raceLane ${moved?'moved':''} ${motion&&moved?'raceRun':''}" style="--step:${step};--from:${prev}" aria-label="${suits[s]}第 ${step} 格">
          <div class="raceTrail"></div><div class="raceHorse">${face(s*13)}${order.includes(s)?`<span class="raceRank">第 ${order.indexOf(s)+1} 名</span>`:''}</div></div>`
      }).join('')}</div></div>
      <div class="raceScale"><small>起点</small>${suits.map((name,s)=>`<span>${symbol(s)} ${order.includes(s)?'免喝':pos[s]}</span>`).join('')}</div>
    </div>`
  }
  function drinks(e){
    return e.drinkers.map(s=>suits[s])
  }
  function labels(e){
    if(!e.drinkers.length)return '无人喝'
    return drinks(e).map(name=>{
      const s=suits.indexOf(name)
      return `<span class="raceLabel ${s%2?'raceRed':''}">${symbol(s)} ${name}</span>`
    }).join('')+' 喝'
  }
  function board(animate=false,first=false){
    const {deck,gates,n}=state
    const {pos,events,order,cleared}=raceSteps(state)
    const last=events.at(-1),penalty=!!last?.line
    const intermediate=first&&penalty
    const e=intermediate?events.at(-2):last
    if(intermediate&&!last.skipped)pos[last.suit]++
    const won=order.length===4,motion=animate&&!reduced()
    const name=e?suits[e.suit]:''
    const title=!e?'四匹马已就位':e.skipped?name+'已冲线':e.rank?name+'第 '+e.rank+' 名！':name+(e.line?'退一格':'前进一格')
    const info=!e?'口头押注后翻牌':e.line?`第 ${e.line} 条退格线 · ${cards[e.id].name}`:`第 ${n} 张 · ${cards[e.id].name}`
    const prev=penalty?events.at(-2):null
    const drink=penalty&&!intermediate?(e.skipped?'退格牌无效，不喝不退':prev.suit===e.suit?'未冲线的花色各喝一次':name+'本轮共喝两次'):''
    const status=!e?'冲线后免喝，四匹马全部到达结束。':won?order.map(s=>suits[s]).join(' → '):
      intermediate?'全部过线，即将揭暗牌…':e.rank?'已免喝 · 剩 '+(4-order.length)+' 匹继续跑':`距终点还有 ${gates.length+1-e.step} 格`
    page('raceBoard','扑克赛马',`
      <div class="raceBar"><span>${gates.length} 条线 ·</span><button id="raceReset">设置 · ${gates.length} 条线</button><span>余 ${deck.length-n} 张</span><button id="raceLog">记录 · ${n}</button></div>
      ${track(pos,cleared-Number(intermediate),e,motion,order)}
      <div class="racePanel ${motion?'raceFlip':''} ${e?.line?'racePenalty':''}">
        <button class="raceCard" aria-label="${won?'查看记录':'翻牌'}"><span class="pFlip ${e?'up':''}"><img class="pBack" src="cards/pal.svg" alt="">
        ${e?`<img class="pFront" src="${cards[e.id].src}" alt="${cards[e.id].name}">`:''}</span></button>
        <div class="raceNotice" aria-live="polite"><small>${info}</small><h1>${title}</h1>
          ${e?`<div class="raceLabels">${labels(e)}</div>`:''}
          <p>${drink||status}</p>
          ${drink?`<div class="racePrior">刚才 ${cards[prev.id].symbol} · ${prev.drinkers.length?drinks(prev).join('、')+'喝':'无人喝'}</div>`:''}
        </div>
      </div>
      <button class="pMain" id="raceNext">${won?'再来一局':intermediate?'准备翻退格牌…':n?'翻下一张':'翻第一张'}</button>`)
    get('#pBack').textContent='‹ 游戏库'
    get('#raceLog').onclick=log
    if(!won&&!intermediate)addReplay(root,()=>start(gates.length))
    get('#raceReset').onclick=setup
    const next=get('#raceNext'),pile=get('.raceCard')
    if(motion||intermediate){
      next.disabled=pile.disabled=true
      if(intermediate){
        setTimeout(()=>{if(next.isConnected&&root.open)board(true)},motion?1850:1250)
      }else setTimeout(()=>{next.disabled=pile.disabled=false},1000)
    }
    function flip(){
      if(won||state.n!==n)return
      // Only recycle the main pile. Aces and reserved line cards stay out.
      do{
        if(state.n===deck.length){
          deck.push(...shuffled().deck.filter(id=>cards[id].r&&!gates.includes(id)))
        }
        state.n++
      }while(order.includes(Math.floor(deck[state.n-1]/13)))
      save()
      board(true,true)
    }
    next.onclick=won?setup:flip
    pile.onclick=won?log:flip
    wake()
  }
  function log(){
    const {events}=raceSteps(state)
    page('raceLog','翻牌记录',`<p>跑马牌 ${state.n} 张 · 退格牌 ${events.length-state.n} 张</p>
      <div class="raceHistory">${events.slice().reverse().map(e=>`<div class="pRow">${face(e.id)}<div>
        <small>${e.line?'第 '+e.line+' 条退格线':'第 '+e.turn+' 张'} · ${cards[e.id].name}</small>
        <strong>${suits[e.suit]}${e.skipped?'已冲线 · 跳过':e.rank?'第 '+e.rank+' 名':(e.line?'退到':'前进到')+'第 '+e.step+' 格'}</strong>
        <div class="raceLabels">${labels(e)}</div></div></div>`).join('')||'还没有翻牌'}</div>`)
  }
  function back(view){
    if(view==='raceBoard'||!state)root.close()
    else board()
  }
  return {open,back,running}
}
