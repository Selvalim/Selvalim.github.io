// Five-dice showdown. Each pip count is compared before the value of its group.
const showdownRules=(()=>{
  const names={'5':'豹子','41':'四条','32':'葫芦','311':'三条','221':'两对','2111':'一对','11111':'散骰'}
  const strength=['散骰','一对','两对','三条','葫芦','四条','豹子']
  const high=v=>v===1?7:v
  function evaluate(hand){
    const counts=new Map()
    for(const v of hand)counts.set(v,(counts.get(v)||0)+1)
    const groups=[...counts].sort(([a,n],[b,m])=>m-n||high(b)-high(a))
    const name=names[groups.map(g=>g[1]).join('')]
    const values=groups.map(g=>high(g[0]))
    const order=groups.flatMap(([v])=>hand.flatMap((value,j)=>value===v?[j]:[]))
    return {name,key:[strength.indexOf(name),...values],order,dice:order.map(j=>hand[j])}
  }
  function compare(a,b){
    for(let i=0;i<a.key.length;i++){
      const diff=a.key[i]-b.key[i]
      if(diff)return diff
    }
    return 0
  }
  function bottom(hands){
    const scores=hands.map(evaluate)
    const min=scores.reduce((a,b)=>compare(a,b)<0?a:b)
    return scores.flatMap((s,i)=>compare(s,min)===0?[i]:[])
  }
  return {evaluate,compare,bottom,high,strength}
})()

function createShowdown({root,get,range,cup,die,page,step,option,fullscreenButton,reduced,rattle,setActive}){
  const {evaluate,compare,bottom,high,strength}=showdownRules
  const key='drink.showdown.round',prefs='drink.showdown.prefs'
  let state,players=4,sound=true,elimination=false,selection=new Set()
  const roll=()=>1+Math.floor(Math.random()*6)
  const ids=list=>list.map(i=>i+1).join('、')+' 号'
  function save(){
    try{
      if(state)sessionStorage.setItem(key,JSON.stringify(state))
      else sessionStorage.removeItem(key)
    }catch{}
  }
  // Keep highlights and pending selections attached to the same dice after sorting.
  function sortHand(i){
    const {dice,order}=evaluate(state.hands[i])
    const remap=indices=>indices.map(j=>order.indexOf(j))
    state.hands[i]=dice
    if(state.redraw?.i===i)state.redraw.afterIndices=remap(state.redraw.afterIndices||state.redraw.indices)
    if(state.lowest[0]===i)state.selected=remap(state.selected)
  }
  function restore(){
    try{
      const data=JSON.parse(sessionStorage.getItem(key))
      if(!data||!Array.isArray(data.hands)||data.hands.length<2||data.hands.length>12||
        data.hands.some(h=>h.length!==5||h.some(v=>!range(6).includes(v))))return
      state={out:[],...data}
      elimination=!!data.elimination
      players=data.hands.length
      sound=data.sound
      state.hands.forEach((_,i)=>sortHand(i))
      selection=new Set(state.selected)
      root.showModal()
      setActive(true)
      board()
    }catch{}
  }
  function open(count){
    if(root.open)return
    try{
      const stored=JSON.parse(localStorage.getItem(prefs))
      if(stored&&stored.players>=2&&stored.players<=12){players=stored.players;sound=stored.sound;elimination=!!stored.elimination}
    }catch{}
    if(count)players=count
    setup()
    root.showModal()
  }
  function setup(){
    state=null
    setActive(false)
    save()
    page('shSetup',`<div class="bar"><button id="shLeave">‹ 游戏库</button><h2>五骰梭哈</h2>${fullscreenButton()}</div>
      <div class="shHero"><div class="shDice">${[1,1,1,6,6].map(die).join('')}</div>
      <h2>每人五颗，最小重摇</h2><p>最小的人选 1～5 颗重摇，翻盘就换新的最小者重摇。<br>重摇后自己仍最小的人喝。</p></div>
      <div class="panel">${step('shPlayers','玩家人数',12,players,2)}<label class="line">有人输后<select id="shMode"><option value="stop">本局结束</option><option value="continue" ${elimination?'selected':''}>其余人继续</option></select></label>
      <p id="shHint"></p>${option('shSound','摇骰音效',sound)}</div>
      <div class="shGuide"><strong>牌型从大到小</strong><p>${strength.slice().reverse().join(' › ')}</p>
      <p>1 ＞ 6 ＞ 5 ＞ 4 ＞ 3 ＞ 2，不算顺子。<br>先比成组点数，再从大到小比散骰。<br>完全并列最小时，加掷一颗决胜。</p></div>
      <button class="cta" id="shStart">全桌摇骰</button>`)
    const mode=get('#shMode')
    mode.onchange=()=>{
      get('#shHint').textContent=mode.value==='continue'?'输家出局，其他人保留骰子，直到只剩一人。':'一人输，全桌下一局重新摇骰。'
    }
    mode.onchange()
    get('#shLeave').onclick=()=>root.close()
    get('#shStart').onclick=()=>{
      players=+get('#shPlayers').value
      sound=get('#shSound').checked
      elimination=mode.value==='continue'
      try{localStorage.setItem(prefs,JSON.stringify({players,sound,elimination}))}catch{}
      setActive(true)
      begin()
    }
  }
  function begin(){
    const hands=range(players).map(()=>evaluate(range(5).map(roll)).dice)
    state={hands,round:(state?.round||0)+1,sound,elimination,out:[],lowest:bottom(hands),ties:[],selected:[],redraw:null}
    selection.clear()
    save()
    board('deal')
    rattle(sound)
  }
  function finished(){
    return state.lowest.length===1&&state.redraw?.i===state.lowest[0]
  }
  function remaining(){
    return state.hands.map((_,i)=>i).filter(i=>!state.out.includes(i))
  }
  function activeBottom(){
    const seats=remaining()
    return bottom(seats.map(i=>state.hands[i])).map(index=>seats[index])
  }
  function canContinue(){
    return elimination&&finished()&&remaining().length>2
  }
  function advance(){
    if(!canContinue())return
    state.out.push(state.lowest[0])
    state.lowest=activeBottom()
    state.redraw=null
    state.ties=[]
    save()
    board()
  }
  function reroll(){
    if(finished()||!selection.size||state.lowest.length!==1)return
    const i=state.lowest[0],hand=state.hands[i]
    state.redraw={i,before:hand.slice(),indices:[...selection],ties:state.ties}
    state.hands[i]=hand.map((v,j)=>selection.has(j)?roll():v)
    state.lowest=activeBottom()
    state.ties=[]
    selection.clear()
    state.selected=[]
    sortHand(i)
    save()
    board('redo')
    rattle(sound)
  }
  function tieBreak(){
    if(state.lowest.length<2)return
    const extra=state.lowest.map(i=>({i,value:roll()}))
    const min=Math.min(...extra.map(x=>high(x.value)))
    state.ties.push(extra)
    state.lowest=extra.filter(x=>high(x.value)===min).map(x=>x.i)
    save()
    board()
    rattle(sound)
  }
  function tieText(ties){
    return ties.map(row=>`<p class="shTie">加掷 · ${row.map(x=>`${x.i+1} 号 ${die(x.value)}`).join('　')}</p>`).join('')
  }
  function header(){
    return `<div class="bar"><button id="shSettings">‹ 设置</button><h2>梭哈 · 第 ${state.round} 局</h2>${fullscreenButton()}</div>`
  }
  function board(animation=''){
    const {hands,lowest,redraw,ties}=state
    const tie=lowest.length>1,who=lowest[0],final=finished()
    const continuing=canContinue()
    const winner=elimination&&final&&!continuing?remaining().find(i=>i!==who):null
    const labels=tie?'并列最小':final?'最终最小':redraw?`${redraw.i+1} 号翻盘`:state.out.length?'当前最小':'首轮最小'
    const title=tie?'加掷决胜':final?`${who+1} 号喝`:`${who+1} 号重摇`
    const tile=players<=4?9.6:players<=6?8.6:players<=8?7.6:players<=10?6:5
    const seats=hands.map((hand,i)=>{
      const low=lowest.includes(i)
      const {name}=evaluate(hand)
      const angle=(i+(players===12 ? 0.5 : 0))*2*Math.PI/players,radius=players>=7?40:37
      const style=`left:${50-Math.min(radius,50-tile*1.63)*Math.sin(angle)}%;top:${50+radius*Math.cos(angle)}%;--delay:${i*250/players}ms`
      if(state.out.includes(i))return `<div class="shown shOut" style="${style}"><small>${i+1}号 · 出局</small></div>`
      const dice=hand.map((v,j)=>`<div class="${redraw?.i===i&&redraw.afterIndices.includes(j)?'rolled':''}">${die(v)}</div>`).join('')
      const shake=animation==='deal'||animation==='redo'&&redraw.i===i
      return `<div class="shown ${low?'shLow':''} ${shake?'shRolling':''}" style="${style}"><div class="tiles">${dice}</div><small>${i+1}号 · ${name}</small></div>
        ${shake&&!reduced()?`<div class="seat shCup" style="${style}">${cup}<span>${i+1}</span></div>`:''}`
    }).join('')
    let action
    if(tie){
      action=`<p>${ids(lowest)} 并列最小，各加掷一颗。${redraw&&lowest.includes(redraw.i)?`若 ${redraw.i+1} 号仍最小则喝，否则换新的最小者重摇。`:'点小者重摇。'}</p>${tieText(ties.slice(-1))}<button id="shTie" class="cta">加掷一颗决胜</button>`
    }else if(final){
      action=`<h2 class="shVerdict">重摇后仍最小 · ${who+1} 号喝</h2>
        <p>${redraw.i+1} 号重摇 ${redraw.indices.length} 颗 · ${evaluate(redraw.before).name} → ${evaluate(hands[redraw.i]).name}</p>
        <div class="shDice">${hands[redraw.i].map((v,j)=>`<div class="${redraw.afterIndices.includes(j)?'rolled':''}">${die(v)}</div>`).join('')}</div>
        ${winner!==null?`<strong class="shWinner">${winner+1} 号胜出！</strong>`:''}
        <button class="cta" id="shNext">${continuing?`${who+1} 号出局 · 其余 ${remaining().length-1} 人继续`:'再来一局'}</button>`
    }else{
      action=`<div class="bar"><strong>${who+1} 号 · ${evaluate(hands[who]).name}</strong><button id="shAll">全选</button></div>
        <div class="shSelect">${hands[who].map((v,j)=>`<button aria-label="第 ${j+1} 颗，${v} 点">${die(v)}</button>`).join('')}</div>
        <button class="cta" id="shRoll"></button>`
    }
    page('shTable',`${header()}
      <div class="felt shFelt ${players>=10?'shCrowded':''} ${animation?'shPlay':''}" style="--sz:${Math.min(17,145/players)}cqw;--tile:${tile}cqw">${seats}
      <div class="center"><p>${labels}</p><strong>${title}</strong><p>${evaluate(hands[who]).name}</p></div></div>
      <div class="shActions">${action}<button id="shRanks">全桌排名 · 查看牌型</button></div>`)
    if(!final||continuing)addReplay(root,begin)
    get('#shSettings').onclick=exit
    get('#shRanks').onclick=rankings
    if(tie)get('#shTie').onclick=tieBreak
    else if(final)get('#shNext').onclick=continuing?advance:begin
    else{
      const buttons=root.querySelectorAll('.shSelect button')
      const sync=()=>{
        buttons.forEach((button,j)=>button.setAttribute('aria-pressed',selection.has(j)))
        get('#shAll').textContent=selection.size===5?'全不选':'全选'
        get('#shRoll').disabled=!selection.size
        get('#shRoll').textContent=selection.size?`确认重摇 ${selection.size} 颗`:'点选要重摇的骰子'
        state.selected=[...selection]
        save()
      }
      buttons.forEach((btn,i)=>btn.onclick=()=>{
        if(selection.has(i))selection.delete(i)
        else selection.add(i)
        sync()
      })
      get('#shAll').onclick=()=>{selection=selection.size===5?new Set():new Set([0,1,2,3,4]);sync()}
      get('#shRoll').onclick=reroll
      sync()
    }
    if(animation&&!reduced()){
      const area=get('.shActions'),felt=get('.shFelt')
      area.inert=true
      setTimeout(()=>{
        area.inert=false
        felt.querySelectorAll('.shCup').forEach(node=>node.remove())
      },1220)
    }
  }
  function rankings(){
    const {hands,lowest,redraw,ties}=state
    const scores=remaining().map(i=>({...evaluate(hands[i]),i})).sort((a,b)=>compare(b,a)||Number(lowest.includes(a.i))-Number(lowest.includes(b.i)))
    const rows=scores.map(({i,name,dice})=>`<div class="line ${lowest.includes(i)?'shLast':''}"><span>${i+1} 号 · ${name}</span><div class="shDice">${dice.map(die).join('')}</div></div>`).join('')
    page('shRanks',`<div class="bar"><button id="shReturn">‹ 圆桌</button><h2>全桌排名</h2><span>大 → 小</span></div>
      <div class="panel">${rows}</div>
      ${state.out.length?`<p>已出局 · ${ids(state.out)}</p>`:''}
      <div class="shGuide">${redraw?`<strong>${redraw.i+1} 号重摇前</strong><div class="shDice">${redraw.before.map((v,j)=>`<div class="${redraw.indices.includes(j)?'rolled':''}">${die(v)}</div>`).join('')}</div>${tieText(redraw.ties)}`:''}
      ${tieText(ties)}<p>${strength.slice().reverse().join(' › ')}</p><p>1 最大，2 最小。相同牌型先比成组点数，再比散骰。五颗都不同只算散骰。</p></div>`)
    get('#shReturn').onclick=()=>board()
  }
  function exit(){
    if(finished()&&!canContinue())return setup()
    page('shExit','<div class="sheet"><h2>结束本局并返回设置？</h2><button class="cta" id="shContinue">继续本局</button><button id="shQuit">结束本局</button></div>')
    get('#shContinue').onclick=()=>board()
    get('#shQuit').onclick=setup
  }
  function back(){
    if(root.dataset.screen==='shSetup')return root.close()
    if(root.dataset.screen==='shTable')return exit()
    board()
  }
  return {open,restore,back}
}
