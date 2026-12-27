function createSnake({root,get,range,die,cube,settle,page,step,option,fullscreenButton,reduced,rattle,setActive}){
  const key='drink.snake.v1',prefs='drink.snake.settings'
  const roll=()=>1+Math.floor(Math.random()*6)
  const validCount=n=>Number.isInteger(n)&&n>=2&&n<=12
  let state,count=4,sound=true
  const header=()=>`<div class="bar"><button id="snBack">‹ ${state?'设置':'游戏库'}</button><h2>贪吃蛇</h2><div>${fullscreenButton()}</div></div>`
  function save(){
    try{
      if(state)sessionStorage.setItem(key,JSON.stringify(state))
      else sessionStorage.removeItem(key)
    }catch{}
  }
  function open(n){
    if(root.open)return
    try{
      const saved=JSON.parse(localStorage.getItem(prefs))
      if(validCount(saved?.count)){count=saved.count;sound=!!saved.sound}
    }catch{}
    if(validCount(n))count=n
    setup()
    root.showModal()
  }
  function restore(){
    try{
      const s=JSON.parse(sessionStorage.getItem(key))
      if(!validCount(s?.seats.length)||!s.seats[s.turn]||!s.chain.length||s.chain.length>60||
        ![...s.chain,...s.hand].every(v=>range(6).includes(v))||!Array.isArray(s.order))return
      state=s
      count=s.seats.length
      sound=s.sound
      root.showModal()
      setActive(true)
      board()
    }catch{}
  }
  // Fold the sequence back and forth, always keeping the original public die gold.
  function snake(chain,gold,preview=false){
    const finished=!preview&&state.order.length===count-1
    const cols=preview?5:Math.min(11,Math.max(3,Math.ceil(Math.sqrt(chain.length*(finished ? 0.8 : 2)))))
    const dots=chain.map((v,i)=>{
      const row=Math.floor(i/cols),col=i%cols
      return [30+(row%2?cols-1-col:col)*42,32+row*44]
    })
    const [x,y]=dots.at(-1)
    const tail=Math.floor((chain.length-1)/cols)%2?-1:1
    const path='M'+dots.join(' L')+' l'+tail*24+' -9'
    return `<svg class="snBody" viewBox="0 0 ${Math.min(cols,chain.length)*42+22} ${y+24}" role="img" aria-label="从蛇头到蛇尾 ${chain.join('、')}">
      <path d="${path}" fill="none" stroke="#24614b" stroke-width="21" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${path}" fill="none" stroke="#80cb78" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M13 35H3l-2 -4m2 4-2 4" stroke="#dc5360" fill="none" stroke-width="3"/>
      ${dots.map(([cx,cy],i)=>`<g transform="translate(${cx} ${cy})">
        <circle r="${i?18:20}" fill="${i===gold?'#ffdb79':i%2?'#c6ef8a':'#99e4a5'}" stroke="#24614b" stroke-width="2"/>
        <text y="8" font-size="23" font-weight="850" fill="#163f32" text-anchor="middle">${chain[i]}</text></g>`).join('')}
      ${[19,41].map(cx=>`<circle cx="${cx}" cy="14" r="8" fill="white" stroke="#24614b" stroke-width="2"/><circle cx="${cx-2}" cy="14" r="4" fill="#193c34"/>`).join('')}
    </svg>`
  }
  function setup(){
    state=null
    setActive(false)
    save()
    page('snakeSetup',header()+`
      <div class="snIntro">${snake([5,6,1,2,3],2,true)}
      <h2>谁先接完 5 颗骰子？</h2>
      <p>每回合重摇自己的剩余骰子，选一颗接上。<br>蛇头往前接，蛇尾往后接，6 和 1 相连。<br>接不上喝 1 份，清空就赢，其他人继续。</p></div>
      <div class="panel">${step('snCount','玩家人数',12,count,2)}${option('snSound','摇骰音效',sound)}</div>
      <button id="snStart" class="cta">摇公骰 · 开始接龙</button>`)
    get('#snBack').onclick=back
    get('#snStart').onclick=()=>{
      count=+get('#snCount').value
      sound=get('#snSound').checked
      try{localStorage.setItem(prefs,JSON.stringify({count,sound}))}catch{}
      start()
    }
  }
  function start(){
    state={seats:range(count).map(()=>({left:5,drinks:0})),chain:[roll()],gold:0,turn:0,hand:[],order:[],sound}
    setActive(true)
    rattle(sound)
    save()
    board()
  }
  const ends=()=>[(state.chain[0]+4)%6+1,state.chain.at(-1)%6+1]
  function next(){
    do{state.turn=(state.turn+1)%count}while(!state.seats[state.turn].left)
    state.hand=[]
    save()
    board()
  }
  function shake(){
    const seat=state.seats[state.turn]
    state.hand=range(seat.left).map(roll).sort((a,b)=>a-b)
    if(!state.hand.some(v=>ends().includes(v)))seat.drinks++
    save()
    rattle(sound)
    if(reduced())return board()
    board(true)
    settle(get('.snHand'),()=>board())
  }
  function join(side){
    const v=ends()[side]
    if(!state.hand.includes(v))return
    if(side)state.chain.push(v)
    else{state.chain.unshift(v);state.gold++}
    const seat=state.seats[state.turn]
    state.last={turn:state.turn,side,v}
    if(!--seat.left)state.order.push(state.turn)
    next()
  }
  const stockDie=`<svg viewBox="0 0 18 18" aria-hidden="true">
    <rect x="1" y="1" width="16" height="16" rx="4" fill="#fffdf6" stroke="#245648" stroke-width="1.6"/>
    <g fill="#245648"><circle cx="5.4" cy="5.4" r="1.8"/><circle cx="9" cy="9" r="1.8"/><circle cx="12.6" cy="12.6" r="1.8"/></g></svg>`
  const beer=`<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="#633c23" stroke-width="2.2" stroke-linejoin="round">
    <path d="M22 12h4q8 0 2 10l-6 2"/>
    <path fill="#ffbe40" d="M4 9h20l-1 17q0 4-4 4H9q-4 0-4-4Z"/>
    <path d="M10 16v9m7-9v9" stroke="white" stroke-linecap="round"/>
    <path fill="#fffdf6" d="M5 13C0 13 0 5 7 6Q11-2 17 4Q23 2 25 8Q28 16 19 12Q13 16 10 12Z"/></svg>`
  function board(rolling=false){
    const {seats,turn,order,chain,gold,hand,last}=state
    const done=order.length===count-1,targets=ends(),ready=!hand.length
    const can=v=>!rolling&&hand.includes(v)&&targets.includes(v)
    const miss=!ready&&!hand.some(v=>targets.includes(v))
    const both=can(targets[0])&&targets[0]===targets[1]
    const nextSeat=range(count).map(i=>(turn+i)%count).find(i=>seats[i].left)
    const note=!last?'金色是公骰 · 1 和 6 相连':`${last.turn+1} 号接了蛇${last.side?'尾':'头'} ${last.v} 点`+(!seats[last.turn].left?' · 第 '+order.length+' 名！':'')
    const label=done?`${turn+1} 号最后留下`:rolling?`${turn+1} 号摇骰中…`:miss?`${turn+1} 号接不上 · 喝 1 份`:ready?`轮到 ${turn+1} 号`:both?'两端都能接，选一端':`${turn+1} 号 · 点亮起的骰子`
    const ids=done?[...order,turn]:seats.map((_,i)=>i)
    page('snakeTable',header()+`
      <div class="snSeats" style="--cols:${Math.min(4,count)}">${ids.map(i=>{
        const rank=order.indexOf(i)+1
        const {left,drinks}=seats[i]
        return `<div class="${i===turn?'current':rank?'won':''}">
          <b>${i+1}号</b><span class="snBeer" role="img" aria-label="喝 ${drinks} 份">${beer}${drinks}</span>
          <div class="snStock" role="img" aria-label="剩 ${left} 颗骰子${rank?'，第 '+rank+' 名':done?'，最后':''}">
            ${rank?'第 '+rank+' 名':stockDie.repeat(left)}
          </div></div>`
      }).join('')}</div>
      <section class="snTrack"><div><b>蛇身 · ${chain.length} 颗</b><span>公骰 ${chain[gold]} 点</span></div>${chain.length===1?`<div class="snMeadow">${snake(chain,gold)}</div>`:snake(chain,gold)}
      ${done?'':`<div class="snEnds">${targets.map((v,i)=>`<button data-end="${i}" ${can(v)?'':'disabled'}>蛇${i?'尾':'头'}接 ${die(v)}</button>`).join('')}</div>`}</section>
      <section class="snAction ${done?'finished':''}" aria-live="polite"><h2 class="${miss?'snMiss':''}">${label}</h2>
      <p>${done?'第 1 名 · '+(order[0]+1)+' 号，全部名次见上方':rolling?'每次只接一颗':miss?'手骰不变，下一位继续':ready?note:both?'点上方蛇头或蛇尾接上':'选一颗接龙，其他骰子留到下回合'}</p>
      ${done?'':`<div class="snHand ${rolling?'rolling':''}"><div class="snRack" style="--n:${seats[turn].left}">${(ready?range(seats[turn].left):hand).map(v=>ready?'<span>?</span>':`<button data-face="${v}" ${can(v)&&!both?'':'disabled'}>${rolling?cube(v):die(v)}</button>`).join('')}</div></div>`}
      ${done||ready||miss?`<button class="cta" id="snGo" ${rolling?'disabled':''}>${rolling?'摇骰中…':done?'再来一局':miss?'下一位 · '+(nextSeat+1)+' 号':turn+1+' 号 · 摇 '+seats[turn].left+' 颗'}</button>`:
      `<div class="snHint">${rolling?'摇骰中…':both?'↑ 选择接龙方向':'也可以直接点蛇头或蛇尾'}</div>`}</section>`)
    get('#snBack').onclick=back
    if(!done)addReplay(root,start)
    if(get('#snGo'))get('#snGo').onclick=done?start:miss?next:shake
    root.querySelectorAll('[data-end]').forEach(b=>b.onclick=()=>join(+b.dataset.end))
    root.querySelectorAll('[data-face]').forEach(b=>b.onclick=()=>join(targets.indexOf(+b.dataset.face)))
  }
  function back(){
    if(!state)return root.close()
    if(root.dataset.screen==='snakeExit')return board()
    if(state.order.length===count-1)return setup()
    page('snakeExit','<div class="sheet"><h2>结束接龙并返回设置？</h2><button class="cta" id="snStay">继续本局</button><button id="snQuit">返回设置</button></div>')
    get('#snStay').onclick=()=>board()
    get('#snQuit').onclick=setup
  }
  return {open,restore,back}
}
