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
