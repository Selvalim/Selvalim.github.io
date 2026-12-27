function createLucky({root,get,page,wake,reduced}){
  const rounds=new Map()
  let wheel,state,title,animation
  const size=()=>state.max-state.min+1
  const available=()=>size()-(state.unique?state.used.size:0)
  function start(min,max,unique){
    state={min,max,unique,history:[],used:new Set(),count:0}
    rounds.set(wheel,state)
    board()
  }
  function open(spin,count){
    if(root.open)return
    wheel=spin
    title=wheel?'随机数转盘':'随机数生成器'
    root.dataset.variant='lucky'
    root.setAttribute('aria-label',title)
    root.showModal()
    state=rounds.get(wheel)
    if(state)board()
    else start(1,count>=2?count:wheel?8:100,false)
    wake()
  }
  function back(){
    animation?.cancel()
    root.close()
  }
  function settings(toggle=false){
    const d=document.createElement('dialog')
    d.className='replayConfirm luckySettings'
    d.innerHTML=`<form method="dialog">
      <h2>数字范围</h2>
      <div class="luckyBounds"><label>最小值<input type="number" inputmode="numeric" name="low" required></label>
      <label>最大值<input type="number" inputmode="numeric" name="high" required></label></div>
      <div class="luckyQuick">${(wheel?[6,8,12,24]:[6,10,100,1000]).map(end=>`<button type="button" data-end="${end}">1~${end}</button>`).join('')}</div>
      <label>不重复抽取<input type="checkbox" name="distinct"></label>
      <p aria-live="polite"></p>
      <button type="button" id="lkCancel">取消</button><button value="apply">确定</button></form>`
    const form=d.querySelector('form'),{low,high,distinct}=form.elements
    low.value=state.min
    high.value=state.max
    distinct.checked=toggle===true?!state.unique:state.unique
    function validate(){
      const min=low.valueAsNumber,max=high.valueAsNumber,limit=wheel?999:999999
      const error=![min,max].every(v=>Number.isInteger(v)&&Math.abs(v)<=limit)?'请输入 −'+limit+' 到 '+limit+' 的整数':
        min>=max?'最大值要大于最小值':wheel&&max-min>=24?'转盘最多放 24 个数字':''
      form.querySelector('p').textContent=error||'含两端，共 '+(max-min+1)+' 个数字。修改设置会清空记录。'
      form.querySelector('[value=apply]').disabled=!!error
    }
    form.oninput=validate
    form.querySelectorAll('[data-end]').forEach(b=>b.onclick=()=>{
      low.value=1
      high.value=b.dataset.end
      validate()
    })
    form.querySelector('#lkCancel').onclick=()=>d.close()
    d.onclose=()=>{
      d.remove()
      if(d.returnValue==='apply'&&root.open&&(low.valueAsNumber!==state.min||high.valueAsNumber!==state.max||distinct.checked!==state.unique))
        start(low.valueAsNumber,high.valueAsNumber,distinct.checked)
    }
    validate()
    document.body.append(d)
    d.showModal()
  }
  const colors=['#ffc2b7','#ffe597','#b8ead3','#c4e0ff','#e3c9fb','#ffcee5']
  function dial(){
    const step=360/size(),radians=step*Math.PI/360
    const x=180*Math.sin(radians),y=-180*Math.cos(radians)
    const sectors=Array.from({length:size()},(_,i)=>{
      const v=state.min+i
      const font=Math.min(34,Math.floor(1110/size()/String(v).length))
      return `<g transform="rotate(${i*step})">
        <path d="M0 0 L${-x} ${y} A180 180 0 0 1 ${x} ${y} Z" fill="${colors[i%colors.length]}" stroke="#fffdf6" stroke-width="3"/>
        <text x="0" y="-137" dominant-baseline="central" text-anchor="middle" font-weight="850" font-size="${font}" fill="#193c34">${v}</text>
        <circle cy="-165" r="4" fill="#fffdf6"/></g>`
    }).join('')
    return `<svg class="lkDial" viewBox="-188 -188 376 376">${sectors}</svg>
      <span class="lkPin"></span><span class="lkHub"><img src="cards/puppy.svg" alt=""></span>`
  }
  function board(){
    const {min,max,unique}=state
    page(wheel?'luckyWheel':'luckyNumber',title,`
      <div class="lkTop"><button id="lkRange">${min} ~ ${max}　⌄</button><button id="lkMode" aria-pressed="${unique}">${unique?'不重复 ✓':'可重复'}</button></div>
      <div class="lkStage"><button id="lkToy" aria-label="${wheel?'转动转盘':'抽取数字'}">
        ${wheel?dial():'<img class="lkCat" src="cards/kitten.svg" alt=""><span class="lkTicket"><b id="lkNumber"></b></span>'}
        </button></div>
      <div class="lkResult" aria-live="polite"><strong></strong><small></small></div>
      <div class="lkHistory"></div>
      <button id="lkGo" class="pMain"></button>`)
    get('#pBack').textContent='‹ 游戏库'
    addReplay(root,()=>start(min,max,unique),'保留范围，清空抽取记录，所有数字重新参加。')
    get('#lkRange').onclick=()=>settings()
    get('#lkMode').onclick=()=>{
      if(!state.count)start(min,max,!unique)
      else settings(true)
    }
    get('#lkGo').onclick=get('#lkToy').onclick=draw
    refresh()
  }
  function refresh(){
    const last=state.history[0]
    if(wheel){
      get('.lkDial').style.transform='rotate('+(state.count?-(last-state.min)*360/size():0)+'deg)'
      get('.lkDial').querySelectorAll('g').forEach((g,i)=>{
        const v=state.min+i
        g.classList.toggle('used',state.used.has(v)&&v!==last)
        g.classList.toggle('picked',v===last)
      })
    }else{
      get('#lkNumber').textContent=last??'?'
      get('#lkNumber').style.setProperty('--digits',Math.max(2,String(last??'?').length))
    }
    get('.lkResult strong').textContent=state.count?(wheel?'抽中 '+last+' 号':'第 '+state.count+' 次抽取'):(wheel?'小狗帮你选':'今天的幸运数字')
    get('.lkResult small').textContent=state.unique?'剩余 '+available()+' / '+size()+' 个数字':wheel?'看顶部指针 · 可重复':'点击号码牌也能抽取'
    get('.lkHistory').innerHTML=state.count?'<span>最近</span>'+state.history.map(v=>`<b>${v}</b>`).join(''):'<span>抽取记录会出现在这里</span>'
    get('#lkGo').textContent=!available()?'已抽完 · 重新开始':wheel?'转一转':state.count?'再抽一次':'生成随机数'
  }
  function draw(){
    if(animation)return
    if(!available())return start(state.min,state.max,state.unique)
    // Select a uniform index in the remaining range, skipping previously drawn values.
    let result=state.min+Math.floor(Math.random()*available())
    for(const used of [...state.used].sort((a,b)=>a-b)){
      if(used>result)break
      result++
    }
    const toy=get('#lkToy')
    function finish(){
      if(!toy.isConnected||!root.open)return
      state.count++
      if(state.unique)state.used.add(result)
      state.history=[result,...state.history].slice(0,5)
      refresh()
      if(!reduced())get('.lkResult strong').animate([{transform:'scale(.8)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:310})
    }
    if(reduced())return finish()
    const controls=root.querySelectorAll('#lkRange,#lkMode,#lkGo,#lkToy,.replayButton')
    controls.forEach(b=>b.disabled=true)
    get('#lkGo').textContent=wheel?'转动中…':'抽取中…'
    get('.lkResult strong').textContent=wheel?'会是哪一个？':'小猫选号码…'
    let ticker
    if(wheel){
      const el=get('.lkDial'),step=360/size()
      const from=state.count?-(state.history[0]-state.min)*step:0
      const to=1800-(result-state.min)*step
      const old=el.querySelector('.picked')
      old?.classList.remove('picked')
      if(state.unique)old?.classList.add('used')
      animation=el.animate([{transform:'rotate('+from+'deg)'},{transform:'rotate('+to+'deg)'}],{duration:2900,easing:'cubic-bezier(.18,.7,.17,1)'})
    }else{
      const num=get('#lkNumber')
      num.style.setProperty('--digits',Math.max(2,String(state.max).length,String(state.min).length))
      ticker=setInterval(()=>{num.textContent=state.min+Math.floor(Math.random()*size())},55)
      animation=toy.animate([{transform:'rotate(-3deg)'},{transform:'rotate(3deg)'},{transform:'rotate(-3deg)'}],{duration:205,iterations:3})
    }
    const current=animation
    current.finished.then(()=>{clearInterval(ticker);finish()},()=>clearInterval(ticker)).finally(()=>{
      if(animation===current)animation=null
      controls.forEach(b=>b.disabled=false)
    })
  }
  return {open,back}
}
