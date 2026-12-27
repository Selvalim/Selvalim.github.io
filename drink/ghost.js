// Seats are numbered from 1. A spoken call on doubles keeps the turn alive.
function ghostResult({players,ghosts,point,actor,dice}){
  const [a,b]=dice,sum=a+b,pair=a===b
  const counts=Array(players).fill(0),reasons=[]
  function add(seat,reason){
    counts[seat-1]++
    reasons.push(reason+' · '+seat+' 号')
  }
  if(sum===7)add(actor===1?players:actor-1,'7 上家')
  if(sum===8)add(actor%players+1,'8 下家')
  if(sum===9)add(actor,'9 自己')
  const hits=dice.filter(v=>v===point).length
  if(hits)reasons.push('鬼点 × '+hits)
  if(sum===point)reasons.push('合计是鬼点')
  for(const seat of ghosts)counts[seat-1]+=hits+Number(sum===point)
  return {sum,pair,counts,reasons,pass:!pair&&!counts.some(Boolean)}
}

function createGhost({root,get,range,die,cube,settle,page,step,option,fullscreenButton,reduced,rattle,setActive}){
  const key='drink.ghost.round',prefs='drink.ghost.prefs'
  const icon=`<svg viewBox="0 0 80 88" aria-hidden="true" class="ghSpirit">
    <path fill="#faf4ff" d="M6 72V39a34 34 0 0 1 68 0v33q-8 14-17 2t-17 0-17 0T6 72Z"/>
    <g fill="#302047"><ellipse cx="27" cy="37" rx="4" ry="7"/><ellipse cx="53" cy="37" rx="4" ry="7"/><path d="M34 47q6 15 12 0Z"/></g>
    <path stroke="#fda6b3" stroke-width="6" stroke-linecap="round" d="M16 48h6m36 0h6"/></svg>`
  const roll=()=>1+Math.floor(Math.random()*6)
  const ids=list=>list.join('、')+' 号'
  const rules='<div class="ghRules"><strong>7 上家　8 下家　9 自己</strong><p>对子口头点杀一人。每颗鬼点、两骰之和等于鬼点，都让所有鬼各喝一次。规则叠加。</p></div>'
  let state,players=4,sound=true,timer
  function save(){
    try{
      if(state)sessionStorage.setItem(key,JSON.stringify(state))
      else sessionStorage.removeItem(key)
    }catch{}
  }
  function open(count){
    if(root.open)return
    try{
      const saved=JSON.parse(localStorage.getItem(prefs))
      if(saved?.players>=2&&saved.players<=12){players=saved.players;sound=saved.sound}
    }catch{}
    if(count>=2)players=count
    setup()
    root.showModal()
  }
  function restore(){
    try{
      const data=JSON.parse(sessionStorage.getItem(key))
      if(!data||!range(6).includes(data.point)||!range(12).includes(data.players)||data.players<2||
        data.group.length!==data.players||!Array.isArray(data.ghosts))return
      state=data
      players=data.players
      sound=data.sound
      root.showModal()
      setActive(true)
      render()
    }catch{}
  }
  function header(title){
    return `<div class="bar"><button id="ghBack">‹ ${state?'设置':'游戏库'}</button><h2>${title}</h2><div>${fullscreenButton()}</div></div>`
  }
  function setup(round=1){
    clearTimeout(timer)
    state=null
    save()
    setActive(false)
    page('ghostSetup',`${header('抓鬼')}
      <div class="ghHero">${icon}<h2>${round>1?'第 '+round+' 轮 · 重新定鬼':'谁是今晚的鬼？'}</h2><p>每人摇一颗，摇中鬼点的全是鬼。<br>没人中就自动重摇，找到鬼后随机选先手。</p></div>
      <div class="panel">${step('ghPlayers','玩家人数',12,players,2)}${option('ghSound','摇骰音效',sound)}</div>
      <div><strong>选一个鬼点</strong><div class="ghFaces">${range(6).map(v=>`<button data-point="${v}" aria-label="${v} 点" aria-pressed="false">${die(v)}</button>`).join('')}</div></div>
      ${rules}<button class="cta" id="ghStart" disabled>先选择鬼点</button>`)
    get('#ghBack').onclick=back
    const buttons=root.querySelectorAll('[data-point]'),start=get('#ghStart')
    let point
    buttons.forEach(b=>b.onclick=()=>{
      point=+b.dataset.point
      buttons.forEach(el=>el.setAttribute('aria-pressed',el===b))
      start.disabled=false
      start.textContent='鬼点 '+point+' · 全桌摇骰'
    })
    start.onclick=()=>{
      players=+get('#ghPlayers').value
      sound=get('#ghSound').checked
      try{localStorage.setItem(prefs,JSON.stringify({players,sound}))}catch{}
      state={round,players,sound,point,attempt:0,passed:0,actor:null}
      setActive(true)
      findGhosts()
    }
  }
  function findGhosts(){
    state.attempt++
    state.group=range(players).map(roll)
    state.ghosts=range(players).filter(i=>state.group[i-1]===state.point)
    if(state.ghosts.length)state.first=1+Math.floor(Math.random()*players)
    animate()
  }
  function animate(){
    save()
    rattle(sound)
    const moving=!reduced()
    render(moving)
    if(moving)settle(get('.frame'),()=>render())
  }
  function render(moving=false){
    clearTimeout(timer)
    if(!state.actor)group(moving)
    else solo(moving)
    if(!moving&&state.ghosts.length)addReplay(root,()=>{
      state={players,sound,point:state.point,round:state.round+1,attempt:0,passed:0,actor:null}
      findGhosts()
    },'沿用当前鬼点和人数，全桌重新摇骰抓鬼。')
    get('#ghBack').onclick=back
  }
  function group(moving){
    const {point,attempt,group,ghosts,first}=state
    const found=ghosts.length>0
    const seats=group.map((v,i)=>`<div class="ghSeat ${!moving&&v===point?'ghHit':''}">
      <span>${i+1} 号</span><div class="ghDie" style="--spin:${i%2?-1:1};--lag:${i%5*20}ms">${moving?cube(v):die(v)}</div>
      <small>${!moving&&v===point?'鬼':'　'}</small></div>`).join('')
    page('ghostGroup',`${header('全桌抓鬼')}
      <div class="ghBand"><span>第 ${attempt} 次</span><strong>鬼点 ${die(point)}</strong></div>
      <div class="ghGrid" style="--cols:${players===4?2:players<=3?players:players<=6||players===9?3:4}">${seats}</div>
      <div aria-live="polite"><h2 class="ghGold">${moving?'寻找鬼点…':found?'抓到 '+ghosts.length+' 个鬼':'没人摇中'}</h2>
      <p>${moving?'全桌一起摇':found?ids(ghosts)+' 是鬼':'即将自动重摇'}</p></div>
      <button id="ghFirst" class="cta" ${moving||!found?'disabled':''}>${!moving&&found?'随机先手 · '+first+' 号开始':'摇骰中…'}</button>`)
    if(!moving&&!found&&!document.hidden)timer=setTimeout(findGhosts,1200)
    if(!moving&&found)get('#ghFirst').onclick=()=>{
      state.actor=first
      state.streak=0
      save()
      render()
    }
  }
  function solo(moving){
    const {point,ghosts,actor,dice,passed,round,streak}=state
    const result=dice?ghostResult(state):null
    const next=actor%players+1,done=result?.pass&&passed===players-1
    const passedNow=passed+Number(!moving&&!!result?.pass)
    const band=`<div class="ghBand"><strong>鬼点 ${die(point)}</strong><span>${icon}${ids(ghosts)}</span></div>`
    const faces=dice?dice.map((v,i)=>`<div class="ghDie ${!moving&&point===v?'ghMarked':''}" style="--spin:${i?-1:1};--lag:${i*64}ms">${moving?cube(v):die(v)}</div>`).join(''):icon
    let caption=moving?'摇骰中…':'点下方按钮摇两颗骰子',info=rules,label=actor+' 号摇骰'
    if(result){
      caption='合计 '+result.sum+' 点'
      if(result.pass){
        info=`<div class="ghRules"><h2 class="ghGold">${done?'全员过关！':actor+' 号过关'}</h2><p>这手没人喝，${done?'本轮结束。':'轮到 '+next+' 号。'}</p></div>`
        label=done?'下一轮 · 重新定鬼':next+' 号接着摇'
      }else{
        const drinks=result.counts.map((count,i)=>count?`<span>${i+1} 号喝 <strong>${count}</strong> 次</span>`:'').join('')
        info=`<div class="ghRules">${result.reasons.length?`<p>${result.reasons.join('　＋　')}</p>`:''}
          ${drinks?`<div class="ghDrinks">${drinks}</div>`:''}
          ${result.pair?'<strong class="ghKill">对子 · 口头点杀一人喝一次</strong>':''}</div>`
        label=actor+' 号继续摇'
      }
    }
    page('ghostSolo',`${header('抓鬼 · 第 '+round+' 轮')}${band}
      <div class="ghTurn"><div><h2>${actor} 号${streak?' · 第 '+streak+' 手':'先手'}</h2><small>已过 ${passedNow} / ${players} 人</small></div>
      <div class="ghProgress">${range(players).map(i=>`<span class="${i<=passedNow?'past':i===passed+1?'now':''}">${(state.first+i-2)%players+1}</span>`).join('')}</div></div>
      <div class="ghMat"><div>${faces}</div><span>${moving?'摇骰中…':caption}</span></div>
      <div class="ghOutcome ${moving?'ghPending':''} ${result?.counts.filter(Boolean).length>6?'ghMany':''}" aria-live="polite">${info}</div>
      <div><p>7 上家 · 8 下家 · 9 自己 · 对子点杀</p><button id="ghRoll" class="cta" ${moving?'disabled':''}>${moving?'摇骰中…':label}</button></div>`)
    get('#ghRoll').onclick=()=>{
      if(done)return setup(round+1)
      if(result?.pass){state.passed++;state.actor=next;state.streak=0}
      state.streak++
      state.dice=[roll(),roll()]
      animate()
    }
  }
  function back(){
    clearTimeout(timer)
    if(!state)return root.close()
    if(root.dataset.screen==='ghostExit')return render()
    page('ghostExit','<div class="sheet"><h2>结束本轮，回到设置？</h2><button class="cta" id="ghResume">继续本轮</button><button id="ghQuit">结束本轮</button></div>')
    get('#ghResume').onclick=()=>render()
    get('#ghQuit').onclick=()=>setup()
  }
  document.addEventListener('visibilitychange',()=>{
    if(root.open&&root.dataset.screen==='ghostGroup'&&!state.ghosts.length){
      if(document.hidden)clearTimeout(timer)
      else render()
    }
  })
  return {open,restore,back}
}
