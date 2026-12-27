// Count identical hands regardless of the order the dice landed in.
const windRules=(()=>{
  const high=v=>v===1?7:v
  function evaluate(hand,i){
    const dice=hand.slice().sort((a,b)=>b-a)
    const [a,b,c]=dice
    const name=a===c?'豹子':a===b+1&&b===c+1?'顺子':a===b||b===c?'对子':'散骰'
    if(name==='对子'&&b===c)dice.push(dice.shift())
    if(name==='散骰')dice.sort((x,y)=>high(y)-high(x))
    const value=name==='顺子'?a:dice.reduce((n,v)=>10*n+high(v),0)
    return {i,dice,name,id:dice.join(''),value}
  }
  function inspect(hands){
    const scores=hands.map(evaluate)
    const groups=new Map()
    for(const s of scores){
      if(!groups.has(s.id))groups.set(s.id,[])
      groups.get(s.id).push(s.i)
    }
    const matches=[...groups.values()].filter(g=>g.length>1)
    const leopard=scores.some(s=>s.name==='豹子')
    const rank={散骰:0,对子:1,顺子:2,豹子:3,'235':4}
    for(const s of scores){
      if(leopard&&s.id==='532')s.name='235'
      s.key=rank[s.name]*1000+s.value
    }
    const sorted=scores.slice().sort((a,b)=>b.key-a.key)
    return {scores,sorted,matches,low:sorted[sorted.length-1].i}
  }
  return {evaluate,inspect}
})()

function createWind({root,get,range,cup,die,page,step,option,fullscreenButton,reduced,rattle,setActive}){
  const concedeCups=2
  const key='drink.wind.round',prefs='drink.wind.prefs'
  let state,matchTimer,players=4,sound=true
  const roll=()=>1+Math.floor(Math.random()*6)
  const hand=()=>windRules.evaluate(range(3).map(roll)).dice
  const seats=group=>group.map(i=>i+1).join('、')+' 号'
  function save(){
    try{
      if(state)sessionStorage.setItem(key,JSON.stringify(state))
      else sessionStorage.removeItem(key)
    }catch{}
  }
  function restore(){
    try{
      const stored=JSON.parse(sessionStorage.getItem(key))
      if(!stored||!Array.isArray(stored.hands)||stored.hands.length<2||stored.hands.length>12||
        stored.hands.some(h=>h.length!==3||h.some(v=>!range(6).includes(v))))return
      state=stored
      players=state.hands.length
      sound=state.sound
      root.showModal()
      setActive(true)
      if(state.ended)rankings()
      else board()
    }catch{}
  }
  function open(count){
    if(root.open)return
    try{
      const stored=JSON.parse(localStorage.getItem(prefs))
      if(stored?.players>=2&&stored.players<=12){players=stored.players;sound=stored.sound}
    }catch{}
    if(count)players=count
    setup()
    root.showModal()
  }
  function setup(){
    state=null
    setActive(false)
    save()
    page('shWindSetup',`<div class="bar"><button id="wLeave">‹ 游戏库</button><h2>喜相逢</h2>${fullscreenButton()}</div>
      <div class="shHero"><div class="shDice">${[4,5,6].map(die).join('')}</div>
      <h2>追风 · 三骰比大小</h2><p>全桌亮骰，谁最小谁重摇。<br>一口摇一次，一杯最多摇五次。</p></div>
      <div class="panel">${step('wPlayers','玩家人数',12,players,2)}${option('wSound','摇骰音效',sound)}</div>
      <div class="shGuide"><strong>豹子 ＞ 顺子 ＞ 对子 ＞ 散骰</strong>
      <p>1 最大，顺子按 456 ＞ 345 ＞ 234 ＞ 123 排。桌上有豹子时，235 最大，否则按散骰比。</p>
      <p>喜相逢 · 多人点数组合相同，不论顺序，撞骰的人各喝一杯，重新摇三颗。</p>
      <p>每次全摇三颗，翻盘收手后余次作废。最小者认输加 2 杯。可用积分代替。</p><p>桌上显示待喝量，点玩家骰子可清零。</p></div>
      <button class="cta" id="wStart">全桌摇骰</button>`)
    get('#wLeave').onclick=()=>root.close()
    get('#wStart').onclick=()=>{
      players=+get('#wPlayers').value
      sound=get('#wSound').checked
      try{localStorage.setItem(prefs,JSON.stringify({players,sound}))}catch{}
      setActive(true)
      begin()
    }
  }
  function begin(){
    state={sound,hands:range(players).map(hand),stats:range(players).map(()=>({cups:0,sips:0})),turn:null,ended:false}
    rollBoard(state.hands.map((_,i)=>i))
  }
  function rollBoard(moving){
    save()
    board(moving)
    rattle(sound)
  }
  function reroll(i,times){
    if(times===5){
      state.stats[i].cups++
      state.turn={i,left:5}
    }else if(times===1)state.stats[i].sips++
    if(state.turn){
      state.turn.left--
      if(!state.turn.left)state.turn=null
    }
    state.hands[i]=hand()
    rollBoard([i])
  }
  function resolveMatches(groups){
    const moving=groups.flat()
    for(const i of moving){
      state.stats[i].cups++
      state.hands[i]=hand()
    }
    rollBoard(moving)
  }
  function pass(){
    state.turn=null
    save()
    board()
  }
  function total(i,extra=0){
    const {cups:base,sips}=state.stats[i]
    const cups=base+extra
    return [cups&&cups+' 杯',sips&&sips+' 口'].filter(Boolean).join(' + ')||'未喝'
  }
  function pending(i){
    const {cups,sips,paidCups=0,paidSips=0}=state.stats[i]
    return `${cups-paidCups}杯 ${sips-paidSips}口`
  }
  function clearButton(i){
    const amount=pending(i)
    return amount==='0杯 0口'?'':`<button data-clear="${i}" aria-label="${i+1} 号喝完了，清空待喝 ${amount}">喝完了</button>`
  }
  function bindClear(returnTo){
    root.querySelectorAll('[data-clear]').forEach(btn=>btn.onclick=()=>{
      clearTimeout(matchTimer)
      const i=Number(btn.dataset.clear),scroll=root.scrollTop
      const resume=()=>{
        returnTo()
        root.scrollTop=scroll
      }
      page('shWindClear',`<div class="sheet"><h2>${i+1} 号喝完了？</h2>
        <strong class="windGold">待喝　${pending(i)}</strong><p>只清空这位玩家的待喝量，本局累计保留。</p>
        <button class="cta" id="wClear">确认清空</button><button id="wCancel">取消</button></div>`)
      get('#wCancel').onclick=resume
      get('#wClear').onclick=()=>{
        const stat=state.stats[i]
        stat.paidCups=stat.cups
        stat.paidSips=stat.sips
        save()
        resume()
      }
    })
  }
  function board(moving=[]){
    clearTimeout(matchTimer)
    const {scores,matches,low,sorted}=windRules.inspect(state.hands)
    const clash=matches.length>0,turn=state.turn,actor=turn?.i??low
    const ahead=actor!==low
    const target=ahead?low:sorted[sorted.length-2].i
    const tile=players<=4?10:players<=6?8.8:players<=8?7.6:players<=10?6:5
    const table=scores.map(({i,dice,name})=>{
      const angle=(i+(players===12 ? 0.5 : 0))*2*Math.PI/players
      const style=`left:${50-Math.min(39,50-tile*1.63)*Math.sin(angle)}%;top:${50+38*Math.cos(angle)}%;--delay:${i*200/players}ms`
      const highlight=clash?(matches.some(group=>group.includes(i))?'windMatch':''):i===actor?'shLow windActor':i===target?'windTarget':''
      const shake=moving.includes(i)&&!reduced()
      return `<div class="shown ${highlight} ${shake?'shRolling':''}" style="${style}"><div class="tiles">${dice.map(v=>'<div>'+die(v)+'</div>').join('')}</div><small>${i+1}号 · ${name}<span class="windCount">${pending(i)}</span></small>${clearButton(i)}</div>
        ${shake?`<div class="seat shCup" style="${style}">${cup}<span>${i+1}</span></div>`:''}`
    }).join('')
    const center=clash?'<p>点数相同</p><strong>喜相逢</strong><p>各喝一杯</p>':
      `<strong>${actor+1}号摇</strong><p class="windBlue">${ahead?'已超':'要超'}${target+1}号</p>`
    const action=clash?`<strong class="windGold">${matches.map(seats).join(' / ')} 喜相逢</strong>
      <p>每人一杯，重摇三颗。${turn?turn.i+1+' 号保留剩余 '+turn.left+' 次。':''}</p>
      <div class="windAuto">即将自动重摇…</div>`:
      `<div class="windCompare">
        <div class="windGold"><div class="shDice">${scores[actor].dice.map(die).join('')}</div>轮到 ${actor+1} 号${turn?' · 剩 '+turn.left+' 次':''}</div>
        <div class="windBlue"><div class="shDice">${scores[target].dice.map(die).join('')}</div>${ahead?'已超过':'要超过'} ${target+1} 号</div>
      </div>
      <div class="windChoices">${turn?`${ahead?'<button id="wPass">收手换人<small>剩余次数作废</small></button>':''}<button class="cta" id="wAgain">再摇三颗</button>`:
        '<button id="wSip">一口<small>至少 ¼ 杯 · 摇 1 次</small></button><button class="cta" id="wCup">一杯<small>摇 5 次</small></button>'}</div>`
    page('shWindTable',`<div class="bar"><button id="wExit">‹ 设置</button><h2>喜相逢 · 追风</h2>${fullscreenButton()}</div>
      <div class="felt shFelt windFelt ${players>=10?'shCrowded':''} ${moving.length?'shPlay':''}" style="--tile:${tile}cqw;--sz:${Math.min(17,145/players)}cqw">${table}<div class="center" aria-live="polite">${center}</div></div>
      <div class="shActions windActions">${action}<div class="windMenu"><button id="wRanks">排名 · 清零</button>${!clash&&!ahead?'<button id="wEnd">'+(low+1)+' 号认输 +2 杯</button>':''}</div></div>`)
    if(!clash)addReplay(root,begin,'重新摇骰，清空本局的待喝量、累计记录和剩余次数。')
    get('#wExit').onclick=exit
    if(get('#wEnd'))get('#wEnd').onclick=()=>concede(low)
    get('#wRanks').onclick=rankings
    bindClear(board)
    if(clash){
      matchTimer=setTimeout(()=>resolveMatches(matches),moving.length&&!reduced()?3000:1900)
    }else if(turn){
      get('#wAgain').onclick=()=>reroll(actor,0)
      if(ahead)get('#wPass').onclick=pass
    }else{
      get('#wSip').onclick=()=>reroll(actor,1)
      get('#wCup').onclick=()=>reroll(actor,5)
    }
    if(moving.length&&!reduced()){
      const area=get('.windActions'),felt=get('.windFelt')
      area.inert=felt.inert=true
      setTimeout(()=>{
        area.inert=felt.inert=false
        felt.querySelectorAll('.shCup').forEach(el=>el.remove())
      },1200)
    }
  }
  function concede(low){
    page('shWindExit',`<div class="sheet"><h2>${low+1} 号认输加 ${concedeCups} 杯</h2><strong class="windGold">本局合计　${total(low,concedeCups)}</strong><p>${state.turn?'剩余 '+state.turn.left+' 次将作废。':''}结束后可查看全桌记录。</p><button class="cta" id="wLose">确认认输并结束</button><button id="wResume">继续本局</button></div>`)
    get('#wResume').onclick=()=>board()
    get('#wLose').onclick=()=>{
      state.stats[low].cups+=concedeCups
      state.penalty=concedeCups
      state.turn=null
      state.ended=true
      save()
      rankings()
    }
  }
  function rankings(){
    clearTimeout(matchTimer)
    const {sorted,low}=windRules.inspect(state.hands)
    const cups=state.stats.reduce((sum,s)=>sum+s.cups,0)
    const sips=state.stats.reduce((sum,s)=>sum+s.sips,0)
    page('shWindRanks',`<div class="bar"><button id="wBack">‹ ${state.ended?'设置':'圆桌'}</button><h2>${state.ended?(low+1)+' 号认输':'本局记录'}</h2><span>大 → 小</span></div>
      <div class="shGuide"><strong>全桌累计　${cups} 杯 · ${sips} 口</strong>
      ${state.penalty?`<p>${low+1} 号共 ${total(low)}，含认输加的 ${state.penalty} 杯</p>`:''}</div>
      <div class="panel">${sorted.map(({i,name,dice})=>`<div class="line windRecord"><span class="windRow">${i+1} 号 · ${name}<small>累计 ${state.stats[i].cups}杯 ${state.stats[i].sips}口</small></span><div class="shDice">${dice.map(die).join('')}</div><div class="windDue">待喝 ${pending(i)}${clearButton(i)}</div></div>`).join('')}</div>
      <div class="shGuide"><strong>豹子 ＞ 顺子 ＞ 对子 ＞ 散骰</strong><p>有豹子时 235 最大。456 是最大顺子。<br>一口至少 ¼ 杯，喜相逢也计入杯数。</p></div>
      ${state.ended?'<button id="wNew" class="cta">再来一局</button>':''}`)
    bindClear(rankings)
    get('#wBack').onclick=back
    if(state.ended)get('#wNew').onclick=begin
  }
  function exit(){
    clearTimeout(matchTimer)
    page('shWindExit','<div class="sheet"><h2>结束本局？</h2><p>重新开局或返回设置会清空本局记录。</p><button class="cta" id="wResume">继续本局</button><button id="wNew">重新开局</button><button id="wSetup">返回设置</button></div>')
    get('#wResume').onclick=()=>board()
    get('#wNew').onclick=begin
    get('#wSetup').onclick=setup
  }
  function back(){
    if(root.dataset.screen==='shWindClear')return get('#wCancel').click()
    if(root.dataset.screen==='shWindSetup')return root.close()
    if(root.dataset.screen==='shWindTable')return exit()
    if(state.ended)return setup()
    board()
  }
  return {open,restore,back}
}
