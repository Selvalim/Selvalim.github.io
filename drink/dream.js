// Scores use base 15 so each rank is compared only after all higher priorities.
function dreamBest(hand,common){
  let best
  for(let id=0;id<52;id++){
    if(id===hand||id===common)continue
    const ids=[hand,common,id]
    const [a,b,c]=ids.map(n=>n%13===0?14:n%13+1).sort((x,y)=>y-x)
    const flush=ids.every(n=>Math.floor(n/13)===Math.floor(hand/13))
    const straight=a===14&&b===3&&c===2?3:a===b+1&&b===c+1?a:0
    const kind=a===c?5:flush&&straight?4:flush?3:straight?2:a===b||b===c?1:0
    const ranks=kind===4||kind===2?[straight]:kind===1?[b,a===b?c:a]:[a,b,c]
    const score=ranks.reduce((s,r)=>s*15+r,kind)*15**(3-ranks.length)
    if(!best||score>best.score)best={score,id,name:['散牌','对子','顺子','金花','顺金','豹子'][kind]}
  }
  return best
}

function createDream({root,get,page,wake,cards,shuffled}){
  const key='drink.dream.v1',peek=createPrivatePeek(root)
  let game
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(game))}catch{}
  }
  function open(count){
    if(root.open)return
    if(!game)try{
      const data=JSON.parse(sessionStorage.getItem(key))
      const {hands,common,pile,bank,views}=data
      const targets=data.targets??(data.target==null?[]:[data.target])
      const ids=[...hands,common,...pile]
      const seat=i=>Number.isInteger(i)&&i>=0&&i<hands.length
      if(hands.length>=2&&hands.length<=12&&seat(bank)&&Array.isArray(targets)&&new Set(targets).size===targets.length&&targets.every(i=>seat(i)&&i!==bank)&&
        new Set(ids).size===ids.length&&ids.every(i=>Number.isInteger(i)&&cards[i])&&
        views.length===hands.length&&views.every(v=>Number.isInteger(v)&&v>=0))game={hands,common,pile,bank,views,turn:data.turn,targets}
    }catch{}
    root.dataset.variant='dream'
    root.setAttribute('aria-label','梦幻金花')
    root.showModal()
    if(!game)setup(count>=2&&count<=12?count:4)
    else if(game.targets.length)result()
    else board()
    wake()
  }
  function start(n,bank){
    const pile=shuffled().deck
    game={bank,hands:pile.splice(0,n),common:pile.pop(),pile,views:Array(n).fill(0),turn:1,targets:[]}
    save()
    board()
  }
  function setup(n,bank=0){
    const options=(length,label,offset)=>Array.from({length},(_,i)=>`<option value="${i+offset}">${i+offset} ${label}</option>`).join('')
    page('dreamSetup','梦幻金花',`
      <div class="dealFan"><img src="cards/Hq.svg" alt=""><img src="cards/pal.svg" alt=""><img src="cards/Hk.svg" alt=""></div>
      <div><h1>一张手牌，一张公牌</h1><p>系统脑补第三张，组成最大牌型</p></div>
      <div class="dealSettings">
        <label>玩家人数<select id="dmCount">${options(11,'人',2)}</select></label>
        <label>庄家<select id="dmBank"></select></label>
      </div>
      <p>庄家可同时开多人，同大小庄家赢</p>
      <button id="dmStart" class="pMain">${game?'重新发牌':'洗牌开局'}</button>`)
    get('#pBack').textContent=game?'‹ 牌桌':'‹ 游戏库'
    const count=get('#dmCount'),dealer=get('#dmBank')
    count.value=n
    count.onchange=()=>{
      const current=+dealer.value||bank+1
      dealer.innerHTML=options(+count.value,'号',1)
      dealer.value=Math.min(current,+count.value)
    }
    count.onchange()
    get('#dmStart').onclick=()=>start(+count.value,dealer.value-1)
  }
  function face(id,label){
    return `<span><img src="${cards[id].src}" alt="${cards[id].name}" draggable="false">${label}</span>`
  }
  function trio(i,best){
    return `<div class="dmTrio">${face(game.hands[i],'手牌')}${face(game.common,'公牌')}${face(best.id,'脑补')}</div>`
  }
  function show(i,{mask,button,x,y}){
    const rect=root.getBoundingClientRect(),wide=rect.width>rect.height
    const best=dreamBest(game.hands[i],game.common)
    mask.className='dealMask dmPeek '+(wide?(x<rect.left+rect.width/2?'right':'left'):(y<rect.top+rect.height/2?'bottom':'top'))
    mask.innerHTML=`<section><strong>${i+1} 号 · ${best.name}</strong>${trio(i,best)}<small>松手收牌</small></section>`
    root.append(mask)
    button.querySelector('small').textContent='已看 '+(++game.views[i])+' 次'
    button.classList.toggle('again',game.views[i]>1)
    save()
  }
  function replay(){
    addReplay(root,()=>start(game.hands.length,game.bank),'保留庄家，重新洗牌并给所有人发牌。')
    get('#pBack').textContent='‹ 游戏库'
  }
  function board(){
    const {hands,bank,common,views,turn}=game,n=hands.length
    page('dreamTable','梦幻金花',`
      <div class="dmCenter"><div>第 ${turn} 轮<strong>${bank+1} 号庄家</strong></div>
        <div class="dmCommon">${face(common,'公牌')}</div>
        <button id="dmSettings">设置</button>
      </div>
      <div class="dealSeats" style="--cols:${n<=4?2:3};--wide:${Math.min(n,3)}">
        ${views.map((v,i)=>`<button class="${v>1?'again':''} ${i===bank?'dmDealer':''}"><span><b>${i===bank?'庄 · ':''}${i+1}</b><small>${v?'已看 '+v+' 次':'未查看'}</small></span></button>`).join('')}
      </div>
      <div class="dmActions"><div><strong>长按号码私看</strong><small>松手收起 · 自动补牌</small></div><button id="dmOpen" class="pMain">庄家开牌</button></div>`)
    replay()
    get('#dmSettings').onclick=()=>setup(n,bank)
    get('.dealSeats').querySelectorAll('button').forEach((btn,i)=>peek.bind(btn,press=>show(i,press)))
    get('#dmOpen').onclick=choose
  }
  function choose(){
    const dialog=document.createElement('dialog')
    dialog.className='replayConfirm dealConfirm dmChoose'
    dialog.innerHTML=`<form method="dialog"><h2>${game.bank+1} 号庄家开谁？</h2>
      <div class="dmSelect"><span>可多选 · 再点取消</span><button type="button" id="dmAll">全选</button></div>
      <div class="dealChoices">${game.hands.map((_,i)=>`<button type="button" aria-pressed="false" ${i===game.bank?'disabled':''}>${i===game.bank?'庄':i+1}</button>`).join('')}</div>
      <button value="cancel" autofocus>取消</button>
      <button value="reveal" disabled>确认开牌</button></form>`
    const selected=new Set(),all=dialog.querySelector('#dmAll'),confirm=dialog.querySelector('[value=reveal]')
    const seats=dialog.querySelectorAll('.dealChoices button')
    function update(){
      seats.forEach((button,i)=>button.setAttribute('aria-pressed',selected.has(i)))
      all.textContent=selected.size===seats.length-1?'清空':'全选'
      confirm.disabled=!selected.size
      confirm.textContent=selected.size?'开牌 · '+selected.size+' 人':'确认开牌'
    }
    seats.forEach((button,i)=>{
      button.onclick=()=>{
        if(selected.has(i))selected.delete(i)
        else selected.add(i)
        update()
      }
    })
    all.onclick=()=>{
      if(selected.size===seats.length-1)selected.clear()
      else seats.forEach((button,i)=>{if(i!==game.bank)selected.add(i)})
      update()
    }
    dialog.onclose=()=>{
      dialog.remove()
      if(dialog.returnValue!=='reveal'||!selected.size||!root.open)return
      game.targets=[...selected].sort((a,b)=>a-b)
      save()
      result()
    }
    document.body.append(dialog)
    dialog.showModal()
  }
  function result(){
    const {hands,common,bank,targets}=game
    const dealer=dreamBest(hands[bank],common)
    const rivals=targets.map(i=>({i,best:dreamBest(hands[i],common)}))
    const wins=rivals.filter(({best})=>best.score<=dealer.score).length
    const multi=targets.length>1
    const title=multi?`庄家 ${wins} 胜 ${targets.length-wins} 负`:
      (dealer.score===rivals[0].best.score?'同大小，':'')+(wins?(bank+1)+' 号庄家赢':(targets[0]+1)+' 号赢')
    const rows=rivals.map(({i,best})=>{
      const won=best.score>dealer.score
      const verdict=won?'胜庄':best.score===dealer.score?'同大小 · 庄赢':'庄赢'
      return `<div class="dmHand ${won?'dmWinner':''}"><strong>${i+1} 号 · ${best.name} · ${verdict}</strong>${trio(i,best)}</div>`
    }).join('')
    page('dreamResult','梦幻金花',`
      <h1>${title}</h1>
      <div class="dmHand ${wins===targets.length?'dmWinner':''}"><strong>${bank+1} 号庄家 · ${dealer.name}</strong>${trio(bank,dealer)}</div>
      ${multi?`<div class="dmRivals" tabindex="0" aria-label="对手比牌结果">${rows}</div>`:rows}
      <div class="dmContinue"><p>${multi?'更换庄家、'+targets.length+' 位对手的手牌和公牌':'更换 '+(bank+1)+' 号、'+(targets[0]+1)+' 号手牌和公牌'}</p>
      <button id="dmNext" class="pMain">换牌 · 下一轮</button></div>`)
    replay()
    get('#dmNext').onclick=next
  }
  function next(){
    const {pile,hands,bank,targets,views}=game
    if(pile.length<targets.length+2){
      const held=new Set([...hands,game.common,...pile])
      pile.unshift(...shuffled().deck.filter(id=>!held.has(id)))
    }
    for(const i of [bank,...targets]){
      hands[i]=pile.pop()
      views[i]=0
    }
    game.common=pile.pop()
    game.targets=[]
    game.turn++
    save()
    board()
  }
  function back(view){
    if(peek.hide())return
    if(view==='dreamSetup'&&game)board()
    else root.close()
  }
  return {open,back}
}
