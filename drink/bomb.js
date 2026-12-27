const openBomb=(()=>{
  const root=document.querySelector('#bomb')
  const find=s=>root.querySelector(s)
  const key='drink.bomb.round',prefKey='drink.bomb.settings'
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
  let prefs={players:0,max:99,mode:'grid',sound:true}
  let game,screen,page=0,owned=false,lock,requesting=false,context
  const sequence=n=>Array.from({length:n},(_,i)=>i)
  const seat=i=>game.players ? (i%game.players+1)+' 号' : ''
  function remember(){
    try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{}
    try{
      if(game)sessionStorage.setItem(key,JSON.stringify(game))
      else sessionStorage.removeItem(key)
    }catch{}
  }
  async function wake(){
    if(!game||game.over||document.hidden){
      const old=lock
      lock=null
      await old?.release().catch(()=>{})
    }else if(navigator.wakeLock&&!lock&&!requesting){
      requesting=true
      try{
        const current=await navigator.wakeLock.request('screen')
        lock=current
        current.onrelease=()=>{if(lock===current)lock=null}
        if(!game||game.over||document.hidden)wake()
      }catch{}finally{requesting=false}
    }
  }
  document.addEventListener('visibilitychange',wake)
  function fullLabel(){return document.fullscreenElement?'退出全屏':'全屏'}
  document.addEventListener('fullscreenchange',()=>{
    if(!document.fullscreenElement)owned=false
    if(find('#bFull'))find('#bFull').textContent=fullLabel()
  })
  function shell(name,content){
    screen=name
    root.dataset.screen=name
    root.innerHTML=`<div class="bWrap"><div class="bTop">
      <button id="bBack">‹ ${game?'设置':'游戏库'}</button>
      <h2>${game?'第 '+game.round+' 局':'数字炸弹'}</h2>
      <div>${document.fullscreenEnabled?'<button id="bFull">'+fullLabel()+'</button>':''}</div></div>
      ${content}</div>`
    root.scrollTop=0
    if(find('#bFull'))find('#bFull').onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen()
        else{await document.documentElement.requestFullscreen();owned=true}
      }catch{find('#bFull').textContent='不可用'}
    }
    find('#bBack').onclick=back
  }
  function back(){
    if(!game)return root.close()
    if(game.over)return setup()
    if(screen==='exit')return board()
    shell('exit','<div class="bStack"><h2>结束本局？</h2><p>返回设置后会清空本局记录。</p><button class="bPrimary" id="bStay">继续猜</button><button id="bReset">结束并返回设置</button></div>')
    find('#bStay').onclick=board
    find('#bReset').onclick=setup
  }
  root.oncancel=e=>{e.preventDefault();back()}
  root.onclose=()=>{
    game=null
    wake()
    remember()
    if(owned&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  }
  function icon(label){
    return `<div class="bIcon" aria-hidden="true"><div class="bFuse"><i></i></div><div class="bOrb">${label}</div></div>`
  }
  function setup(){
    game=null
    remember()
    wake()
    shell('setup',`<div class="bHero">${icon('?')}<h1>数字炸弹</h1><p>轮流猜数字，范围越来越小，猜中就爆炸。</p></div>
      <div class="bPanel">
      <label>玩家人数<select id="bPlayers"><option value="0">不限人数</option>${sequence(11).map(i=>`<option value="${i+2}">${i+2} 人</option>`).join('')}</select></label>
      <label>数字范围<select id="bMax">${[50,99,100,200].map(x=>`<option value="${x}">1 ～ ${x}</option>`).join('')}</select></label>
      <label>猜数方式<select id="bMode"><option value="grid">点选数字</option><option value="type">输入数字</option></select></label>
      <label>游戏音效<input type="checkbox" role="switch" id="bSound"></label></div>
      <div><p id="bHint">${prefs.players?'从 1 号开始，按座号轮流猜。':'不用报人数，大家轮流猜就行。'}</p><button class="bPrimary" id="bStart">随机埋雷 · 开始</button></div>`)
    find('#bPlayers').value=prefs.players
    find('#bMax').value=prefs.max
    find('#bMode').value=prefs.mode
    find('#bSound').checked=prefs.sound
    find('.bPanel').onchange=()=>{
      prefs={players:+find('#bPlayers').value,max:+find('#bMax').value,mode:find('#bMode').value,sound:find('#bSound').checked}
      find('#bHint').textContent=prefs.players?'从 1 号开始，按座号轮流猜。':'不用报人数，大家轮流猜就行。'
      remember()
    }
    find('#bStart').onclick=()=>start(1)
  }
  function start(round){
    game={round,players:prefs.players,target:1+Math.floor(Math.random()*prefs.max),low:1,high:prefs.max,history:[],over:false}
    page=0
    remember()
    wake()
    board()
  }
  function board(){
    const {low,high,history,players}=game
    const left=high-low+1
    const last=history.at(-1)
    shell('board',`<div class="bTurn" aria-live="polite"><span>${players?'轮到 '+seat(history.length):history.length?'换下一位':'请出数'}</span>第 ${history.length+1} 次猜数${players?' · '+players+' 人':''}</div>
      <div class="bRange ${left<=10?'danger':''}">${icon('?')}
      <div><small>可猜范围 · 剩 ${left} 个</small><strong>${left===1?low:low+' – '+high}</strong></div></div>
      <div class="bHistory">${last?`${seat(history.length-1)||'上一位'}猜了 <b>${last}</b> · ${last<low?'偏小 ↑ 往大猜':'偏大 ↓ 往小猜'}`:'炸弹已藏好，猜中数字的人输'}</div>
      <div class="bPlay"><div class="bTabs"><button data-mode="grid">点选数字</button><button data-mode="type">输入数字</button></div><div id="bPad"></div></div>`)
    addReplay(root,()=>start(game.round+1))
    root.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{
      prefs.mode=button.dataset.mode
      remember()
      pad()
    })
    pad()
  }
  function pad(){
    const area=find('#bPad')
    root.querySelectorAll('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.mode===prefs.mode))
    const {low,high}=game
    if(prefs.mode==='grid'){
      const pages=Math.ceil((high-low+1)/20)
      page=Math.max(0,Math.min(pages-1,page))
      const first=low+page*20,last=Math.min(high,first+19)
      area.innerHTML=`<div class="bGrid">${sequence(last-first+1).map(i=>`<button>${i+first}</button>`).join('')}</div>
        <div class="bPager"><button id="bPrev" ${!page?'disabled':''}>‹ 上页</button><span>${page+1} / ${pages}</span><button id="bMore" ${page===pages-1?'disabled':''}>下页 ›</button></div>`
      const grid=find('.bGrid')
      let origin=null,dragged=false
      grid.onpointerdown=e=>{
        if(!e.isPrimary)return
        origin={x:e.clientX,y:e.clientY}
        dragged=false
        e.target.setPointerCapture(e.pointerId)
      }
      grid.onpointermove=e=>{
        if(origin&&e.isPrimary&&Math.abs(e.clientX-origin.x)>12)dragged=true
      }
      grid.onpointercancel=()=>{origin=null}
      grid.onpointerup=e=>{
        if(!origin||!e.isPrimary)return
        const dx=e.clientX-origin.x,dy=e.clientY-origin.y
        origin=null
        if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){
          page+=dx<0?1:-1
          pad()
        }
      }
      grid.querySelectorAll('button').forEach(btn=>btn.onclick=e=>{
        if(!dragged||e.detail===0)guess(+btn.textContent)
      })
      find('#bPrev').onclick=()=>{page--;pad()}
      find('#bMore').onclick=()=>{page++;pad()}
    }else{
      area.innerHTML=`<form id="bForm"><input aria-label="输入猜测的数字" type="text" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="${low} ～ ${high}" enterkeyhint="done">
      <div class="bKeys">${[1,2,3,4,5,6,7,8,9,'清空',0,'退格'].map(x=>`<button type="button">${x}</button>`).join('')}</div>
      <button class="bPrimary" disabled>确认猜数</button></form>`
      const field=find('#bForm input'),submit=find('#bForm .bPrimary')
      field.oninput=()=>{
        field.value=field.value.replace(/\D/g,'').slice(0,3)
        submit.disabled=+field.value<low||+field.value>high
        submit.textContent=submit.disabled&&field.value?`请输入 ${low} ～ ${high}`:'确认猜数'
      }
      area.querySelectorAll('.bKeys button').forEach(btn=>btn.onclick=()=>{
        const x=btn.textContent
        field.value=x==='退格'?field.value.slice(0,-1):x==='清空'?'':field.value+x
        field.oninput()
      })
      find('#bForm').onsubmit=e=>{e.preventDefault();guess(+field.value)}
    }
  }
  function guess(x){
    if(!game||screen!=='board'||x<game.low||x>game.high||!Number.isInteger(x))return
    game.history.push(x)
    game.over=x===game.target
    if(!game.over){
      if(x<game.target)game.low=x+1
      else game.high=x-1
      page=Math.floor((game.high-game.low)/40)
    }
    remember()
    sound(game.over)
    if(game.over)return result(true)
    board()
    const pad=find('#bPad')
    pad.inert=true
    setTimeout(()=>pad.inert=false,370)
  }
  function result(animate=false){
    wake()
    const who=seat(game.history.length-1)
    shell('over',`<div class="bEnd"><div class="bImpact">${icon(game.target)}</div>
      <h1>${who}踩中炸弹！</h1><p>炸弹是 ${game.target} · 共猜了 ${game.history.length} 次</p></div>
      <div class="bLog">${game.history.map((v,i)=>`<span>${seat(i)} <strong>${v}</strong></span>`).join('')}</div>
      <button class="bPrimary" id="bAgain">再来一局</button>`)
    const next=find('#bAgain')
    next.onclick=()=>start(game.round+1)
    if(animate){
      next.disabled=true
      setTimeout(()=>next.disabled=false,850)
      if(!reduced())explode()
    }
  }
  function explode(){
    const impact=find('.bImpact')
    impact.classList.add('burst')
    const effects=document.createElement('div')
    effects.className='bEffects'
    impact.append(effects)
    for(let i=0;i<65;i++){
      const ember=document.createElement('i')
      const angle=Math.random()*Math.PI*2,speed=80+Math.random()*240
      const x=Math.cos(angle)*speed,y=Math.sin(angle)*speed
      const smoke=i<12
      ember.className=smoke?'smoke':'spark'
      ember.style.background=smoke?'#754436':['#ffc357','#ff6533','#fff4b0'][i%3]
      effects.append(ember)
      ember.animate([
        {transform:'scale(.3)',opacity:1},
        {transform:`translate(${x*.75}px,${y*.75}px) scale(${smoke?1.3:1}) rotate(190deg)`,opacity:smoke ? .35 : 1,offset:.45},
        {transform:`translate(${x}px,${y+(smoke?-85:128)}px) scale(${smoke?1.7:.2}) rotate(370deg)`,opacity:0}
      ],{duration:650+Math.random()*580,delay:160+Math.random()*110,easing:'ease-out',fill:'both'})
    }
    setTimeout(()=>effects.remove(),1550)
  }
  function sound(boom){
    if(!prefs.sound)return
    try{
      context??=new (window.AudioContext||window.webkitAudioContext)()
      context.resume().catch(()=>{})
      const t=context.currentTime,osc=context.createOscillator(),g=context.createGain()
      osc.frequency.setValueAtTime(boom?170:590,t)
      osc.frequency.exponentialRampToValueAtTime(boom?32:320,t+(boom ? .55:.09))
      g.gain.setValueAtTime(boom ? .4:.09,t)
      g.gain.exponentialRampToValueAtTime(.0001,t+(boom ? .9:.12))
      osc.connect(g).connect(context.destination)
      osc.start(t);osc.stop(t+1)
      if(!boom)return
      const noise=context.createBufferSource(),filter=context.createBiquadFilter(),volume=context.createGain()
      noise.buffer=context.createBuffer(1,context.sampleRate,context.sampleRate)
      const data=noise.buffer.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      filter.frequency.setValueAtTime(4300,t+.16)
      filter.frequency.exponentialRampToValueAtTime(130,t+.96)
      volume.gain.setValueAtTime(.53,t+.16)
      volume.gain.exponentialRampToValueAtTime(.001,t+1.14)
      noise.connect(filter).connect(volume).connect(context.destination)
      noise.start(t+.16)
    }catch{}
  }
  try{
    prefs={...prefs,...JSON.parse(localStorage.getItem(prefKey))}
    game=JSON.parse(sessionStorage.getItem(key))
    if(game&&!document.querySelector('#dice[open]')){
      if(game.over)result()
      else board()
      root.showModal()
      wake()
    }
  }catch{}
  return ()=>{
    prefs.players=0
    setup()
    root.showModal()
  }
})()
