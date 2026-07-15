/* 示例种子数据（演示检索用，可随意删除） */
const SEED_BOOKS = [
  { id:'b1', section:'dm', name:'青山依旧', author:'墨衣', words:860000, status:'完结',
    platform:'晋江文学城', score:{wen:92,ju:88,ren:90}, byName:'扫文官·青', tags:['甜文','重生文','强强','校园','现代','HE','主受','年上'],
    status_count:{xiangkan:320,daikan:210,yikan:540,qiwen:30,nshua:60}, vote:{love:280,avoid:20}, reviews:[], createdAt:Date.now()-86400000*3 },
  { id:'b2', section:'dm', name:'深海遗梦', author:'雾里看花', words:540000, status:'连载中',
    platform:'长佩', score:{wen:85,ju:90,ren:82}, byName:'扫文官·海', tags:['虐文','治愈','ABO','星际','未来','OE','互攻'],
    status_count:{xiangkan:150,daikan:300,yikan:120,qiwen:40,nshua:10}, vote:{love:160,avoid:50}, reviews:[], createdAt:Date.now()-86400000*2 },
  { id:'b3', section:'yq', name:'长安旧梦', author:'苏挽', words:1200000, status:'完结',
    platform:'晋江文学城', score:{wen:88,ju:84,ren:86}, byName:'扫文官·长安', tags:['古穿今','甜文','宫廷宅院','清朝','HE','1v1','BG','双洁'],
    status_count:{xiangkan:400,daikan:150,yikan:620,qiwen:25,nshua:40}, vote:{love:360,avoid:30}, reviews:[], createdAt:Date.now()-86400000*5 },
  { id:'b4', section:'yq', name:'都市星河', author:'林夕', words:680000, status:'完结',
    platform:'起点女生网', score:{wen:80,ju:78,ren:82}, byName:'扫文官·星', tags:['娱乐圈','甜文','现代','HE','1v1','BG','年下'],
    status_count:{xiangkan:200,daikan:180,yikan:300,qiwen:20,nshua:15}, vote:{love:210,avoid:25}, reviews:[], createdAt:Date.now()-86400000*4 },
  { id:'b5', section:'mp', name:'圣墟之上', author:'苍穹', words:2300000, status:'连载中',
    platform:'起点中文网', score:{wen:75,ju:82,ren:70}, byName:'扫文官·墟', tags:['东方玄幻(仙侠/修真)','爽文','升级流','无敌流','仙草','单女主1v1'],
    status_count:{xiangkan:500,daikan:600,yikan:400,qiwen:60,nshua:80}, vote:{love:420,avoid:90}, reviews:[], createdAt:Date.now()-86400000*1 },
  { id:'b6', section:'mp', name:'末日远征', author:'铁血', words:1500000, status:'完结',
    platform:'番茄小说', score:{wen:70,ju:85,ren:72}, byName:'扫文官·征', tags:['末世','废土流','爽文','战争流','HE','多女主(1v2/1v3/np)'],
    status_count:{xiangkan:300,daikan:250,yikan:350,qiwen:50,nshua:30}, vote:{love:260,avoid:70}, reviews:[], createdAt:Date.now()-86400000*6 },
  { id:'b7', section:'bh', name:'蔷薇与刃', author:'白棠', words:720000, status:'完结',
    platform:'长佩', score:{wen:86,ju:83,ren:88}, byName:'扫文官·蔷', tags:['现代','甜文','校园','HE','1v1','GL','强强'],
    status_count:{xiangkan:180,daikan:160,yikan:260,qiwen:15,nshua:20}, vote:{love:190,avoid:18}, reviews:[], createdAt:Date.now()-86400000*7 },
  { id:'b8', section:'wcp', name:'荒野向导', author:'归舟', words:980000, status:'完结',
    platform:'晋江文学城', score:{wen:84,ju:89,ren:80}, byName:'扫文官·野', tags:['基建文','种田文','星际','爽文','群像','HE','未来'],
    status_count:{xiangkan:260,daikan:200,yikan:380,qiwen:18,nshua:25}, vote:{love:240,avoid:22}, reviews:[], createdAt:Date.now()-86400000*8 },
  { id:'b9', section:'ty', name:'瓶中岁月', author:'佚名', words:430000, status:'完结',
    platform:'AO3', score:{wen:90,ju:88,ren:85}, byName:'扫文官·瓶', tags:['瓶邪','盗墓笔记','BG','现代','HE','官配'],
    status_count:{xiangkan:350,daikan:120,yikan:480,qiwen:10,nshua:35}, vote:{love:330,avoid:15}, reviews:[], createdAt:Date.now()-86400000*9 },
  { id:'b10', section:'dm', name:'霜降', author:'寒山', words:610000, status:'完结',
    platform:'废文', score:{wen:82,ju:80,ren:84}, byName:'扫文官·霜', tags:['虐文','宫廷宅院','古代','BE','主攻','年下','强取豪夺'],
    status_count:{xiangkan:140,daikan:90,yikan:200,qiwen:35,nshua:12}, vote:{love:150,avoid:60}, reviews:[], createdAt:Date.now()-86400000*10 }
];

const SEED_BOUNTIES = [
  { id:'bo1', title:'求一本古风耽美，丞相受×帝王攻', desc:'想看权谋文，受智商在线，最好有朝堂争斗，HE优先。',
    reward:{wenjin:0,wenyin:10,wenzhu:0,wenbao:0}, by:'书友8821', byName:'书友8821', status:'open',
    answers:[{by:'扫文官·霜',text:'试试《霜降》，主攻年下强取豪夺，虽然是BE，但权谋很带感。',at:Date.now()-3600000}], createdAt:Date.now()-86400000 },
  { id:'bo2', title:'找一本女主是程序员穿越古代的言情', desc:'记得有系统文元素，甜文，应该是晋江的，名字忘了。',
    reward:{wenjin:0,wenyin:0,wenzhu:5,wenbao:0}, by:'书友6603', byName:'书友6603', status:'open',
    answers:[], createdAt:Date.now()-3600000*5 }
];
window.SEED_BOOKS = SEED_BOOKS; window.SEED_BOUNTIES = SEED_BOUNTIES;
