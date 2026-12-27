function createRoulette({root,get,page,wake,reduced,pour,die,cube,settle,rattle}){
  const key='drink.roulette.v1'
  let state
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}
  }
  function start(players,sound){
    state={players,sound,cups:Array(6).fill(0),turn:0,pick:null,last:''}
    save()
    board()
  }
  function open(count){
    if(root.open)return
    if(!state){
      try{
        const saved=JSON.parse(sessionStorage.getItem(key))
        if(saved?.cups?.length===6&&saved.cups.every(v=>Number.isInteger(v)&&v>=0&&v<=100)&&
          (saved.pick===null||Number.isInteger(saved.pick)&&saved.pick>=0&&saved.pick<6))state=saved
      }catch{}
    }
    root.dataset.variant='roulette'
    root.setAttribute('aria-label','俄罗斯轮盘赌')
    root.showModal()
    if(state)board()
    else start(count>=2?count:0,true)
    wake()
  }
  function player(){
    return state.players?(state.turn%state.players+1)+' 号玩家':'第 '+(state.turn+1)+' 手'
  }
  function complete(value){
    const i=state.pick
    if(i===null)return
    state.last=player()+' · '+(i+1)+' 号杯'+(value?'加了 '+pour.amount(value):'已清空')
    state.cups[i]=value
    state.turn++
    state.pick=null
    save()
    board()
  }
  function fill(){
    const i=state.pick
    pour.editor({title:(i+1)+' 号杯',caption:player()+' · 空杯加酒',minimum:1,
      summary:v=>v?'确认后换下一位':'请先倒入一些酒',leave:'‹ 轮盘',confirm:complete})
  }
  function board(moving=false){
    const {players,cups,pick,turn,sound}=state
    const ready=pick===null,filled=!ready&&cups[pick]>0
    const message=moving?'摇骰中…':ready?player()+'摇骰':(pick+1)+' 号杯 · '+(filled?'喝掉 '+pour.amount(cups[pick]):'空杯，加酒')
    const hint=moving?'等待骰子落定':ready?(state.last||'空杯加酒，有酒喝掉，确认后换人'):player()+(filled?' · 喝完后清空这只杯子':' · 长按倒酒或随机加酒')
    const button=moving?'摇骰中…':ready?'摇一摇':filled?'喝完了，清空换人':'给 '+(pick+1)+' 号杯加酒'
    const seats=cups.map((value,i)=>`<div class="rrSeat ${i===pick&&!moving?'rrActive':''}" style="--angle:${60*i}deg">
      <small>${i+1} 号杯</small>${pour.vessel(value)}<strong>${value?pour.amount(value):'空'}</strong>
    </div>`).join('')
    page('roulette','俄罗斯轮盘赌',`
      <div class="rrOptions">
        <select id="rrPlayers" aria-label="轮流人数" ${ready?'':'disabled'}><option value="0">自由轮流</option>
        ${Array.from({length:11},(_,i)=>`<option value="${i+2}">${i+2} 人轮流</option>`).join('')}</select>
        <span>${cups.filter(Boolean).length} / 6 杯有酒</span>
        <button id="rrAudio" aria-pressed="${sound}">音效${sound?'开':'关'}</button>
      </div>
      <div class="rrWheel ${moving?'rrMoving':''}">${seats}
        <button id="rrDie" aria-label="${button}" ${moving?'disabled':''}>${moving?cube(pick+1):ready?die(6):die(pick+1)}</button>
      </div>
      <div class="rrResult" aria-live="polite"><h1>${message}</h1><p></p></div>
      <button class="pMain" id="rrGo" ${moving?'disabled':''}>${button}</button>`)
    get('.rrResult p').textContent=hint
    get('#pBack').textContent='‹ 游戏库'
    get('#rrPlayers').value=players
    get('#rrPlayers').onchange=e=>{state.players=+e.target.value;save();board()}
    get('#rrAudio').onclick=e=>{
      state.sound=!state.sound
      e.target.textContent=state.sound?'音效开':'音效关'
      e.target.setAttribute('aria-pressed',state.sound)
      save()
    }
    if(moving){
      const wheel=get('.rrWheel')
      settle(wheel,()=>board())
      return
    }
    addReplay(root,()=>start(players,state.sound),'清空六只杯子，从第一手重新开始。')
    function roll(){
      if(state.pick!==null)return
      state.pick=Math.floor(Math.random()*6)
      save()
      rattle(state.sound)
      board(!reduced())
    }
    get('#rrGo').onclick=ready?roll:filled?()=>complete(0):fill
    if(ready)get('#rrDie').onclick=roll
    else if(!filled){
      get('#rrDie').onclick=fill
      get('.rrActive').onclick=fill
    }else get('#rrDie').disabled=true
  }
  function back(view){
    if(view==='pourEdit'){pour.pause();board()}
    else root.close()
  }
  return {open,back}
}
