// Keep the current board mounted while confirming, including any uncommitted input.
function addReplay(root,restart,message='将清空本局进度，沿用当前设置重新开局。'){
  const header=root.querySelector('.pTop,.bTop,.frame > .bar')
  const full=header.querySelector('#pFull,#bFull,#full')
  const tools=document.createElement('div')
  tools.className='replayTools'
  tools.innerHTML='<button class="replayButton" type="button">重玩</button>'
  if(full)tools.append(full)
  const end=header.lastElementChild
  if(end.tagName==='DIV')end.replaceWith(tools)
  else header.append(tools)
  header.classList.add('replayHeader')
  tools.firstElementChild.onclick=()=>{
    const dialog=document.createElement('dialog')
    dialog.className='replayConfirm'
    dialog.setAttribute('aria-label','重新开局')
    dialog.innerHTML='<form method="dialog"><h2>重新开局？</h2><p></p><button value="stay" autofocus>继续本局</button><button value="restart">确认重玩</button></form>'
    dialog.querySelector('p').textContent=message
    document.body.append(dialog)
    dialog.onclose=()=>{
      dialog.remove()
      if(dialog.returnValue==='restart'&&root.open)restart()
    }
    dialog.showModal()
  }
}

// Move the live controls after each board has bound its handlers and replay action.
function boardSettings(root,groups){
  const wrap=root.firstElementChild
  queueMicrotask(()=>{
    if(!wrap.isConnected)return
    const header=wrap.querySelector('.pTop,.bar')
    const tools=header.lastElementChild
    const panel=document.createElement('dialog')
    panel.className='boardSettings'
    panel.setAttribute('aria-label','游戏设置')
    panel.innerHTML='<div class="settingsHead"><strong>游戏设置</strong><button autofocus>完成</button></div>'
    const close=()=>panel.close()
    panel.querySelector('button').onclick=close
    panel.onclick=e=>{
      if(e.target!==panel)return
      const r=panel.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
    }
    for(const [selector,label] of [...groups,['.replayButton']]){
      const item=wrap.querySelector(selector)
      if(!item)continue
      if(label){
        if(item.matches('button'))item.textContent=label
        else{
          const caption=document.createElement('strong')
          caption.textContent=label
          panel.append(caption)
        }
      }
      if(item.matches('button:not([aria-pressed],[role=switch]),.drawTools,.pTools,.lkTop'))
        item.addEventListener('click',close,true)
      panel.append(item)
    }
    if(panel.children.length===1)return
    header.classList.add('replayHeader')
    tools.classList.add('replayTools')
    const open=document.createElement('button')
    open.textContent='设置'
    open.className='openSettings'
    open.onclick=()=>panel.showModal()
    tools.prepend(open)
    root.append(panel)
  })
}
