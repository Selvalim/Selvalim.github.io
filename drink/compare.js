function createCompare({root,get,page,wake,cards,shuffled,die,cube,settle,reduced,rattle}){
  let game,playingCards,title,unit,key
  const range=n=>Array.from({length:n},(_,i)=>i)
  const points=id=>playingCards?(cards[id].r===0?14:cards[id].r+1):id
  // The deck order is spades, hearts, clubs, diamonds.
  const strength=id=>points(id)*4+(playingCards?3-Math.floor(id/13):0)
  const total=hand=>hand.reduce((sum,id)=>sum+points(id),0)
  function order(a,b){
    const sign=game.high?1:-1
    if(game.sum)return sign*(total(b)-total(a))
    for(let i=0;i<a.length;i++){
      const diff=strength(b[i])-strength(a[i])
      if(diff)return sign*diff
    }
    return 0
  }
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(game))}catch{}
  }
  function open(count,useCards){
    if(root.open)return
    playingCards=useCards
    title=useCards?'抽牌比大小':'骰子比大小'
    unit=useCards?'张':'颗'
    key='drink.compare.'+(useCards?'cards':'dice')+'.v1'
    game=null
    try{
      const saved=JSON.parse(sessionStorage.getItem(key))
      const {n,size,seats,hands,shown}=saved
      if(Number.isInteger(n)&&n>=2&&n<=12&&Number.isInteger(size)&&size>=1&&size<=(useCards?Math.floor(52/n):12)&&
        seats.length>=2&&new Set(seats).size===seats.length&&seats.every(i=>Number.isInteger(i)&&i>=0&&i<n)&&
        hands.length===seats.length&&hands.every(h=>h.length===size&&h.every(id=>Number.isInteger(id)&&(useCards?cards[id]:id>=1&&id<=6)))&&
        Number.isInteger(shown)&&shown>=0&&shown<=seats.length)game=saved
    }catch{}
    root.dataset.variant='compare'
    root.setAttribute('aria-label',title)
    root.showModal()
    if(game)board()
    else setup(count>=2&&count<=12?count:4)
    wake()
  }
  function setup(n,size=playingCards?1:3,high=true,sum=true){
    const options=(lo,hi,label)=>range(hi-lo+1).map(i=>`<option value="${lo+i}">${lo+i} ${label}</option>`).join('')
    const toggle=(id,a,b)=>`<div class="cmpModes" id="${id}"><button>${a}</button><button>${b}</button></div>`
    page('cmpSetup',title,`
      <div class="cmpArt" aria-hidden="true">${playingCards?'<img src="cards/C9.svg"><img src="cards/Ha.svg">':die(2)+die(6)}</div>
      <div class="cmpConfig">
        <div class="dealSettings">
          <label>玩家人数<select id="cmpN">${options(2,12,'人')}</select></label>
          <label>每人${playingCards?'抽牌':'摇骰'}<select id="cmpSize"></select></label>
        </div>
        ${toggle('cmpSide','比大','比小')}${toggle('cmpRule','总点数','逐个比')}
      </div>
      <p id="cmpHint"></p>
      <button id="cmpStart" class="pMain">${game?'重新开局':'开始比大小'}</button>`)
    get('#pBack').textContent=game?'‹ 本局':'‹ 游戏库'
    const people=get('#cmpN'),amount=get('#cmpSize')
    people.value=n
    function update(){
      n=+people.value
      const max=playingCards?Math.floor(52/n):12
      size=Math.min(max,+amount.value||size)
      amount.innerHTML=options(1,max,unit)
      amount.value=size
    }
    function modes(){
      for(const [name,first] of [['cmpSide',high],['cmpRule',sum]]){
        get('#'+name).querySelectorAll('button').forEach((button,i)=>{
          button.setAttribute('aria-pressed',first===(i===0))
          button.onclick=()=>{
            if(name==='cmpSide')high=i===0
            else sum=i===0
            modes()
          }
        })
      }
      const side=high?'大':'小'
      get('#cmpHint').innerHTML=(sum?'总点数最'+side+'的赢':'从最'+side+'的开始逐个比，先分出高低者定胜负')+
        (playingCards?(sum?' · A 算 14 点，J/Q/K 算 11/12/13':'<br>A 最大，同点按 ♠ ＞ ♥ ＞ ♣ ＞ ♦ 比'):'')+'<br>并列第一的玩家单独加赛'
    }
    people.onchange=update
    amount.onchange=()=>{size=+amount.value}
    update()
    modes()
    get('#cmpStart').onclick=()=>{
      game={n,size,high,sum}
      start()
    }
  }
  function start(seats=range(game.n),round=1){
    const {size,high}=game
    const deck=playingCards?shuffled().deck:null
    const hands=seats.map(()=>range(size).map(()=>playingCards?deck.pop():1+Math.floor(Math.random()*6))
      .sort((a,b)=>(high?1:-1)*(strength(b)-strength(a))))
    Object.assign(game,{seats,round,hands,shown:0})
    save()
    board()
  }
  function pieces(hand,moving){
    return hand.map(id=>playingCards?`<img src="${cards[id].src}" alt="${cards[id].name}" draggable="false">`:moving?cube(id):die(id)).join('')
  }
  function board(fresh=0){
    const {n,size,high,sum,round,seats,hands,shown}=game
    const done=shown===seats.length
    const ranked=range(shown).sort((a,b)=>order(hands[a],hands[b]))
    const leaders=ranked.filter(i=>order(hands[i],hands[ranked[0]])===0)
    const tie=done&&leaders.length>1
    const name=i=>(seats[i]+1)+' 号'
    const action=playingCards?'抽牌':'摇骰'
    const headline=done?(tie?leaders.length+' 人并列第一':name(leaders[0])+'获胜'):'轮到 '+name(shown)+action
    const orderList=done?ranked:range(shown).reverse()
    const rolling=fresh&&!playingCards&&!reduced()
    const rows=orderList.map(i=>{
      const lead=done&&!rolling&&leaders.includes(i)
      const h=hands[i]
      return `<section class="${lead?'cmpLead':''} ${fresh&&i>=shown-fresh?'cmpNew':''}">
        <strong>${lead?'★ ':''}${name(i)}<span>${sum?total(h)+' 点':playingCards?cards[h[0]].symbol+' 起':h[0]+' 点起'}</span></strong>
        <div class="cmpHand" style="--count:${Math.min(6,size)}">${pieces(h,rolling&&i>=shown-fresh)}</div>
      </section>`
    }).join('')
    const subtitle=done?(tie?'金色座位进入加赛':'已按本轮成绩排名'):`已完成 ${shown} / ${seats.length} 人`
    page('cmpBoard',title,`
      <div class="cmpInfo"><span>${round>1?'加赛 '+(round-1):n+' 人'} · 每人 ${size} ${unit} · ${sum?'总点数':'逐个'}比${high?'大':'小'}</span><button id="cmpChange">设置</button></div>
      <div class="cmpHeadline" aria-live="polite"><h1>${headline}</h1><small>${subtitle}</small></div>
      <div class="cmpRows ${playingCards?'cmpCards':'cmpDice'}">${rows||`<div class="cmpWaiting">
        <div class="cmpArt">${playingCards?'<img src="cards/pal.svg"><img src="cards/pal.svg">':die(3)+die(5)}</div>
        <p>${seats.map((_,i)=>name(i)).join(' · ')}</p></div>`}</div>
      <div class="cmpActions">${shown<seats.length-1?'<button id="cmpAll">全部'+action+'</button>':''}
        <button id="cmpGo" class="pMain">${done?(tie?'并列者加赛':'全员再来一局'):name(shown)+' '+action}</button></div>`)
    get('#pBack').textContent='‹ 游戏库'
    if(rolling){
      const actions=get('.cmpActions'),rows=get('.cmpRows')
      actions.querySelectorAll('button').forEach(b=>b.disabled=true)
      rows.classList.add('cmpRolling')
      settle(rows,()=>{
        rows.classList.remove('cmpRolling')
        if(done)for(const i of leaders){
          const winner=rows.children[orderList.indexOf(i)]
          winner.classList.add('cmpLead')
          winner.querySelector('strong').prepend('★ ')
        }
        actions.querySelectorAll('button').forEach(b=>b.disabled=false)
      })
    }
    get('#cmpChange').onclick=()=>setup(n,size,high,sum)
    addReplay(root,()=>start(),'清空本局成绩，所有玩家重新开始。')
    function reveal(count){
      if(!playingCards)rattle(true)
      game.shown+=count
      save()
      board(count)
    }
    if(get('#cmpAll'))get('#cmpAll').onclick=()=>reveal(seats.length-shown)
    get('#cmpGo').onclick=()=>{
      if(!done)reveal(1)
      else if(tie)start(leaders.map(i=>seats[i]),round+1)
      else start()
    }
  }
  function back(view){
    if(view==='cmpSetup'&&game)board()
    else root.close()
  }
  return {open,back}
}
