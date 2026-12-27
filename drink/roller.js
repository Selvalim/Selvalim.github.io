function createRoller({root,get,range,cup,die,page,step,fullscreenButton,reduced,rattle,setActive,bowl,pieces,settle}){
  const key='drink.roller'
  let count=5,covered=false,sound=true,values=[],revealed=false,rolling=false
  let generation=0,hold,pointer,start,peek,drag
  const active=()=>root.open&&root.dataset.screen==='roller'
  function save(){
    try{localStorage.setItem(key,JSON.stringify({count,covered,sound}))}catch{}
    try{sessionStorage.setItem(key,JSON.stringify(values))}catch{}
  }
  function open(){
    if(root.open)return
    try{
      const prefs=JSON.parse(localStorage.getItem(key))
      if(range(20).includes(prefs?.count))({count,covered,sound}=prefs)
      const last=JSON.parse(sessionStorage.getItem(key))
      if(Array.isArray(last)&&last.length===count&&last.every(v=>range(6).includes(v)))values=last
    }catch{}
    page('roller',`<div class="bar"><button id="rBack">‹ 游戏库</button><h2>模拟骰子</h2><div>${fullscreenButton()}</div></div>
      <div class="rControls"><div class="rModes"><button id="rOpen">明骰</button><button id="rCover">用骰盅</button></div>
      ${step('rCount','骰子数量',20,count)}</div>
      <div class="rStage" role="button" tabindex="0">${bowl('')}<div class="rLid">${cup}</div></div>
      <div class="rInfo" aria-live="polite"></div>
      <div class="rBottom"><button class="cta" id="rRoll">摇一摇</button><button id="rAudio" aria-label="摇骰音效">音效</button></div>`)
    boardSettings(root,[['.rControls'],['#rAudio']])
    root.showModal()
    setActive(true)
    get('#rBack').onclick=close
    get('#rRoll').onclick=roll
    get('#rAudio').onclick=()=>{sound=!sound;syncAudio();save()}
    get('#rCount').onchange=e=>{count=+e.target.value;roll()}
    get('#rOpen').onclick=()=>mode(false)
    get('#rCover').onclick=()=>mode(true)
    const stage=get('.rStage')
    stage.oncontextmenu=e=>e.preventDefault()
    stage.onpointerdown=e=>{
      if(rolling||pointer!=null||!e.isPrimary||e.button!==0)return
      pointer=e.pointerId
      stage.setPointerCapture(pointer)
      start=e.clientY
      peek=drag=false
      if(covered&&!revealed)hold=setTimeout(()=>{peek=true;show(true)},300)
    }
    stage.onpointermove=e=>{
      if(e.pointerId!==pointer||!covered||peek)return
      const dy=start-e.clientY
      if(Math.abs(dy)>9){clearTimeout(hold);drag=true}
      if(!drag)return
      const delta=dy/(stage.clientHeight*.48)
      const progress=Math.max(0,Math.min(1,(revealed?1:0)+delta))
      const well=get('.pullWell')
      if(!revealed&&!well.childElementCount)well.innerHTML=pieces(values)
      stage.style.setProperty('--raise',progress)
      stage.classList.add('dragging')
    }
    stage.onpointerup=e=>{
      if(e.pointerId!==pointer)return
      const dy=start-e.clientY
      clearGesture()
      if(!covered)return roll()
      if(peek)return show(false)
      show(drag?(revealed?dy>-34:dy>34):!revealed)
    }
    stage.onpointercancel=stage.onlostpointercapture=e=>{
      if(e.pointerId===pointer){clearGesture();show(revealed&&!peek)}
    }
    stage.onclick=e=>{if(e.detail===0&&!rolling)covered?show(!revealed):roll()}
    stage.onkeydown=e=>{
      if(!e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();stage.click()}
    }
    syncAudio()
    if(values.length!==count)values=randomDice()
    save()
    mode(covered)
  }
  function syncAudio(){
    get('#rAudio').setAttribute('aria-pressed',sound)
    get('#rAudio').textContent=sound?'音效开':'音效关'
  }
  function clearGesture(){
    clearTimeout(hold)
    pointer=null
    const stage=get('.rStage')
    stage?.classList.remove('dragging')
    stage?.style.removeProperty('--raise')
  }
  function mode(useCup){
    if(rolling)return
    clearGesture()
    covered=useCup
    get('#rOpen').setAttribute('aria-pressed',!covered)
    get('#rCover').setAttribute('aria-pressed',covered)
    get('.rStage').classList.toggle('withCup',covered)
    save()
    show(!covered)
  }
  function show(open){
    revealed=open
    const stage=get('.rStage'),well=get('.pullWell'),info=get('.rInfo')
    stage.classList.toggle('raised',open)
    stage.classList.toggle('rolling',rolling)
    get('#rOpen').disabled=get('#rCover').disabled=rolling
    stage.setAttribute('aria-label',rolling?'摇骰中':!covered?'再摇一次':open?'盖上骰盅':'揭开骰盅')
    well.innerHTML=open?pieces(values,rolling):''
    const stepper=get('#rCount').parentElement
    stepper.firstElementChild.disabled=count===1
    stepper.lastElementChild.disabled=count===20
    info.classList.toggle('rPending',rolling)
    if(!open){
      info.innerHTML=`<strong>${count} 颗骰子已盖好</strong><p>轻点或上滑揭盅 · 长按查看，松手盖回</p>`
    }else{
      const counts=range(6).map(n=>values.filter(v=>n===v).length)
      info.innerHTML=`<div class="rTotal"><span>合计 <strong>${values.reduce((a,b)=>a+b,0)}</strong> 点</span><small>${covered?'轻点或下滑盖回':'轻点骰盘再摇'}</small></div>
        <div class="rCounts">${counts.map((num,i)=>`<span class="${num?'':'zero'}" aria-label="${i+1} 点 ${num} 颗">${die(i+1)}<span>${num}</span></span>`).join('')}</div>`
    }
  }
  const randomDice=()=>range(count).map(()=>1+Math.floor(Math.random()*6))
  function roll(){
    clearGesture()
    generation++
    values=randomDice()
    save()
    rattle(sound)
    rolling=!reduced()
    show(!covered)
    get('#rRoll').disabled=rolling
    const current=generation
    if(rolling)settle(get('.rStage'),()=>{
      if(generation!==current)return
      rolling=false
      if(!active())return
      get('#rRoll').disabled=false
      show(!covered)
    })
  }
  function hide(){
    if(!active())return
    clearGesture()
    if(covered)show(false)
  }
  function close(){
    clearGesture()
    generation++
    rolling=false
    root.close()
  }
  window.addEventListener('blur',hide)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
  return {open,close}
}
