/* ============================================================
 * 扫文站 · 本地数据层（localStorage）
 * MVP：无后端，数据存浏览器。书由用户发布 + 悬赏找书。
 * ============================================================ */
const DB_KEY = 'sw_db_v1';
const SES_KEY = 'sw_ses_v1';

const DEFAULT_DB = {
  users: [],
  books: window.SEED_BOOKS,
  bounties: window.SEED_BOUNTIES,
  tags: {},            // 用户自建标签释义历史： tagKey -> {defs:[{text,by,date,likes}], status}
  reviews: [],         // 书评： {id,bookId,text,by,rating,type,spoil,replies,favs,likes,createdAt}
  lists: [],           // 书单： {id,title,desc,by,visibility,books:[{id,note}],likes,favCount,createdAt}
  tagProposals: [],    // 标签审核流： {id,tag,def,by,status,history:[],createdAt}
  messages: [],        // 系统消息： {id,to,text,read,type,at}
  settings: { sensitiveOn: true, theme: 'light', showHiddenCats: false },
  optFreq: {}, optPin: {},   // 常用选项前移（频次 / 固定）
  seq: 1000
};

/* 每日任务定义（demo） */
const DAILY_TASKS = [
  { key:'search',  name:'完成一次检索',     reward:{wenyin:1}, icon:'⌕' },
  { key:'publish', name:'发布一本书',       reward:{wenzhu:3}, icon:'＋' },
  { key:'review',  name:'写一条书评',       reward:{wenyin:2}, icon:'✎' },
  { key:'list',    name:'创建一个书单',     reward:{wenbao:3}, icon:'❖' },
  { key:'bounty',  name:'回答一条悬赏',     reward:{wenzhu:2}, icon:'⚑' }
];
/* 会员等级定义（demo） */
const MEMBERSHIPS = [
  { tier:'free',    name:'散客',   daily:20,  price:0,   perks:['基础检索 20 次/日'] },
  { tier:'wentu',   name:'文徒',   daily:50,  price:30,  perks:['检索 50 次/日','自定义标签色','无广告'] },
  { tier:'wenshi',  name:'文士',   daily:120, price:80,  perks:['检索 120 次/日','隐身浏览','标签释义优先审核'] },
  { tier:'wenzong', name:'文宗',   daily:9999,price:200, perks:['无限检索','悬赏置顶','专属客服'] }
];

function loadDB(){
  try{ const d = JSON.parse(localStorage.getItem(DB_KEY)); if(d) return d; }catch(e){}
  localStorage.setItem(DB_KEY, JSON.stringify(DEFAULT_DB));
  return JSON.parse(JSON.stringify(DEFAULT_DB));
}
function saveDB(){ localStorage.setItem(DB_KEY, JSON.stringify(DB)); }
let DB = loadDB();

/* ---------- 会话 ---------- */
function getSession(){ try{ return JSON.parse(localStorage.getItem(SES_KEY)); }catch(e){ return null; } }
function setSession(u){ localStorage.setItem(SES_KEY, JSON.stringify(u)); }
function clearSession(){ localStorage.removeItem(SES_KEY); }

/* ---------- 用户 ---------- */
function currentUser(){
  const s = getSession(); if(!s) return null;
  const u = DB.users.find(x=>x.id===s.id) || null;
  if(u) normalizeUser(u);
  return u;
}
/* 兼容旧账号：补齐新字段 */
function normalizeUser(u){
  u.statusBooks = u.statusBooks || { xiangkan:[], daikan:[], yikan:[], qiwen:[], nshua:[] };
  u.earnings = u.earnings || {wenjin:0,wenyin:0,wenzhu:0,wenbao:0};
  u.favTags = u.favTags || []; u.blockTags = u.blockTags || []; u.benming = u.benming || [];
  u.avatarFrame = u.avatarFrame || ''; u.questionMonth = u.questionMonth || '';
  u.tagColors = u.tagColors || {};
}

function register({phone, nick, avatar, cats, gender, birthday, bio, bg, wechat}){
  const id = 'u'+(++DB.seq);
  const u = {
    id, phone, nick:nick||('书友'+id.slice(1)), avatar:avatar||nick?.[0]||'书',
    gender:gender||'', birthday:birthday||'', bio:bio||'', bg:bg||'',
    wechat:wechat||'',
    cats: cats||['wcp','yq','dm','mp','bh','ty'],
    coins:{wenjin:20, wenyin:50, wenzhu:30, wenbao:10},
    membership:{tier:'free', since:null},
    dailySearch:{date:today(), left:20},
    tasks:{date:today(), done:[]},
    checkin:{streak:0, last:null},
    favTags:[], blockTags:[], benming:[],
    following:[], followers:[], favAuthors:[], favLists:[],
    tagColors:{}, hideSpoiler:false, incognito:false,
    statusBooks:{ xiangkan:[], daikan:[], yikan:[], qiwen:[], nshua:[] },
    earnings:{wenjin:0,wenyin:0,wenzhu:0,wenbao:0},
    questionMonth:'', avatarFrame:'',
    published:[], bounties:[],
    createdAt: Date.now()
  };
  DB.users.push(u); saveDB(); setSession({id});
  if(window.BACKEND) Backend.syncUser(u);
  return u;
}
function login(phone){
  let u = DB.users.find(x=>x.phone===phone);
  if(!u){ u = register({phone, nick:'书友'+phone.slice(-4), cats:['wcp','yq','dm']}); }
  setSession({id:u.id});
  if(window.BACKEND) Backend.syncUser(u);
  return u;
}
/* 微信一键登录：仍需绑定手机号（一个手机号一个号） */
function wechatLogin(phone, wxNick, wxAvatar){
  if(!/^\d{6,}$/.test(phone)){ return {ok:false, msg:'请先绑定手机号'}; }
  const exists = DB.users.find(x=>x.phone===phone);
  if(exists){ exists.wechat = wxNick||exists.wechat; saveDB(); setSession({id:exists.id}); if(window.BACKEND) Backend.syncUser(exists); return {ok:true, user:exists, isNew:false}; }
  const u = register({phone, nick:wxNick||('微信用户'+phone.slice(-4)), avatar:wxAvatar||'', cats:['wcp','yq','dm']});
  u.wechat = wxNick||''; saveDB();
  return {ok:true, user:u, isNew:true};
}

/* ---------- 会员 / 每日搜索次数 ---------- */
function membershipBase(u){ const m=MEMBERSHIPS.find(x=>x.tier===u.membership.tier); return m?m.daily:20; }
function dailyLeft(){
  const u = currentUser(); if(!u) return 0;
  if(u.dailySearch.date!==today()){ u.dailySearch={date:today(), left:membershipBase(u)}; saveDB(); }
  return u.dailySearch.left;
}
function consumeSearch(){
  const u = currentUser(); if(!u) return false;
  if(u.dailySearch.date!==today()){ u.dailySearch={date:today(), left:membershipBase(u)}; }
  if(u.dailySearch.left<=0) return false;
  u.dailySearch.left--; saveDB(); return true;
}
function exchangeSearch(coins){
  // 文银兑换：5 文银 = 5 次
  const u = currentUser(); if(!u) return {ok:false,msg:'未登录'};
  if(u.coins.wenyin < coins) return {ok:false,msg:'文银不足'};
  u.coins.wenyin -= coins;
  u.dailySearch.left += coins; // 1文银换1次
  saveDB(); return {ok:true};
}

/* ---------- 书籍 ---------- */
function addBook(b){
  const u = currentUser();
  const name = (b.name||'').trim();
  // 文档：书籍名称不可重复（同分区内）
  if(DB.books.some(x=>x.section===b.section && x.name===name)){
    return {error:'同名书籍已存在（'+name+'），请勿重复发布'};
  }
  const id = 'b'+(++DB.seq);
  const tags = Array.from(new Set((b.tags||[]))); // 文档：标签不可重复
  const book = {
    id, section:b.section, name, author:b.author, words:+b.words||0,
    status:b.status||'连载中', platform:b.platform||'其他自定义',
    score:{wen:rand(70,95),ju:rand(70,95),ren:rand(70,95)},
    tags, by:u?u.id:null, byName:u?u.nick:'匿名',
    status_count:{xiangkan:rand(0,200),daikan:rand(0,200),yikan:rand(0,200),qiwen:rand(0,50),nshua:rand(0,30)},
    vote:{love:rand(0,300),avoid:rand(0,80)},
    reviews:[], createdAt:Date.now()
  };
  DB.books.unshift(book); saveDB();
  if(u) u.published.push(id);
  if(u) markTask('publish');
  if(window.BACKEND) Backend.addBook(book);
  return book;
}
function getBook(id){ return DB.books.find(b=>b.id===id); }
function bookName(id){ const b=getBook(id); return b?b.name:'未知'; }

function filterBooks(section, criteria){
  let list = DB.books.filter(b=>b.section===section);
  const u = currentUser();
  // 排除项：个人状态（已看/待看/想看/弃文/N刷）+ 镜像标签（雷点）
  if(criteria.exclude && criteria.exclude.length){
    const exSet = new Set(criteria.exclude);
    const statusMap = { '已看':'yikan', '待看':'daikan', '想看':'xiangkan', '弃文':'qiwen', 'N刷':'nshua' };
    const myStatus = u? (u.statusBooks||{}) : {};
    const block = (u && u.blockTags) || [];
    list = list.filter(b=>{
      for(const ex of criteria.exclude){
        if(statusMap[ex] && myStatus[statusMap[ex]] && myStatus[statusMap[ex]].includes(b.id)) return false;
        if(ex==='镜像标签' && block.length && b.tags.some(t=>block.includes(t))) return false;
      }
      return true;
    });
  }
  // 标签/关键词匹配
  const kw = (criteria.keyword||'').trim().toLowerCase();
  if(kw){
    list = list.filter(b=> b.name.toLowerCase().includes(kw) || b.author.toLowerCase().includes(kw) || b.tags.join(' ').toLowerCase().includes(kw));
  }
  // 维度筛选
  if(criteria.dims && criteria.dims.length){
    list = list.filter(b=>{
      const tags = b.tags;
      const matched = criteria.dims.filter(d=> tags.includes(d)).length;
      if(criteria.matchMode==='all') return matched===criteria.dims.length;
      return matched>0; // 部分
    });
  }
  // 排序
  const s = criteria.sort||'score_desc';
  list.sort((a,b)=>{
    switch(s){
      case 'score_desc': return avg(b.score)-avg(a.score);
      case 'score_asc': return avg(a.score)-avg(b.score);
      case 'words_desc': return b.words-a.words;
      case 'words_asc': return a.words-b.words;
      case 'xiangkan_desc': return b.status_count.xiangkan-a.status_count.xiangkan;
      case 'daikan_desc': return b.status_count.daikan-a.status_count.daikan;
      case 'yikan_desc': return b.status_count.yikan-a.status_count.yikan;
      case 'qiwen_desc': return b.status_count.qiwen-a.status_count.qiwen;
      case 'nshua_desc': return b.status_count.nshua-a.status_count.nshua;
      case 'pub_desc': return b.createdAt-a.createdAt;
      default: return 0;
    }
  });
  return list;
}
function avg(s){ return (s.wen+s.ju+s.ren)/3; }

/* ---------- 悬赏找书 ---------- */
function addBounty(b){
  const u = currentUser(); if(!u) return {ok:false,msg:'请先登录'};
  const total = b.wenjin*1 + b.wenyin*1 + b.wenzhu*2 + b.wenbao*4;
  if(total<=0) return {ok:false,msg:'至少悬赏 1 枚币'};
  if(b.wenjin>u.coins.wenjin||b.wenyin>u.coins.wenyin||b.wenzhu>u.coins.wenzhu||b.wenbao>u.coins.wenbao)
    return {ok:false,msg:'悬赏币超出持有'};
  u.coins.wenjin-=b.wenjin; u.coins.wenyin-=b.wenyin; u.coins.wenzhu-=b.wenzhu; u.coins.wenbao-=b.wenbao;
  const id='bo'+(++DB.seq);
  const obj={id, title:b.title, desc:b.desc, reward:{wenjin:b.wenjin,wenyin:b.wenyin,wenzhu:b.wenzhu,wenbao:b.wenbao},
    by:u.id, byName:u.nick, status:'open', answers:[], createdAt:Date.now()};
  DB.bounties.unshift(obj); saveDB(); u.bounties.push(id);
  return {ok:true, obj};
}
function answerBounty(id, text){
  const bo = DB.bounties.find(x=>x.id===id); if(!bo) return;
  const u = currentUser();
  bo.answers.push({by:u?u.nick:'匿名', text, at:Date.now()});
  saveDB();
}
function closeBounty(id){
  const bo = DB.bounties.find(x=>x.id===id); if(!bo) return;
  bo.status='done';
  // 奖励给最后一个回答者（简化）
  if(bo.answers.length){
    const ans = bo.answers[bo.answers.length-1];
    const winner = DB.users.find(u=>u.nick===ans.by);
    if(winner){
      winner.coins.wenjin+=bo.reward.wenjin; winner.coins.wenyin+=bo.reward.wenyin;
      winner.coins.wenzhu+=bo.reward.wenzhu; winner.coins.wenbao+=bo.reward.wenbao;
      winner.earnings=winner.earnings||{wenjin:0,wenyin:0,wenzhu:0,wenbao:0};
      winner.earnings.wenjin+=bo.reward.wenjin; winner.earnings.wenyin+=bo.reward.wenyin;
      winner.earnings.wenzhu+=bo.reward.wenzhu; winner.earnings.wenbao+=bo.reward.wenbao;
    }
  }
  saveDB();
}

/* ---------- 标签释义 ---------- */
function getTagDef(key){ return DB.tags[key]; }
function addTagDef(key, text, by){
  if(!DB.tags[key]) DB.tags[key]={defs:[], status:'待释义'};
  DB.tags[key].defs.push({text:text||'（待补充释义）', by:by||'匿名', date:today(), likes:0});
  DB.tags[key].status = text? '讨论中':'待释义';
  saveDB();
}
function likeTagDef(key, idx){
  if(DB.tags[key] && DB.tags[key].defs[idx]){ DB.tags[key].defs[idx].likes++; saveDB(); }
}

/* ---------- 书评（高级：安利/排雷、剧透、回复、收藏） ---------- */
function addReview(bookId, text, rating, by, type, spoil){
  const id='rv'+(++DB.seq);
  const r={id, bookId, text, by:by||'匿名', rating:rating||0, type:type||'', spoil:!!spoil, replies:[], favs:0, likes:0, createdAt:Date.now()};
  DB.reviews.unshift(r); saveDB(); markTask('review');
  // 同步书籍的安利/排雷计数
  const b=getBook(bookId); if(b){ if(type==='love') b.vote.love++; else if(type==='avoid') b.vote.avoid++; }
  if(window.BACKEND) Backend.addReview(r);
  return r;
}
function getReviews(bookId, opts){
  let list = DB.reviews.filter(r=>r.bookId===bookId);
  if(opts && opts.type) list = list.filter(r=>r.type===opts.type);
  return list.sort((a,b)=>b.createdAt-a.createdAt);
}
function allReviews(opts){
  let list = DB.reviews.slice();
  if(opts && opts.type) list = list.filter(r=>r.type===opts.type);
  if(opts && opts.by) list = list.filter(r=>r.by===opts.by);
  return list.sort((a,b)=>b.createdAt-a.createdAt);
}
function searchReviews({kw, by, type, sort}){
  let list = DB.reviews.slice();
  if(kw){ const k=kw.toLowerCase(); list = list.filter(r=> r.text.toLowerCase().includes(k) || (getBook(r.bookId)&&getBook(r.bookId).name.toLowerCase().includes(k))); }
  if(by) list = list.filter(r=>r.by===by);
  if(type) list = list.filter(r=>r.type===type);
  if(sort==='hot') list.sort((a,b)=> (b.likes+b.favs+b.replies.length)-(a.likes+a.favs+a.replies.length));
  else if(sort==='rating') list.sort((a,b)=>b.rating-a.rating);
  else list.sort((a,b)=>b.createdAt-a.createdAt);
  return list;
}
function likeReview(id){ const r=DB.reviews.find(x=>x.id===id); if(r){ r.likes++; saveDB(); return r; } }
function favReview(id){ const r=DB.reviews.find(x=>x.id===id); if(r){ r.favs++; saveDB(); return r; } }
function addReply(reviewId, text, by, parentIdx){
  const r=DB.reviews.find(x=>x.id===reviewId); if(!r) return null;
  const reply={by:by||'匿名', text, at:Date.now(), replies:[]};
  if(parentIdx===undefined || parentIdx===null || parentIdx==='-1' || parentIdx===-1){
    r.replies.push(reply);
  } else {
    // 楼中楼：parentIdx 形如 "i" 或 "i-j"
    const parts=String(parentIdx).split('-').map(Number);
    let node=r.replies;
    for(let k=0;k<parts.length-1;k++){ node=node[parts[k]].replies; }
    node[parts[parts.length-1]].replies.push(reply);
  }
  saveDB();
  if(r.by && r.by!==by) pushMessage(findUidByNick(r.by), `「${by||'书友'}」回复了你的书评：${text.slice(0,20)}…`, 'reply');
  return r;
}

/* ---------- 书单（可见性 / 单书备注 / 收藏） ---------- */
function createList(title, desc, by, books, visibility){
  const id='ls'+(++DB.seq);
  const norm = (books||[]).map(x=> typeof x==='string'? {id:x, note:''} : x);
  const l={id, title, desc:desc||'', by:by||'匿名', visibility:visibility||'public', books:norm, likes:0, favCount:0, createdAt:Date.now()};
  DB.lists.unshift(l); saveDB(); markTask('list');
  if(window.BACKEND) Backend.createList(l);
  return l;
}
function getLists(includePrivateFor){
  // 默认只返回公开的；includePrivateFor 为用户昵称时含其私密/粉丝可见
  return DB.lists.filter(l=>{
    if(l.visibility==='public') return true;
    if(includePrivateFor && l.by===includePrivateFor) return true;
    if(includePrivateFor && l.visibility==='followers' && isFollowing(l.by, includePrivateFor)) return true;
    return false;
  }).sort((a,b)=>b.createdAt-a.createdAt);
}
function getList(id){ return DB.lists.find(l=>l.id===id); }
function addBookToList(listId, bookId, note){
  const l=DB.lists.find(x=>x.id===listId); if(!l) return;
  const ex=l.books.find(b=>b.id===bookId);
  if(ex){ if(note!==undefined) ex.note=note; }
  else l.books.push({id:bookId, note:note||''});
  saveDB();
}
function setBookNote(listId, bookId, note){ addBookToList(listId, bookId, note); }
function setListVisibility(listId, vis){ const l=DB.lists.find(x=>x.id===listId); if(l){ l.visibility=vis; saveDB(); } }
function likeList(id){ const l=DB.lists.find(x=>x.id===id); if(l){ l.likes++; saveDB(); } }
function favList(id, nick){
  const l=DB.lists.find(x=>x.id===id); if(!l) return;
  const u=DB.users.find(x=>x.nick===nick);
  if(!u) return;
  if(u.favLists.includes(id)){ u.favLists=u.favLists.filter(x=>x!==id); l.favCount=Math.max(0,l.favCount-1); }
  else { u.favLists.push(id); l.favCount++; }
  saveDB();
}
function searchLists(kw, nick){
  let list = getLists(nick);
  if(kw){ const k=kw.toLowerCase(); list = list.filter(l=> l.title.toLowerCase().includes(k) || (l.desc||'').toLowerCase().includes(k) || l.books.some(bid=>{const b=getBook(bid);return b&&b.name.toLowerCase().includes(k);})); }
  return list;
}
function shareListWeChat(id){
  const l=getList(id); if(!l) return '';
  const books=l.books.map(b=>{const bk=getBook(b.id);return '《'+(bk?bk.name:'未知')+'》'+(b.note?('｜'+b.note):'');}).join('\n');
  return `【${l.title}】\n${l.desc||''}\n${books}\n—— 来自「扫文站」`;
}

/* ---------- 每日任务 / 签到 ---------- */
function getDailyTasks(){
  const u=currentUser(); if(!u) return [];
  if(u.tasks.date!==today()){ u.tasks={date:today(), done:[]}; saveDB(); }
  return DAILY_TASKS.map(t=>({...t, done:u.tasks.done.includes(t.key)}));
}
function markTask(key){ const u=currentUser(); if(!u) return; if(u.tasks.date!==today()){ u.tasks={date:today(), done:[]}; } if(!u.tasks.done.includes(key)){ u.tasks.done.push(key); const def=DAILY_TASKS.find(t=>t.key===key); if(def){ for(const k in def.reward) u.coins[k]=(u.coins[k]||0)+def.reward[k]; } saveDB(); } }
function checkin(){
  const u=currentUser(); if(!u) return {ok:false,msg:'未登录'};
  if(u.checkin.last===today()) return {ok:false,msg:'今日已签到'};
  const yest=new Date(Date.now()-86400000); const ystr=yest.getFullYear()+'-'+String(yest.getMonth()+1).padStart(2,'0')+'-'+String(yest.getDate()).padStart(2,'0');
  u.checkin.streak = (u.checkin.last===ystr)? u.checkin.streak+1 : 1;
  u.checkin.last=today();
  const reward=2+u.checkin.streak%5; // 连续签到递增，每 5 天小峰值
  u.coins.wenyin=(u.coins.wenyin||0)+reward; saveDB();
  return {ok:true, streak:u.checkin.streak, reward};
}

/* ---------- 标签审核流 ---------- */
function proposeTag(tag, def, by){
  const id='tp'+(++DB.seq);
  const p={id, tag, def:def||'（待补充释义）', by:by||'匿名', status:'pending', history:[], createdAt:Date.now()};
  DB.tagProposals.unshift(p); saveDB();
  if(window.BACKEND) Backend.proposeTag(tag, def, by);
  return p;
}
function getTagProposals(status){ let l=DB.tagProposals; if(status) l=l.filter(p=>p.status===status); return l; }
function reviewTag(id, action, by){
  const p=DB.tagProposals.find(x=>x.id===id); if(!p) return null;
  p.status = action==='approve'?'approved':'rejected';
  p.history.push({action, by:by||'管理员', at:Date.now()});
  saveDB(); return p;
}
function isAdmin(){ const u=currentUser(); return !!u && (u.id==='u1' || u.admin===true); }

/* ---------- 会员 ---------- */
function membershipTiers(){ return MEMBERSHIPS; }
function upgradeMembership(tier){
  const u=currentUser(); if(!u) return {ok:false,msg:'未登录'};
  const m=MEMBERSHIPS.find(x=>x.tier===tier); if(!m) return {ok:false,msg:'未知等级'};
  if(tier==='free'){ u.membership={tier, since:null}; saveDB(); return {ok:true}; }
  const need=m.price;
  if(u.coins.wenjin < need) return {ok:false,msg:'文金不足（需 '+need+'）'};
  u.coins.wenjin-=need; u.membership={tier, since:today()};
  // 立即补满当日检索额度到新等级
  u.dailySearch={date:today(), left:membershipBase(u)};
  saveDB(); return {ok:true};
}

/* ---------- 社交：关注 / 粉丝 / 关注作者&书单 ---------- */
function isFollowing(targetNick, myNick){
  const me=DB.users.find(u=>u.nick===myNick); if(!me) return false;
  return me.following.includes(targetNick);
}
function followUser(targetNick){
  const u=currentUser(); if(!u) return {ok:false,msg:'未登录'};
  if(u.nick===targetNick) return {ok:false,msg:'不能关注自己'};
  const target=DB.users.find(x=>x.nick===targetNick); if(!target) return {ok:false,msg:'用户不存在'};
  if(u.following.includes(targetNick)){ u.following=u.following.filter(n=>n!==targetNick); target.followers=target.followers.filter(n=>n!==u.nick); }
  else { u.following.push(targetNick); target.followers.push(u.nick); pushMessage(target.id, `「${u.nick}」关注了你`, 'follow'); }
  saveDB(); return {ok:true, following:u.following.includes(targetNick)};
}
function followAuthor(author){
  const u=currentUser(); if(!u) return {ok:false,msg:'未登录'};
  if(u.favAuthors.includes(author)) u.favAuthors=u.favAuthors.filter(a=>a!==author);
  else u.favAuthors.push(author);
  saveDB(); return {ok:true, on:u.favAuthors.includes(author)};
}
function findUidByNick(nick){ const u=DB.users.find(x=>x.nick===nick); return u?u.id:null; }

/* ---------- 个性化：标签颜色 / 防剧透 / 隐身 ---------- */
function setTagColor(tag, color){ const u=currentUser(); if(!u) return; u.tagColors[tag]=color; saveDB(); }
function setPref(key, val){ const u=currentUser(); if(!u) return; u[key]=val; saveDB(); }

/* ---------- 系统消息 ---------- */
function pushMessage(toId, text, type){
  if(!toId) return;
  DB.messages.unshift({id:'m'+(++DB.seq), to:toId, text, type:type||'sys', read:false, at:Date.now()});
  saveDB();
}
function getMessages(){ const u=currentUser(); if(!u) return []; return DB.messages.filter(m=>m.to===u.id).sort((a,b)=>b.at-a.at); }
function unreadCount(){ return getMessages().filter(m=>!m.read).length; }
function markRead(id){ const m=DB.messages.find(x=>x.id===id); if(m){ m.read=true; saveDB(); } }
function markAllRead(){ getMessages().forEach(m=>m.read=true); saveDB(); }

/* ---------- 推荐 / 榜单 ---------- */
function recommendForYou(){
  const u=currentUser(); const pool=DB.books.slice();
  if(!u) return pool.sort((a,b)=>S.avg(b.score)-S.avg(a.score)).slice(0,6);
  // 权重：用户类目 + 关注标签 + 读过的书标签
  const favTagSet=new Set(u.favTags);
  const scored=pool.map(b=>{
    let s=b.tags.filter(t=>u.cats.map(c=>c).length && (t&&false)).length; // placeholder
    let score=0;
    if(u.cats.includes(b.section)) score+=3;
    b.tags.forEach(t=>{ if(favTagSet.has(t)) score+=2; });
    score += (b.vote.love - b.vote.avoid)/100;
    score += S.avg(b.score)/100;
    return {b, score};
  });
  return scored.sort((a,b)=>b.score-a.score).slice(0,6).map(x=>x.b);
}
function hotBooks(n){
  return DB.books.slice().sort((a,b)=> (b.status_count.xiangkan + b.vote.love*2) - (a.status_count.xiangkan + a.vote.love*2)).slice(0,n||10);
}
function popularLists(nick, n){
  return getLists(nick).slice().sort((a,b)=> (b.likes+b.favCount) - (a.likes+a.favCount)).slice(0,n||6);
}
function characterRanking(){
  // 统计全站书籍标签中的「受/攻/女主/男主/女配/男配」高频词
  const map={};
  DB.books.forEach(b=> b.tags.forEach(t=>{ map[t]=(map[t]||0)+1; }));
  // 只取人设类高频标签做榜（简单取出现次数最多的前 15 个非通用标签）
  const skip=new Set(['甜文','HE','BE','OE','完结','连载中','现代','古代','校园','星际','未来','群像','1v1','BG','GL','ABO','双洁','年上','年下','主攻','主受','强强','虐文','爽文','种田文','基建文','系统文','末世','宫廷宅院','仙草','多女主(1v2/1v3/np)','单女主1v1','现代','' ]);
  return Object.entries(map).filter(([k])=>!skip.has(k)).sort((a,b)=>b[1]-a[1]).slice(0,15);
}
function hotTags(n){
  const map={};
  DB.books.forEach(b=> b.tags.forEach(t=>{ map[t]=(map[t]||0)+1; }));
  return Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,n||24);
}

/* ============================================================
 * 个人书籍状态（已看/待看/想看/弃文/N刷）按用户记录
 * ============================================================ */
function setBookStatus(bookId, st){
  const u=currentUser(); if(!u) return {ok:false,msg:'未登录'};
  u.statusBooks = u.statusBooks || { xiangkan:[], daikan:[], yikan:[], qiwen:[], nshua:[] };
  const map={ '想看':'xiangkan', '待看':'daikan', '已看':'yikan', 'N刷':'nshua', '弃文':'qiwen' };
  const key=map[st]; if(!key) return {ok:false,msg:'未知状态'};
  // 从其它状态移除（互斥）
  Object.values(u.statusBooks).forEach(arr=>{ const i=arr.indexOf(bookId); if(i>=0) arr.splice(i,1); });
  let on=false;
  if(!u.statusBooks[key].includes(bookId)){ u.statusBooks[key].push(bookId); on=true; }
  // 同步全局计数（用于排序）
  const b=getBook(bookId);
  if(b && b.status_count && b.status_count[key]!==undefined){ b.status_count[key] += on?1:-1; if(b.status_count[key]<0) b.status_count[key]=0; }
  saveDB(); return {ok:true, on};
}
function getStatusBooks(st){
  const u=currentUser(); if(!u||!u.statusBooks) return [];
  const map={ '想看':'xiangkan', '待看':'daikan', '已看':'yikan', 'N刷':'nshua', '弃文':'qiwen' };
  const ids=u.statusBooks[map[st]]||[];
  return ids.map(getBook).filter(Boolean);
}

/* ============================================================
 * 本命 / 萌点（关注标签）/ 雷点（排除标签）
 * ============================================================ */
function toggleFavTag(tag){
  const u=currentUser(); if(!u) return;
  if(u.favTags.includes(tag)) u.favTags=u.favTags.filter(t=>t!==tag);
  else { u.favTags.push(tag); u.blockTags=u.blockTags.filter(t=>t!==tag); }
  saveDB();
}
function toggleBlockTag(tag){
  const u=currentUser(); if(!u) return;
  if(u.blockTags.includes(tag)) u.blockTags=u.blockTags.filter(t=>t!==tag);
  else { u.blockTags.push(tag); u.favTags=u.favTags.filter(t=>t!==tag); }
  saveDB();
}
function toggleBenming(val){
  const u=currentUser(); if(!u) return;
  if(u.benming.includes(val)) u.benming=u.benming.filter(t=>t!==val);
  else u.benming.push(val);
  saveDB();
}

/* ============================================================
 * 收到的评论 / 点赞（互动中心）
 * ============================================================ */
function getInteractions(){
  const u=currentUser(); if(!u) return {likes:0, replyCount:0, items:[]};
  let likes=0; const items=[];
  DB.reviews.filter(r=>r.by===u.nick).forEach(r=>{
    likes += (r.likes||0);
    (r.replies||[]).forEach(rp=> items.push({type:'reply', text:rp.by+' 回复了你的书评《'+bookName(r.bookId)+'》：'+rp.text, at:rp.at}));
  });
  DB.lists.filter(l=>l.by===u.nick).forEach(l=>{ likes += (l.likes||0); });
  DB.books.filter(b=>b.by===u.id).forEach(b=>{ likes += (b.vote.love||0); });
  getMessages().forEach(m=>{ if(['follow','reply','review','bounty','tag'].includes(m.type)) items.push({type:m.type, text:m.text, at:m.at}); });
  items.sort((a,b)=>b.at-a.at);
  return { likes, replyCount:items.filter(i=>i.type==='reply').length, items };
}

/* ============================================================
 * 创作者中心：作品管理 / 反馈 / 收益
 * ============================================================ */
function creatorData(){
  const u=currentUser(); if(!u) return null;
  const myBooks=u.published.map(getBook).filter(Boolean);
  const myLists=S.getLists? S.getLists(u.nick).filter(l=>l.by===u.nick) : DB.lists.filter(l=>l.by===u.nick);
  // 反馈：我发布的书收到的书评 / 安利排雷
  const feedback=[];
  myBooks.forEach(b=>{
    DB.reviews.filter(r=>r.bookId===b.id).forEach(r=> feedback.push({type:r.type||'普通', book:b.name, by:r.by, text:r.text, rating:r.rating, at:r.createdAt}));
  });
  myLists.forEach(l=>{ if(l.likes) feedback.push({type:'书单点赞', book:l.title, by:'书友', text:'收到 '+l.likes+' 个点赞', at:l.createdAt}); });
  feedback.sort((a,b)=>b.at-a.at);
  return { myBooks, myLists, feedback, earnings:u.earnings||{wenjin:0,wenyin:0,wenzhu:0,wenbao:0} };
}

/* ============================================================
 * 每月问卷奖励文金
 * ============================================================ */
const MONTHLY_QUESTIONS = [
  { q:'你最常扫哪类文？', opts:['言情','耽美','百合','男频','无CP','同人衍生'] },
  { q:'你最在意的评分维度？', opts:['文笔','剧情','人设'] },
  { q:'你会为哪些标签一键排雷？', opts:['NTR','NTL','烂尾','虐主','伪雷'] },
  { q:'本月最想补的坑是？', opts:['古言宅斗','ABO星际','无限流','基建种田','悬疑刑侦'] }
];
function monthlyQuestions(){ return MONTHLY_QUESTIONS; }
function questionnaireDone(){
  const u=currentUser(); if(!u) return false;
  return u.questionMonth === (new Date().getFullYear()+'-'+(new Date().getMonth()+1));
}
function submitQuestionnaire(){
  const u=currentUser(); if(!u) return {ok:false,msg:'未登录'};
  if(questionnaireDone()) return {ok:false,msg:'本月问卷已提交，下月再来领文金～'};
  u.coins.wenjin += 5; u.questionMonth = new Date().getFullYear()+'-'+(new Date().getMonth()+1);
  saveDB(); return {ok:true, reward:5};
}

/* ============================================================
 * 常选项前移（记录频次 + 可固定）
 * ============================================================ */
function recordOpt(val){ if(!val) return; DB.optFreq[val]=(DB.optFreq[val]||0)+1; saveDB(); }
function pinOpt(val){ if(!val) return; DB.optPin[val]=!DB.optPin[val]; saveDB(); }
function optOrder(options){
  return options.slice().sort((a,b)=>{
    const pa=DB.optPin[a]?1:0, pb=DB.optPin[b]?1:0;
    if(pa!==pb) return pb-pa;
    const fa=DB.optFreq[a]||0, fb=DB.optFreq[b]||0;
    if(fa!==fb) return fb-fa;
    return 0;
  });
}

/* ============================================================
 * 协同过滤推荐：收藏这个的也收藏了 / 看过也看
 * ============================================================ */
function alsoCollected(bookId, n){
  const score={};
  DB.lists.forEach(l=>{
    if(l.books.some(x=>x.id===bookId)){
      l.books.forEach(x=>{ if(x.id!==bookId) score[x.id]=(score[x.id]||0)+1; });
    }
  });
  return Object.entries(score).sort((a,b)=>b[1]-a[1]).slice(0,n||6).map(([id])=>getBook(id)).filter(Boolean);
}
function recommendByMyCollect(n){
  const u=currentUser(); if(!u) return [];
  const seen=new Set();
  const score={};
  u.favLists.forEach(lid=>{ const l=DB.lists.find(x=>x.id===lid); if(l) l.books.forEach(x=>{ if(!seen.has(x.id)){ seen.add(x.id); score[x.id]=(score[x.id]||0)+1; } }); });
  // 想去重已标记状态
  const myIds=new Set(Object.values(u.statusBooks||{}).flat());
  return Object.entries(score).filter(([id])=>!myIds.has(id)).sort((a,b)=>b[1]-a[1]).slice(0,n||6).map(([id])=>getBook(id)).filter(Boolean);
}

/* ============================================================
 * 会员购买时长（日/月/年）+ 头像框
 * ============================================================ */
function buyMembership(tier, duration){
  const u=currentUser(); if(!u) return {ok:false,msg:'未登录'};
  const m=MEMBERSHIPS.find(x=>x.tier===tier); if(!m) return {ok:false,msg:'未知等级'};
  if(tier==='free'){ u.membership={tier, since:null}; saveDB(); return {ok:true}; }
  const mult={day:0.05, month:1, year:10}[duration]||1;
  const need=Math.round(m.price*mult);
  if(u.coins.wenjin < need) return {ok:false,msg:'文金不足（需 '+need+'）'};
  u.coins.wenjin-=need;
  const until = duration==='day'? Date.now()+86400000 : duration==='year'? Date.now()+86400000*365 : Date.now()+86400000*30;
  u.membership={tier, since:today(), until};
  u.dailySearch={date:today(), left:membershipBase(u)};
  saveDB(); return {ok:true, cost:need, until};
}
function setAvatarFrame(frame){ const u=currentUser(); if(!u) return; u.avatarFrame=frame||''; saveDB(); }
function avatarFrames(){ return [
  {key:'', name:'无'},
  {key:'gold', name:'金边', cls:'frame-gold', need:'wenshi'},
  {key:'red', name:'朱砂', cls:'frame-red', need:'wenzong'},
  {key:'ink', name:'墨纹', cls:'frame-ink', need:'wentu'}
]; }

/* ---------- 后端适配器（自动检测，优先真实后端） ---------- */
const Backend = {
  _url(p){ return (location && location.origin ? location.origin : '') + p; },
  async detect(){
    try{
      const c=new AbortController(); const t=setTimeout(()=>c.abort(), 800);
      const r=await fetch(this._url('/api/health'),{signal:c.signal}); clearTimeout(t);
      const j=await r.json(); window.BACKEND = !!(j && j.ok);
    }catch(e){ window.BACKEND=false; }
    return window.BACKEND;
  },
  async search(criteria){
    const r=await fetch(this._url('/api/search'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(criteria)});
    const j=await r.json(); return j.results||[];
  },
  async addBook(b){ try{ await fetch(this._url('/api/books'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}); }catch(e){} },
  async addReview(r){ try{ await fetch(this._url('/api/reviews'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(r)}); }catch(e){} },
  async createList(l){ try{ await fetch(this._url('/api/lists'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(l)}); }catch(e){} },
  async proposeTag(tag,def,by){ try{ await fetch(this._url('/api/tags'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tag,def,by})}); }catch(e){} },
  async syncUser(u){ try{ await fetch(this._url('/api/users'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:u.id,phone:u.phone,nick:u.nick})}); }catch(e){} },
  async get(path){ try{ const r=await fetch(this._url(path)); const j=await r.json(); return j; }catch(e){ return null; } },
  /* 启动时合并后端共享数据（书/书评/书单/悬赏/标签审核）到本地，使「真实后端」可见 */
  async bootSync(){
    try{
      const [books,reviews,lists,bounties,props]=await Promise.all([
        this.get('/api/books'), this.get('/api/reviews'), this.get('/api/lists'),
        this.get('/api/bounties'), this.get('/api/tag-proposals')
      ]);
      if(books && Array.isArray(books)) mergeBy(DB.books, books, 'id');
      if(reviews && Array.isArray(reviews)) mergeBy(DB.reviews, reviews, 'id');
      if(lists && Array.isArray(lists)) mergeBy(DB.lists, lists, 'id');
      if(bounties && Array.isArray(bounties)) mergeBy(DB.bounties, bounties, 'id');
      if(props && Array.isArray(props)) mergeBy(DB.tagProposals, props, 'id');
      const users = await this.get('/api/users');
      if(users && Array.isArray(users)) mergeBy(DB.users, users, 'id');
      saveDB();
    }catch(e){}
  }
};
function mergeBy(local, remote, key){
  const idx={}; local.forEach(x=>idx[x[key]]=x);
  remote.forEach(x=>{ if(!idx[x[key]]) local.push(x); else Object.assign(idx[x[key]], x); });
}


/* ---------- 工具 ---------- */
function today(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function rand(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }
function uid(){ return 'x'+Math.random().toString(36).slice(2,8); }

const SWStore = { DB, saveDB, currentUser, register, login, wechatLogin, getSession, setSession, clearSession,
  normalizeUser, membershipBase, dailyLeft, consumeSearch, addBook, getBook, bookName, filterBooks, avg,
  addBounty, answerBounty, closeBounty, getTagDef, addTagDef, likeTagDef,
  addReview, getReviews, allReviews, likeReview, favReview, searchReviews, addReply,
  createList, getLists, getList, addBookToList, setBookNote, setListVisibility, likeList, favList, searchLists, shareListWeChat,
  getDailyTasks, markTask, checkin,
  proposeTag, getTagProposals, reviewTag, isAdmin,
  membershipTiers, upgradeMembership, buyMembership, setAvatarFrame, avatarFrames,
  isFollowing, followUser, followAuthor, findUidByNick,
  setBookStatus, getStatusBooks, toggleFavTag, toggleBlockTag, toggleBenming,
  getInteractions, creatorData, monthlyQuestions, questionnaireDone, submitQuestionnaire,
  recordOpt, pinOpt, optOrder,
  alsoCollected, recommendByMyCollect,
  setTagColor, setPref, pushMessage, getMessages, unreadCount, markRead, markAllRead,
  recommendForYou, hotBooks, popularLists, characterRanking, hotTags,
  Backend, DAILY_TASKS, MEMBERSHIPS, today, uid, MONTHLY_QUESTIONS };
window.SWStore = SWStore;
