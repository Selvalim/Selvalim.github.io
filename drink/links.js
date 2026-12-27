function createLinks({root,get,page,wake,reduced,cards,shuffled}){
  const key='drink.links.v1'
  let game
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(game))}catch{}
  }
  function open(){
    if(root.open)return
    if(!game)try{
      const {deck,moves,local,lastLocal}=JSON.parse(sessionStorage.getItem(key))
      if(Array.isArray(deck)&&deck.length===52&&new Set(deck).size===52&&deck.every(i=>Number.isInteger(i)&&cards[i])&&
        Array.isArray(moves)&&moves.length<=43&&moves.every(i=>Number.isInteger(i)&&i>=0&&i<9))game={deck,moves,local:!!local,lastLocal:!!lastLocal}
    }catch{}
    root.dataset.variant='links'
    root.setAttribute('aria-label','连连看')
    root.showModal()
    if(game)board()
    else start()
    wake()
  }
  function start(){
    game={deck:shuffled().deck,moves:[],local:game?.local??false,lastLocal:false}
    save()
    board()
  }
  function board(){
    const {deck,moves}=game
    const table=deck.slice(0,9)
    let previous
    moves.forEach((slot,i)=>{
      previous=table[slot]
      table[slot]=deck[9+i]
    })
    page('links','连连看',`
      <div class="llModes"><button id="llAll">全场 8 线</button><button id="llLocal">只算落点</button></div>
      <div class="llBar"><span><img src="cards/pal.svg" alt="">剩余 <b id="llLeft"></b> 张</span><span id="llMove"></span></div>
      <div class="llStage"><div class="llGrid">
        ${table.map(id=>`<button><img src="${cards[id].src}" alt="${cards[id].name}" draggable="false"></button>`).join('')}
        <svg viewBox="0 0 300 400" aria-hidden="true"></svg>
      </div></div>
      <div class="llPanel"><div class="llScore" aria-live="polite"></div><div class="llDetails"></div></div>
      <button class="pMain" id="llAgain" hidden>重新洗牌 · 再来一局</button>`)
    get('#pBack').textContent='‹ 游戏库'
    get('#llAgain').onclick=start
    addReplay(root,start,'重新洗牌，摆出九张新明牌。')
    const grid=get('.llGrid'),buttons=grid.querySelectorAll('button'),svg=get('.llGrid svg')
    function lockModes(locked){
      get('#llAll').disabled=get('#llLocal').disabled=locked
    }
    function mode(local){
      game.local=local
      get('#llAll').setAttribute('aria-pressed',!local)
      get('#llLocal').setAttribute('aria-pressed',local)
      if(!moves.length)render()
      else if(moves.length<43)get('#llMove').textContent=local!==game.lastLocal?'下一手生效':lastMove()
      save()
    }
    get('#llAll').onclick=()=>mode(false)
    get('#llLocal').onclick=()=>mode(true)
    const lastMove=()=>`第 ${moves.length} 手 · ${cards[previous].symbol} → ${cards[table[moves.at(-1)]].symbol}`
    function render(animate=false){
      const count=moves.length,slot=moves.at(-1),done=count===43
      buttons.forEach((button,i)=>{
        button.disabled=done
        button.classList.toggle('llNew',i===slot)
        button.setAttribute('aria-label',`第 ${Math.floor(i/3)+1} 行第 ${i%3+1} 列，${cards[table[i]].name}${done?'':'，点击覆盖'}`)
      })
      get('#llLeft').textContent=43-count
      lockModes(done)
      get('#llMove').textContent=!count?(game.local?'只算落点':'全场 8 线'):game.local!==game.lastLocal?'下一手生效':lastMove()
      get('#llAgain').hidden=!done
      const hits=count?linkHits(table,slot,game.lastLocal):[]
      const centerBonus=game.lastLocal&&slot===4&&!hits.length
      const points=hits.reduce((n,h)=>n+h.points,0)
      const score=get('.llScore'),details=get('.llDetails')
      score.innerHTML=`<strong class="${points?'llPenalty':''}">${!count?'选一张牌覆盖':points?'本手喝 '+points+' 份':centerBonus?'其余人各喝 1 份':'安全过关'}</strong><span>${done?'本副已发完':hits.length?hits.length+' 条线命中':centerBonus?'中心安全':'横 · 竖 · 斜'}</span>`
      details.innerHTML=hits.length?hits.map(h=>`<button aria-pressed="false"><i style="--line:${h.color}"></i>${h.name} · ${h.label} +${h.points}</button>`).join(''):
        centerBonus?'中心四条线都没命中，出牌人免喝':count?(done?'最后一手没有命中':'没有命中，下一位点牌继续'):game.local?'只看经过落点的线，中心安全则其余人各喝 1 份':'同花、顺子、对子各 1 份，每手重算全场'
      details.scrollLeft=0
      if(hits.length&&details.scrollWidth>details.clientWidth)score.querySelector('span').textContent+= ' · 滑看 ›'
      const xy=i=>[50+100*(i%3),(Math.floor(i/3)+.5)*400/3]
      svg.innerHTML=hits.map(h=>{
        const [x,y]=xy(h.slots[0]),[u,v]=xy(h.slots[2])
        return `<g fill="${h.color}"><path d="M${x} ${y}L${u} ${v}" stroke="${h.color}" pathLength="1"/><circle cx="${x}" cy="${y}" r="6"/><circle cx="${u}" cy="${v}" r="6"/></g>`
      }).join('')
      svg.classList.toggle('llDraw',animate)
      details.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
        const isolate=b.getAttribute('aria-pressed')!=='true'
        details.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',isolate&&el===b))
        svg.querySelectorAll('g').forEach((line,j)=>line.classList.toggle('dim',isolate&&i!==j))
      })
    }
    buttons.forEach((button,i)=>button.onclick=()=>{
      if(moves.length>=43)return
      game.lastLocal=game.local
      previous=table[i]
      table[i]=deck[9+moves.length]
      moves.push(i)
      save()
      const img=button.querySelector('img')
      const old=img.cloneNode()
      old.alt=''
      img.src=cards[table[i]].src
      img.alt=cards[table[i]].name
      if(reduced())return render()
      button.prepend(old)
      lockModes(true)
      buttons.forEach(b=>b.disabled=true)
      svg.replaceChildren()
      img.classList.add('llFlip')
      setTimeout(()=>{
        if(!grid.isConnected||!root.open)return
        old.remove()
        img.classList.remove('llFlip')
        render(true)
      },360)
    })
    mode(game.local)
    if(moves.length)render()
  }
  return {open}
}

function linkHits(table,slot,local){
  const lines=[
    ['上横',[0,1,2],'#e74e60'],['中横',[3,4,5],'#d66b14'],['下横',[6,7,8],'#0a9673'],
    ['左竖',[0,3,6],'#197ec1'],['中竖',[1,4,7],'#8151ce'],['右竖',[2,5,8],'#b93f91'],
    ['左上 ↘',[0,4,8],'#158c9e'],['右上 ↙',[2,4,6],'#955236']
  ]
  const hits=[]
  for(const [name,slots,color] of lines){
    if(local&&!slots.includes(slot))continue
    const ids=slots.map(i=>table[i])
    const [a,b,c]=ids.map(id=>id%13+1).sort((x,y)=>x-y)
    const types=[]
    if(ids.every(id=>Math.floor(id/13)===Math.floor(ids[0]/13)))types.push('同花')
    if((b===a+1&&c===b+1)||(a===1&&b===12&&c===13))types.push('顺子')
    if(a===b||b===c)types.push('对子')
    if(types.length)hits.push({name,slots,color,label:types.length===2?'同花顺':types[0],points:types.length})
  }
  return hits
}
