/* ============================================================
 * 扫文站 · 应用逻辑（路由 + 视图 + 交互）
 * ============================================================ */
const { SECTIONS, SENSITIVE_GROUPS, CONFLICT_RULES, EDGE_BASE, EDGE_DETAIL } = window.SW;
const S = window.SWStore;
let PREFS = JSON.parse(localStorage.getItem('sw_prefs')||'[]');
let filterState = { sec:'dm', dims:[], keyword:'', sort:'score_desc', matchMode:'part', fuzzy:false, exclude:[] };

/* ---------------- 工具 ---------------- */
const $ = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>[...r.querySelectorAll(s)];
function esc(t){ return (t||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function toast(msg){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),2200); }
function navigate(h){ location.hash = h; }
function frameCls(key){ const f=(S.avatarFrames().find(x=>x.key===key)); return f? f.cls : ''; }

/* ---------------- 顶部 / Tab ---------------- */
function topbar(){
  const u = S.currentUser();
  const coin = u? (u.coins.wenjin+u.coins.wenyin+u.coins.wenzhu+u.coins.wenbao) : 0;
  const tierName = u? (S.membershipTiers().find(m=>m.tier===u.membership.tier)||{}).name : '';
  const unread = u? S.unreadCount() : 0;
  return `<header class="topbar"><div class="wrap row">
    <a class="brand" href="#/home"><span class="seal">扫</span>扫文站</a>
    <nav class="nav-links">
      <a href="#/home">首页</a>
      <a href="#/plaza">广场</a>
      <a href="#/community">社区</a>
      <a href="#/filter?sec=dm">检索</a>
      <a href="#/bounty">悬赏</a>
      <a href="#/tasks">任务</a>
      <a href="#/membership">会员</a>
      <a href="#/me">我的</a>
    </nav>
    <div class="spacer"></div>
    ${u?`<span class="tier-chip" title="会员等级">${tierName}</span>`:''}
    <a class="coin-chip" href="#/coins" title="四币">◈ ${coin}</a>
    ${u?`<a class="icon-btn msg-btn" href="#/messages" title="消息">✉${unread?`<span class="badge">${unread}</span>`:''}</a>`:''}
    <button class="icon-btn" id="themeBtn" title="昼夜">${document.body.classList.contains('night')?'☀':'☾'}</button>
  </div></header>`;
}
function tabbar(){
  const u = S.currentUser();
  const cur = location.hash;
  return `<nav class="tabbar">
    <a href="#/home" class="${cur.startsWith('#/home')?'active':''}"><span class="ic">⌂</span>首页</a>
    <a href="#/community" class="${cur.startsWith('#/community')?'active':''}"><span class="ic">❀</span>社区</a>
    <a href="#/publish" class="plus"><span class="ic">＋</span></a>
    <a href="#/bounty" class="${cur.startsWith('#/bounty')?'active':''}"><span class="ic">❖</span>悬赏</a>
    <a href="#/me" class="${cur.startsWith('#/me')?'active':''}"><span class="ic">☻</span>我的</a>
  </nav>`;
}

/* ============================================================
 * 启动页
 * ============================================================ */
function viewSplash(){
  document.body.innerHTML = `<div id="splash">
    <div class="verse" id="verse"></div>
    <div class="sub">因热爱相遇 · 许不爱自由</div>
    <div class="skip" id="skipSplash">跳过 →</div>
  </div>`;
  const text = '因热爱相遇，许不爱自由。';
  const v = $('#verse');
  [...text].forEach((ch,i)=>{
    const s=document.createElement('span');
    s.textContent = ch==='，'||ch==='。' ? ch+'\u200b' : ch;
    s.style.animationDelay=(i*0.12)+'s';
    v.appendChild(s);
  });
  const go = ()=>{ const u=S.currentUser(); navigate(u?'#/home':'#/auth'); };
  setTimeout(go, 2600);
  $('#skipSplash').onclick = go;
}

/* ============================================================
 * 登录 / 注册
 * ============================================================ */
function viewAuth(){
  let tab='login', nick='', phone='', cats={};
  const render = ()=>{
    const catsList = Object.values(SECTIONS);
    document.body.innerHTML = topbar() + `<div class="wrap"><div class="auth-wrap">
      <div class="card auth-card">
        <div class="auth-tabs">
          <div class="opt ${tab==='login'?'on':''}" data-t="login">手机号登录</div>
          <div class="opt ${tab==='register'?'on':''}" data-t="register">注册</div>
        </div>
        <div class="field"><label>手机号</label><input type="text" id="phone" placeholder="请输入手机号" value="${esc(phone)}"></div>
        ${tab==='register'?`<div class="field"><label>昵称</label><input type="text" id="nick" placeholder="给自己起个名字" value="${esc(nick)}"></div>
        <div class="field"><label>选择关注类目 <span class="hint">可多选，注册未选的首页默认隐藏</span></label>
          <div class="cat-grid">${catsList.map(c=>`<div class="cat-pick ${cats[c.key]?'on':''}" data-c="${c.key}">${c.name}<div class="d">${c.desc}</div></div>`).join('')}</div>
        </div>`:''}
        <button class="btn btn-primary btn-block" id="submitAuth" style="margin-top:18px">${tab==='login'?'登 录':'注 册 并 进 入'}</button>
        <button class="btn btn-ghost btn-block wx-btn" id="wxBtn" style="margin-top:10px">𝒲 微信一键登录</button>
        <button class="btn btn-ghost btn-block" id="guestBtn" style="margin-top:10px">游客体验 →</button>
      </div>
    </div></div>` + tabbar();
    bindAuth();
  };
  const bindAuth = ()=>{
    $$('.auth-tabs .opt').forEach(o=>o.onclick=()=>{ tab=o.dataset.t; render(); });
    $$('.cat-pick').forEach(o=>o.onclick=()=>{ const k=o.dataset.c; cats[k]=!cats[k]; render(); });
    $('#guestBtn').onclick=()=>{ S.register({phone:'guest'+S.uid().slice(1), nick:'游客'+Math.floor(Math.random()*900+100), cats:Object.keys(SECTIONS)}); navigate('#/home'); };
    $('#wxBtn').onclick=()=>openWechatModal();
    $('#submitAuth').onclick=()=>{
      phone=$('#phone').value.trim();
      if(!/^\d{6,}$/.test(phone)){ toast('请输入有效手机号'); return; }
      if(tab==='login'){ S.login(phone); navigate('#/home'); }
      else{
        nick=$('#nick').value.trim();
        const sel=Object.keys(cats).filter(k=>cats[k]);
        if(sel.length===0){ toast('至少选择一个类目'); return; }
        S.register({phone, nick, cats:sel}); navigate('#/home');
      }
    };
  };
  render();
}

function openWechatModal(){
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-mask" id="wxm"><div class="modal">
    <h3 style="color:var(--red)">微信一键登录</h3>
    <p class="muted">微信登录仍需绑定手机号（一个手机号仅对应一个账号）。演示环境将自动模拟微信昵称。</p>
    <div class="field"><label>微信昵称（演示自动填充）</label><input type="text" id="wx_nick" value="微信书友${Math.floor(Math.random()*900+100)}"></div>
    <div class="field"><label>绑定手机号</label><input type="text" id="wx_phone" placeholder="请输入手机号"></div>
    <button class="btn btn-primary btn-block" id="wx_confirm">授权并登录</button>
    <button class="btn btn-ghost btn-block" id="wx_cancel" style="margin-top:8px">取消</button>
  </div></div>`);
  $('#wx_cancel').onclick=()=>$('#wxm').remove();
  $('#wx_confirm').onclick=()=>{
    const phone=$('#wx_phone').value.trim(); const nick=$('#wx_nick').value.trim();
    if(!/^\d{6,}$/.test(phone)){ toast('请输入有效手机号'); return; }
    const r=S.wechatLogin(phone, nick, '微');
    if(!r.ok){ toast(r.msg); return; }
    $('#wxm').remove(); toast(r.isNew?'微信账号已创建':'微信登录成功'); navigate('#/home');
  };
}

/* ============================================================
 * 首页
 * ============================================================ */
function viewHome(){
  const u = S.currentUser();
  const settings = S.DB.settings;
  const secBtns = [{key:'all',name:'不限'},{key:'wcp',name:'无CP'},{key:'yq',name:'言情'},{key:'mp',name:'男频'},{key:'dm',name:'耽美'},{key:'bh',name:'百合'},{key:'ty',name:'同人衍生'}];
  const myCats = u? u.cats : ['wcp','yq','dm','mp','bh','ty'];
  const visible = secBtns.filter(s=>{
    if(s.key==='all') return true;
    if(settings.showHiddenCats) return true;
    if(settings.hiddenCats && settings.hiddenCats.includes(s.key)) return false;
    return myCats.includes(s.key);
  });
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="hero">
      <h1>扫 文 站</h1>
      <div class="motto">因热爱相遇 · 许不爱自由</div>
      <div class="search-bar">
        <select id="searchTarget"><option value="name">书名</option><option value="author">作者</option><option value="tag">标签</option><option value="list">书单</option></select>
        <input type="text" id="searchInput" placeholder="搜书名 / 作者 / 标签…">
        <button id="searchGo">检索</button>
      </div>
    </div>
    <div class="sec-title">书 区 <span class="en">SECTIONS</span></div>
    <div class="cat-nav">${visible.map((s,i)=>`<div class="cat-btn ${i===0?'on':''}" data-sec="${s.key}"><span class="dot"></span>${s.name}</div>`).join('')}</div>
    <div class="rule-double"></div>
    <div class="sec-title">最 近 筛 选 偏 好 <span class="en">PRESETS</span></div>
    <div class="pref-row">${PREFS.length?PREFS.map((p,i)=>`<span class="pref-chip" data-pref="${i}">${esc(p.name)}<span class="x ren" data-renpref="${i}" title="重命名">✎</span><span class="x" data-delpref="${i}">×</span></span>`).join(''):'<span class="muted">暂无偏好，可在检索页保存</span>'}
      <button class="btn btn-sm" id="clearPrefs">清空</button>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title">发 现 <span class="en">DISCOVER</span></div>
    <div class="discovery">
      <div class="card"><h4 style="color:var(--red)">大家都在搜</h4>
        <div>${['古风权谋','ABO星际','甜文HE','系统基建','瓶邪同人'].map(t=>`<span class="tag gold click" data-kw="${t}">${t}</span>`).join('')}</div></div>
      <div class="card"><h4 style="color:var(--red)">剧情求文</h4>
        <p class="muted" style="font-size:13px">说出你想要的故事，等书友来安利。</p>
        <button class="btn btn-sm" onclick="navigate('#/bounty')">去发求文 →</button></div>
      <div class="card"><h4 style="color:var(--red)">广场 · 榜单</h4>
        <p class="muted" style="font-size:13px">扫文榜、热门书单、角色榜、猜你喜欢。</p>
        <button class="btn btn-sm" onclick="navigate('#/plaza')">逛广场 →</button></div>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title">热 门 书 籍 <span class="en">HOT</span></div>
    <div id="homeHot"></div>
    <div class="rule-double"></div>
    <div class="sec-title">你 可 能 喜 欢 <span class="en">FOR YOU</span></div>
    <div id="homeReco"></div>
  </div>` + tabbar();
  bindHome(visible);
  renderHot();
  renderReco();
}
function renderReco(){
  const list = S.recommendForYou();
  $('#homeReco').innerHTML = list.length? list.map(bookCardHTML).join('') : '<p class="muted">登录后将根据你的类目与关注标签推荐。</p>';
  $$('#homeReco .book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
}
function renderHot(){
  const hot = [...S.DB.books].sort((a,b)=>S.avg(b.score)-S.avg(a.score)).slice(0,4);
  $('#homeHot').innerHTML = hot.map(bookCardHTML).join('');
  $$('#homeHot .book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
}
function bindHome(visible){
  $('#searchGo').onclick=()=>{
    const kw=$('#searchInput').value.trim();
    const target=$('#searchTarget').value;
    if(!kw){ toast('请输入检索内容'); return; }
    if(target==='list'){ navigate('#/lists?kw='+encodeURIComponent(kw)); return; }
    filterState.keyword=kw; navigate('#/filter?sec='+(visible[0].key==='all'?'dm':visible[0].key));
  };
  $('#searchInput').onkeydown=e=>{ if(e.key==='Enter')$('#searchGo').click(); };
  $$('.cat-btn').forEach(b=>b.onclick=()=>{
    $$('.cat-btn').forEach(x=>x.classList.remove('on')); b.classList.add('on');
    const sec=b.dataset.sec;
    if(sec==='all'){ navigate('#/filter?sec=dm'); }
    else navigate('#/filter?sec='+sec);
  });
  $$('.tag.gold.click').forEach(t=>t.onclick=()=>{ filterState.keyword=t.dataset.kw; navigate('#/filter?sec=dm'); });
  $$('[data-delpref]').forEach(x=>x.onclick=e=>{ e.stopPropagation(); PREFS.splice(+x.dataset.delpref,1); localStorage.setItem('sw_prefs',JSON.stringify(PREFS)); viewHome(); });
  $$('[data-renpref]').forEach(x=>x.onclick=e=>{ e.stopPropagation(); const i=+x.dataset.renpref; const name=prompt('重命名筛选偏好：', PREFS[i].name); if(name){ PREFS[i].name=name; localStorage.setItem('sw_prefs',JSON.stringify(PREFS)); viewHome(); } });
  const cp=$('#clearPrefs'); if(cp) cp.onclick=()=>{ PREFS=[]; localStorage.setItem('sw_prefs',JSON.stringify(PREFS)); viewHome(); };
  $$('[data-pref]').forEach(p=>p.onclick=()=>{ const pf=PREFS[+p.dataset.pref]; filterState.dims=pf.dims||[]; filterState.keyword=pf.keyword||''; navigate('#/filter?sec='+pf.sec); });
}

/* ============================================================
 * 高级筛选（六大分区）
 * ============================================================ */
function viewFilter(){
  const params = new URLSearchParams(location.hash.split('?')[1]||'');
  const sec = params.get('sec')||filterState.sec||'dm';
  filterState.sec = sec;
  const def = SECTIONS[sec];
  const settings = S.DB.settings;
  const fields = def.fields.filter(f=> !(f.sensitive && !settings.sensitiveOn));

  document.body.innerHTML = topbar() + `<div class="wrap"><div class="sec-title">${def.name} · 高 级 检 索 <span class="en">${def.desc}</span></div>
    <div class="filter-layout">
      <aside class="card filter-panel" id="filterPanel">
        <h3>筛选维度</h3>
        <div id="fieldList">${fields.map(f=>fieldHTML(f,sec)).join('')}</div>
        <div class="rule-thin"></div>
        <h3>排除项</h3>
        <div class="exclude-box">
          ${['已看','待看','想看','弃文','镜像标签'].map(x=>`<label class="check"><input type="checkbox" class="excl" value="${x}">${x}</label>`).join('')}
        </div>
      </aside>
      <main>
        <div class="sort-bar">
          <span class="mode-seg" id="matchMode">
            <span class="opt ${filterState.matchMode==='all'?'on':''}" data-m="all">满足全部</span>
            <span class="opt ${filterState.matchMode==='part'?'on':''}" data-m="part">满足部分</span>
          </span>
          <label class="toggle"><span class="switch ${filterState.fuzzy?'on':''}" id="fuzzySw"></span>模糊匹配</label>
          <div class="spacer"></div>
          <select id="sortSel">
            <option value="score_desc">评分↓</option><option value="score_asc">评分↑</option>
            <option value="words_desc">字数↓</option><option value="words_asc">字数↑</option>
            <option value="xiangkan_desc">想看↓</option><option value="daikan_desc">待看↓</option>
            <option value="yikan_desc">已看↓</option><option value="qiwen_desc">弃文↓</option>
            <option value="nshua_desc">N刷↓</option><option value="pub_desc">最新</option>
          </select>
        </div>
        <div class="sort-bar">
          <input type="text" id="kwInput" placeholder="关键词 / 标签（可留空只看维度）" value="${esc(filterState.keyword)}">
          <button class="btn btn-primary" id="doSearch">检 索</button>
          <button class="btn" id="savePref">存为偏好</button>
        </div>
        <div id="resultArea"><div class="empty"><div class="big">⌕</div>设置条件后点击「检索」</div></div>
      </main>
    </div>
  </div>` + tabbar();
  bindFilter();
}
function fieldHTML(f, sec){
  let inner='';
  if(f.type==='text'){
    inner=`<input type="text" data-f="${f.key}" placeholder="${esc(f.label)}">`;
  }else if(f.type==='range'){
    inner=`<div class="two-col"><input type="number" data-f="${f.key}_min" placeholder="最小"><input type="number" data-f="${f.key}_max" placeholder="最大"></div>`;
  }else if(f.type==='year'){
    inner=`<div class="two-col"><input type="number" data-f="${f.key}_min" placeholder="起始年"><input type="number" data-f="${f.key}_max" placeholder="结束年"></div>${f.question?'<label class="check" style="margin-top:6px"><input type="checkbox" data-f="'+f.key+'_q">未完结（勾选）</label>':''}`;
  }else if(f.type==='select'){
    inner=`<select data-f="${f.key}"><option value="">不限</option>${S.optOrder(f.options).map(o=>`<option>${o}</option>`).join('')}</select>`;
  }else if(f.type==='multi'){
    inner=`<div class="opt-row">${S.optOrder(f.options).map(o=>`<span class="opt" data-multi="${f.key}" data-val="${o}">${o}</span>${o==='ABO'||o==='哨兵向导'?'<span class="pin" data-pin="'+o+'" title="固定到前">📌</span>':''}`).join('')}</div>${f.key==='background'?`<div id="bgDetail"></div>`:''}`;
  }else if(f.type==='tree'){
    inner=`<div class="opt-row">${Object.entries(f.tree).map(([k,v])=> v.length? `<span class="opt" data-tree="${f.key}" data-val="${k}">${k}▾</span>` : `<span class="opt" data-tree="${f.key}" data-val="${k}">${k}</span>`).join('')}</div>
      ${f.extra?`<label class="check" style="margin-top:6px"><input type="checkbox" data-f="${f.key}_kong">${f.extra}</label>`:''}
      <div id="tree_${f.key}"></div>`;
    // 应用常用前移：对 tree 子项也排序
  }
  else if(f.type==='tripleRange'){
    inner=`<div class="muted" style="font-size:12px">文笔/剧情/人设 各 0-100</div>
      <div class="two-col"><input type="number" data-f="${f.key}_wen_min" placeholder="文笔最小"><input type="number" data-f="${f.key}_wen_max" placeholder="文笔最大"></div>
      <div class="two-col"><input type="number" data-f="${f.key}_ju_min" placeholder="剧情最小"><input type="number" data-f="${f.key}_ju_max" placeholder="剧情最大"></div>
      <div class="two-col"><input type="number" data-f="${f.key}_ren_min" placeholder="人设最小"><input type="number" data-f="${f.key}_ren_max" placeholder="人设最大"></div>`;
  }else if(f.type==='person'){
    inner=`<div class="muted" style="font-size:12px">人设</div><div class="opt-row">${f.person.map(o=>`<span class="opt" data-multi="${f.key}_person" data-val="${o}">${o}</span>`).join('')}</div>
      <div class="muted" style="font-size:12px;margin-top:6px">身份</div><div class="opt-row">${f.role.map(o=>`<span class="opt" data-multi="${f.key}_role" data-val="${o}">${o}</span>`).join('')}</div>`;
  }else if(f.type==='edge'){
    inner=`<label class="check"><input type="checkbox" data-f="${f.key}_no">否</label>
      <div class="opt-row" style="margin-top:6px">${EDGE_BASE.map(o=>`<span class="opt" data-edge="${f.key}" data-val="${o}">${o}</span>`).join('')}</div>
      <div id="edge_${f.key}"></div>`;
  }else if(f.type==='tagSuggest'){
    inner=`<input type="text" data-f="${f.key}" placeholder="输入标签，联想中…"><div class="muted" style="font-size:12px;margin-top:6px">推荐：<span class="tag gold click" data-sug="甜文">甜文</span><span class="tag gold click" data-sug="HE">HE</span><span class="tag gold click" data-sug="强强">强强</span><span class="tag gold click" data-sug="系统文">系统文</span></div>`;
  }
  return `<div><label>${f.label}${f.hint?`<span class="hint">${esc(f.hint)}</span>`:''}</label>${inner}</div>`;
}
function bindFilter(){
  // multi / tree / edge selection toggles
  $$('[data-multi]').forEach(o=>o.onclick=()=>{
    o.classList.toggle('on');
    S.recordOpt(o.dataset.val);
    // 背景选中 ABO / 哨兵向导 时展开细分
    if(o.dataset.val==='ABO' || o.dataset.val==='哨兵向导'){
      const box=$('#bgDetail'); if(!box) return;
      if(box.dataset.open===o.dataset.val){ box.innerHTML=''; box.dataset.open=''; return; }
      box.dataset.open=o.dataset.val;
      const dt = o.dataset.val==='ABO'? window.SW.ABO_DETAIL : window.SW.SENTINEL_DETAIL;
      box.innerHTML=`<div class="muted" style="font-size:12px;margin-top:6px">${o.dataset.val}细分</div><div class="opt-row" style="margin:6px 0">${dt.map(v=>`<span class="opt" data-multi="background" data-val="${o.dataset.val}·${v}">${v}</span>`).join('')}</div>`;
      $$('#bgDetail [data-multi]').forEach(x=>x.onclick=()=>{ x.classList.toggle('on'); S.recordOpt(x.dataset.val); });
    }
  });
  $$('[data-pin]').forEach(p=>p.onclick=e=>{ e.stopPropagation(); S.pinOpt(p.dataset.pin); toast('已固定：'+p.dataset.pin); viewFilter(); });
  $$('[data-tree]').forEach(o=>o.onclick=()=>{
    const key=o.dataset.tree, val=o.dataset.val;
    const box=$('#tree_'+key); const tree=SECTIONS[filterState.sec].fields.find(f=>f.key===key).tree;
    if(box.dataset.open===val){ box.innerHTML=''; box.dataset.open=''; return; }
    box.dataset.open=val;
    box.innerHTML=`<div class="opt-row" style="margin:6px 0">${tree[val].map(v=>`<span class="opt" data-multi="${key}" data-val="${v}">${v}</span>`).join('')}</div>`;
    $$('#tree_'+key+' [data-multi]').forEach(x=>x.onclick=()=>x.classList.toggle('on'));
  });
  $$('[data-edge]').forEach(o=>o.onclick=()=>{
    const key=o.dataset.edge, val=o.dataset.val;
    const box=$('#edge_'+key);
    if(box.dataset.open===val){ box.innerHTML=''; box.dataset.open=''; return; }
    box.dataset.open=val;
    const detail=(SECTIONS[filterState.sec].fields.find(f=>f.key===key).detailOverride||{})[val]||EDGE_DETAIL[val]||['其他自定义'];
    box.innerHTML=`<div class="opt-row" style="margin:6px 0">${detail.map(v=>`<span class="opt" data-multi="${key}" data-val="${val}·${v}">${v}</span>`).join('')}</div>`;
    $$('#edge_'+key+' [data-multi]').forEach(x=>x.onclick=()=>x.classList.toggle('on'));
  });
  $$('[data-sug]').forEach(s=>s.onclick=()=>{ const i=$('[data-f="extra"]'); if(i) i.value=s.dataset.sug; });
  $$('#matchMode .opt').forEach(o=>o.onclick=()=>{ $$('#matchMode .opt').forEach(x=>x.classList.remove('on')); o.classList.add('on'); filterState.matchMode=o.dataset.m; });
  $('#fuzzySw').onclick=()=>{ const on=$('#fuzzySw').classList.toggle('on'); filterState.fuzzy=on; };
  $('#sortSel').onchange=e=>filterState.sort=e.target.value;
  $('#doSearch').onclick=doSearch;
  $('#savePref').onclick=()=>{
    const dims=collectDims();
    const name=prompt('给这个筛选偏好起个名字：', SECTIONS[filterState.sec].name+'偏好'+(PREFS.length+1));
    if(name){ PREFS.push({name, sec:filterState.sec, dims, keyword:filterState.keyword}); localStorage.setItem('sw_prefs',JSON.stringify(PREFS)); toast('已保存偏好'); }
  };
}
function collectDims(){
  const dims=[];
  $$('[data-multi].on').forEach(o=>dims.push(o.dataset.val));
  return dims;
}
async function doSearch(){
  // 每日次数
  let u=S.currentUser();
  if(u){
    if(S.dailyLeft()<=0){
      showExchangeModal(); return;
    }
    S.consumeSearch();
  }else{
    // 游客限制
    const g=JSON.parse(sessionStorage.getItem('guest_search')||'0');
    if(g>=5){ toast('游客检索已达上限，请登录'); navigate('#/auth'); return; }
    sessionStorage.setItem('guest_search', g+1);
  }
  filterState.keyword=$('#kwInput').value.trim();
  filterState.dims=collectDims();
  filterState.exclude=$$('.excl:checked').map(c=>c.value);
  let list;
  if(window.BACKEND){
    try{ list = await S.Backend.search(filterState); }
    catch(e){ console.warn('后端检索失败，回退本地', e); list = S.filterBooks(filterState.sec, filterState); }
  }else{
    list = S.filterBooks(filterState.sec, filterState);
  }
  S.markTask('search');
  renderResults(list);
}
function renderResults(list){
  const area=$('#resultArea');
  const left=S.currentUser()?S.dailyLeft():'?';
  if(!list.length){ area.innerHTML=`<div class="empty"><div class="big">∅</div>没有匹配的书籍，换个条件试试</div>`; return; }
  area.innerHTML=`<div class="muted" style="margin:4px 0">共 ${list.length} 本 · 今日剩余检索 ${left} 次</div>`+list.map(bookCardHTML).join('');
  $$('#resultArea .book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
}

/* ============================================================
 * 书籍卡片 / 详情
 * ============================================================ */
function bookCardHTML(b){
  return `<div class="card book-card hover" data-id="${b.id}">
    <div class="book-cover">${esc(b.name.slice(0,4))}</div>
    <div class="book-main">
      <div class="book-title">${esc(b.name)}</div>
      <div class="book-author">${esc(b.author)} · ${SECTIONS[b.section].name}</div>
      <div class="book-meta">
        <span class="score-badge">★ ${S.avg(b.score).toFixed(1)}</span>
        <span>${b.words>=10000?(b.words/10000).toFixed(0)+'万字':b.words+'字'}</span>
        <span>${b.status}</span><span>${esc(b.platform)}</span>
      </div>
      <div>${b.tags.slice(0,6).map(t=>tagChip(t,'gold')).join('')}</div>
    </div>
  </div>`;
}
function tagChip(t,color){
  const sensitive = SENSITIVE_GROUPS.some(g=>t.includes(g));
  return `<span class="tag ${color} ${sensitive?'sensitive':''} click" data-tag="${esc(t)}">${esc(t)}${sensitive?'<span class="q">?</span>':''}</span>`;
}
function viewBook(){
  const id=new URLSearchParams(location.hash.split('?')[1]||'').get('id');
  const b=S.getBook(id); if(!b){ navigate('#/home'); return; }
  const settings=S.DB.settings;
  const u=S.currentUser();
  let tags = b.tags.filter(t=> !(SENSITIVE_GROUPS.some(g=>t.includes(g)) && !settings.sensitiveOn));
  // 防剧透：隐藏结局类标签（HE/BE/OE/烂尾）
  if(u && u.hideSpoiler){ tags = tags.filter(t=> !['HE','BE','OE','烂尾'].includes(t)); }
  const listsMention = S.DB.lists.filter(l=>l.books.some(x=>x.id===b.id));
  const alsoBooks = S.alsoCollected(b.id, 6);
  document.body.innerHTML = topbar() + `<div class="wrap"><div class="card card-corner">
    <div class="detail-head">
      <div class="detail-cover">${esc(b.name.slice(0,5))}</div>
      <div style="flex:1;min-width:240px">
        <div class="sec-title" style="margin:0 0 6px">${esc(b.name)} <span class="en">${SECTIONS[b.section].name}</span></div>
        <p class="muted">作者：${esc(b.author)} <button class="mini-btn" id="followAuthorBtn" style="margin-left:6px">＋ 关注作者</button>｜ 发布者：${esc(b.byName)}</p>
        <div class="book-meta">
          <span>${b.words>=10000?(b.words/10000).toFixed(0)+'万字':b.words+'字'}</span>
          <span>状态：${b.status}</span><span>平台：${esc(b.platform)}</span>
        </div>
        <div class="radar-wrap">
          ${radarSVG(b.score)}
          <div>
            <div class="score-badge" style="font-size:20px">综合 ★ ${S.avg(b.score).toFixed(1)}</div>
            <div class="muted" style="font-size:13px">文笔 ${b.score.wen} · 剧情 ${b.score.ju} · 人设 ${b.score.ren}</div>
          </div>
        </div>
      </div>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">标 签 <span class="en">长按看释义 · 可关注</span></div>
    <div id="tagBox">${tags.map(t=>tagChip(t,'gold')).join('')||'<span class="muted">暂无标签</span>'}</div>
    <div class="rule-thin"></div>
    <div class="sec-title" style="font-size:18px">我的状态</div>
    <div class="status-row">
      ${['想看','待看','已看','N刷','弃文'].map(s=>`<button class="btn btn-sm status-btn" data-st="${s}">${s}</button>`).join('')}
      <button class="btn btn-sm" id="addToListBtn">＋ 加入书单</button>
    </div>
    <div class="vote-row">
      <div class="vote-box love" id="voteLove"><div class="muted">安利</div><div class="vote-num" style="color:var(--green)">${b.vote.love}</div></div>
      <div class="vote-box avoid" id="voteAvoid"><div class="muted">排雷</div><div class="vote-num" style="color:var(--red)">${b.vote.avoid}</div></div>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">书 评 <span class="en">${S.getReviews(b.id).length} 条 · 剧透请勾选</span></div>
    <div class="sort-bar" style="margin-bottom:8px">
      <div class="mode-seg" id="revFilter">
        <span class="opt on" data-rf="all">全部</span>
        <span class="opt" data-rf="love" style="color:var(--green)">安利</span>
        <span class="opt" data-rf="avoid" style="color:var(--red)">排雷</span>
      </div>
    </div>
    <div id="reviewBox">${renderReviews(b.id,'all')}</div>
    <div class="card" style="margin-top:14px;background:var(--paper-2)">
      <div class="field" style="margin:6px 0"><textarea id="reviewInput" placeholder="写下你的阅读感受 / 安利排雷…"></textarea></div>
      <div class="sort-bar">
        <div class="mode-seg">
          <span class="opt on" data-rt="none">普通</span>
          <span class="opt" data-rt="love" style="color:var(--green)">安利</span>
          <span class="opt" data-rt="avoid" style="color:var(--red)">排雷</span>
        </div>
        <label class="check"><input type="checkbox" id="reviewSpoil">含剧透</label>
        <select id="reviewRating"><option value="0">不评分</option><option value="1">★</option><option value="2">★★</option><option value="3">★★★</option><option value="4">★★★★</option><option value="5">★★★★★</option></select>
      </div>
      <button class="btn btn-primary btn-block" id="submitReview" style="margin-top:8px">发 布 书 评</button>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">提 及 这 篇 的 书 单 <span class="en">${listsMention.length} 个</span></div>
    <div id="mentionLists">${listsMention.length? listsMention.map(l=>`<div class="card hover" data-list="${l.id}" style="cursor:pointer;margin:8px 0"><div style="display:flex;justify-content:space-between"><b>${esc(l.title)}</b><span class="muted">${l.books.length} 本 · ${esc(l.by)}</span></div></div>`).join('') : '<p class="muted">还没有书单收录这本书。</p>'}</div>
    ${alsoBooks.length?`<div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">收 藏 这 个 的 也 收 藏 了 <span class="en">协 同 推 荐</span></div>
    <div id="alsoBox">${alsoBooks.map(bookCardHTML).join('')}</div>`:''}
  </div></div>` + tabbar();
  bindBook(b);
}
function renderReviews(bookId, filter){
  const list=S.getReviews(bookId, filter&&filter!=='all'?{type:filter}:{});
  return list.length? list.map(reviewHTML).join('') : '<p class="muted">还没有书评，来写第一篇吧。</p>';
}
function radarSVG(s){
  const cx=70,cy=70,r=56;
  const pts=[[cx,cy-r],[cx+r*Math.cos(Math.PI/6),cy+r*Math.sin(Math.PI/6)],[cx-r*Math.cos(Math.PI/6),cy+r*Math.sin(Math.PI/6)]];
  const v=[s.wen/100,s.ju/100,s.ren/100];
  const pv=v.map((val,i)=>[cx+(pts[i][0]-cx)*val, cy+(pts[i][1]-cy)*val]);
  const poly=pv.map(p=>p.join(',')).join(' ');
  const grid=pts.map(p=>p.join(',')).join(' ');
  return `<svg width="140" height="140" viewBox="0 0 140 140">
    <polygon points="${grid}" fill="none" stroke="var(--line-strong)" stroke-width="1"/>
    <polygon points="${poly}" fill="rgba(158,43,37,.25)" stroke="var(--red)" stroke-width="2"/>
    <text x="${cx}" y="14" font-size="10" fill="var(--ink-faint)" text-anchor="middle">文笔</text>
    <text x="132" y="${cy+4}" font-size="10" fill="var(--ink-faint)" text-anchor="end">剧情</text>
    <text x="8" y="${cy+4}" font-size="10" fill="var(--ink-faint)" text-anchor="start">人设</text>
  </svg>`;
}
function bindBook(b){
  $$('#tagBox .tag.click').forEach(t=>{
    t.onclick=()=>openTagSheet(t.dataset.tag);
    // 长按同样打开释义（创建者 + 日期 + 历史版本）
    t.oncontextmenu=e=>{ e.preventDefault(); openTagSheet(t.dataset.tag); };
  });
  $$('.status-btn').forEach(btn=>btn.onclick=()=>{
    if(!S.currentUser()){ toast('请先登录'); navigate('#/auth'); return; }
    const st=btn.dataset.st;
    const r=S.setBookStatus(b.id, st);
    if(!r.ok){ toast(r.msg); return; }
    toast(r.on?('已标记：'+st):('已取消：'+st)); btn.classList.toggle('on', r.on);
  });
  $('#voteLove').onclick=()=>{ b.vote.love++; S.saveDB(); $('#voteLove .vote-num').textContent=b.vote.love; toast('已投安利 ♥'); };
  $('#voteAvoid').onclick=()=>{ b.vote.avoid++; S.saveDB(); $('#voteAvoid .vote-num').textContent=b.vote.avoid; toast('已投排雷 ⚑'); };
  // 关注作者
  const fa=$('#followAuthorBtn');
  if(fa){
    const u=S.currentUser();
    const on = u && u.favAuthors.includes(b.author);
    fa.textContent = on? '✓ 已关注':'＋ 关注作者';
    if(on) fa.classList.add('on');
    fa.onclick=()=>{
      const r=S.followAuthor(b.author); if(!r.ok){ toast(r.msg); return; }
      toast(r.on?'已关注作者':'已取消关注'); const n=S.currentUser().favAuthors.includes(b.author); fa.textContent=n?'✓ 已关注':'＋ 关注作者'; fa.classList.toggle('on',n);
    };
  }
  // 书评类型选择
  $$('#reviewBox .review-item, #reviewBox').forEach(()=>{});
  $$('#revFilter .opt').forEach(o=>o.onclick=()=>{ $$('#revFilter .opt').forEach(x=>x.classList.remove('on')); o.classList.add('on'); refreshReviews(b.id); });
  let revType='none';
  $$('[data-rt]').forEach(o=>o.onclick=()=>{ $$('[data-rt]').forEach(x=>x.classList.remove('on')); o.classList.add('on'); revType=o.dataset.rt; });
  $('#submitReview').onclick=()=>{
    const text=$('#reviewInput').value.trim();
    if(!text){ toast('写点什么吧'); return; }
    if(!S.currentUser()){ toast('请先登录'); navigate('#/auth'); return; }
    const rating=+$('#reviewRating').value;
    const realType = revType==='love'?'love':revType==='avoid'?'avoid':'';
    const spoil=$('#reviewSpoil').checked;
    S.addReview(b.id, text, rating, S.currentUser().nick, realType, spoil);
    toast('书评已发布'); navigate('#/book?id='+b.id);
  };
  $('#addToListBtn').onclick=()=>openAddToListSheet(b.id);
  bindReviewLikes('#reviewBox', b.id);
  $$('#mentionLists [data-list]').forEach(c=>c.onclick=()=>navigate('#/list?id='+c.dataset.list));
  $$('#alsoBox .book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
}
function reviewHTML(r){
  const stars = r.rating? '★'.repeat(r.rating)+'☆'.repeat(5-r.rating) : '';
  const typeBadge = r.type==='love'? '<span class="tag green">安利</span>' : r.type==='avoid'? '<span class="tag sensitive">排雷</span>' : '';
  const u=S.currentUser();
  const hideSpoil = u && u.hideSpoiler && r.spoil;
  const text = hideSpoil? '<span class="spoil-blur">（含剧透内容已隐藏，前往「我的」关闭防剧透可见）</span>' : esc(r.text);
  const replies = renderReplies(r.replies||[], r.id, -1);
  return `<div class="history-item review-item" data-rid="${r.id}">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <b>${esc(r.by)}</b>${typeBadge}${stars?`<span style="color:var(--gold-2)">${stars}</span>`:''}${r.spoil?'<span class="tag" title="含剧透">⚠剧透</span>':''}
    </div>
    <div style="margin:4px 0">${text}</div>
    <div class="muted" style="font-size:12px">${new Date(r.createdAt).toLocaleDateString()} · <span class="click" data-like="${r.id}" style="color:var(--red)">👍 ${r.likes}</span> · <span class="click" data-fav="${r.id}" style="color:var(--gold-2)">⭐ ${r.favs}</span> · <span class="click" data-reply="${r.id}" data-parent="-1">回复</span> · <span class="click" data-fwd="${r.id}">转发</span></div>
    ${replies?`<div class="replies">${replies}</div>`:''}
  </div>`;
}
function renderReplies(replies, rid, parentIdx){
  return replies.map((rp,i)=>{
    const subs = rp.replies&&rp.replies.length? renderReplies(rp.replies, rid, i) : '';
    const idx = parentIdx<0? i : parentIdx+'-'+i;
    return `<div class="reply-item"><b>${esc(rp.by)}</b>：${esc(rp.text)}<span class="muted"> · ${new Date(rp.at).toLocaleDateString()}</span>
      <span class="click" data-reply="${rid}" data-parent="${parentIdx<0?i:parentIdx+'-'+i}" style="color:var(--blue-2);margin-left:6px">回复</span>
      ${subs?`<div class="replies">${subs}</div>`:''}</div>`;
  }).join('');
}
function bindReviewLikes(scope, bookId){
  $$(scope+' [data-like]').forEach(x=>x.onclick=()=>{
    S.likeReview(x.dataset.like);
    refreshReviews(bookId);
  });
  $$(scope+' [data-fav]').forEach(x=>x.onclick=()=>{
    S.favReview(x.dataset.fav);
    refreshReviews(bookId);
  });
  $$(scope+' [data-reply]').forEach(x=>x.onclick=()=>{
    if(!S.currentUser()){ toast('请先登录'); navigate('#/auth'); return; }
    const t=prompt('回复 TA：'); if(t&&t.trim()){ S.addReply(x.dataset.reply, t.trim(), S.currentUser().nick, x.dataset.parent); toast('已回复'); refreshReviews(bookId); }
  });
  $$(scope+' [data-fwd]').forEach(x=>x.onclick=()=>{
    const r=S.DB.reviews.find(z=>z.id===x.dataset.fwd); if(!r) return;
    const txt='【扫文站书评转发】'+r.text;
    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(()=>toast('已复制书评，可转发分享')).catch(()=>{ prompt('复制下面的书评转发：', txt); }); }
    else { prompt('复制下面的书评转发：', txt); }
  });
}
function refreshReviews(bookId){
  const f=$('#revFilter .opt.on')?.dataset.rf||'all';
  const box=$('#reviewBox'); if(box) box.innerHTML=renderReviews(bookId, f);
  bindReviewLikes('#reviewBox', bookId);
}
function openAddToListSheet(bookId){
  const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  const myLists=S.getLists().filter(l=>l.by===u.nick);
  document.body.insertAdjacentHTML('beforeend',`<div class="sheet-mask" id="listMask"><div class="sheet">
    <h3>加入书单</h3>
    <div id="myLists">${myLists.length?myLists.map(l=>`<div class="opt-row" style="margin:8px 0"><span class="opt" data-list="${l.id}">${esc(l.title)}（${l.books.length}）</span></div>`).join(''):'<p class="muted">你还没有书单，下方新建一个。</p>'}</div>
    <div class="rule-thin"></div>
    <div class="field"><label>新建书单</label><input type="text" id="newListTitle" placeholder="书单标题，如「2026 我的 HE 清单」"></div>
    <div class="field"><label>可见性</label><select id="newListVis">
      <option value="public">公开（所有人可见）</option>
      <option value="followers">粉丝可见</option>
      <option value="private">仅自己</option>
    </select></div>
    <div class="field"><label>给这本书写句备注（可选）</label><input type="text" id="newListNote" placeholder="如：第 3 章高能、HE 甜"></div>
    <button class="btn btn-primary btn-block" id="createAndAdd">新建并加入</button>
    <button class="btn btn-ghost btn-block" id="closeListSheet" style="margin-top:8px">关闭</button>
  </div></div>`);
  const close=()=>$('#listMask').remove();
  $('#closeListSheet').onclick=close; $('#listMask').onclick=e=>{ if(e.target.id==='listMask')close(); };
  $$('#myLists [data-list]').forEach(s=>s.onclick=()=>{ S.addBookToList(s.dataset.list, bookId); toast('已加入书单'); close(); });
  $('#createAndAdd').onclick=()=>{
    const title=$('#newListTitle').value.trim(); if(!title){ toast('请填标题'); return; }
    const vis=$('#newListVis').value; const note=$('#newListNote').value.trim();
    const l=S.createList(title,'',u.nick,[{id:bookId, note}], vis); toast('已创建并加入'); close();
  };
}
function stKey(s){ return {'想看':'xiangkan','待看':'daikan','已看':'yikan','N刷':'nshua','弃文':'qiwen'}[s]; }

function openTagSheet(tag){
  const def=S.getTagDef(tag);
  const sensitive = SENSITIVE_GROUPS.some(g=>tag.includes(g));
  const body=`<div class="sheet-mask" id="sheetMask"><div class="sheet">
    <h3>标签释义 · ${esc(tag)}</h3>
    ${sensitive?`<div class="muted" style="font-size:12px;background:rgba(158,43,37,.08);padding:8px 10px;border-radius:8px;margin-bottom:8px">该标签含敏感/成人向内容。长按书评或此处可查看释义与创建者；如有异议可提交。</div>`:''}
    ${def&&def.defs.length? def.defs.map((d,i)=>`<div class="history-item"><b>${esc(d.text)}</b><br><span class="muted">— 创建者 ${esc(d.by)} · ${d.date}${d.status?' · '+d.status:''}</span>
      <button class="btn btn-sm" style="float:right" data-like="${i}">👍 ${d.likes}</button></div>`).join('') : '<p class="muted">暂无释义，成为第一个补充的人吧。</p>'}
    <div class="rule-thin"></div>
    <div class="field"><label>补充 / 修订释义（历史版本会全部保留）</label><textarea id="defInput" placeholder="写下你对这个标签的理解…"></textarea></div>
    <button class="btn btn-primary btn-block" id="submitDef">提交释义</button>
    <button class="btn btn-ghost btn-block" id="objectionDef" style="margin-top:8px">⚠ 异议 / 纠错</button>
    <button class="btn btn-ghost btn-block" id="closeSheet" style="margin-top:8px">关闭</button>
  </div></div>`;
  document.body.insertAdjacentHTML('beforeend', body);
  const close=()=>$('#sheetMask').remove();
  $('#closeSheet').onclick=close; $('#sheetMask').onclick=e=>{ if(e.target.id==='sheetMask')close(); };
  $$('[data-like]').forEach(b=>b.onclick=()=>{ S.likeTagDef(tag,+b.dataset.like); openTagSheet(tag); });
  $('#submitDef').onclick=()=>{ const t=$('#defInput').value.trim(); S.addTagDef(tag,t,S.currentUser()?.nick||'匿名'); if(S.currentUser()) S.proposeTag(tag,t,S.currentUser().nick); toast('释义已提交，进入审核流'); close(); };
  $('#objectionDef').onclick=()=>{
    const t=prompt('提交异议 / 纠错理由（将进入标签审核流）：'); if(!t||!t.trim()) return;
    if(S.currentUser()) S.proposeTag(tag,'【异议】'+t.trim(),S.currentUser().nick);
    toast('异议已提交，等待审核'); close();
  };
}

/* ============================================================
 * 发布书籍
 * ============================================================ */
function viewPublish(){
  if(!S.currentUser()){ toast('请先登录'); navigate('#/auth'); return; }
  document.body.innerHTML = topbar() + `<div class="wrap"><div class="card">
    <div class="sec-title">发 布 书 籍 <span class="en">CONTRIBUTE</span></div>
    <div class="field"><label>所属分区</label><select id="p_sec">${Object.values(SECTIONS).map(s=>`<option value="${s.key}">${s.name}</option>`).join('')}</select></div>
    <div class="two-col">
      <div class="field"><label>书名</label><input type="text" id="p_name"></div>
      <div class="field"><label>作者</label><input type="text" id="p_author" placeholder="多笔名用 / 分隔"></div>
    </div>
    <div class="two-col">
      <div class="field"><label>字数</label><input type="number" id="p_words"></div>
      <div class="field"><label>状态</label><select id="p_status"><option>连载中</option><option>完结</option><option>停更</option></select></div>
    </div>
    <div class="field"><label>平台</label><input type="text" id="p_platform" placeholder="如 晋江文学城 / 其他自定义"></div>
    <div class="field"><label>标签 <span class="hint">从分区维度挑选，可多选</span></label><div id="p_tags" class="opt-row"></div></div>
    <div class="muted" id="conflictMsg"></div>
    <button class="btn btn-primary btn-block" id="p_submit" style="margin-top:14px">发 布</button>
  </div></div>` + tabbar();
  const fillTags=()=>{
    const sec=$('#p_sec').value;
    const f=SECTIONS[sec].fields;
    const pool=[];
    f.forEach(x=>{ if(x.type==='multi') x.options.forEach(o=>pool.push(o)); if(x.type==='person'){ x.person.forEach(o=>pool.push(o)); x.role.forEach(o=>pool.push(o)); } if(x.key==='style'||x.key==='ending'||x.key==='orientation') ; });
    $('#p_tags').innerHTML=pool.map(o=>`<span class="opt" data-ptag="${o}">${o}</span>`).join('');
    $$('#p_tags [data-ptag]').forEach(s=>s.onclick=()=>{ s.classList.toggle('on'); checkConflict(); });
  };
  fillTags();
  $('#p_sec').onchange=fillTags;
  $('#p_submit').onclick=()=>{
    const name=$('#p_name').value.trim();
    if(!name){ toast('请填写书名'); return; }
    const tags=$$('#p_tags .opt.on').map(s=>s.dataset.ptag);
    const b=S.addBook({section:$('#p_sec').value, name, author:$('#p_author').value.trim()||'佚名', words:$('#p_words').value, status:$('#p_status').value, platform:$('#p_platform').value.trim()||'其他自定义', tags});
    toast('发布成功！'); navigate('#/book?id='+b.id);
  };
}
function checkConflict(){
  const sel=$$('#p_tags .opt.on').map(s=>s.dataset.ptag);
  let msg='';
  CONFLICT_RULES.forEach(r=>{ const ha=sel.filter(x=>r.a.includes(x)), hb=sel.filter(x=>r.b.includes(x)); if(ha.length&&hb.length) msg+=`「${ha[0]}」与「${hb[0]}」冲突；`; });
  $('#conflictMsg').textContent=msg? '⚠ '+msg : '';
  $('#conflictMsg').style.color='var(--red)';
}

/* ============================================================
 * 悬赏找书
 * ============================================================ */
function viewBounty(){
  const list=S.DB.bounties;
  document.body.innerHTML = topbar() + `<div class="wrap"><div class="sec-title">悬 赏 找 书 · 找 文 <span class="en">BOUNTY</span></div>
    <button class="btn btn-primary" id="newBounty" style="margin-bottom:14px">＋ 发悬赏（用四币求书）</button>
    <div id="bountyList">${list.map(bountyCard).join('')}</div>
  </div>` + tabbar();
  $('#newBounty').onclick=showBountyModal;
  bindBounty();
}
function bountyCard(b){
  const r=b.reward; const total=r.wenjin+r.wenyin+r.wenzhu*2+r.wenbao*4;
  return `<div class="bounty-card" data-id="${b.id}" style="margin:12px 0">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <strong style="font-size:17px">${esc(b.title)}</strong>
      <span class="bounty-status ${b.status}">${b.status==='open'?'悬赏中':'已解决'}</span>
    </div>
    <p class="muted" style="margin:6px 0">${esc(b.desc)}</p>
    <div style="display:flex;justify-content:space-between;align-items:center">
      <span class="bounty-reward">◈ 悬赏 ${total} 币</span>
      <span class="muted">由 ${esc(b.byName)} 发布 · ${b.answers.length} 条回应</span>
    </div>
    <div id="ans_${b.id}">${b.answers.map(a=>`<div class="history-item">${esc(a.text)}<br><span class="muted">— ${esc(a.by)}</span></div>`).join('')}</div>
    ${b.status==='open'?`<button class="btn btn-sm" data-answer="${b.id}" style="margin-top:8px">我来应答</button>`:''}
    ${b.status==='open'&&S.currentUser()&&S.currentUser().id===b.by?`<button class="btn btn-sm" data-close="${b.id}" style="margin-top:8px">采纳并结帖</button>`:''}
  </div>`;
}
function bindBounty(){
  $$('[data-answer]').forEach(btn=>btn.onclick=()=>{
    const id=btn.dataset.answer; const text=prompt('写下你的推荐 / 线索：');
    if(text){ S.answerBounty(id,text); toast('已提交应答'); viewBounty(); }
  });
  $$('[data-close]').forEach(btn=>btn.onclick=()=>{ S.closeBounty(btn.dataset.close); toast('已结帖，奖励已发放'); viewBounty(); });
}
function showBountyModal(){
  if(!S.currentUser()){ toast('请先登录'); navigate('#/auth'); return; }
  const u=S.currentUser();
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-mask" id="bm"><div class="modal">
    <h3 style="color:var(--red)">发布悬赏</h3>
    <div class="field"><label>求书标题</label><input type="text" id="b_title" placeholder="如：求一本古风强强耽美"></div>
    <div class="field"><label>详细描述</label><textarea id="b_desc" placeholder="想要的类型、标签、情节…"></textarea></div>
    <div class="field"><label>悬赏四币（当前：文金${u.coins.wenjin} 文银${u.coins.wenyin} 文珠${u.coins.wenzhu} 文宝${u.coins.wenbao}）</label>
      <div class="two-col">
        <input type="number" id="b_wenjin" placeholder="文金" min="0"><input type="number" id="b_wenyin" placeholder="文银" min="0">
        <input type="number" id="b_wenzhu" placeholder="文珠" min="0"><input type="number" id="b_wenbao" placeholder="文宝" min="0">
      </div>
    </div>
    <button class="btn btn-primary btn-block" id="b_submit">发布悬赏</button>
    <button class="btn btn-ghost btn-block" id="b_cancel" style="margin-top:8px">取消</button>
  </div></div>`);
  $('#b_cancel').onclick=()=>$('#bm').remove();
  $('#b_submit').onclick=()=>{
    const res=S.addBounty({title:$('#b_title').value.trim(), desc:$('#b_desc').value.trim(),
      wenjin:+$('#b_wenjin').value||0, wenyin:+$('#b_wenyin').value||0, wenzhu:+$('#b_wenzhu').value||0, wenbao:+$('#b_wenbao').value||0});
    if(!res.ok){ toast(res.msg); return; }
    $('#bm').remove(); toast('悬赏已发布'); viewBounty();
  };
}

/* ============================================================
 * 四币 / 兑换检索
 * ============================================================ */
function viewCoins(){
  const u=S.currentUser();
  if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  document.body.innerHTML = topbar() + `<div class="wrap"><div class="card">
    <div class="sec-title">资 产 账 户 <span class="en">COINS</span></div>
    <div class="coin-grid">
      <div class="coin-box"><div class="n">${u.coins.wenjin}</div><div class="l">文金</div></div>
      <div class="coin-box"><div class="n">${u.coins.wenyin}</div><div class="l">文银</div></div>
      <div class="coin-box"><div class="n">${u.coins.wenzhu}</div><div class="l">文珠</div></div>
      <div class="coin-box"><div class="n">${u.coins.wenbao}</div><div class="l">文宝</div></div>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">兑 换 每 日 检 索 次 数</div>
    <p class="muted">今日剩余检索：<b style="color:var(--red)">${S.dailyLeft()}</b> 次 ｜ 1 文银 = 1 次检索</p>
    <div class="field"><label>用文银兑换次数</label><input type="number" id="exNum" value="5" min="1"></div>
    <button class="btn btn-primary" id="exBtn">兑换（消耗文银）</button>
    <p class="muted" style="margin-top:10px">悬赏找书、找文亦可使用四币，详见「悬赏」页。</p>
  </div></div>` + tabbar();
  $('#exBtn').onclick=()=>{
    const n=+$('#exNum').value||0;
    const r=S.exchangeSearch(n);
    if(!r.ok){ toast(r.msg); return; }
    toast(`已兑换 ${n} 次检索`); viewCoins();
  };
}
function showExchangeModal(){
  const u=S.currentUser();
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-mask" id="em"><div class="modal">
    <h3 style="color:var(--red)">今日检索次数已用完</h3>
    <p class="muted">你可以用以下方式获取更多检索次数：</p>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
      <button class="btn" id="em_coin">用文银兑换（当前 ${u?u.coins.wenyin:0}）</button>
      <button class="btn" id="em_ad">看视频广告 +5 次（演示）</button>
      <button class="btn btn-primary" id="em_vip">开通会员（即将上线）</button>
    </div>
    <button class="btn btn-ghost btn-block" id="em_close" style="margin-top:10px">关闭</button>
  </div></div>`);
  $('#em_close').onclick=()=>$('#em').remove();
  $('#em_coin').onclick=()=>{ $('#em').remove(); navigate('#/coins'); };
  $('#em_ad').onclick=()=>{ const u=S.currentUser(); if(u){ u.coins.wenyin=+u.coins.wenyin+0; u.dailySearch.left+=5; S.saveDB(); } $('#em').remove(); toast('+5 次（演示）'); doSearch(); };
}

/* ============================================================
 * 个人中心
 * ============================================================ */
function viewMe(){
  const u=S.currentUser();
  if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  const settings=S.DB.settings;
  const myBooks=u.published.map(id=>S.getBook(id)).filter(Boolean);
  const myBounties=u.bounties.map(id=>S.DB.bounties.find(b=>b.id===id)).filter(Boolean);
  const unread=S.unreadCount();
  const canColor = ['wentu','wenshi','wenzong'].includes(u.membership.tier);
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="card profile-head" style="${u.bg?('background:linear-gradient(135deg,'+u.bg+',var(--paper-2))'):''}">
      <div class="avatar ${u.avatarFrame?(frameCls(u.avatarFrame)):''}">${esc(u.avatar||u.nick[0]||'书')}</div>
      <div style="flex:1"><div style="font-size:22px;font-weight:900">${esc(u.nick)} <a class="mini-btn" href="#/user?id=${u.id}" style="font-size:12px;margin-left:8px">主页 ↗</a></div>
        <div class="muted">${u.phone&&u.phone.startsWith('guest')?'游客':'手机 '+u.phone} ${u.wechat?'· 已绑微信':''}</div>
        <div class="muted" style="margin-top:4px">${esc(u.bio)||'这个人很懒，什么都没写'}</div>
        <div style="margin-top:6px">${u.cats.map(c=>`<span class="tag gold">${SECTIONS[c].name}</span>`).join('')}</div>
      </div>
      <button class="btn btn-sm" id="editProfile">编辑资料</button>
    </div>
    <div class="stat-grid">
      <div class="stat-box"><div class="n">${u.published.length}</div><div class="l">发布</div></div>
      <div class="stat-box"><div class="n">${u.bounties.length}</div><div class="l">悬赏</div></div>
      <div class="stat-box"><div class="n">${S.dailyLeft()}</div><div class="l">今日检索</div></div>
      <div class="stat-box"><div class="n">${u.coins.wenjin+u.coins.wenyin+u.coins.wenzhu+u.coins.wenbao}</div><div class="l">四币</div></div>
      <div class="stat-box"><div class="n">${S.getLists().filter(l=>l.by===u.nick).length}</div><div class="l">书单</div></div>
      <div class="stat-box click" id="msgStat"><div class="n">${unread}</div><div class="l">未读消息</div></div></div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">社交</div>
    <div class="quick-grid">
      <div class="quick-card" id="myFollowing">👥 关注 ${u.following.length}</div>
      <div class="quick-card" id="myFollowers">🌟 粉丝 ${u.followers.length}</div>
      <a class="quick-card" href="#/lists">❖ 我的书单 ${S.getLists().filter(l=>l.by===u.nick).length}</a>
      <div class="quick-card" id="myFavLists">⭐ 收藏书单 ${u.favLists.length}</div>
      <div class="quick-card" id="myInteractions">💬 收到的互动</div>
      <div class="quick-card" id="myShelf">📚 我的书架</div>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">本命 / 萌点 / 雷点</div>
    <div class="card">
      <div class="muted" style="margin-bottom:6px">本命</div>
      <div>${u.benming&&u.benming.length? u.benming.map(t=>`<span class="tag gold">${esc(t)}</span>`).join('') : '<span class="muted">未设置</span>'}</div>
      <div class="muted" style="margin:10px 0 6px">萌点（关注的标签）</div>
      <div>${u.favTags&&u.favTags.length? u.favTags.map(t=>`<span class="tag green">${esc(t)}</span>`).join('') : '<span class="muted">未设置</span>'}</div>
      <div class="muted" style="margin:10px 0 6px">雷点（排除的标签，检索时自动排除）</div>
      <div>${u.blockTags&&u.blockTags.length? u.blockTags.map(t=>`<span class="tag sensitive">${esc(t)}</span>`).join('') : '<span class="muted">未设置</span>'}</div>
      <button class="btn btn-sm" id="editBenming" style="margin-top:12px">编辑本命 / 萌点 / 雷点</button>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">快捷入口</div>
    <div class="quick-grid">
      <a class="quick-card" href="#/plaza">🏛 广场榜单</a>
      <a class="quick-card" href="#/community">❀ 社区动态</a>
      <a class="quick-card" href="#/reviews">✎ 书评广场</a>
      <a class="quick-card" href="#/tasks">✓ 每日任务</a>
      <a class="quick-card" href="#/membership">◈ 会员中心</a>
      <a class="quick-card" href="#/creator">🖋 创作者中心</a>
      <a class="quick-card" href="#/manual">📖 使用手册</a>
      <a class="quick-card" href="#/admin">🏷 标签审核台</a>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">个性化设置</div>
    <div class="card">
      <label class="toggle" style="display:flex;gap:10px;margin:8px 0"><span class="switch ${settings.theme==='night'?'on':''}" id="nightSw"></span>夜间模式</label>
      <label class="toggle" style="display:flex;gap:10px;margin:8px 0"><span class="switch ${settings.sensitiveOn?'on':''}" id="sensSw"></span>显示成人/伦理向标签（敏感内容）</label>
      <label class="toggle" style="display:flex;gap:10px;margin:8px 0"><span class="switch ${u.hideSpoiler?'on':''}" id="spoilSw"></span>防剧透（隐藏书评剧透内容、不计入已看状态）</label>
      <label class="toggle" style="display:flex;gap:10px;margin:8px 0"><span class="switch ${u.incognito?'on':''}" id="incogSw"></span>隐身浏览（不在他人推荐/动态中暴露）</label>
      <div class="sort-bar" style="margin-top:8px;flex-wrap:wrap">
        <button class="btn btn-sm" id="tagColorBtn" ${canColor?'':'disabled'}>🎨 自定义标签颜色${canColor?'':'（文徒及以上）'}</button>
        <button class="btn btn-sm" id="catManageBtn">🗂 类目显示设置</button>
        <button class="btn btn-sm" id="frameBtn">🖼 头像框</button>
        <button class="btn btn-sm" id="qnBtn">📝 每月问卷</button>
        <a class="btn btn-sm" href="#/messages">✉ 消息中心${unread?'（'+unread+'）':''}</a>
      </div>
      <p class="muted">${u.incognito?'当前为隐身状态，你的浏览不会计入他人推荐。':''}</p>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">我发布的书</div>
    <div>${myBooks.length?myBooks.map(bookCardHTML).join(''):'<p class="muted">还没有发布，去发布一本吧。</p>'}</div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">我的悬赏</div>
    <div>${myBounties.length?myBounties.map(bountyCard).join(''):'<p class="muted">还没有悬赏。</p>'}</div>
    <div class="rule-double"></div>
    <button class="btn btn-ghost btn-block" id="logoutBtn">退出登录</button>
  </div>` + tabbar();
  $('#nightSw').onclick=()=>{ settings.theme = settings.theme==='night'?'light':'night'; S.saveDB(); applyTheme(); viewMe(); };
  $('#sensSw').onclick=()=>{ settings.sensitiveOn=!settings.sensitiveOn; S.saveDB(); viewMe(); };
  $('#spoilSw').onclick=()=>{ S.setPref('hideSpoiler', !u.hideSpoiler); viewMe(); };
  $('#incogSw').onclick=()=>{ S.setPref('incognito', !u.incognito); viewMe(); };
  $('#editProfile').onclick=openProfileModal;
  $('#tagColorBtn').onclick=openTagColorModal;
  $('#catManageBtn').onclick=openCatManage;
  $('#frameBtn').onclick=openAvatarFrameModal;
  $('#qnBtn').onclick=openQuestionnaire;
  $('#editBenming').onclick=openBenmingModal;
  $('#msgStat').onclick=()=>navigate('#/messages');
  $('#myInteractions').onclick=()=>navigate('#/interactions');
  $('#myShelf').onclick=()=>navigate('#/mystatus');
  $('#myFollowing').onclick=()=>openFollowList('following');
  $('#myFollowers').onclick=()=>openFollowList('followers');
  $('#myFavLists').onclick=()=>{ const favs=u.favLists.map(id=>S.getList(id)).filter(Boolean); document.body.insertAdjacentHTML('beforeend',`<div class="sheet-mask" id="fl"><div class="sheet"><h3>收藏的书单</h3>${favs.length?favs.map(listCardHTML).join(''):'<p class="muted">还没有收藏。</p>'}<button class="btn btn-ghost btn-block" id="flc" style="margin-top:8px">关闭</button></div></div>`); $('#flc').onclick=()=>$('#fl').remove(); $$('#fl [data-list]').forEach(c=>c.onclick=()=>{ $('#fl').remove(); navigate('#/list?id='+c.dataset.list); }); };
  $('#logoutBtn').onclick=()=>{ S.clearSession(); navigate('#/auth'); };
  $$('.book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
}
function openProfileModal(){
  const u=S.currentUser();
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-mask" id="pm"><div class="modal">
    <h3 style="color:var(--red)">编辑资料</h3>
    <div class="field"><label>昵称</label><input type="text" id="p_nick" value="${esc(u.nick)}"></div>
    <div class="field"><label>头像（一个字 / emoji）</label><input type="text" id="p_avatar" value="${esc(u.avatar||'')}" maxlength="4"></div>
    <div class="two-col">
      <div class="field"><label>性别</label><select id="p_gender"><option value="">不填</option><option ${u.gender==='男'?'selected':''}>男</option><option ${u.gender==='女'?'selected':''}>女</option><option ${u.gender==='保密'?'selected':''}>保密</option></select></div>
      <div class="field"><label>生日</label><input type="text" id="p_birth" value="${esc(u.birthday||'')}" placeholder="如 06-15"></div>
    </div>
    <div class="field"><label>简介</label><textarea id="p_bio" placeholder="一句话介绍自己">${esc(u.bio||'')}</textarea></div>
    <div class="field"><label>背景色（主页渐变）</label><div class="opt-row" id="bgPick">
      ${['','#9e2b25','#3f6184','#5a7d52','#b8925a','#c76b8a'].map(c=>`<span class="opt" data-bg="${c}" style="${c?'background:'+c+';color:#fff':''}">${c?'':'(默认)'}</span>`).join('')}
    </div></div>
    <button class="btn btn-primary btn-block" id="p_save">保存</button>
    <button class="btn btn-ghost btn-block" id="p_cancel" style="margin-top:8px">取消</button>
  </div></div>`);
  $('#p_cancel').onclick=()=>$('#pm').remove();
  let bg=u.bg||''; $$('#bgPick .opt').forEach(o=>{ if(o.dataset.bg===bg) o.classList.add('on'); o.onclick=()=>{ $$('#bgPick .opt').forEach(x=>x.classList.remove('on')); o.classList.add('on'); bg=o.dataset.bg; }; });
  $('#p_save').onclick=()=>{
    u.nick=$('#p_nick').value.trim()||u.nick; u.avatar=$('#p_avatar').value.trim(); u.gender=$('#p_gender').value; u.birthday=$('#p_birth').value.trim(); u.bio=$('#p_bio').value.trim(); u.bg=bg;
    S.saveDB(); $('#pm').remove(); toast('资料已保存'); viewMe();
  };
}
function openTagColorModal(){
  const u=S.currentUser();
  const tags=[...new Set(S.DB.books.flatMap(b=>b.tags))].slice(0,40);
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-mask" id="tcm"><div class="modal">
    <h3 style="color:var(--red)">自定义标签颜色</h3>
    <p class="muted">为常用标签设置专属颜色（会员权益）。</p>
    <div id="tcList">${tags.map(t=>`<div class="tc-row"><span class="tag">${esc(t)}</span><input type="color" data-tc="${esc(t)}" value="${u.tagColors[t]||'#b8925a'}"></div>`).join('')}</div>
    <button class="btn btn-primary btn-block" id="tc_save">保存</button>
    <button class="btn btn-ghost btn-block" id="tc_cancel" style="margin-top:8px">取消</button>
  </div></div>`);
  $('#tc_cancel').onclick=()=>$('#tcm').remove();
  $('#tc_save').onclick=()=>{ $$('#tcList [data-tc]').forEach(i=>{ if(i.value) S.setTagColor(i.dataset.tc, i.value); }); $('#tcm').remove(); toast('标签颜色已保存'); };
}
function openFollowList(kind){
  const u=S.currentUser(); const list = kind==='following'? u.following : u.followers;
  const cards=list.map(nick=>{ const tu=S.DB.users.find(x=>x.nick===nick); return tu?`<div class="card hover" data-uid="${tu.id}" style="cursor:pointer;margin:8px 0;display:flex;gap:12px;align-items:center"><div class="avatar" style="width:42px;height:42px;font-size:18px">${esc(tu.avatar||tu.nick[0])}</div><div><b>${esc(tu.nick)}</b><div class="muted">${tu.bio||''}</div></div></div>`:''; }).join('');
  document.body.insertAdjacentHTML('beforeend',`<div class="sheet-mask" id="fl"><div class="sheet"><h3>${kind==='following'?'我的关注':'我的粉丝'}</h3>${cards||'<p class="muted">还没有。</p>'}<button class="btn btn-ghost btn-block" id="flc" style="margin-top:8px">关闭</button></div></div>`);
  $('#flc').onclick=()=>$('#fl').remove();
  $$('#fl [data-uid]').forEach(c=>c.onclick=()=>{ $('#fl').remove(); navigate('#/user?id='+c.dataset.uid); });
}

/* ============================================================
 * 社区 / 书评 / 书单 / 任务 / 会员 / 标签审核
 * ============================================================ */
function coinName(k){ return {wenjin:'文金',wenyin:'文银',wenzhu:'文珠',wenbao:'文宝'}[k]||k; }

/* ---------- 社区动态 ---------- */
function viewCommunity(){
  const reviews=S.allReviews().slice(0,12);
  const lists=S.getLists().slice(0,8);
  const feed=[...reviews.map(r=>({type:'review',data:r})), ...lists.map(l=>({type:'list',data:l}))]
    .sort((a,b)=>b.data.createdAt-a.data.createdAt).slice(0,16);
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="hero" style="margin-top:14px"><h1 style="font-size:30px">社 区</h1><div class="motto">书评 · 书单 · 共读</div>
      <div class="sort-bar" style="justify-content:center;margin-top:12px">
        <button class="btn btn-sm" onclick="navigate('#/lists')">浏览书单</button>
        <button class="btn btn-sm btn-primary" onclick="navigate('#/publish')">发布书籍</button>
      </div>
    </div>
    <div class="sec-title">社 区 动 态 <span class="en">FEED</span></div>
    <div id="feed">${feed.map(feedItemHTML).join('')||'<p class="muted">社区还空空如也，去发布或写书评吧。</p>'}</div>
  </div>` + tabbar();
  bindCommunity();
}
function feedItemHTML(f){
  if(f.type==='review'){
    const r=f.data; const b=S.getBook(r.bookId);
    return `<div class="card hover" data-book="${r.bookId}" style="margin:12px 0;cursor:pointer">
      <div class="muted">${esc(r.by)} 评 《${esc(b?b.name:'未知')}》${r.rating?' · '+'★'.repeat(r.rating):''}</div>
      <div style="margin:6px 0">${esc(r.text)}</div>
      <div class="muted">👍 ${r.likes}</div>
    </div>`;
  }
  const l=f.data;
  return `<div class="card hover" data-list="${l.id}" style="margin:12px 0;cursor:pointer">
    <div style="display:flex;justify-content:space-between"><b>${esc(l.title)}</b><span class="muted">${l.books.length} 本 · ${esc(l.by)}</span></div>
    <p class="muted" style="margin:6px 0">${esc(l.desc)||'（暂无简介）'}</p>
  </div>`;
}
function bindCommunity(){
  $$('[data-book]').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.book));
  $$('[data-list]').forEach(c=>c.onclick=()=>navigate('#/list?id='+c.dataset.list));
}

/* ---------- 书单 ---------- */
function listCardHTML(l){
  const books=l.books.map(id=>S.getBook(id)).filter(Boolean).slice(0,4);
  return `<div class="card hover" data-list="${l.id}" style="cursor:pointer;margin:12px 0">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <b style="font-size:18px">${esc(l.title)}</b><span class="muted">${l.books.length} 本 · ${esc(l.by)}</span>
    </div>
    <p class="muted" style="margin:6px 0">${esc(l.desc)||'（暂无简介）'}</p>
    <div class="opt-row">${books.map(b=>`<span class="tag gold click" data-book="${b.id}">${esc(b.name)}</span>`).join('')||'<span class="muted">空书单</span>'}</div>
    <div class="muted" style="margin-top:6px">👍 ${l.likes}</div>
  </div>`;
}
function viewLists(){
  const params=new URLSearchParams(location.hash.split('?')[1]||'');
  const kw=params.get('kw')||'';
  let lists=S.getLists();
  if(kw){ const k=kw.toLowerCase(); lists=lists.filter(l=> l.title.toLowerCase().includes(k) || (l.desc||'').toLowerCase().includes(k) || l.books.some(bid=>{const b=S.getBook(bid);return b&&b.name.toLowerCase().includes(k);})); }
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="sec-title">书 单 <span class="en">BOOKLISTS</span></div>
    ${kw?`<div class="muted" style="margin-bottom:8px">搜索「${esc(kw)}」：${lists.length} 个结果 <a href="#/lists" style="margin-left:8px">清除</a></div>`:''}
    <button class="btn btn-primary" id="newList" style="margin-bottom:14px">＋ 新建书单</button>
    <div id="listGrid">${lists.length?lists.map(listCardHTML).join(''):'<p class="muted">还没有书单，建一个吧。</p>'}</div>
  </div>` + tabbar();
  $('#newList').onclick=()=>{
    const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
    const title=prompt('书单标题：'); if(!title) return;
    const desc=prompt('书单简介（可选）：')||'';
    S.createList(title,desc,u.nick,[]); toast('已创建书单'); viewLists();
  };
  $$('[data-list]').forEach(c=>c.onclick=()=>navigate('#/list?id='+c.dataset.list));
  $$('[data-book]').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.book));
}
function viewList(){
  const id=new URLSearchParams(location.hash.split('?')[1]||'').get('id');
  const l=S.getList(id); if(!l){ navigate('#/lists'); return; }
  const u=S.currentUser();
  // 可见性校验
  const isOwner = u && l.by===u.nick;
  const visible = l.visibility==='public' || isOwner || (l.visibility==='followers' && u && S.isFollowing(l.by, u.nick));
  if(!visible){ document.body.innerHTML = topbar() + `<div class="wrap"><div class="empty"><div class="big">🔒</div>该书的单设为「${l.visibility==='followers'?'粉丝可见':'仅自己可见'}」，无权查看。</div></div>` + tabbar(); return; }
  const books=l.books.map(x=>({book:S.getBook(x.id), note:x.note||''})).filter(x=>x.book);
  const visLabel={public:'🌐 公开',followers:'👥 粉丝可见',private:'🔒 仅自己'}[l.visibility];
  const favOn = u && u.favLists.includes(l.id);
  document.body.innerHTML = topbar() + `<div class="wrap"><div class="card card-corner">
    <div class="sec-title" style="margin-top:0">${esc(l.title)} <span class="en">${esc(l.by)}</span></div>
    <p class="muted">${esc(l.desc)||'（暂无简介）'} ｜ ${l.books.length} 本 ｜ 👍 ${l.likes} ｜ ⭐ ${l.favCount} ｜ ${visLabel}</p>
    <div class="sort-bar">
      <button class="btn btn-sm" id="likeList">点赞书单</button>
      <button class="btn btn-sm" id="favList">${favOn?'⭐ 已收藏':'收藏书单'}</button>
      <button class="btn btn-sm" id="shareList">公众号分享</button>
      ${isOwner?`<button class="btn btn-sm" id="editVis">改可见性</button>`:''}
    </div>
    <div class="rule-double"></div>
    <div id="listBooks">${books.length?books.map(li=>listBookRow(li.book, li.note, l.id)).join(''):'<p class="muted">这本书单还是空的，去书籍详情页「加入书单」吧。</p>'}</div>
  </div></div>` + tabbar();
  $('#likeList').onclick=()=>{ S.likeList(l.id); toast('已点赞'); viewList(); };
  $('#favList').onclick=()=>{ if(!u){ toast('请先登录'); navigate('#/auth'); return; } S.favList(l.id, u.nick); toast('已更新收藏'); viewList(); };
  $('#shareList').onclick=()=>{ const txt=S.shareListWeChat(l.id); if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(()=>toast('已复制公众号排版文案')).catch(()=>{ prompt('复制下面的文案到公众号：', txt); }); } else { prompt('复制下面的文案到公众号：', txt); } };
  if(isOwner) $('#editVis').onclick=()=>{
    const v=prompt('设置可见性：public / followers / private', l.visibility);
    if(v && ['public','followers','private'].includes(v)){ S.setListVisibility(l.id, v); toast('可见性已更新'); viewList(); }
  };
  $$('#listBooks .book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
  $$('#listBooks [data-note]').forEach(b=>b.onclick=()=>{
    if(!isOwner){ return; }
    const n=prompt('编辑这本书的备注：', b.dataset.note||''); if(n!==null){ S.setBookNote(l.id, b.dataset.id, n); toast('备注已保存'); viewList(); }
  });
}
function listBookRow(b, note, listId){
  return `<div class="book-row" style="display:flex;gap:14px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:12px;margin:10px 0;background:var(--paper-3)">
    <div class="book-card hover" data-id="${b.id}" style="flex:1;display:flex;gap:16px;cursor:pointer;border:0;box-shadow:none;padding:0">${bookCardInner(b)}</div>
    ${note?`<div class="list-note" data-note="${b.id}" style="cursor:${'pointer'};max-width:160px;font-size:12px;color:var(--ink-faint)">📝 ${esc(note)}</div>`:''}
  </div>`;
}
function bookCardInner(b){
  return `<div class="book-cover">${esc(b.name.slice(0,4))}</div><div class="book-main">
    <div class="book-title">${esc(b.name)}</div>
    <div class="book-author">${esc(b.author)} · ${SECTIONS[b.section].name}</div>
    <div class="book-meta"><span class="score-badge">★ ${S.avg(b.score).toFixed(1)}</span><span>${b.words>=10000?(b.words/10000).toFixed(0)+'万字':b.words+'字'}</span><span>${b.status}</span></div>
  </div>`;
}

/* ---------- 任务 / 签到 ---------- */
function viewTasks(){
  const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  const tasks=S.getDailyTasks();
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
      <div><div class="muted">连续签到</div><div style="font-size:26px;font-weight:900;color:var(--red)">${u.checkin.streak} 天</div></div>
      <button class="btn btn-primary" id="checkinBtn" ${u.checkin.last===S.today()?'disabled':''}>${u.checkin.last===S.today()?'今日已签到 ✓':'每日签到 +文银'}</button>
    </div>
    <div class="sec-title">每 日 任 务 <span class="en">DAILY TASKS</span></div>
    <div class="task-list">${tasks.map(t=>`<div class="card task-item ${t.done?'done':''}">
      <span class="task-ic">${t.icon}</span>
      <div class="task-main"><div class="task-name">${t.name}</div><div class="muted">奖励：${Object.entries(t.reward).map(([k,v])=>v+coinName(k)).join(' ')}</div></div>
      <span class="task-state">${t.done?'✓ 已完成':'待完成'}</span>
    </div>`).join('')}</div>
    <div class="rule-double"></div>
    <div class="sec-title">会 员 与 权 益 <span class="en">UNLOCK</span></div>
    <div class="card"><p class="muted">升级会员可提升每日检索上限、解锁隐身浏览、标签释义优先审核等权益。</p>
      <button class="btn btn-primary" onclick="navigate('#/membership')">查看会员等级 →</button></div>
  </div>` + tabbar();
  if(u.checkin.last!==S.today()) $('#checkinBtn').onclick=()=>{ const r=S.checkin(); if(r.ok){ toast('签到成功 +'+r.reward+' 文银，连续 '+r.streak+' 天'); viewTasks(); } };
}

/* ---------- 会员 ---------- */
function viewMembership(){
  const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  const tiers=S.membershipTiers();
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="card" style="text-align:center;background:linear-gradient(135deg,var(--paper-3),var(--paper-2))">
      <div class="muted">当前会员</div>
      <div style="font-size:30px;font-weight:900;color:var(--red)">${(tiers.find(t=>t.tier===u.membership.tier)||{}).name}</div>
      <div class="muted">每日检索 ${S.membershipBase(u)} 次 ｜ ${u.membership.since?('自 '+u.membership.since):'免费体验'}</div>
    </div>
    <div class="sec-title">会 员 等 级 <span class="en">MEMBERSHIP</span></div>
    <div class="sort-bar" style="margin-bottom:14px">
      <span class="muted">开通时长：</span>
      <div class="mode-seg" id="durSeg">
        <span class="opt" data-d="day">日</span>
        <span class="opt on" data-d="month">月</span>
        <span class="opt" data-d="year">年</span>
      </div>
      <span class="muted" id="durHint"></span>
    </div>
    <div class="tier-grid">${tiers.map(t=>`<div class="card tier-card ${t.tier===u.membership.tier?'on':''}">
      <div class="tier-name">${t.name}</div>
      <div class="tier-price">${t.price?('◈ '+t.price+' 文金/月'):'免费'}</div>
      <ul class="tier-perks">${t.perks.map(p=>`<li>${p}</li>`).join('')}</ul>
      ${t.tier===u.membership.tier?'<div class="tier-cur">当前等级</div>':`<button class="btn btn-primary btn-block" data-tier="${t.tier}" style="margin-top:10px">${t.tier==='free'?'切换为免费':'开通 / 续费'}</button>`}
    </div>`).join('')}</div>
    <p class="muted">演示：开通消耗「文金」（默认 20，可通过悬赏、任务、签到、每月问卷获取；也可在「四币」页用文银兑换）。日/月/年价格按比例折算，开通后当日检索额度立即补满至新等级。</p>
    <div class="rule-double"></div>
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
      <div><div class="muted">头像框（会员专属装饰）</div><div>${esc((S.avatarFrames().find(f=>f.key===u.avatarFrame)||{}).name||'无')}</div></div>
      <button class="btn btn-sm" id="memFrameBtn">设置头像框</button>
    </div>
  </div>` + tabbar();
  let dur='month';
  const updHint=()=>{ const t2=tiers.find(t=>t.tier!=='free'&&t.price); const m=t2?t2.price:30; const mult={day:0.05,month:1,year:10}[dur]; $('#durHint').textContent='约 '+Math.round(m*mult)+' 文金'; };
  $$('#durSeg .opt').forEach(o=>o.onclick=()=>{ $$('#durSeg .opt').forEach(x=>x.classList.remove('on')); o.classList.add('on'); dur=o.dataset.d; updHint(); });
  updHint();
  $('#memFrameBtn').onclick=openAvatarFrameModal;
  $$('[data-tier]').forEach(b=>b.onclick=()=>{
    const tier=b.dataset.tier;
    if(tier==='free'){ const r=S.buyMembership('free'); if(!r.ok){toast(r.msg);return;} toast('已切换为免费'); viewMembership(); return; }
    const r=S.buyMembership(tier, dur);
    if(!r.ok){ toast(r.msg); return; }
    toast('开通成功（'+({day:'日',month:'月',year:'年'}[dur])+'），消耗 '+r.cost+' 文金'); viewMembership();
  });
}

/* ---------- 标签审核台 ---------- */
function viewAdmin(){
  const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  let tab='pending';
  const render=()=>{
    const list=S.getTagProposals(tab);
    document.body.innerHTML = topbar() + `<div class="wrap">
      <div class="card" style="background:rgba(158,43,37,.06);border-color:var(--red)">
        <b style="color:var(--red)">标签审核台（演示模式）</b>
        <p class="muted">读者提交的新标签释义在此审核。通过后将进入全站标签库；驳回需填写理由。每次操作都会记入历史，可追溯。</p>
      </div>
      <div class="sec-title">标 签 审 核 流 <span class="en">TAG REVIEW</span></div>
      <div class="mode-seg" id="admTabs" style="margin-bottom:14px">
        ${['pending','approved','rejected'].map(s=>`<span class="opt ${tab===s?'on':''}" data-t="${s}">${{pending:'待审核',approved:'已通过',rejected:'已驳回'}[s]}</span>`).join('')}
      </div>
      <div id="admList">${list.length?list.map(admItemHTML).join(''):'<p class="muted">暂无记录</p>'}</div>
    </div>` + tabbar();
    $$('#admTabs .opt').forEach(o=>o.onclick=()=>{ tab=o.dataset.t; render(); });
    bindAdmin();
  };
  render();
}
function admItemHTML(p){
  const label={pending:'待审核',approved:'已通过',rejected:'已驳回'}[p.status];
  return `<div class="card" style="margin:12px 0">
    <div style="display:flex;justify-content:space-between;align-items:center">
      <b style="font-size:17px">${esc(p.tag)}</b>
      <span class="bounty-status ${p.status}">${label}</span>
    </div>
    <p style="margin:6px 0">${esc(p.def)}</p>
    <div class="muted">由 ${esc(p.by)} 提交</div>
    ${p.history.length?`<div class="muted" style="margin-top:6px">历史：${p.history.map(h=> (h.action==='approve'?'通过':'驳回')+' · '+esc(h.by)).join('；')}</div>`:''}
    ${p.status==='pending'?`<div style="display:flex;gap:10px;margin-top:10px">
      <button class="btn btn-primary" data-approve="${p.id}">通过</button>
      <button class="btn" data-reject="${p.id}">驳回</button>
    </div>`:''}
  </div>`;
}
function bindAdmin(){
  $$('[data-approve]').forEach(b=>b.onclick=()=>{ S.reviewTag(b.dataset.approve,'approve',S.currentUser().nick); toast('已通过'); navigate('#/admin'); });
  $$('[data-reject]').forEach(b=>b.onclick=()=>{ prompt('驳回理由（可选）：'); S.reviewTag(b.dataset.reject,'reject',S.currentUser().nick); toast('已驳回'); navigate('#/admin'); });
}

/* ============================================================
 * 广场 / 榜单 / 发现
 * ============================================================ */
function viewPlaza(){
  const u=S.currentUser();
  const hot=S.hotBooks(8);
  const lists=S.popularLists(u?u.nick:null, 5);
  const reco=S.recommendForYou();
  const chars=S.characterRanking();
  const tags=S.hotTags(28);
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="hero" style="margin-top:14px"><h1 style="font-size:30px">广 场</h1><div class="motto">扫文榜 · 热门书单 · 角色榜 · 猜你喜欢</div></div>
    <div class="sec-title">书 单 搜 索 <span class="en">FIND LIST</span></div>
    <div class="sort-bar"><input type="text" id="plazaListKw" placeholder="搜书单标题 / 简介 / 包含的书…"><button class="btn btn-primary" id="plazaListGo">搜索</button></div>
    <div class="sort-bar">
      <div class="mode-seg" id="plazaScope">
        <span class="opt on" data-s="all">不限</span>
        <span class="opt" data-s="free">仅看公开</span>
        <span class="opt" data-s="following">已关注</span>
        <span class="opt" data-s="faved">已收藏</span>
      </div>
      <select id="plazaListSort">
        <option value="fav_desc">收藏↓</option><option value="fav_asc">收藏↑</option>
        <option value="pub_desc">发布时间↓</option><option value="pub_asc">发布时间↑</option>
      </select>
    </div>
    <div id="plazaListRes"></div>
    <div class="rule-double"></div>
    <div class="sec-title">扫 文 榜 <span class="en">HOT BOOKS</span></div>
    <div class="rank-list">${hot.map((b,i)=>rankRow(i+1, b)).join('')}</div>
    <div class="rule-double"></div>
    <div class="sec-title">热 门 书 单 <span class="en">TOP LISTS</span></div>
    <div id="plazaLists">${lists.length?lists.map(listCardHTML).join(''):'<p class="muted">还没有书单。</p>'}</div>
    <div class="rule-double"></div>
    <div class="sec-title">角 色 榜 <span class="en">WHO IS HOT</span></div>
    <p class="muted">全站书籍标签中出现最多的「人设 / 角色」关键词。</p>
    <div class="tag-cloud">${chars.map(([t,c])=>`<span class="tag gold click" data-char="${t}">${esc(t)} <b>${c}</b></span>`).join('')||'<span class="muted">数据不足</span>'}</div>
    <div class="rule-double"></div>
    <div class="sec-title">你 可 能 喜 欢 <span class="en">FOR YOU</span></div>
    <div id="plazaReco">${reco.length?reco.map(bookCardHTML).join(''):'<p class="muted">登录后按你的类目推荐。</p>'}</div>
    <div class="rule-double"></div>
    <div class="sec-title">热 门 标 签 <span class="en">TAGS</span></div>
    <div class="tag-cloud">${tags.map(([t,c])=>`<span class="tag click" data-tag="${esc(t)}">${esc(t)} <b>${c}</b></span>`).join('')}</div>
  </div>` + tabbar();
  bindPlaza();
}
function rankRow(i, b){
  return `<div class="rank-row card hover" data-id="${b.id}" style="display:flex;gap:14px;align-items:center;cursor:pointer;padding:12px;margin:8px 0">
    <div class="rank-no rank-${i<=3?'top':''}">${i}</div>
    ${bookCardInner(b)}
    <div style="margin-left:auto;text-align:right"><span class="score-badge">★ ${S.avg(b.score).toFixed(1)}</span><div class="muted">想看 ${b.status_count.xiangkan}</div></div>
  </div>`;
}
function bindPlaza(){
  $$('#plazaLists [data-list]').forEach(c=>c.onclick=()=>navigate('#/list?id='+c.dataset.list));
  $$('#plazaLists [data-book]').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.book));
  $$('.rank-row').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
  $$('#plazaReco .book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
  $$('[data-char]').forEach(t=>t.onclick=()=>{ filterState.keyword=t.dataset.char; navigate('#/filter?sec=dm'); });
  $$('[data-tag]').forEach(t=>t.onclick=()=>{ filterState.keyword=t.dataset.tag; navigate('#/filter?sec=dm'); });
  $('#plazaListGo').onclick=()=>{ plazaSearchLists(); };
  $$('#plazaScope .opt').forEach(o=>o.onclick=()=>{ $$('#plazaScope .opt').forEach(x=>x.classList.remove('on')); o.classList.add('on'); plazaSearchLists(); });
  $('#plazaListSort').onchange=()=>plazaSearchLists();
}
function plazaSearchLists(){
  const u=S.currentUser();
  const kw=$('#plazaListKw')? $('#plazaListKw').value.trim() : '';
  const scope=$('#plazaScope .opt.on')? $('#plazaScope .opt.on').dataset.s : 'all';
  const sort=$('#plazaListSort')? $('#plazaListSort').value : 'fav_desc';
  let res=S.searchLists(kw, u?u.nick:null);
  if(scope==='free') res=res.filter(l=>l.visibility==='public');
  if(scope==='following'&&u) res=res.filter(l=> u.following.includes(l.by));
  if(scope==='faved'&&u) res=res.filter(l=> u.favLists.includes(l.id));
  const cmp={ fav_desc:(a,b)=>b.favCount-a.favCount, fav_asc:(a,b)=>a.favCount-b.favCount, pub_desc:(a,b)=>b.createdAt-a.createdAt, pub_asc:(a,b)=>a.createdAt-b.createdAt }[sort]||((a,b)=>0);
  res=res.slice().sort(cmp);
  const box=$('#plazaListRes'); if(!box) return;
  box.innerHTML = res.length? `<div class="rule-thin"></div>`+res.map(listCardHTML).join('') : '<p class="muted">没找到相关书单。</p>';
  $$('#plazaListRes [data-list]').forEach(c=>c.onclick=()=>navigate('#/list?id='+c.dataset.list));
}

/* ============================================================
 * 书评广场（搜索 / 排序 / 安利排雷筛选）
 * ============================================================ */
function viewReviews(){
  const u=S.currentUser();
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="sec-title">书 评 广 场 <span class="en">REVIEWS</span></div>
    <div class="card">
      <div class="field"><input type="text" id="revKw" placeholder="搜书评内容 / 书名…"></div>
      <div class="sort-bar">
        <div class="mode-seg" id="revTypeSeg">
          <span class="opt on" data-rt="all">全部</span>
          <span class="opt" data-rt="love" style="color:var(--green)">安利</span>
          <span class="opt" data-rt="avoid" style="color:var(--red)">排雷</span>
        </div>
        <select id="revSort"><option value="new">最新</option><option value="hot">最热</option><option value="rating">评分高</option></select>
        <button class="btn btn-primary btn-sm" id="revSearchBtn">搜索</button>
      </div>
      ${u?`<div class="field" style="margin-top:8px"><input type="text" id="revBy" placeholder="按发布人昵称筛选（可选）"></div>`:''}
    </div>
    <div id="revResults" style="margin-top:14px"></div>
  </div>` + tabbar();
  const render=()=>{
    const kw=$('#revKw').value.trim(); const by=u?$('#revBy').value.trim():'';
    const type=$('#revTypeSeg .opt.on').dataset.rt; const sort=$('#revSort').value;
    const list=S.searchReviews({kw, by, type:type==='all'?'':type, sort});
    $('#revResults').innerHTML = list.length? list.map(rev广场Item).join('') : '<p class="muted">还没有符合条件的书评。</p>';
    bindRev广场();
  };
  $$('#revTypeSeg .opt').forEach(o=>o.onclick=()=>{ $$('#revTypeSeg .opt').forEach(x=>x.classList.remove('on')); o.classList.add('on'); render(); });
  $('#revSort').onchange=render; $('#revSearchBtn').onclick=render;
  if(u) $('#revBy').oninput=render;
  $('#revKw').onkeydown=e=>{ if(e.key==='Enter') render(); };
  render();
}
function rev广场Item(r){
  const b=S.getBook(r.bookId);
  const typeBadge = r.type==='love'? '<span class="tag green">安利</span>' : r.type==='avoid'? '<span class="tag sensitive">排雷</span>' : '';
  const u=S.currentUser(); const hideSpoil=u&&u.hideSpoiler&&r.spoil;
  const text=hideSpoil?'<span class="spoil-blur">（含剧透内容已隐藏）</span>':esc(r.text);
  return `<div class="card hover" data-book="${r.bookId}" style="cursor:pointer;margin:12px 0">
    <div class="muted">${esc(r.by)} 评 《${esc(b?b.name:'未知')}》 ${typeBadge}${r.spoil?'<span class="tag">⚠剧透</span>':''} ${r.rating?'· '+'★'.repeat(r.rating):''}</div>
    <div style="margin:6px 0">${text}</div>
    <div class="muted">👍 ${r.likes} · ⭐ ${r.favs} · 💬 ${r.replies.length}</div>
  </div>`;
}
function bindRev广场(){
  $$('[data-book]').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.book));
}

/* ============================================================
 * 个人主页 / 关注
 * ============================================================ */
function viewUser(){
  const id=new URLSearchParams(location.hash.split('?')[1]||'').get('id');
  const target=id? S.DB.users.find(u=>u.id===id) : null;
  if(!target){ navigate('#/me'); return; }
  const u=S.currentUser();
  const myLists=S.getLists(target.nick).filter(l=>l.by===target.nick);
  const myBooks=target.published.map(bid=>S.getBook(bid)).filter(Boolean);
  const myReviews=S.allReviews({by:target.nick}).slice(0,6);
  const followed = u && S.isFollowing(target.nick, u.nick);
  const isSelf = u && u.id===target.id;
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="card profile-head" style="${target.bg?('background:linear-gradient(135deg,'+target.bg+',var(--paper-2))'):''}">
      <div class="avatar ${target.avatarFrame?(frameCls(target.avatarFrame)):''}">${esc(target.avatar||target.nick[0]||'书')}</div>
      <div style="flex:1">
        <div style="font-size:22px;font-weight:900">${esc(target.nick)}</div>
        <div class="muted">${target.gender?('♀♂ '.includes(target.gender)?target.gender+' · ':'')+target.gender+' · ':''}${target.birthday?('生日 '+target.birthday+' · '):''}${target.wechat?('已绑微信 · '):''}手机 ${target.phone&&target.phone.startsWith('guest')?'游客':target.phone}</div>
        <div class="muted" style="margin-top:4px">${esc(target.bio)||'这个人很懒，什么都没写'}</div>
        <div style="margin-top:8px;display:flex;gap:16px" class="muted">
          <span class="click" data-tab="following">关注 ${target.following.length}</span>
          <span class="click" data-tab="followers">粉丝 ${target.followers.length}</span>
          <span>发布 ${target.published.length}</span>
          <span>书单 ${myLists.length}</span>
        </div>
      </div>
      ${!isSelf?`<button class="btn btn-primary" id="followBtn">${followed?'✓ 已关注':'＋ 关注'}</button>`:''}
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">TA 发布的书</div>
    <div>${myBooks.length?myBooks.map(bookCardHTML).join(''):'<p class="muted">还没有发布。</p>'}</div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">TA 的书单</div>
    <div>${myLists.length?myLists.map(listCardHTML).join(''):'<p class="muted">还没有书单。</p>'}</div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">TA 的书评</div>
    <div>${myReviews.length?myReviews.map(reviewHTML).join(''):'<p class="muted">还没有书评。</p>'}</div>
  </div>` + tabbar();
  if(!isSelf) $('#followBtn').onclick=()=>{ const r=S.followUser(target.nick); if(!r.ok){ toast(r.msg); return; } toast(r.following?'已关注':'已取消关注'); viewUser(); };
  $$('.book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
  $$('[data-list]').forEach(c=>c.onclick=()=>navigate('#/list?id='+c.dataset.list));
}

/* ============================================================
 * 系统消息中心
 * ============================================================ */
function viewMessages(){
  const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  const msgs=S.getMessages();
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="sec-title">消 息 中 心 <span class="en">MESSAGES</span></div>
    ${msgs.length?`<button class="btn btn-sm" id="markAll" style="margin-bottom:10px">全部已读</button>`:''}
    <div id="msgList">${msgs.length?msgs.map(m=>`<div class="card msg-item ${m.read?'read':''}" data-mid="${m.id}" style="margin:10px 0;${m.read?'opacity:.6':''}">
      <div style="display:flex;justify-content:space-between"><b>${msgIcon(m.type)} ${msgTitle(m.type)}</b><span class="muted">${new Date(m.at).toLocaleDateString()}</span></div>
      <div style="margin-top:4px">${esc(m.text)}</div>
    </div>`).join(''):'<p class="muted">暂无消息。</p>'}</div>
  </div>` + tabbar();
  $('#markAll') && ($('#markAll').onclick=()=>{ S.markAllRead(); viewMessages(); });
  $$('[data-mid]').forEach(x=>x.onclick=()=>{ S.markRead(x.dataset.mid); x.classList.add('read'); });
}
function msgIcon(t){ return {follow:'👤',reply:'💬',review:'✎',bounty:'❖',tag:'🏷',sys:'🔔'}[t]||'🔔'; }
function msgTitle(t){ return {follow:'新粉丝',reply:'回复',review:'书评',bounty:'悬赏',tag:'标签审核',sys:'系统'}[t]||'系统'; }

/* ============================================================
 * 主题 / 路由
 * ============================================================ */
/* ============================================================
 * 收到的评论 / 点赞（互动中心）
 * ============================================================ */
function viewInteractions(){
  const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  const data=S.getInteractions();
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="sec-title">收 到 的 互 动 <span class="en">INTERACTIONS</span></div>
    <div class="stat-grid" style="grid-template-columns:repeat(2,1fr)">
      <div class="stat-box"><div class="n">${data.likes}</div><div class="l">收到的赞 / 安利</div></div>
      <div class="stat-box"><div class="n">${data.replyCount}</div><div class="l">收到的回复</div></div>
    </div>
    <div class="rule-double"></div>
    <div id="intList">${data.items.length? data.items.map(it=>`<div class="card msg-item" style="margin:10px 0;border-left-color:var(--blue)">
      <div style="display:flex;justify-content:space-between"><b>${msgTitle(it.type)}</b><span class="muted">${new Date(it.at).toLocaleDateString()}</span></div>
      <div style="margin-top:4px">${esc(it.text)}</div></div>`).join('') : '<p class="muted">还没有互动消息。多写书评、发书单，会有书友为你点赞回复～</p>'}</div>
  </div>` + tabbar();
}

/* ============================================================
 * 我的书籍状态列表（已看 / 待看 / 想看 / 弃文 / N刷）
 * ============================================================ */
function viewMyStatus(){
  const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  let tab='yikan';
  const render=()=>{
    const list=S.getStatusBooks({yikan:'已看',daikan:'待看',xiangkan:'想看',qiwen:'弃文',nshua:'N刷'}[tab]);
    document.body.innerHTML = topbar() + `<div class="wrap">
      <div class="sec-title">我 的 书 架 <span class="en">MY SHELF</span></div>
      <div class="mode-seg" id="stTabs" style="margin-bottom:14px">
        ${[['yikan','已看'],['daikan','待看'],['xiangkan','想看'],['qiwen','弃文'],['nshua','N刷']].map(([k,n])=>`<span class="opt ${tab===k?'on':''}" data-k="${k}">${n}</span>`).join('')}
      </div>
      <div id="stList">${list.length? list.map(bookCardHTML).join('') : '<p class="muted">这个清单还是空的，去书籍详情标记状态吧。</p>'}</div>
    </div>` + tabbar();
    $$('#stTabs .opt').forEach(o=>o.onclick=()=>{ tab=o.dataset.k; render(); });
    $$('#stList .book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
  };
  render();
}

/* ============================================================
 * 创作者中心：作品管理 / 反馈 / 收益
 * ============================================================ */
function viewCreator(){
  const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  const d=S.creatorData();
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="sec-title">创 作 者 中 心 <span class="en">CREATOR</span></div>
    <div class="card" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px">
      <div><div class="muted">创作收益（文金）</div><div style="font-size:26px;font-weight:900;color:var(--gold-2)">${d.earnings.wenjin} 文金</div></div>
      <div><div class="muted">累计发布</div><div style="font-size:20px;font-weight:800">${d.myBooks.length} 书 · ${d.myLists.length} 书单</div></div>
    </div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">作 品 管 理</div>
    <div>${d.myBooks.length? d.myBooks.map(bookCardHTML).join('') : '<p class="muted">还没有发布的书。</p>'}</div>
    <div style="margin-top:10px">${d.myLists.length? d.myLists.map(listCardHTML).join('') : '<p class="muted">还没有书单。</p>'}</div>
    <div class="rule-double"></div>
    <div class="sec-title" style="font-size:18px">收 到 的 反 馈 <span class="en">${d.feedback.length}</span></div>
    <div>${d.feedback.length? d.feedback.map(f=>`<div class="card" style="margin:8px 0">
      <div style="display:flex;justify-content:space-between"><b>${f.type}</b><span class="muted">《${esc(f.book)}》· ${esc(f.by)}</span></div>
      <div style="margin-top:4px">${esc(f.text)}${f.rating?' · '+'★'.repeat(f.rating):''}</div>
    </div>`).join('') : '<p class="muted">还没有反馈。</p>'}</div>
  </div>` + tabbar();
  $$('.book-card').forEach(c=>c.onclick=()=>navigate('#/book?id='+c.dataset.id));
  $$('[data-list]').forEach(c=>c.onclick=()=>navigate('#/list?id='+c.dataset.list));
}

/* ============================================================
 * 使用手册（带搜索）
 * ============================================================ */
const MANUAL = [
  {t:'如何检索一本书', c:'首页点书区进入对应分区，或用顶部搜索栏选「书名/作者/标签」检索。高级筛选支持多选标签、准确/模糊、满足全部或部分、按评分/字数/想看等排序，并支持排除已看/待看/镜像标签。'},
  {t:'发布书籍', c:'点底部「＋」进入发布页，选择分区并填写书名、作者、平台、标签。系统会校验书名不可重复，标签自动去重。发布可得文珠奖励并计入每日任务。'},
  {t:'书评与安利排雷', c:'书籍详情页可写书评，标记安利/排雷、是否含剧透、打分。书评可点赞、转发、回复，支持楼中楼。书评广场可按发布人、安利排雷、最新/最热/评分排序。'},
  {t:'书单', c:'在书籍详情「加入书单」可新建或加入已有书单，可为每本书写备注。书单支持公开/粉丝可见/仅自己，可一键复制公众号排版文案。'},
  {t:'悬赏找书', c:'在悬赏页发布求文，用四币（文金/文银/文珠/文宝）设赏。回答并被采纳后赏金发放给回答者，计入创作者收益。'},
  {t:'四币与会员', c:'文金/文银/文珠/文宝通过签到、每日任务、发布、悬赏获取。文银可兑换每日检索次数；文金可开通会员（日/月/年）。会员提升检索上限、解锁隐身与标签色。'},
  {t:'标签释义与审核', c:'点标签或长按可看释义、创建者与历史版本；可补充释义（历史全保留）、点赞、提交异议，均进入标签审核台。'},
  {t:'本命 / 萌点 / 雷点', c:'在「我的」编辑本命、关注的标签（萌点）、排除的标签（雷点）。雷点标签会在检索时被自动排除（镜像标签）。'},
  {t:'个性化设置', c:'可开关夜间模式、成人向标签、防剧透（隐藏剧透书评与结局标签）、隐身浏览、标签自定义颜色（文徒及以上）。'},
  {t:'每月问卷', c:'任务页可参与每月问卷，提交后奖励 5 文金，每月限一次。'},
  {t:'广场与榜单', c:'广场含扫文榜、热门书单、角色榜（人设热度）、你可能喜欢、热门标签，以及书单搜索（可筛选仅看免费/已关注/已收藏并排序）。'},
  {t:'协同推荐', c:'书籍详情页「收藏这个的也收藏了」基于书单共现为你推荐；「我的」状态与收藏也会驱动个性化推荐。'}
];
function viewManual(){
  document.body.innerHTML = topbar() + `<div class="wrap">
    <div class="sec-title">使 用 手 册 <span class="en">MANUAL</span></div>
    <div class="card"><input type="text" id="manKw" placeholder="搜索手册内容…"></div>
    <div id="manList" style="margin-top:14px"></div>
  </div>` + tabbar();
  const render=()=>{
    const kw=$('#manKw').value.trim().toLowerCase();
    const list=MANUAL.filter(m=> !kw || m.t.toLowerCase().includes(kw) || m.c.toLowerCase().includes(kw));
    $('#manList').innerHTML = list.length? list.map(m=>`<div class="card" style="margin:10px 0"><b style="color:var(--red)">${esc(m.t)}</b><p style="margin-top:6px">${esc(m.c)}</p></div>`).join('') : '<p class="muted">没有匹配的手册条目。</p>';
  };
  $('#manKw').oninput=render; render();
}

/* ============================================================
 * 本命 / 萌点 / 雷点 编辑
 * ============================================================ */
function openBenmingModal(){
  const u=S.currentUser();
  const allTags=[...new Set(S.DB.books.flatMap(b=>b.tags))].sort();
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-mask" id="bm2"><div class="modal">
    <h3 style="color:var(--red)">本命 / 萌点 / 雷点</h3>
    <div class="field"><label>本命（自由输入，逗号分隔）</label><input type="text" id="benming_in" value="${esc((u.benming||[]).join('，'))}" placeholder="如：强强、ABO星际"></div>
    <div class="rule-thin"></div>
    <div class="muted">萌点（点击关注） / 雷点（点击排除，二者互斥）</div>
    <div class="opt-row" id="tagPick" style="margin-top:8px;max-height:240px;overflow:auto">
      ${allTags.map(t=>`<span class="opt ${u.favTags.includes(t)?'on':''} ${u.blockTags.includes(t)?'blk':''}" data-t="${esc(t)}">${esc(t)}</span>`).join('')}
    </div>
    <button class="btn btn-primary btn-block" id="benming_save" style="margin-top:12px">保存</button>
    <button class="btn btn-ghost btn-block" id="benming_cancel" style="margin-top:8px">取消</button>
  </div></div>`);
  $('#benming_cancel').onclick=()=>$('#bm2').remove();
  $$('#tagPick [data-t]').forEach(s=>s.onclick=()=>{
    const t=s.dataset.t;
    if(u.favTags.includes(t)){ S.toggleFavTag(t); s.classList.remove('on'); }
    else if(u.blockTags.includes(t)){ S.toggleBlockTag(t); s.classList.remove('blk'); }
    else { S.toggleFavTag(t); s.classList.add('on'); }
  });
  $('#benming_save').onclick=()=>{
    const v=$('#benming_in').value.split(/[，,]/).map(x=>x.trim()).filter(Boolean);
    u.benming=v; S.saveDB(); $('#bm2').remove(); toast('已保存'); viewMe();
  };
}

/* ============================================================
 * 类目显示控制（设置里手动显示未选分区）
 * ============================================================ */
function openCatManage(){
  const settings=S.DB.settings;
  const cats=Object.values(SECTIONS);
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-mask" id="cm"><div class="modal">
    <h3 style="color:var(--red)">类目显示设置</h3>
    <p class="muted">注册未选的分区默认在首页隐藏；开启下方开关可手动显示全部。</p>
    <label class="toggle" style="display:flex;gap:10px;margin:10px 0"><span class="switch ${settings.showHiddenCats?'on':''}" id="showAllSw"></span>显示全部类目（含未选）</label>
    <div class="rule-thin"></div>
    <div class="muted">单独控制每个分区是否在首页出现：</div>
    <div id="catToggles" style="margin-top:8px">
      ${cats.map(c=>`<label class="check" style="margin:8px 0"><input type="checkbox" data-cat="${c.key}" ${settings.hiddenCats&&settings.hiddenCats.includes(c.key)?'':'checked'}> ${c.name}</label>`).join('')}
    </div>
    <button class="btn btn-primary btn-block" id="cat_save" style="margin-top:12px">保存</button>
    <button class="btn btn-ghost btn-block" id="cat_cancel" style="margin-top:8px">取消</button>
  </div></div>`);
  $('#cat_cancel').onclick=()=>$('#cm').remove();
  $('#showAllSw').onclick=()=>{ settings.showHiddenCats=!settings.showHiddenCats; S.saveDB(); $('#showAllSw').classList.toggle('on'); };
  $('#cat_save').onclick=()=>{
    const hidden=cats.filter(c=>!$('[data-cat="'+c.key+'"]').checked).map(c=>c.key);
    settings.hiddenCats=hidden; S.saveDB(); $('#cm').remove(); toast('已保存'); viewMe();
  };
}

/* ============================================================
 * 头像框（会员权益）
 * ============================================================ */
function openAvatarFrameModal(){
  const u=S.currentUser();
  const frames=S.avatarFrames();
  const can=(need)=> ['wentu','wenshi','wenzong'].includes(u.membership.tier) || u.membership.tier==='free'&&!need;
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-mask" id="afm"><div class="modal">
    <h3 style="color:var(--red)">头像框</h3>
    <p class="muted">会员专属装饰，彰显身份。</p>
    <div class="opt-row" id="framePick" style="margin-top:8px">
      ${frames.map(f=>`<span class="opt ${u.avatarFrame===f.key?'on':''} ${f.cls}" data-f="${f.key}">${f.name}${f.need && u.membership.tier!==f.need?' · '+(({wentu:'文徒',wenshi:'文士',wenzong:'文宗'})[f.need])+'专享':''}</span>`).join('')}
    </div>
    <button class="btn btn-primary btn-block" id="frame_save" style="margin-top:12px">保存</button>
    <button class="btn btn-ghost btn-block" id="frame_cancel" style="margin-top:8px">取消</button>
  </div></div>`);
  $('#frame_cancel').onclick=()=>$('#afm').remove();
  $$('#framePick [data-f]').forEach(s=>s.onclick=()=>{
    const key=s.dataset.f;
    const f=frames.find(x=>x.key===key);
    if(f.need && u.membership.tier!==f.need){ toast('需 '+({wentu:'文徒',wenshi:'文士',wenzong:'文宗'})[f.need]+' 及以上'); return; }
    $$('#framePick .opt').forEach(x=>x.classList.remove('on')); s.classList.add('on');
  });
  $('#frame_save').onclick=()=>{ const key=$('#framePick .opt.on')?.dataset.f||''; S.setAvatarFrame(key); $('#afm').remove(); toast('头像框已更新'); viewMe(); };
}

/* ============================================================
 * 每月问卷
 * ============================================================ */
function openQuestionnaire(){
  const u=S.currentUser(); if(!u){ toast('请先登录'); navigate('#/auth'); return; }
  if(S.questionnaireDone()){ toast('本月问卷已提交，下月再来领文金～'); return; }
  const qs=S.monthlyQuestions();
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-mask" id="qn"><div class="modal">
    <h3 style="color:var(--red)">每月问卷</h3>
    <p class="muted">完成问卷奖励 5 文金（每月一次）。</p>
    ${qs.map((q,i)=>`<div class="field"><label>${i+1}. ${esc(q.q)}</label><div class="opt-row" data-q="${i}">
      ${q.opts.map(o=>`<span class="opt" data-a="${esc(o)}">${esc(o)}</span>`).join('')}</div></div>`).join('')}
    <button class="btn btn-primary btn-block" id="qn_submit" style="margin-top:8px">提交领文金</button>
    <button class="btn btn-ghost btn-block" id="qn_cancel" style="margin-top:8px">取消</button>
  </div></div>`);
  $('#qn_cancel').onclick=()=>$('#qn').remove();
  $$('#qn [data-q]').forEach(g=>g.onclick=e=>{ const t=e.target.closest('[data-a]'); if(!t) return; $$(g+' [data-a]').forEach(x=>x.classList.remove('on')); t.classList.add('on'); });
  $('#qn_submit').onclick=()=>{
    const ans=qs.map((q,i)=> $('#qn [data-q="'+i+'"] [data-a].on')?.dataset.a||'');
    if(ans.some(a=>!a)){ toast('请回答全部问题'); return; }
    const r=S.submitQuestionnaire(); if(!r.ok){ toast(r.msg); return; }
    $('#qn').remove(); toast('感谢参与，+5 文金'); viewMe();
  };
}

function applyTheme(){
  const t=S.DB.settings.theme;
  document.body.classList.toggle('night', t==='night');
}
function router(){
  const h=location.hash||'#/splash';
  applyTheme();
  const route=h.split('?')[0];
  if(route==='#/splash') return viewSplash();
  if(route==='#/auth') return viewAuth();
  if(route==='#/home') return viewHome();
  if(route==='#/filter') return viewFilter();
  if(route==='#/book') return viewBook();
  if(route==='#/publish') return viewPublish();
  if(route==='#/bounty') return viewBounty();
  if(route==='#/coins') return viewCoins();
  if(route==='#/community') return viewCommunity();
  if(route==='#/plaza') return viewPlaza();
  if(route==='#/reviews') return viewReviews();
  if(route==='#/user') return viewUser();
  if(route==='#/messages') return viewMessages();
  if(route==='#/lists') return viewLists();
  if(route==='#/list') return viewList();
  if(route==='#/tasks') return viewTasks();
  if(route==='#/membership') return viewMembership();
  if(route==='#/admin') return viewAdmin();
  if(route==='#/me') return viewMe();
  if(route==='#/interactions') return viewInteractions();
  if(route==='#/mystatus') return viewMyStatus();
  if(route==='#/creator') return viewCreator();
  if(route==='#/manual') return viewManual();
  navigate('#/splash');
}
document.addEventListener('click', e=>{
  if(e.target.id==='themeBtn'){ const s=S.DB.settings; s.theme=s.theme==='night'?'light':'night'; S.saveDB(); applyTheme(); const b=$('#themeBtn'); if(b) b.textContent=document.body.classList.contains('night')?'☀':'☾'; }
});
window.addEventListener('hashchange', router);
