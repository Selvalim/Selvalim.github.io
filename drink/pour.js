// Volumes are stored in hundredths of a glass. Only confirmation commits a pour.
function createPour({root,get,page,wake,reduced}){
  const key='drink.pour.cups'
  const amount=v=>Number((v/100).toFixed(2))+' 杯'
  let cups=[],selected=0,stop
  function vessel(value,large=false){
    return `<span class="pvGlass" style="--level:${value}%">${large?'<span class="pvStream"></span>':''}<span class="pvInside"><span class="pvLiquid"><i></i><i></i><i></i></span></span><span class="pvMarks"></span></span>`
  }
  function editor({title,caption,base=0,minimum=base,summary,confirm,button='确认加完',leave='‹ 杯子'}){
    page('pourEdit',title,`
      <div class="pvCaption">${caption}</div>
      <button id="pvHold" aria-label="按住杯子倒酒，松开停止">
        ${vessel(base,true)}
      </button>
      <div class="pvRead"><strong id="pvAmount"></strong><p id="pvInfo"></p></div>
      <div class="pvActions"><p>按住杯子倒酒，松手停 · 可以分次加</p>
        <div class="pvTools"><button id="pvUndo">重倒</button><button id="pvRandom">随机加酒</button></div>
        <button class="pMain" id="pvConfirm">${button}</button>
      </div>`)
    get('#pBack').textContent=leave
    const hold=get('#pvHold'),glass=get('.pvGlass'),read=get('#pvAmount'),info=get('#pvInfo')
    const random=get('#pvRandom'),ok=get('#pvConfirm'),undo=get('#pvUndo')
    let value=base,frame,pointer=null,from,start,target=null
    function paint(){
      glass.style.setProperty('--level',value+'%')
      read.textContent=amount(value)
      info.textContent=summary(value)
      undo.disabled=value===base&&pointer===null
      ok.disabled=pointer!==null||value<minimum
      random.disabled=pointer!==null||base===100
    }
    function finish(){
      cancelAnimationFrame(frame)
      pointer=null
      hold.classList.remove('flowing')
      paint()
    }
    function run(now){
      if(!hold.isConnected||!root.open)return finish()
      const elapsed=Math.max(0,now-start)
      const goal=target??100
      value=Math.min(goal,from+Math.floor(elapsed/(target===null?28:9)))
      if(value===goal)return finish()
      paint()
      frame=requestAnimationFrame(run)
    }
    function begin(id,goal=null){
      if(pointer!==null||value===100&&goal===null)return
      pointer=id
      target=goal
      if(goal!==null)value=base
      from=value
      start=performance.now()
      hold.classList.add('flowing')
      if(goal!==null&&reduced()){value=goal;finish();return}
      run(start)
    }
    stop=finish
    // This control uses pointer events only. Suppress the iOS long-touch menu.
    hold.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
    hold.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||pointer!==null)return
      e.preventDefault()
      hold.setPointerCapture(e.pointerId)
      begin(e.pointerId)
    }
    hold.onpointerup=hold.onlostpointercapture=hold.onpointercancel=e=>{
      if(pointer===e.pointerId)finish()
    }
    hold.onkeydown=e=>{
      if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)begin('keyboard')}
    }
    hold.onkeyup=e=>{if(pointer==='keyboard'&&(e.key===' '||e.key==='Enter'))finish()}
    hold.onblur=()=>{if(pointer==='keyboard')finish()}
    random.onclick=()=>begin('random',minimum+Math.floor(Math.random()*(101-minimum)))
    undo.onclick=()=>{finish();value=base;paint()}
    ok.onclick=()=>{if(pointer===null&&value>=minimum){stop=null;confirm(value)}}
    paint()
  }
  function pause(){stop?.();stop=null}
  window.addEventListener('blur',()=>stop?.())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop?.()})
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(cups))}catch{}
    try{localStorage.setItem(key,String(cups.length))}catch{}
  }
  function open(count){
    if(root.open)return
    if(!cups.length){
      try{
        const last=JSON.parse(sessionStorage.getItem(key))
        if(Array.isArray(last)&&last.length>=1&&last.length<=12&&last.every(v=>Number.isInteger(v)&&v>=0&&v<=100))cups=last
      }catch{}
    }
    root.dataset.variant='pour'
    root.setAttribute('aria-label','模拟倒酒')
    root.showModal()
    if(cups.length)table()
    else setup(count)
    wake()
  }
  function setup(count){
    let size=cups.length||count||4
    if(!count&&!cups.length)try{const n=Number(localStorage.getItem(key));if(Number.isInteger(n)&&n>=1&&n<=12)size=n}catch{}
    page('pourSetup','模拟倒酒',`<div class="pBox">
      <div class="pvSamples">${[32,78,51].map(vessel).join('')}</div>
      <h1>桌上摆几只杯子？</h1>
      <div class="pvStep"><button id="pvLess" aria-label="减少杯子">−</button>
      <select id="pvSize" aria-label="杯子数量">${Array.from({length:12},(_,i)=>`<option value="${i+1}">${i+1} 只</option>`).join('')}</select>
      <button id="pvMore" aria-label="增加杯子">＋</button></div>
      <p>点一只杯子，按住倒酒，松手停止。<br>每杯可以单独加酒、随机倒或清空。</p>
      <button class="pMain" id="pvStart">${cups.some(Boolean)?'清空全部并重新摆杯':'摆好杯子'}</button></div>`)
    if(!cups.length)get('#pBack').textContent='‹ 游戏库'
    const select=get('#pvSize')
    select.value=size
    select.onchange=()=>{
      size=+select.value
      get('#pvLess').disabled=size===1
      get('#pvMore').disabled=size===12
    }
    select.onchange()
    get('#pvLess').onclick=()=>{select.value=size-1;select.onchange()}
    get('#pvMore').onclick=()=>{select.value=size+1;select.onchange()}
    get('#pvStart').onclick=()=>{cups=Array(size).fill(0);save();table()}
  }
  function table(){
    page('pourTable','模拟倒酒',`<div class="pvBar"><strong>合计 ${amount(cups.reduce((a,b)=>a+b,0))}</strong><button id="pvSetup">重新摆杯</button></div>
      <div class="pvGrid" style="--cols:${cups.length<=2?cups.length:cups.length<=4?2:3}">
        ${cups.map((v,i)=>`<button class="pvSeat" aria-label="${i+1} 号杯，${amount(v)}"><small>${i+1} 号</small>${vessel(v)}<strong>${amount(v)}</strong></button>`).join('')}
      </div><p>点杯子加酒或清空</p>`)
    get('#pBack').textContent='‹ 游戏库'
    get('#pvSetup').onclick=()=>setup()
    root.querySelectorAll('.pvSeat').forEach((b,i)=>b.onclick=()=>edit(i))
  }
  function edit(index){
    selected=index
    const base=cups[index]
    editor({title:(index+1)+' 号杯',caption:`原有 ${amount(base)}`,base,
      summary:v=>v===100?'杯子已满':'本次加 '+amount(v-base),
      confirm:v=>{cups[index]=v;save();table()}})
    if(base){
      get('.pvTools').insertAdjacentHTML('afterbegin','<button id="pvClear">清空此杯</button>')
      get('#pvClear').onclick=()=>{
        pause()
        page('pourClear','清空杯子',`<div class="pBox"><h1>清空 ${index+1} 号杯？</h1>
          <p>只清空这一杯的 ${amount(base)}，其他杯子保持不变。</p>
          <button id="pvEmpty" class="pMain">确认清空</button><button id="pvCancel">取消</button></div>`)
        get('#pvEmpty').onclick=()=>{cups[index]=0;save();table()}
        get('#pvCancel').onclick=()=>edit(index)
      }
    }
  }
  function back(view){
    pause()
    if(view==='pourClear')edit(selected)
    else if(view==='pourTable'||!cups.length)root.close()
    else table()
  }
  return {open,editor,back,pause,vessel,amount}
}
