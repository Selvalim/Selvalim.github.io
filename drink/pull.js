function createDiceBowl({die,range}){
  // Centre each row in the circular well. Scale to fit the outermost corner.
  const rows=[[],[1],[2],[1,2],[2,2],[2,3],[3,3],[2,3,2],[3,2,3],[3,3,3],
    [3,4,3],[3,4,4],[3,3,3,3],[3,4,3,3],[3,4,4,3],[3,4,5,3],[3,5,5,3],
    [3,4,3,4,3],[3,4,4,4,3],[3,4,5,4,3],[3,5,4,5,3]]
  function pieces(values,rolling=false,target=null){
    const layout=values.length===5&&target===null?[3,2]:rows[values.length]
    const radius=Math.max(...layout.map((count,j)=>Math.hypot(count/2,Math.abs(j-(layout.length-1)/2)+.5)))
    const gap=Math.min(32,39/radius)
    let i=0
    return layout.map((count,j)=>range(count).map(k=>{
      const v=values[i],x=50+gap*(k-(count+1)/2),y=50+gap*(j-(layout.length-1)/2)
      const style=`left:${x}%;top:${y}%;font-size:${gap*.79}cqw;--tilt:${(i*31+values.length*5)%19-9}deg;--lag:${i%5*24}ms;--spin:${i%2?-1:1}`
      i++
      if(!v)return `<div class="pullPiece bonus" style="${style}" aria-label="补入一颗">+</div>`
      const face=rolling?cube(v):die(v)
      return `<div class="pullPiece${rolling&&v===target?' caught':''}" style="${style}">${face}</div>`
    }).join('')).join('')
  }
  function cube(front){
    const side=Math.min(front,7-front)%3+1
    const top=range(6).find(v=>![front,side,7-front,7-side].includes(v))
    const sides=[side,7-front,7-side,top,7-top].map(v=>die(v).replace('role="img"','aria-hidden="true"')).join('')
    return `<span class="pullCube">${die(front)}${sides}</span>`
  }
  // Keep the actual result as the front face, then discard only the temporary sides.
  function settle(area,done){
    const cubes=[...area.querySelectorAll('.pullCube')]
    const animations=area.getAnimations({subtree:true}).filter(a=>['pullTumble','pullOut','rattle','rrSpin'].includes(a.animationName))
    Promise.allSettled(animations.map(a=>a.finished)).then(()=>{
      if(!area.isConnected||!area.closest('dialog[open]'))return
      for(const cube of cubes)if(cube.isConnected)cube.replaceWith(cube.firstElementChild)
      done?.()
    })
  }
  const bowl=content=>`<div class="pullBowl"><div class="pullWell">${content}</div></div>`
  return {pieces,bowl,cube,settle}
}

function createPull({root,get,range,die,pieces,bowl,settle,page,step,option,fullscreenButton,reduced,rattle,setActive}){
  const key='drink.pull.round',prefs='drink.pull.prefs'
  let config={initial:6,refill:true,sound:true},state
  const valid=c=>c&&range(20).includes(c.initial)&&typeof c.refill==='boolean'&&typeof c.sound==='boolean'
  const preview=n=>range(n).map(i=>[5,1,3,4,2,6][(i-1)%6])
  function open(){
    if(root.open)return
    try{
      const stored=JSON.parse(localStorage.getItem(prefs))
      if(valid(stored))config=stored
    }catch{}
    setup()
    root.showModal()
  }
  function save(){
    try{
      if(state)sessionStorage.setItem(key,JSON.stringify(state))
      else sessionStorage.removeItem(key)
    }catch{}
  }
  function restore(){
    try{
      const data=JSON.parse(sessionStorage.getItem(key))
      if(!valid(data?.config)||!Array.isArray(data.values)||data.values.length>data.config.initial||
        data.values.some(v=>!Number.isInteger(v)||v<0||v>6))return
      state=data
      config=data.config
      root.showModal()
      setActive(true)
      board()
    }catch{}
  }
  function setup(){
    state=null
    save()
    setActive(false)
    page('pullSetup',`<div class="bar"><button id="pullLeave">‹ 游戏库</button><h2>拔牙</h2>${fullscreenButton()}</div>
      ${bowl(pieces(preview(config.initial)))}
      <div><h2>谁拔掉最后一颗？</h2><p>轮流喊点，摇中几颗就拿走几颗。<br>没中自己喝，拔完其余人干杯。</p></div>
      <div class="panel">${step('pullCount','初始骰子',20,config.initial)}
      <label class="line">没喊中时<select id="pullMode"><option value="add">补一颗</option><option value="hard">硬摇 · 不补</option></select></label>
      ${option('pullAudio','摇骰音效',config.sound)}</div>
      <button id="pullStart" class="cta">开始拔牙</button>`)
    get('#pullMode').value=config.refill?'add':'hard'
    get('#pullCount').onchange=e=>get('.pullWell').innerHTML=pieces(preview(+e.target.value))
    get('#pullLeave').onclick=()=>root.close()
    get('#pullStart').onclick=()=>{
      config={initial:+get('#pullCount').value,refill:get('#pullMode').value==='add',sound:get('#pullAudio').checked}
      try{localStorage.setItem(prefs,JSON.stringify(config))}catch{}
      begin()
    }
  }
  function begin(){
    state={config,turn:0,values:preview(config.initial)}
    setActive(true)
    save()
    board()
  }
  function roll(call){
    const rolled=state.values.map(()=>1+Math.floor(Math.random()*6))
    const values=rolled.filter(v=>v!==call)
    const hits=rolled.length-values.length
    const added=!hits&&config.refill&&values.length<config.initial
    if(added)values.push(0)
    state={config,turn:state.turn+1,values,call,hits,added}
    // Commit once before playing the animation, including the result of a final roll.
    save()
    rattle(config.sound)
    board(reduced()?null:rolled)
  }
  function board(rolled=null){
    const {turn,values,call,hits,added}=state
    const won=!values.length&&!rolled
    const remaining=rolled?rolled.length:values.length
    const outcome=hits?`喊 ${call} 点 · 拔掉 ${hits} 颗`:`没中 ${call} 点，喝一口`
    const detail=hits?'':added?'已补一颗 · ':config.refill?'已到上限 · ':'硬摇不补 · '
    const message=rolled?[`喊 ${call} 点`,'摇骰中…']:won?['其余人干杯！',`第 ${turn} 手 · ${outcome}`]:
      turn?[outcome,detail+'下一位，点选要喊的点数']:['第一位，喊几点？','点选下方骰子，立即摇盅']
    const end=`<div class="pullWin"><span>✦</span><strong>拔完了</strong><p>最后喊中 ${call} 点</p></div>`
    page('pullTable',`<div class="bar"><button id="pullExit">‹ 设置</button><h2>拔牙</h2>${fullscreenButton()}</div>
      <div class="pullMeter"><span>${config.refill?'没中补一颗':'硬摇不补'}</span><strong>剩 ${remaining} / ${config.initial} 颗</strong></div>
      ${bowl(won?end:pieces(rolled||values,!!rolled,call))}
      <div class="pullResult ${won?'won':turn&&!hits&&!rolled?'miss':''}" aria-live="polite"><h2>${message[0]}</h2><p>${message[1]}</p></div>
      ${won?'<button class="cta" id="pullNext">再来一局</button>':`<div class="pullCalls">${range(6).map(v=>`<button data-call="${v}" aria-label="喊 ${v} 点"${rolled?' disabled':''}>${die(v)}</button>`).join('')}</div>`}`)
    if(!won&&!rolled)addReplay(root,begin)
    get('#pullExit').onclick=back
    if(won)get('#pullNext').onclick=begin
    else if(rolled){
      const well=get('.pullWell')
      well.classList.add('pullRolling')
      settle(well,()=>{
        const kept=[...well.querySelectorAll('.pullPiece:not(.caught)')].map(el=>el.getBoundingClientRect())
        board()
        // After removing hits, move each survivor to its new slot without a jump.
        get('.pullWell').querySelectorAll('.pullPiece').forEach((el,i)=>{
          const from=kept[i],to=el.getBoundingClientRect()
          if(!from){el.animate([{opacity:0},{opacity:1}],{duration:220});return}
          const x=from.left+from.width/2-to.left-to.width/2
          const y=from.top+from.height/2-to.top-to.height/2
          el.animate([{translate:x+'px '+y+'px',scale:String(from.width/to.width)},{translate:'0 0',scale:'1'}],{duration:240,easing:'ease-out'})
        })
      })
    }else{
      root.querySelectorAll('[data-call]').forEach(b=>b.onclick=()=>roll(+b.dataset.call))
    }
  }
  function back(){
    if(root.dataset.screen==='pullSetup')return root.close()
    if(root.dataset.screen==='pullExit')return board()
    if(!state.values.length||!state.turn)return setup()
    page('pullExit','<div class="sheet"><h2>结束本局并返回设置？</h2><button class="cta" id="pullResume">继续本局</button><button id="pullQuit">返回设置</button></div>')
    get('#pullResume').onclick=()=>board()
    get('#pullQuit').onclick=setup
  }
  return {open,restore,back}
}
