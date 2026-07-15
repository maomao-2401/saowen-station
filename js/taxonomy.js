/* ============================================================
 * 扫文站 · 六大分区标签分类数据
 * 所有筛选项均配置化，后台可扩展。
 * color: pink=女/受, blue=男/攻, gold=通用, green=安利
 * sensitive:true 标记成人/伦理向，需成年确认 + 可整体开关
 * ============================================================ */
(function(){
/* ---------- 通用：平台（六区共享，含下架） ---------- */
const PLATFORMS = [
  '下架', '晋江文学城', '起点中文网', '起点女生网', '番茄小说', '长佩', '青花鱼',
  '七猫免费小说', '书旗小说', '纵横中文网', '飞卢小说网', '潇湘书院', '红袖添香',
  '云起书院', '17k小说网', 'POPO原创市集', '废文', '海棠', 'LOFTER', '随缘居',
  'Wland', '爱发电', 'TagTree', '泛糖', '半次元', 'AO3', '红薯小说网', '黑岩中文网',
  '塔读文学', '刺猬猫', '菠萝包', '次元姬', '少年梦', '龙的天空', '磨铁中文网',
  '若初文学网', '八月居小说网', '书海小说网', '浪逐小说网', '昆仑中文网', '九天中文网',
  '创世中文网', '豆瓣阅读', '知乎盐选', '微信公众号', '微信读书', '微博', '其他自定义'
];

/* ---------- 通用：时代（树状，含架空） ---------- */
const ERAS = {
  '洪荒': [], '上古': [],
  '古代': ['夏朝','商朝','西周','东周','春秋','战国','秦朝','西汉','新朝','东汉','三国',
          '西晋','东晋','十六国','南北朝','隋朝','唐朝','五代十国','北宋','南宋','辽朝',
          '西夏','金朝','元朝','明朝','清朝'],
  '民国': [], '近代': [], '现代': [], '未来': [], '不明': []
};

/* ---------- 通用：题材 ---------- */
const SUBJECTS = ['科幻','东方玄幻(仙侠/修真)','西方奇幻','武侠','高武','低武','宫斗','宅斗',
  '悬疑','惊悚','灵异','网游','电竞','体育','异能','军旅','军事','不限','不明','其他自定义'];

/* ---------- 通用：风格（多选） ---------- */
const STYLES = ['现实','正剧','轻松','甜文','虐文','爽文','狗血','治愈','致郁','烧脑','恐怖','不限'];

/* ---------- 通用：类型/流派（多选） ---------- */
const TYPES_BASE = ['基建文','种田文','美食文','公路文','无限流','系统文','群像','直播','乡村',
  '刑侦','黑道','复仇文','异能文','东西大乱斗','官商流','脑洞文','升级流','权谋文','战争流',
  '诸天流','暗黑流','幕后流','洪荒流','废柴流','儒道流','逆袭流','无敌流','御兽流','分身流',
  '面具流','家族修仙','国术流','灵气复苏流','野兽流','三教九流','神豪流','废土流','兵王流',
  '下山流','琥珀流','飘邈流','巫师流','凡人流','稳健流/苟道流','迪化流','其他自定义'];
const REBIRTH = ['单人重生','多人重生'];
const TRANSMIG = ['古穿今','今穿古','穿书','快穿','魂穿','身穿','胎穿','双向穿越/反穿流','群穿','异界反穿'];

/* ---------- 通用：读者视角 / 角色视角 ---------- */
const READER_VIEW = ['第一人称','第二人称','第三人称','其他叙事视角'];
const ENDINGS = ['HE','BE','OE','烂尾'];
const PLOTS_COMMON = ['阶级差','强制爱','强强','强弱','弱强','先婚后爱','强取豪夺','狗血','死遁',
  '追妻火葬场','追夫火葬场','日久生情','假戏真做','相爱相杀','破镜重圆','久别重逢','青梅竹马',
  '前世今生','失忆','马甲','暗恋成真','替身','带球跑','相亲','真假千金','女追男','多选','其他自定义'];

/* ---------- 通用：尺度 / 边缘（敏感） ---------- */
const SCALES = ['G级','P级','R级','N级'];

/* 人设 / 身份 通用大词库（按色分组，各区复用） */
const ID_PERSON_F = [ // 女/受 粉色系
  '万人迷','老实人','黑莲花','白莲花','御姐','萌妹','美强惨','戏精','智谋过人','财迷精明',
  '武力值爆棚','深情专一','温柔','颜控','小白花','美艳','冷艳','清冷','高冷/高岭之花','绿茶',
  '熟女','恶女','作精','腹黑','偏执','病娇','傲娇','毒舌','活泼可爱','小太阳','白切黑','黑切白',
  '多重人格','女汉子','圣母','傻白甜','恋爱脑','人妻感','白月光'
];
const ID_PERSON_M = [ // 男/攻 蓝色系
  '腹黑','美强惨','黑莲花','戏精','偏执','病娇','傲娇','温柔','霸道','毒舌','人夫感','绿茶',
  '熟男','阴湿男鬼','小太阳','炸毛','白切黑','黑切白','服务意识强','半部刑法','清冷',
  '高冷/高岭之花','真恶人','大叔','多重人格','糙汉','风流','深情','杀伐果断','智商在线',
  '理性冷静','狠毒','思路清奇','三观正','主二代','寒门贵子','圣父','三无','智谋过人',
  '财迷精明','武力值爆棚','幽默风趣','疯批','天之骄子','坚韧执着','孤傲独立'
];
const ID_ROLE = [ // 身份（跨性别，蓝色/金色）
  '女帝','皇后','妃嫔','臣子','将军','公主','王妃','皇子妃','太子妃','丫鬟','杀手','暗卫','刺客',
  '侠客','尼姑','寡妇','人妻','镖师','道士','神仙','剑修','魔修','无情道','妖怪','鬼','魔',
  '赏金猎人','反派','白富美','天之骄子','总裁','画师/画手','写手','教师','教授','学霸','学神',
  '学渣','校花','律师','主播','程序员','公务员','明星','演员','歌手','纹身师','医生','护士',
  '秘书','科学家','导演','警察','军人','资本家','运动员','厨师','黑客','雇佣兵','官二代',
  '红二代','富二代','星二代','大佬','小镇做题家','法师','女巫','不明'
];

/* 边缘题材（敏感）统一结构 */
const EDGE_BASE = ['师徒','BDSM','NTR','NTL','伦理','人外','骨科','伪骨科','其他自定义'];
const EDGE_DETAIL = {
  '伦理': ['小妈','姐夫','公媳','叔嫂','伯媳','兄弟盖饭','父子丼'],
  '人外': ['人兽','人机','人妖','人神','人与外星生物','其他自定义'],
  '骨科': ['姐弟','兄妹','父女','母子','表系','其他自定义'],
  '伪骨科': ['伪姐弟','伪兄妹','伪父女','伪母子','伪表系','其他自定义']
};

/* ABO / 哨兵向导 细分（背景选中后展开） */
const ABO_DETAIL = ['EA','EB','EO','EE','AB','AO','AA','BO','BB','OO'];
const SENTINEL_DETAIL = ['哨兵','向导','双属性'];
/* 含 ABO 细分展开的分区（言情/耽美/百合/同人衍生） */
const ABO_SECTIONS = ['yq','dm','bh','ty'];
/* 需记录「角色视角 / 人设」的分区标志，已在下方字段注入 */

/* ============================================================
 * 分区定义
 * ============================================================ */
const SECTIONS = {
  wcp: {
    key:'wcp', name:'无CP', tag:'无CP', color:'gold',
    desc:'无感情线，专注故事本身。',
    fields: [...commonFields(), ...wcpFields()]
  },
  yq: {
    key:'yq', name:'言情', tag:'言情', color:'pink',
    desc:'BG / GB 向，女主视角为主。',
    fields: [...commonFields(), ...yqFields()]
  },
  mp: {
    key:'mp', name:'男频', tag:'男频', color:'blue',
    desc:'男性向，升级/爽文为主。',
    fields: [...commonFields(), ...mpFields()]
  },
  dm: {
    key:'dm', name:'耽美', tag:'耽美', color:'blue',
    desc:'BL 向，攻受分明。',
    fields: [...commonFields(), ...dmFields()]
  },
  bh: {
    key:'bh', name:'百合', tag:'百合', color:'pink',
    desc:'GL 向，攻受分明。',
    fields: [...commonFields(), ...bhFields()]
  },
  ty: {
    key:'ty', name:'同人衍生', tag:'同人衍生', color:'gold',
    desc:'基于原作的二次创作。',
    fields: [...commonFields(), ...tyFields()]
  }
};

/* ---------- 通用字段构造 ---------- */
function commonFields(){
  return [
    { key:'name', label:'文名', type:'text' },
    { key:'author', label:'作者', type:'text', hint:'支持多笔名，用 / 分隔' },
    { key:'words', label:'字数', type:'range', unit:'字' },
    { key:'score', label:'评分区间（文笔/剧情/人设）', type:'tripleRange', hint:'每维 0-100' },
    { key:'platform', label:'平台', type:'multi', options:PLATFORMS },
    { key:'pubTime', label:'发表时间', type:'year', hint:'可选某一年或区间' },
    { key:'endTime', label:'完结时间', type:'year', hint:'未完结可不填', question:true },
    { key:'status', label:'状态', type:'select', options:['完结','连载中','停更'] },
    { key:'era', label:'时代', type:'tree', tree:ERAS, extra:'是否架空' },
    { key:'background', label:'背景', type:'multi', options:['校园','职场','现实','娱乐圈','西方','星际','异世','末世','ABO','哨兵向导','朝堂','宫廷宅院','江湖','不明','其他自定义'] },
    { key:'subject', label:'题材', type:'multi', options:SUBJECTS },
    { key:'style', label:'风格', type:'multi', options:[...STYLES,'其他自定义'], multiple:true },
    { key:'readerView', label:'读者视角', type:'select', options:READER_VIEW },
    { key:'type', label:'类型/流派', type:'multi', options:[...TYPES_BASE,'其他自定义'] },
    { key:'rebirth', label:'重生文', type:'multi', options:REBIRTH },
    { key:'transmig', label:'穿越文', type:'multi', options:TRANSMIG },
    { key:'plot', label:'情节', type:'multi', options:PLOTS_COMMON },
    { key:'ending', label:'结局', type:'select', options:ENDINGS },
    { key:'extra', label:'补充', type:'tagSuggest', hint:'推荐标签 / 输入联想' }
  ];
}

/* 各分区情节库（差异化部分，定义见上方通用区） */

/* ---------- 无CP专属 ---------- */
function wcpFields(){
  return [
    { key:'charViewW', label:'角色视角', type:'select', options:['女主','男主','其他角色视角'] },
    { key:'personW', label:'人设', type:'person', color:'gold',
      person:['杀伐果断','智商在线','理性冷静','腹黑','狠毒','思路清奇','三观正','主二代','寒门贵子','美强惨','多重人格','圣父','三无','智谋过人','财迷精明','武力值爆棚','幽默风趣','毒舌','疯批','天之骄子','白切黑','坚韧执着','孤傲独立','御姐','萌妹','深情专一','温柔','小白花','美艳','冷艳','清冷','高冷/高岭之花','绿茶','熟女','恶女','作精','腹黑','偏执','病娇','傲娇','毒舌','活泼可爱','小太阳','白切黑','黑切白','多重人格','女汉子','圣母','傻白甜','恋爱脑'],
      role:ID_ROLE }
  ];
}

/* ---------- 言情专属 ---------- */
function yqFields(){
  return [
    { key:'relation', label:'人物关系', type:'select', options:['1v1','1v2','1v3','np'] },
    { key:'orientation', label:'角色关系', type:'select', options:['BG','GB'] },
    { key:'age', label:'年龄', type:'select', options:['年上','年下','无差','不明','其他'] },
    { key:'exp', label:'经验', type:'select', options:['双洁','双非','男c女非','男非女c','不明','不限'] },
    { key:'cpCount', label:'CP数量', type:'select', options:['1对','两对','两对以上','不明'] },
    { key:'scale', label:'尺度', type:'select', options:SCALES, sensitive:true },
    { key:'edge', label:'边缘', type:'edge', sensitive:true },
    { key:'heroine', label:'女主', type:'person', color:'pink',
      person:ID_PERSON_F, role:ID_ROLE },
    { key:'hero', label:'男主', type:'person', color:'blue',
      person:ID_PERSON_M, role:ID_ROLE },
    { key:'yqType', label:'类型流派', type:'multi', options:['年代文','女尊文','女配文','救赎文','高干文','豪门恩怨','买股文','其他自定义'] }
  ];
}

/* ---------- 男频专属 ---------- */
function mpFields(){
  return [
    { key:'charViewM', label:'角色视角', type:'select', options:['男主','女主','双视角','其他角色视角'] },
    { key:'relationM', label:'人物关系', type:'select', options:['单女主1v1','多女主(1v2/1v3/np)'] },
    { key:'expMulti', label:'经验-多女主', type:'select', options:['qc','qs','非qc','非qs','不明','不限'] },
    { key:'expSingle', label:'经验-单女主', type:'select', options:['初','非初','不明','不限'] },
    { key:'ageM', label:'年龄', type:'select', options:['年上','年下','无差','不明','不限'] },
    { key:'scaleM', label:'尺度', type:'select', options:SCALES, sensitive:true },
    { key:'edgeM', label:'边缘', type:'edge', sensitive:true,
      detailOverride:{ '伦理':['母女','姐妹','双胞胎','小妈','公媳','叔嫂','伯媳'] } },
    { key:'heroineM', label:'女主', type:'person', color:'pink',
      person:['御姐','萌妹','偏执','病娇','傲娇','深情专一','智谋过人','财迷精明','武力值爆棚','白月光',
        '美强惨','戏精','作精','腹黑','毒舌','温柔','小白花','活泼可爱','美艳','冷艳','清冷',
        '高冷/高岭之花','圣母','熟女','恶女','傻白甜','恋爱脑','前世雷','多重人格','背叛','背景板'],
      role:['女帝','公主','大小姐','丫鬟','杀手','暗卫','刺客','侠客','寡妇','人妻','镖师','道士','神仙',
        '剑修','魔修','无情道','妖怪','鬼','魔','校花','白富美','总裁','秘书','学霸','校花','学姐','学妹',
        '律师','主播','程序员','公务员','明星','演员','歌手','医生','护士','科学家','导演','警察','其他自定义'] },
    { key:'heroM', label:'男主', type:'person', color:'blue',
      person:['杀伐果断','智商在线','冷静','腹黑','狠毒','思路清奇','三观正','主二代','寒门贵子','美强惨',
        '多重人格','三无','金手指','圣父','嘴炮','沙雕','脑残','摄像机','推土机','惧女','拒女','漏女','亵女','死女','送女'],
      role:['皇帝','谋士','书生','臣子','将军','王爷','太子','皇子','侍卫','杀手','暗卫','刺客','侠客','和尚','镖师','道士','神仙','剑修','魔修','无情道','妖怪','鬼','魔','赏金猎人','教师','教授','律师','主播','程序员','公务员','演员','纹身师','医生','学生','歌手','科学家','导演','明星','警察','军人','运动员','厨师','黑客','雇佣兵','法师','巫师','骑士','其他自定义'] },
    { key:'grass', label:'评分草级', type:'select', options:['90+ 仙草','80-90 粮草','70-80 干草','60-70 水草','60- 毒草'] }
  ];
}

/* ---------- 耽美专属 ---------- */
function dmFields(){
  return [
    { key:'charView', label:'角色视角', type:'select', options:['主受','主攻','双视角','其他'] },
    { key:'cpRole', label:'攻受关系', type:'select', options:['固定攻受','互攻','反攻','总攻文','总受文'] },
    { key:'ageD', label:'年龄', type:'select', options:['年上','年下','无差','其他'] },
    { key:'expD', label:'经验', type:'select', options:['双洁','双非','不明','不限'] },
    { key:'gongClean', label:'攻洁度', type:'select', options:['瓜洁/不洁','菊洁/不洁'] },
    { key:'shouClean', label:'受洁度', type:'select', options:['瓜洁/不洁','菊洁/不洁'] },
    { key:'cpCountD', label:'CP数量', type:'select', options:['1对','两对','两对以上','不明'] },
    { key:'scaleD', label:'尺度', type:'select', options:SCALES, sensitive:true },
    { key:'edgeD', label:'边缘', type:'edge', sensitive:true,
      detailOverride:{ '伦理':['小妈','公媳','叔嫂','伯媳','兄弟盖饭','父子丼'],
        '骨科':['兄弟','父子','表系','其他'], '伪骨科':['伪兄弟','伪父子','伪表系','其他'] } },
    { key:'shou', label:'受', type:'person', color:'blue', shade:'blue',
      person:ID_PERSON_M, role:ID_ROLE },
    { key:'gong', label:'攻', type:'person', color:'blue', shade:'deepblue',
      person:ID_PERSON_M, role:ID_ROLE },
    { key:'dmType', label:'类型', type:'multi', options:['水仙文','抹布文','生子文','救赎文','男妻文','高干','豪门','买股文','其他自定义'] },
    { key:'dmPlot', label:'情节', type:'multi', options:['竹马竹马','男扮女装','攻宠受','受宠攻','情敌变情人','双直掰弯','直掰弯','换攻','换受','攻变受','受变攻','多选','自定义','其他自定义'] }
  ];
}

/* ---------- 百合专属 ---------- */
function bhFields(){
  return [
    { key:'charViewB', label:'角色视角', type:'select', options:['主受','主攻','双视角','其他'] },
    { key:'expB', label:'经验', type:'select', options:['双洁','双非','攻c受非','攻非受c','不明','不限'] },
    { key:'cpCountB', label:'CP数量', type:'select', options:['1对','两对','两对以上','不明'] },
    { key:'scaleB', label:'尺度', type:'select', options:SCALES, sensitive:true },
    { key:'edgeB', label:'边缘', type:'edge', sensitive:true,
      detailOverride:{ '伦理':['妻妾','小妈','姑嫂','妯娌'],
        '骨科':['姐妹','母女','表系','其他自定义'], '伪骨科':['伪姐妹','伪母女','伪表系','其他自定义'] } },
    { key:'shouB', label:'受', type:'person', color:'pink', shade:'lightpink',
      person:ID_PERSON_F, role:ID_ROLE },
    { key:'gongB', label:'攻', type:'person', color:'pink', shade:'pink',
      person:ID_PERSON_F, role:ID_ROLE },
    { key:'bhType', label:'类型', type:'multi', options:['水仙文','救赎文','高干','豪门','买股文','其他自定义'] },
    { key:'bhPlot', label:'情节', type:'multi', options:['性别转换','青梅青梅','攻宠受','受宠攻','情敌变情人','双直掰弯','直掰弯','换攻','换受','攻变受','受变攻','互攻','反攻','多选','其他自定义'] }
  ];
}

/* ---------- 同人衍生专属 ---------- */
function tyFields(){
  return [
    { key:'orientationT', label:'取向', type:'select', options:['BG','GB','BL','GL'] },
    { key:'relationT', label:'人物关系', type:'select', options:['1v1','1v2','1v3','np'] },
    { key:'categoryT', label:'分类', type:'multi', options:['小说同人','影视剧同人','综英美同人','动漫同人','历史同人','游戏','RPS','其他自定义'] },
    { key:'cp', label:'CP', type:'multi', options:['忘羡','羡忘','瓶邪','太中','雷安','安雷','德哈','喻黄','杰佣','锤基','楼诚','盾冬','巍澜','曦澄','瑞金','花怜','温周','李简','GGAD','露中','公钟','曦瑶','快新','带卡','佐鸣','鸣佐','黑花','米英','五夏','夏五','五悠','周叶','盾铁','福华','哈德','藕饼','羡澄','澄羡','林婉','钗黛','其他自定义'] },
    { key:'source', label:'来源', type:'multi', options:['历史','霹雳布袋戏','秦时明月','超神学院','一人之下','火影','海贼','柯南','死神','全职猎人','咒术回战','鬼灭之刃','灌篮高手','棋魂','黑蓝','犬夜叉','通灵王','妖精的尾巴','弑神者','圣斗士','凉宫春日','EVA','JOJO','型月','轨迹系列','死神','加速世界','食戟','数码宝贝','一拳','龙珠','魔禁','炮姐','银英','死亡笔记','明日方舟','FGO','舰娘','骑砍','密教模拟器','英雄联盟','英雄无敌','血源','黑魂','东方幻想乡','三国无双','DND','DNF','战锤','魔兽','星际','炉石','暗黑','先锋','拳皇','兰斯','HP','魔戒','权游','漫威','DC','红楼','西游','聊斋','封神','水浒','三国演义','其他自定义'] },
    { key:'scaleT', label:'尺度', type:'select', options:SCALES, sensitive:true },
    { key:'edgeT', label:'边缘', type:'edge', sensitive:true,
      detailOverride:{ '骨科':['骨科'], '伪骨科':['伪骨科'], '师徒/师生':['师徒/师生'] } },
    { key:'tyType', label:'类型', type:'multi', options:['官配','拆官配','邪教/鬼船','EG恶搞','玩梗','性别转换','泥塑','拉郎','乙女向','原创配角','抹布文','水仙文','其他自定义'] },
    { key:'ooc', label:'OOC评级', type:'multi', options:['镇圈文','神仙文笔','文荒可看','OOC'] },
    { key:'tyPlot', label:'情节', type:'multi', options:['阶级差','强制爱','先婚后爱','强取豪夺','死遁','追妻火葬场','追夫火葬场','久别重逢','青梅竹马','马甲','性别转换','暗恋成真','替身','救赎','带球跑','多选','其他自定义'] }
  ];
}

/* 互斥规则（标签冲突校验）：用于发布/筛选时的冲突提示 */
const CONFLICT_RULES = [
  { a:['HE'], b:['BE','OE','烂尾'] },
  { a:['完结'], b:['连载中','停更'] },
  { a:['双洁'], b:['双非','男c女非','男非女c'] },
  { a:['男c女非'], b:['双洁','男非女c'] },
  { a:['互攻'], b:['固定攻受','总攻文','总受文'] }
];

/* 敏感标签总开关（默认开启，可在设置关闭） */
const SENSITIVE_GROUPS = ['尺度','边缘','伦理','人外','骨科','伪骨科','BDSM','NTR','NTL'];

window.SW = { SECTIONS, PLATFORMS, ERAS, SUBJECTS, STYLES, SCALES, EDGE_BASE, EDGE_DETAIL,
  ABO_DETAIL, SENTINEL_DETAIL, ABO_SECTIONS,
  ID_PERSON_F, ID_PERSON_M, ID_ROLE, CONFLICT_RULES, SENSITIVE_GROUPS, TYPES_BASE,
  REBIRTH, TRANSMIG, ENDINGS, READER_VIEW };
})();
