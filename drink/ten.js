function createTen({root,get,page,wake,cards,shuffled}){
  const key='drink.ten.v1',peek=createPrivatePeek(root)
  let game
  const value=id=>cards[id].r>=10 ? 0.5 : cards[id].r+1
  const total=ids=>ids.reduce((sum,id)=>sum+value(id),0)
  const scoreText=s=>s===10.5?'十点半':s+' 点'+(s>10.5?' · 爆牌':'')
  const image=id=>`<img src="${cards[id].src}" alt="${cards[id].name}" draggable="false">`
  function hand(i){
    const ids=[game.deck[i]]
    game.awards.forEach((seat,j)=>{if(seat===i)ids.push(game.deck[game.n+j])})
    return ids
  }
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(game))}catch{}
  }
  function open(count){
    if(root.open)return
    if(!game)try{
      const data=JSON.parse(sessionStorage.getItem(key))
      const {deck,n,limit,awards,views}=data
      if(Number.isInteger(n)&&n>=2&&n<=12&&Number.isInteger(limit)&&limit>=1&&limit<=52-n&&
        deck.length===52&&new Set(deck).size===52&&deck.every(id=>Number.isInteger(id)&&cards[id])&&
        awards.length<=limit&&awards.every(i=>Number.isInteger(i)&&i>=-1&&i<n)&&
        views.length===n&&views.every(v=>Number.isInteger(v)&&v>=0))game=data
    }catch{}
    root.dataset.variant='ten'
    root.setAttribute('aria-label','十点半')
    root.showModal()
    if(game)resume()
    else setup(count>=2&&count<=12?count:4)
    wake()
  }
  function resume(){
    if(game.finished)results()
    else board()
  }
  function start(n,limit){
    game={n,limit,deck:shuffled().deck,awards:[],views:Array(n).fill(0),started:false,finished:false}
    save()
    board()
  }
  function setup(n,limit=n){
    const choices=(min,max,unit)=>Array.from({length:max-min+1},(_,j)=>`<option value="${j+min}">${j+min} ${unit}</option>`).join('')
    page('tenSetup','十点半',`
      <div class="dealFan"><img src="cards/H10.svg" alt=""><img src="cards/pal.svg" alt=""><img src="cards/Sj.svg" alt=""></div>
      <div class="tenIntro"><h1>凑到十点半</h1><p>每人一张暗牌，公牌逐张竞拍</p></div>
      <div class="dealSettings">
        <label>玩家人数<select id="tenN">${choices(2,12,'人')}</select></label>
        <label>公牌张数<select id="tenLimit"></select></label>
      </div>
      <p>A 算 1 点，J、Q、K 各半点<br>超过十点半爆牌，没爆的比谁更接近</p>
      <button class="pMain" id="tenStart">${game?'重新发牌':'洗牌开局'}</button>`)
    get('#pBack').textContent=game?'‹ 牌桌':'‹ 游戏库'
    const people=get('#tenN'),amount=get('#tenLimit')
    people.value=n
    function update(){
      const next=+people.value
      limit=limit===n?next:Math.min(limit,52-next)
      n=next
      amount.innerHTML=choices(1,52-n,'张')
      amount.value=limit
    }
    people.onchange=update
    amount.onchange=()=>{limit=+amount.value}
    update()
    get('#tenStart').onclick=()=>start(n,limit)
  }
  function header(){
    get('#pBack').textContent='‹ 游戏库'
    addReplay(root,()=>start(game.n,game.limit),'重新洗牌，清空所有公牌归属和查看次数。')
    get('#tenSettings').onclick=()=>setup(game.n,game.limit)
  }
  function privateHand(i,{mask,x,y,button}){
    const ids=hand(i),score=total(ids),r=root.getBoundingClientRect()
    mask.className='dealMask tenPeek '+(r.width>r.height?(x<r.left+r.width/2?'right':'left'):(y<r.top+r.height/2?'bottom':'top'))
    mask.innerHTML=`<section><strong>${i+1} 号 · ${scoreText(score)}</strong><div>${ids.map(image).join('')}</div><small>首张为暗牌 · 松手收起</small></section>`
    root.append(mask)
    const grid=mask.querySelector('div')
    let best=0
    for(let cols=1;cols<=ids.length;cols++){
      best=Math.max(best,Math.min(grid.clientWidth/cols,grid.clientHeight/Math.ceil(ids.length/cols)*5/7))
    }
    grid.style.setProperty('--card',Math.floor(best)+'px')
    const v=++game.views[i]
    button.querySelector('small').textContent='已看 '+v+' 次'
    button.classList.toggle('again',v>1)
    save()
  }
  function board(flip=false){
    const {n,deck,limit,awards,started,views}=game
    const j=awards.length,done=j===limit,active=started&&!done
    const id=deck[n+j],last=awards[j-1]
    const note=j?cards[deck[n+j-1]].symbol+' '+(last===-1?'流拍':'归 '+(last+1)+' 号'):'长按号码私看'
    const seats=views.map((v,i)=>{
      const ids=hand(i),exact=total(ids)===10.5
      return `<button class="${v>1?'again':''} ${exact?'tenExact':''}" aria-pressed="false">
        <span><b>${i+1}</b><em>${exact?'★ 十点半':ids.length+' 张'}</em><small>${v?'已看 '+v+' 次':'未查看'}</small></span></button>`
    }).join('')
    page('tenBoard','十点半',`
      <div class="tenLot">
        <div><small>公牌</small><strong>${Math.min(j+1,limit)} / ${limit}</strong><button id="tenSettings">设置</button></div>
        <div class="tenFace ${flip?'tenFlip':''}">${active?image(id):done?'<b>✓</b>':'<img src="cards/pal.svg" alt="待翻公牌">'}</div>
        <div><strong>${active?value(id)+' 点':done?'已发完':'先看牌'}</strong><span>${note}</span>${j?'<button id="tenUndo">撤回</button>':''}</div>
      </div>
      <div class="dealSeats" style="--cols:${n<=4?2:3};--wide:3">${seats}</div>
      <div class="tenActions"><p id="tenTip">${active?'轻点选得主 · 长按私看':done?'可撤回上一张，确认后公开所有手牌':'长按号码看暗牌，松手收起'}</p>
        <div>${active?'<button id="tenPass" aria-pressed="false">流拍</button>':''}
        <button class="pMain" id="tenGo" ${active?'disabled':''}>${active?'请选择得主':done?'全亮结算':'翻第一张公牌'}</button></div>
      </div>`)
    header()
    let selected=null
    const go=get('#tenGo'),buttons=get('.dealSeats').querySelectorAll('button')
    function choose(seat){
      selected=selected===seat?null:seat
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',i===selected))
      get('#tenPass').setAttribute('aria-pressed',selected===-1)
      go.disabled=selected===null
      go.textContent=selected===null?'请选择得主':selected===-1?'确认流拍':'发给 '+(selected+1)+' 号'
    }
    buttons.forEach((button,i)=>{
      const tap=()=>choose(i)
      peek.bind(button,press=>privateHand(i,press),active?tap:null)
      if(active)button.onclick=e=>{if(e.detail===0)tap()}
    })
    if(active)get('#tenPass').onclick=()=>choose(-1)
    if(j)get('#tenUndo').onclick=()=>{
      awards.pop()
      save()
      board()
    }
    go.onclick=()=>{
      if(done){
        game.finished=true
        save()
        results()
        return
      }
      if(active){
        if(selected===null)return
        awards.push(selected)
      }else game.started=true
      save()
      board(awards.length<limit)
    }
  }
  function results(){
    const {n,limit,awards}=game
    const rows=Array.from({length:n},(_,i)=>{
      const ids=hand(i)
      return {i,ids,score:total(ids)}
    }).sort((a,b)=>(a.score>10.5)-(b.score>10.5)||(a.score>10.5?a.score-b.score:b.score-a.score))
    const top=rows[0].score
    const winners=rows.filter(r=>r.score===top&&top<=10.5)
    const title=!winners.length?'全员爆牌':winners.length===1?winners[0].i+1+' 号获胜':winners.length+' 人并列第一'
    page('tenResults','十点半',`
      <div class="tenSummary"><div><h1>${title}</h1><small>公牌 ${limit} 张 · 流拍 ${awards.filter(i=>i===-1).length} 张</small></div><button id="tenSettings">设置</button></div>
      <div class="tenRanks">${rows.map(({i,ids,score})=>{
        const win=score===top&&score<=10.5
        return `<section class="${win?'tenWin':''} ${score>10.5?'tenBust':''}"><strong>${i+1} 号 <span>${win?'★ ':''}${scoreText(score)}</span></strong><div>${ids.map(image).join('')}</div></section>`
      }).join('')}</div>
      <button id="tenAgain" class="pMain">再来一局</button>`)
    header()
    get('#tenAgain').onclick=()=>start(n,limit)
  }
  function back(view){
    if(peek.hide())return
    if(view==='tenSetup'&&game)resume()
    else root.close()
  }
  return {open,back}
}
