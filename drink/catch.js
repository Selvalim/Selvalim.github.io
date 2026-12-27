function createCatch({root,get,page,wake}){
  const sizes=[4,6,9,12,16,20,25,36],names=['老爷爷','小猫','小狗'],files=['grandpa','kitten','puppy']
  const key='drink.catch.v1'
  let game
  function save(){
    try{sessionStorage.setItem(key,JSON.stringify(game))}catch{}
  }
  function open(){
    if(root.open)return
    let size=9
    try{
      size=Number(localStorage.getItem(key))
      const s=JSON.parse(sessionStorage.getItem(key))
      if(sizes.includes(s?.faces.length)&&s.faces.every(i=>files[i])&&s.faces[s.bomb]!==undefined&&
        Array.isArray(s.picks)&&s.picks.every(i=>Number.isInteger(i)&&s.faces[i]!==undefined)&&
        Number.isInteger(s.start)&&s.start>=0&&s.start<=s.picks.length)game=s
    }catch{}
    root.dataset.variant='catch'
    root.setAttribute('aria-label','抓老头')
    root.showModal()
    if(game)board()
    else start(sizes.includes(size)?size:9)
    wake()
  }
  function start(size){
    const faces=Array.from({length:size},(_,i)=>i%3)
    for(let i=size-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[faces[i],faces[j]]=[faces[j],faces[i]]
    }
    game={faces,bomb:Math.floor(Math.random()*size),picks:[],start:0}
    try{localStorage.setItem(key,size)}catch{}
    save()
    board()
  }
  function expression(kind,angry){
    const eyes=angry?
      '<path d="M46 62l34 16m40 0 34-16" stroke-width="9"/><path d="M67 75v7m66-7v7" stroke-width="10"/>':
      '<path d="M53 80q12-22 24 0m46 0q12-22 24 0" fill="none" stroke-width="8"/>'
    const mouth=angry?
      '<path d="M75 125q25-30 50 0Z" fill="#ed6662"/>':
      '<path d="M72 99q28 10 56 0c-3 47-53 47-56 0Z" fill="#923d46"/><path d="M85 123q15-12 30 0" stroke="#ff9690" stroke-width="9"/>'
    const grandpa=`<path d="M27 115Q-5 108 13 81C-2 64 12 43 30 45Q31 18 63 28Q100-1 137 28Q169 18 170 45C188 43 202 64 187 81Q205 108 173 115Z" fill="#fff9ea"/>
      <ellipse fill="${angry?'#ff9879':'#ffc7a4'}" cx="100" cy="83" rx="74" ry="70"/>
      <path d="M100 15q-10-12-21-6m21 6q7-15 15-11M26 74h15m44 0q15-9 30 0m44 0h15" fill="none"/>
      <g fill="#fffbe9"><circle cx="64" cy="74" r="22"/><circle cx="136" cy="74" r="22"/></g>
      ${eyes}<g transform="translate(0 12)">${mouth}</g>
      <path fill="#fffdf4" d="M100 99q-20-13-35 8-9 11-21 6 15 24 56 3 41 21 56-3-12 5-21-6-15-21-35-8Z"/>
      <ellipse cx="100" cy="95" rx="11" ry="8" fill="#ffac89"/> `
    const cat=`<path d="M20 69Q11 6 27 6Q35 4 70 30Q99 23 130 30Q165 4 173 6Q189 6 180 69Q211 157 100 157T20 69" fill="${angry?'#ffc6a0':'#fff8df'}"/>
      <path d="M29 54 27 20 53 40M147 40 173 20 171 54" fill="#ffaaa0" stroke="none"/>
      <path d="M83 33v14m17-15v11m17-10v14" stroke="#f5ad4c" stroke-width="10"/>
      <path d="M22 86 5 83m18 17-15 5m170-19 17-3m-18 17 15 5M95 86h10l-5 5Z" fill="#233e36"/>${eyes}${mouth}`
    const dog=`<path d="M40 38Q-6 43 5 95Q14 114 47 92L60 35M160 38Q206 43 195 95Q186 114 153 92L140 35" fill="#bd7541"/>
      <path d="M25 71Q33 12 100 12Q167 12 175 71C187 134 145 154 100 154S13 134 25 71Z" fill="${angry?'#ffa062':'#ffcd7c'}"/>
      <ellipse cx="100" cy="114" rx="48" ry="30" fill="#fff7df" stroke="none"/>
      ${eyes}${mouth}<ellipse cx="100" cy="90" rx="11" ry="7" fill="#233e36"/>`
    return `<svg viewBox="0 0 200 164" aria-hidden="true" stroke="#233e36" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      ${[grandpa,cat,dog][kind]}
      <path d="M44 99h10m92 0h10" stroke="#fc8079" stroke-width="10"/>
      ${angry?'<path d="M153 12q1 13-12 13m36 0q-13 0-13-13m-11 36q1-13-12-13m36 0q-13 0-13 13" fill="none" stroke="#df313a" stroke-width="7"/>':''}
    </svg>`
  }
  function explode(kind,number,size){
    const mask=document.createElement('dialog')
    mask.className='ctBlast'
    mask.setAttribute('aria-label','点到炸弹，你输了')
    mask.innerHTML=`<div class="ctBurst">${expression(kind,true)}</div>
      <div class="ctResult"><b>${number} 号 · ${names[kind]}生气了</b><h2>炸啦！你输了</h2>
      <button id="ctAgain">再来一局</button><button id="ctReview">看看刚才的头像</button></div>`
    document.body.append(mask)
    mask.onclose=()=>mask.remove()
    mask.querySelector('#ctAgain').onclick=()=>{mask.close();start(size)}
    mask.querySelector('#ctReview').onclick=()=>mask.close()
    mask.showModal()
  }
  function board(){
    const {faces,picks,bomb}=game,size=faces.length
    const cols=Math.floor(Math.sqrt(size))
    page('catch','抓老头',`
      <div class="ctSizes">${sizes.map(n=>`<button data-size="${n}" aria-pressed="${size===n}">${n} 格</button>`).join('')}</div>
      <div class="ctMeter"><b id="ctLeft"></b><span>藏着 1 颗炸弹</span></div>
      <div class="ctGrid${size>=16?' ctDense':''}" style="--cols:${cols};--rows:${size/cols}">
      ${faces.map((f,i)=>`<button class="ctFace" data-kind="${f}" aria-label="${i+1} 号，${names[f]}"><img draggable="false" src="cards/${files[f]}.svg" alt=""><span>${i+1}</span></button>`).join('')}</div>
      <div class="ctFoot"><strong aria-live="polite"></strong><button class="pMain" id="ctPass"></button></div>`)
    get('#pBack').textContent='‹ 游戏库'
    addReplay(root,()=>start(size),'重新排列头像，随机藏好一颗炸弹。')
    const grid=get('.ctGrid'),buttons=[...grid.children],pass=get('#ctPass')
    const lost=()=>picks.includes(bomb)
    root.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{
      const n=+b.dataset.size
      if(size!==n&&(!picks.length||lost()||confirm('切换格数会重新开局，确定切换？')))start(n)
    })
    function render(){
      const over=lost(),hits=picks.length-game.start
      buttons.forEach((b,i)=>{
        const safe=picks.includes(i)&&bomb!==i
        b.disabled=over||safe
        if(safe&&!b.classList.contains('safe')){
          b.classList.add('safe')
          b.setAttribute('aria-label',i+1+' 号，'+names[faces[i]]+'笑了，安全')
          b.innerHTML=expression(faces[i],false)
        }
      })
      if(over){
        const b=buttons[bomb]
        b.classList.add('boom')
        b.setAttribute('aria-label',bomb+1+' 号，炸弹')
        b.innerHTML=expression(faces[bomb],true)
        explode(faces[bomb],bomb+1,size)
      }
      grid.classList.toggle('over',over)
      get('#ctLeft').textContent=over?'第 '+picks.length+' 次点中':'剩 '+(size-picks.length)+' 个头像'
      get('.ctFoot strong').textContent=over?(bomb+1)+' 号爆炸！你输了':hits?'安全！已点 '+hits+' 个，可继续':'轮到你了，至少点 1 个'
      pass.disabled=!hits&&!over
      pass.textContent=over?'再来一局':hits?'传给下一位':'点头像，躲开炸弹'
      pass.onclick=over?()=>start(size):()=>{
        if(picks.length===game.start)return
        game.start=picks.length
        save()
        render()
      }
    }
    buttons.forEach((b,i)=>b.onclick=()=>{
      if(lost()||picks.includes(i))return
      picks.push(i)
      save()
      render()
    })
    render()
  }
  return {open}
}
