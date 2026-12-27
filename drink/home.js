const $=s=>document.querySelector(s),q=$('#query'),n=$('#count'),g=$('#gear'),m=$('#modes'),a=$('article')
;(()=>{
  const grid=$('#grid'),more=$('#more'),rules=$('#rules')
  const hints={全部:'按传统玩法标注器材，同屏游戏只需一部手机。',同屏:'大家看同一块屏幕。',主持:'手机出题或计时，现场判断结果。',传看:'轮流私看，看完遮住内容再传给下一位。',徒手:'不用器材，看完规则即可玩。',实物:'需要准备实物。'}
  const gearNames={牌:'扑克牌',骰:'骰子',纸:'纸签或词卡',无:'无需器材',杯球:'杯和球',杯:'轻杯'}
  const gameTiles=[
    [20,'大话骰','#c5ead5'],[36,'五骰梭哈','#ffdfac'],[37,'喜相逢','#c9e5fa'],[38,'拔牙','#dfedac'],[53,'贪吃蛇','#cbefaa'],[41,'抓鬼','#e2d4fc'],[48,'骰子比大小','#ccece5'],
    [32,'小姐牌','#fad2df'],[33,'大姐牌','#e1d7ff'],[34,'冲浪','#bfe9eb'],[35,'冲大浪','#c7dcfa'],[0,'数字炸弹','#ffcabc'],[49,'抽牌比大小','#ffd7bc'],[46,'梦幻金花','#e6d4ff'],[47,'十点半','#ffe5b3'],[5,'扑克赛马','#f3d2ae'],[42,'JQKA','#f4ccd0'],[44,'俄罗斯轮盘赌','#c4eadf'],
    [52,'连连看','#ffd5df'],[54,'抓老头','#ffe1b6'],
  ]
  const toolTiles=[
    [40,'模拟骰子','#d0dff9'],[39,'模拟抽牌','#fae6ac'],[45,'模拟发牌','#cddffc'],[43,'模拟倒酒','#ffdfb8'],
    [50,'随机数生成器','#ffdfcb'],[51,'随机数转盘','#ded7ff'],
  ]
  const tiles=[...gameTiles,...toolTiles]
  const speed=$('#speed'),amountFilter=$('#amountFilter'),sort=$('#sortGames')
  // Estimate the relative amount per person over a round, separately from frequency.
  const amountGroups={
    少:[0,7,8,10,15,16,18,20,21,22,23,24,25,26,27,28,29,36,47,54],
    中:[3,4,6,9,12,30,32,33,38,44,46,53],
    多:[5,34,35,37,41,42,52],
    自定:[11,13,14,17,19,31,39,40,43,45,48,49,50,51]
  }
  const volume=Object.fromEntries(Object.entries(amountGroups).flatMap(([level,ids])=>ids.map(id=>[id,level])))
  // Relative frequency of penalties in a typical round, independent of serving size.
  const paceGroups={
    慢:[0,7,8,10,11,13,14,16,17,18,19,24,28,29,31,36,42,47],
    中:[3,4,6,12,15,20,21,25,26,27,30,32,33,38,44,46,54],
    快:[5,9,22,23,34,35,37,41,52,53],
    自定:[39,40,43,45,48,49,50,51]
  }
  const pace=Object.fromEntries(Object.entries(paceGroups).flatMap(([level,ids])=>ids.map(id=>[id,level])))
  const volumeLabel={少:'少量',中:'适中',多:'较多',自定:'自定'}
  const volumeTitle=v=>'预计酒量 · '+volumeLabel[v]
  const byGear=i=>games[i][3]
  const sorting={
    light:[i=>volume[i],['少','中','多','自定'],volumeTitle],
    heavy:[i=>volume[i],['多','中','少','自定'],volumeTitle],
    slow:[i=>pace[i],['慢','中','快','自定'],v=>'下酒速度 · '+v],
    fast:[i=>pace[i],['快','中','慢','自定'],v=>'下酒速度 · '+v],
    dice:[byGear,['骰','牌','无','纸','杯','杯球'],v=>gearNames[v]],
    cards:[byGear,['牌','骰','无','纸','杯','杯球'],v=>gearNames[v]],
    free:[byGear,['无','骰','牌','纸','杯','杯球'],v=>gearNames[v]]
  }
  function grouped(items,renderItem){
    if(!sort.value)return items.map(renderItem).join('')
    const [group,order,label]=sorting[sort.value]
    return order.map(key=>{
      const rows=items.filter(([id])=>group(id)===key)
      return rows.length?`<h3 class="groupTitle">${label(key)}<small>${rows.length} 款</small></h3>`+rows.map(renderItem).join(''):''
    }).join('')
  }
  const reasons={
    54:'每局只有点到炸弹的人输，格数越少，结束越快。',
    53:'手骰越少越难接上，最后几轮更容易连续落空。',
    52:'全场模式会重复计算未变的线，一手可能命中多条线。',
    47:'要等所有公牌竞拍结束才结算一次。',
    46:'庄家可以同时开多人，每位对手单独判胜负。',
    44:'开局六杯全空，先以加酒为主。之后摇到有酒的杯子才喝。',
    0:'大家轮流缩小范围，一局只有踩中炸弹的人输。',
    5:'每张跑马牌都可能让多个花色一起喝，退格牌还会叠加。',
    20:'通常要轮流叫几轮才开盅，每次开盅判一位输家。',
    32:'翻到部分点数会直接受罚，其他牌要先做任务。',
    33:'有些牌要玩小游戏，翻到 9 会让多人一起喝。',
    34:'每次猜错都算一次，同点双倍，连胜清零后继续猜。',
    35:'连续闯关，猜错可能要从头再来，同点双倍。',
    36:'翻盘会继续传给下一位，重摇后仍最小才喝。',
    37:'每次换重摇机会都要喝，撞骰还会额外计杯。',
    38:'没中就喝，剩下的骰子越少，越容易落空。',
    41:'鬼点、点数和对子可以叠加，一手可能让好几个人喝。',
    42:'通常只在第四张 A 时结算，公杯的量由大家决定。'
  }
  const faces={
    慢:'<path d="M9 18q2 2 4 0m6 0q2 2 4 0m-9 4q2 2 4 0"/>',
    中:'<path d="M11 17v2m10-2v2m-8 2q3 4 6 0"/>',
    快:'<path d="m9 16 4 2-4 1m14-3-4 2 4 1"/><path fill="#ce4d3f" d="M13 21h6q-3 8-6 0Z"/>',
    自定:'<path d="M11 17v2m8 0 3-2m-9 4q3 4 6 0"/>'
  }
  function badge(id){
    const level=pace[id]
    return `<i class="pace" data-pace="${level}" title="预计下酒速度 · ${level}"><svg viewBox="0 0 36 34" aria-hidden="true" fill="none" stroke="#3c3023" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1">
      <path d="M26 12h3q8 0 3 10l-6 2" stroke-width="3"/>
      <path d="M5 10h22l-1 17q0 4-5 4H11q-5 0-5-4Z" fill="var(--brew)"/>
      <path d="M6 13Q0 12 4 7q1-2 5-1 3-7 10-2 6-2 7 3 6 4 0 7l-6-2q-4 3-8 0Z" fill="#fffdf4"/>
      <path stroke="#ea7764" stroke-width="3" d="M9 22h1m12 0h1"/>${faces[level]}</svg>${level}</i>`
  }
  const book='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>'
  const die=(x,y,r,num,size=1,color='#fffaf0')=>{
    const points=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][num]
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${size})"><rect x="-19" y="-14" width="38" height="38" rx="9" fill="#c4b296"/><rect x="-19" y="-19" width="38" height="38" rx="9" fill="${color}"/><g stroke="none" fill="${num===1||num===4?'#ef5547':'#193832'}">${points.map(j=>`<circle cx="${(j%3-1)*10}" cy="${(Math.floor(j/3)-1)*10}" r="${num===1?7:3.8}"/>`).join('')}</g></g>`
  }
  const card=(x,y,r,rank,suit,red)=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-21" y="-28" width="42" height="59" rx="6" fill="#fffaf0"/><g stroke="none" fill="${red?'#ed504b':'#183934'}" font-family="Georgia,serif" font-weight="bold"><text x="-17" y="-11" font-size="17">${rank}</text><text text-anchor="middle" y="17" font-size="32">${suit}</text></g></g>`
  const wave='<path fill="#3489d8" d="M17 63Q38 77 63 49T118 42Q90 37 96 56T141 58Q125 92 77 87T17 63Z"/><path stroke="white" fill="none" d="M46 75Q65 77 80 59M103 71q10 5 21 0"/>'
  const pictures={
    54:'<image href="cards/kitten.svg" x="0" y="30" width="68" height="54"/><image href="cards/puppy.svg" x="92" y="27" width="68" height="58"/><image href="cards/grandpa.svg" x="32" y="3" width="96" height="82"/>',
    53:'<path d="M19 68Q43 91 71 65T119 47" fill="none" stroke="#236452" stroke-width="25"/><path d="M19 68Q43 91 71 65T119 47" fill="none" stroke="#83d389" stroke-width="19"/><path d="M137 39l13 2m-4 0 5-5" stroke="#dc5259" fill="none"/><rect x="91" y="10" width="48" height="43" rx="20" fill="#8cdf94"/><g fill="#163c35"><circle cx="106" cy="27" r="3"/><circle cx="126" cy="27" r="3"/></g><path d="M111 34q5 7 10 0" fill="none"/>'+die(39,57,-12,6,.86)+die(75,47,10,1,.84),
    52:card(34,48,-9,'4','♥',true)+card(80,46,0,'5','♥',true)+card(126,48,9,'6','♥',true)+'<path d="M28 59H132" stroke="#18a381" stroke-width="6" opacity=".7"/><circle cx="28" cy="59" r="5" fill="#ffda69"/><circle cx="132" cy="59" r="5" fill="#ffda69"/>',
    50:'<image href="cards/kitten.svg" x="29" y="0" width="102" height="86"/><rect x="39" y="49" width="82" height="39" rx="10" fill="#fffbed"/><text x="80" y="77" font-size="26" font-weight="900" stroke="none" fill="#23443c" text-anchor="middle">07</text>',
    51:'<circle cx="80" cy="48" r="40" fill="#fffbed"/>'+['#ff9389','#ffdc83','#a5e4c6','#b2d5ff','#ffaac7','#ffdc83','#a5e4c6','#b2d5ff'].map((c,i)=>`<path transform="rotate(${45*i} 80 48)" d="M80 48V12A36 36 0 0 1 105.46 22.54Z" stroke="none" fill="${c}"/>`).join('')+'<image href="cards/puppy.svg" x="59" y="27" width="42" height="42"/><path d="M72 5H88L80 23Z" fill="#ff7061"/>',
    48:die(40,57,-16,2,.9)+die(115,39,14,6,1.18)+'<path d="M84 35 65 47 84 55" stroke-width="6" fill="none"/>',
    49:card(39,53,-12,'4','♠')+card(117,43,12,'A','♥',true)+'<path d="M87 36 70 47 87 55" stroke-width="6" fill="none"/>',
    47:card(57,45,-16,'10','♥',true)+card(99,45,14,'J','♠')+'<rect x="51" y="59" width="61" height="28" rx="13" fill="#ffd067"/><text x="81" y="79" stroke="none" fill="#183934" text-anchor="middle" font-size="20" font-weight="900">10½</text>',
    46:card(46,52,-20,'Q','♥',true)+card(79,41,0,'K','♥',true)+'<g transform="translate(113 51) rotate(19)"><rect x="-21" y="-29" width="42" height="58" rx="6" fill="#744caa"/><path fill="#ffe391" d="M0-20 5-6 17 0 5 5 0 19-5 5-17 0-5-6Z" stroke="none"/></g>',
    45:card(47,53,-27,'A','♠')+card(79,41,-4,'K','♥',true)+card(112,50,21,'Q','♣'),
    44:`<circle cx="80" cy="48" r="40" fill="#196452"/><circle cx="80" cy="48" r="31" fill="none" stroke="#e7be68" stroke-width="12"/>${Array.from({length:6},(_,i)=>`<circle cx="${80+31*Math.sin(i*Math.PI/3)}" cy="${48+31*Math.cos(i*Math.PI/3)}" r="7" fill="${i%2?'#ff9f49':'#fffae8'}"/>`).join('')}${die(80,45,-13,6,.9)}`,
    43:'<path d="M47 23h66l-8 57q-25 8-50 0Z" fill="#fff9e5"/><path d="m54 43 5 32q21 6 42 0l5-32Z" fill="#f69932"/><ellipse cx="80" cy="43" rx="26" ry="6" fill="#ffd372"/><path d="M87 8v34" stroke="#ed8c2a" stroke-width="7"/><path d="m66 34 3 27" stroke="white" stroke-width="5"/><path d="M115 16l11-7m-5 18 14-2"/>',
    42:card(48,51,-23,'J','♣')+card(68,42,-7,'Q','♦',true)+card(89,42,9,'K','♠')+card(111,51,24,'A','♥',true),
    41:`<path fill="#fffdf4" d="M35 74V42a33 33 0 0 1 66 0v35Q94 88 84 75T67 75T51 75T35 74Z"/><g fill="#183934"><ellipse cx="56" cy="37" rx="3" ry="6"/><ellipse cx="81" cy="37" rx="3" ry="6"/><path d="M63 47q6 12 12 0Z"/></g><path stroke="#ed859a" stroke-width="5" d="M45 48h7m31 0h7"/>${die(108,58,14,4,1.03)}`,
    5:card(54,46,-17,'A','♥',true)+'<g fill="#365650"><path d="M72 78Q56 58 76 33L66 30 84 23 85 7 96 19 107 11 106 27 130 51 122 62 98 53Q111 65 109 78Z"/><path d="M66 78h50v7H66Z" fill="#ffcb65"/><circle cx="104" cy="36" r="3" fill="white" stroke="none"/><path d="m112 57 10-14M81 30Q64 54 78 68" stroke="#ffcf79" fill="none" stroke-width="4"/></g>',
    40:die(60,40,-18,5,1.2)+die(101,55,17,4,1.17)+'<path d="m96 21 6-11m5 17 12-8M28 59l-9 5m17 4-4 9"/>',
    39:card(54,53,-20,'K','♣')+card(78,45,-3,'Q','♥',true)+card(105,41,16,'A','♠')+'<path d="m128 15 5-6m0 14 9-2"/>',
    38:`<path d="M31 48Q37 86 80 86T129 48Z" fill="#186b60"/><ellipse cx="80" cy="48" rx="49" ry="25" fill="#f7c15f"/><ellipse cx="80" cy="48" rx="41" ry="18" fill="#125046"/>${die(62,47,-15,4,.65)}${die(98,46,12,2,.63)}${die(80,20,14,1,.79)}<path d="m51 16 7 6m49-4 8-7m-6 16 10-1"/>`,
    20:`<g transform="rotate(-19 66 45)"><path fill="#17775c" d="M46 16h40l8 53H38Z"/><ellipse cx="66" cy="16" rx="20" ry="6" fill="#6cce99"/><path d="M45 24Q65 34 87 24M41 57Q66 67 91 57" fill="none" stroke="#ffe37f" stroke-width="5"/><ellipse cx="66" cy="69" rx="28" ry="8" fill="#103e34"/></g>${die(108,56,16,5,.98)}`,
    36:die(46,42,-19,6,.84)+die(107,39,17,6,.86)+die(79,57,6,1,1.15,'#fff2cc'),
    37:die(51,45,-16,2,1.05)+die(109,45,18,5,1.05)+die(80,60,0,3,.94)+'<path d="M75 25 69 13m17 11 7-13" fill="none"/>',
    0:'<path d="M91 27q4-28 25-11" fill="none" stroke-width="5"/><path fill="#ffdb53" d="m119 3 4 10 11-4-6 10 10 6-13 1-1 11-7-11-10 4 5-11-7-7 12 2Z"/><g transform="rotate(18 77 53)"><rect fill="#70798b" x="65" y="15" width="24" height="15" rx="4"/><circle cx="77" cy="55" r="31" fill="#26394b"/><path d="M54 51q1-10 10-14" fill="none" stroke="#a7bfd2" stroke-width="5"/><text x="78" y="70" font-size="37" font-weight="900" fill="#fff1cf" stroke="none" text-anchor="middle">?</text></g>',
    32:card(63,48,-17,'K','♠')+card(93,48,13,'2','♥',true)+'<path fill="#f1667f" d="M118 57c-14-15-28 4 0 20 28-16 14-35 0-20Z"/>',
    33:card(60,51,-17,'2','♣')+card(92,52,12,'Q','♦',true)+'<path fill="#ffce50" d="m65 14 16 8L89 4l10 16 17-12-5 24-40 4Z"/><path d="m87 23 4-6 4 5-4 6Z" fill="#fb6353"/>',
    34:card(76,43,20,'A','♠')+wave,
    35:card(47,47,-20,'5','♥',true)+card(76,39,0,'J','♣')+card(105,44,20,'K','♦',true)+wave,
  }
  function art(i){
    return `<svg class="gameArt" aria-hidden="true" viewBox="0 0 160 96" stroke="#183934" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="80" cy="82" rx="49" ry="6" fill="#193932" opacity=".13" stroke="none"/><path d="m15 10 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#fffdf0" stroke-width="1.8"/><path d="M147 45v10m-5-5h10"/>${pictures[i]}</svg>`
  }
  const extra={
    0:'选好范围后轮流输入或点选数字。猜小了就往大猜，猜大了就往小猜。可以不设人数，按座位顺序轮流来。',
    20:'长按自己的骰盅查看，松手盖好。也可以点开后上滑。叫数由大家口头完成，开盅时点击所喊点数，手机自动统计。',
    36:'豹子 ＞ 四条 ＞ 葫芦 ＞ 三条 ＞ 两对 ＞ 一对 ＞ 散骰。相同牌型先比成组点数，再比散骰。完全并列最小时，各加掷一颗决胜。',
    37:'豹子 ＞ 顺子 ＞ 对子 ＞ 散骰。1 最大，顺子按 456、345、234、123 递减。有豹子时 235 最大，平时算散骰。多人骰面组合相同，各记一杯，自动重摇到不重复。',
    35:'抽牌定关数时 A 算 1，J、Q、K 算 11、12、13。猜错可按设置回到起点或留在原位，同点罚双份，累计到换人为止。'
  }
  const meta=i=>games[i][2].split('-').filter((v,j,arr)=>!j||v!==arr[0]).join('–')+' 人 · '+gearNames[games[i][3]]
  function guide(i){
    const [name,,,,,rule,idea,url]=games[i]
    const [,title,color]=tiles.find(t=>t[0]===i)
    rules.innerHTML=`<div class="ruleTop" style="background:${color}"><div><h2 id="ruleName">${name}</h2><span>${meta(i)}</span></div><form method="dialog"><button aria-label="关闭规则">×</button></form></div>
    <div class="ruleBody"><div class="paceNote">${badge(i)}<div><strong>${volumeTitle(volume[i])}　下酒速度 · ${pace[i]}</strong>${reasons[i]||'没有固定的罚酒规则，节奏由你们决定。'}</div></div><h3>怎么玩</h3><p>${rule}</p><h3>${[36,37].includes(i)?'怎么比大小':'玩法提示'}</h3><p>${extra[i]||idea}</p>
    ${i===20?'<p>默认顺子重摇。开启豹子时，含 1 凑齐同点多算一颗，纯同点多算两颗。</p>':''}
    ${i===37?'<p>金色是当前玩家，蓝色是要超过的玩家。翻盘可收手或继续摇。点玩家骰子可以清空待喝量。</p>':''}
    ${url?'<a href="'+url+'" target="_blank" rel="noopener">规则参考 ↗</a>':''}</div>
    <div class="ruleActions">${i===32||i===33?'<button id="orders">完整酒令表</button>':''}<button class="play" id="go">开始玩${title}</button></div>`
    $('#go').onclick=()=>{rules.close();play(i)}
    if($('#orders'))$('#orders').onclick=()=>{rules.close();openPoker(true,i===33)}
    rules.showModal()
    rules.scrollTop=0
  }
  let mode='全部'
  function render(){
    const keepOpen=more.open&&!more.hidden
    const term=q.value.toLowerCase().replace(/\s/g,'')
    const active=!!(term||amountFilter.value||sort.value||speed.value||+n.value||g.value||mode!=='全部')
    for(const b of m.children)b.setAttribute('aria-pressed',b.textContent===mode)
    function match(i){
      if(amountFilter.value&&volume[i]!==amountFilter.value)return false
      if(speed.value&&pace[i]!==speed.value)return false
      const [name,alias,num,gear,type]=games[i], [lo,hi]=num.split('-').map(Number)
      if(+n.value&&(+n.value<lo||+n.value>hi||gear==='杯'&&n.value%2))return false
      if(g.value==='only'?gear!=='无'&&!tiles.some(t=>t[0]===i):!gear.includes(g.value))return false
      if(mode!=='全部'&&mode!==type)return false
      return (name+alias+gearNames[gear]+(gear==='骰'?'色子':'')).toLowerCase().replace(/\s/g,'').includes(term)
    }
    const visible=tiles.filter(([i])=>match(i))
    const renderTile=([i,title,color])=>`<div class="gameTile" style="--tint:${color}">
      <button class="startTile" data-game="${i}" aria-label="开始${games[i][0]}，${meta(i)}，酒量${volumeLabel[volume[i]]}，下酒速度${pace[i]}">
        <strong>${title}${i===37?'<small>追风</small>':''}</strong><span>${i===50||i===51?"1–12 人 · 徒手":i===49?"2–12 人 · 牌":i===48?"2–12 人 · 骰":meta(i)}</span>${badge(i)}${art(i)}
        <i class="volumeTag" title="${volumeTitle(volume[i])}">${volumeLabel[volume[i]]}</i><svg class="startArrow" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#173e36"/><path d="M13 10 22 16 13 22Z" fill="white" stroke="white" stroke-width="2" stroke-linejoin="round"/></svg>
      </button><button class="guide" data-rule="${i}" aria-label="${title}规则">${book}规则</button></div>`
    const tools=visible.filter(tile=>toolTiles.includes(tile))
    grid.innerHTML=grouped(visible.filter(tile=>gameTiles.includes(tile)),renderTile)
    if(tools.length){
      grid.insertAdjacentHTML('beforeend',`<h3 class="groupTitle">模拟与随机工具<small>${tools.length} 款</small></h3>`+grouped(tools,renderTile))
    }
    const tutorials=Object.keys(games).map(Number).filter(i=>!tiles.some(t=>t[0]===i)&&match(i))
    a.innerHTML=grouped(tutorials.map(i=>[i]),([i])=>{
      const [name,,,gear,type,rule,,url]=games[i]
      return `<details><summary><span><strong>${name}</strong><small>${meta(i)}${gear==='杯'?'（偶数）':''} · 酒量${volumeLabel[volume[i]]}</small></span><em>${type}</em>${badge(i)}</summary><aside><p>${rule}</p>${url?'<p><a href="'+url+'" target="_blank" rel="noopener">规则参考 ↗</a></p>':''}</aside></details>`
    })
    more.hidden=!tutorials.length
    more.open=tutorials.length>0&&(!visible.length||keepOpen)
    $('#moreCount').textContent=tutorials.length+' 款教程'
    $('#status').textContent=visible.length+' 款'
    $('#hint').textContent=hints[mode]
    $('#reset').hidden=!active
    for(const select of [amountFilter,g,sort])select.classList.toggle('filtered',!!select.value)
    if(!visible.length)grid.innerHTML='<p>'+(tutorials.length?'匹配到的教程在下方。':'没有匹配的游戏，试试其他条件。')+'</p>'
  }
  grid.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.hasAttribute('data-rule'))guide(+b.dataset.rule)
    else play(+b.dataset.game)
  }
  for(let i=1;i<=12;i++)n.add(new Option(i+' 人',i))
  for(const k in hints){
    const b=document.createElement('button')
    b.textContent=k
    b.onclick=()=>{mode=k;render()}
    m.append(b)
  }
  $('#toggle').onclick=()=>{
    const f=$('#filters')
    f.hidden=!f.hidden
    $('#toggle').setAttribute('aria-expanded',!f.hidden)
  }
  $('#reset').onclick=()=>{n.value='0';q.value=g.value=speed.value=amountFilter.value=sort.value='';mode='全部';more.open=false;render()}
  q.oninput=n.onchange=g.onchange=speed.onchange=amountFilter.onchange=sort.onchange=render
  render()
})()

// Leave the lobby, rule sheets and native editing menus alone.
function guardGamePress(event){
  const target=event.target instanceof Element?event.target:event.target.parentElement
  if(target?.closest('#poker,#dice,#bomb')&&!target.closest('input,textarea,select,a,[contenteditable="true"]')){
    event.preventDefault()
  }
}
for(const type of ['selectstart','contextmenu','dragstart'])document.addEventListener(type,guardGamePress,true)
