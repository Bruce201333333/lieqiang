/* German campaign operations. FR and DE are the shared engine's friendly and opposing teams. */
(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./local-campaign-german-actions'),require('./local-campaign-lodz'),require('./local-campaign-naroch'));
  else root.WarLocalCampaignGermany = factory(root.WarLocalGermanActions,root.WarLocalLodz,root.WarLocalNaroch);
})(typeof window === 'undefined' ? globalThis : window, function(Actions,Lodz,Naroch) {
'use strict';

const own = 'FR', enemy = 'DE';
const flanks = ['north','south'];
const keys = ['rear','north','south','ford','depot','lookout','station'];
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const GORLICE=2,MICHAEL=5,RIGA=6,LYS=7,BREST=8,AMIENS=9;
const PARIS_HOLD=35;
const operationRevision=4;
const lysRevision=5;
const fieldGunRevision=6;
const baseSupplies=[48,48,52,50,51,64,58,58,60,90];
const followupRevision=new Map([[0,3],[1,4],[4,4],[RIGA,3],[LYS,lysRevision],[BREST,4]]);
const east=['de-tannenberg','de-masuria','de-lodz','de-gorlice','de-naroch','de-riga','de-brest'];
const eastOperations={lodz:Lodz,naroch:Naroch};
const west=['de-trench-relief','de-somme','de-cambrai','de-michael','de-lys','de-city-hold','de-amiens'];
const roadsAcrossDvina=[['rear','lookout'],['lookout','north'],['rear','south'],['rear','ford'],['north','depot'],['south','depot'],['ford','depot'],['depot','station']];
const limits = [30,30,36,35,40,48,38,38,42,55];
const titles = [
  ['de-tannenberg','坦嫩贝格：合围之门','1914年8月26日','东普鲁士 · 坦嫩贝格','双翼合围','俄军第二集团军深入东普鲁士。德军第八集团军正在收拢两翼，中路的俄军仍在寻找退路。','北林口和南驿道都是出口。清理门区，分别留下一支兵力高于25%的步兵，同时封锁30秒，切断包围圈内守军退路。','林地遮挡观察，骑兵可以先行探路。沿中路强攻只能吸引守军，合围仍须两翼会合。这是架空路线的起点，后续战果将改变东线铁路的使用。','两扇门必须同时关上。至少保留两支步兵。','包围圈闭合，袋内守军停止抵抗，东线列车得以暂时留在前线。'],
  ['de-masuria','马祖里湖区：失联前哨','1914年9月9日','东普鲁士 · 马祖里湖区','机动联络','德军转向俄军第一集团军。湖泊把行军纵队隔在不同的道路上，两处前哨都留下了需要取回的撤退路线图。','夺回两座前哨。步兵、骑兵或工兵在哨所取得一份图件后，将它带回后方。可分两路同时取件，也可让同一分队往返两次。','湖面不能通行。观察哨有助于看清北岸；若信使损失，备用图件仍可从原哨所领取。','两份图件交回后方。保住后方与至少两支步兵。','前哨的两份路线图已经送抵集团军，撤下来的部队随后可用于加利西亚战事。'],
  ['de-gorlice','戈尔利采：切断通信','1915年5月2日','加利西亚 · 戈尔利采','火力与工程','德奥军队在戈尔利采—塔尔努夫发起攻势。前锋前面的两个电话交换所仍能联络纵深守军。','切断两处交换所，再由步兵占住中央公路站。炮弹落在交换所附近三次即可破坏线路，也可让工兵在设施旁停驻15秒拆线。','两处电话所的位置已标在图上。敌军须通过仍在运转的电话所呼叫增援；两所都被切断，尚未出动的预备队就无法接令。工兵附近有守军时会暂缓作业。','两处交换所失效；中央公路站由步兵控制。保留两支步兵。','交换所被切断。架空战报：德奥军队保住了后续北调所需的铁路衔接。'],
  ['de-somme','索姆河：纵深接防','1916年7月1日','索姆河 · 英军进攻地段','弹性防御','索姆河战役开始。英军正向德军阵地发起进攻，前沿壕沟已经暴露。','顶住三梯次进攻。北、南接防站至少保住一处并留下步兵；能战斗的突击分队剩余四成以下时，该梯次撤出。前沿壕沟可以放弃。','敌军会从东侧道路向接防站进军，也会根据实际观察改变方向。前出迟滞、增援二线、保存预备队都由你决定。','三梯次退却，至少一座接防站有步兵驻守。保住后方与两支步兵。','最后一梯队退却。架空战报：保下的预备队与工兵将参与康布雷反击。'],
  ['de-cambrai','康布雷：战车回收令','1917年11月30日','康布雷 · 德军反攻地段','回收与护送','德军在康布雷反攻。前线报告，两辆被英军弃置的坦克仍有修复的可能。','任选一处搁浅车场，控制场地后让工兵在坦克旁停驻20秒。修复花费20工程物资；选中修好的坦克，把它开回后方修配厂。','西侧有两条回收道路。修完的坦克只有六成兵力，遭摧毁后仍可尝试另一辆。近旁有活动守军时维修暂停。','一辆缴获坦克抵达后方。保留两支步兵。','缴获坦克送抵修配厂。架空战报：司令部决定编组一支少量装甲、配合步兵与工兵的试验分队。'],
  ['de-michael','米夏埃尔：攻势的尽头','1918年3月21日','圣康坦方向 · 德国春季攻势','突破与续航','春季攻势已经打响。先头部队可以很快前进，但要在战果消失前把军需送过破碎地带。','任选北、南终点。让两车军需到达同一座终点，保持该处连通后方，同时在终点附近展开三支步兵。每支工兵可从后方装一车军需，运到我方终点后卸下。','北终点通过北方转运站，南终点通过南方转运站。你可以集中突破、派出佯动，或在途中改变方向。敌军仍有机动兵力。在这条架空路线中，优先保存运输能力将使春季攻势有机会继续。','每车耗20军需。交足两车前保全运输工兵；全程保住后方与三支步兵。','军需已赶上前锋。架空战报：司令部暂停追击，用这条完好的补给线支援利斯河攻势。'],
  ['de-riga','里加：道加瓦河桥头','1917年9月1日','波罗的海 · 道加瓦河','渡河与后勤','以德军渡过道加瓦河的史实为起点。在架空路线中，北调部队须保住一段完好的线路，为下一步停战谈判提供立足点。','控制东岸补给站，使它经一条通路连回后方，并在补给站附近留下两支合格步兵，清理站区敌军后连续维持45秒。','北桥可通行，南桥受损，工兵可抢修。浅滩仅供轻部队通行，东岸俄军会反击已发现的渡河部队。','保住后方和至少两支步兵。','东岸站点保持畅通。架空战报：铁路终于可以承担推进和停战谈判所需的运输。'],
  ['de-lys','利斯河：打通步兵走廊','1918年4月9日','佛兰德 · 利斯河方向','侧翼渗透','架空战报：米夏埃尔攻势停下整补，北调炮兵与工兵转向佛兰德。英军指挥站仍能从两翼获得观察与增援。','任选一座敌方信号哨。夺下哨所，命工兵停驻18秒断开信号，再让步兵占住并连通中部指挥站。','断开信号消耗15工程物资，会延迟尚未出发的预备队。沿侧翼留兵保卫哨所，在中部留步兵。','至少保留两支步兵；断线完成前须有工兵和足够物资。','指挥站易手，西线补给走廊仍畅通。架空战报：英军失去一处可以接应盟友的走廊。'],
  ['de-brest','布列斯特：停战代表团','1918年2月','东线 · 布列斯特铁路方向','停战护送','架空战报：东线战事已使谈判进入最后阶段。北方铁路可用来护送参谋交通队，但一路仍有尚待撤出的对方前沿部队。','保住代表团。先清出任一铁路接引站，再让代表团进站接取签署文件并返回后方，东线由此完成停战。','代表团是带有「使」标记的专用骑兵分队。后续反击有限，留兵控制接引站，并看顾返程。其本身不可代替步兵夺站。','保住代表团、后方和两支步兵。','架空结局：东线谈判代表安全带回停战文件。东线腾出的运力与军需可以投入西线终章。'],
  ['de-amiens','亚眠：停战线的另一端','1918年8月','西线 · 亚眠铁路地区','三路反击','架空战报：东线停战、利斯河走廊保住后，德军有能力持续向亚眠方向供给。英军和盟军预备队开始集结，试图重新打通南北联系。','占领军用转运站与任一侧翼接点，击退两波有限反击，并维持转运站通向后方、至少三支步兵驻守，连续70秒。','两波分别从一翼和两翼迫近，含野战炮和装甲分队。可以牵制一翼、集中兵力进攻另一翼；需防止失去后方联络。','保住后方、三支步兵和任一侧翼交通线。','架空终章：亚眠外侧转运线失守，协约国同意停战。德国及同盟国赢得了这条架空时间线的一战。']
];
// Each row defines the seven named map sites; shapes also govern movement, cover and sight.
const geography = [
  [[125,365],[600,175],[625,520],[315,210],[330,490],[450,280],[735,350]],
  [[125,350],[560,145],[655,545],[300,210],[345,510],[400,135],[850,355]],
  [[115,375],[580,215],[610,505],[350,200],[355,500],[375,320],[760,340]],
  [[120,340],[355,205],[345,500],[510,195],[510,510],[565,345],[770,345]],
  [[135,365],[625,175],[670,525],[335,210],[395,500],[500,330],[825,330]],
  [[115,350],[800,165],[820,505],[470,205],[480,495],[400,350],[890,335]],
  [[110,355],[500,200],[500,470],[500,615],[682,390],[325,165],[865,305]],
  [[130,350],[600,165],[625,540],[360,175],[360,530],[492,350],[794,350]],
  [[124,360],[615,160],[645,548],[350,190],[390,525],[520,350],[832,345]],
  [[115,340],[692,152],[700,548],[360,190],[368,520],[505,340],[768,350]]
];
const siteNames = [
  ['西部卸载站','北林口','南驿道','北线集合点','南线卸载场','制高观察所','俄军集结村'],
  ['集团军电报站','林务所前哨','渔村前哨','北岸兵站','南岸宿营地','湖岸观察哨','俄军驻地'],
  ['集团军炮兵阵地','北电话交换所','南电话交换所','北部弹药站','南部弹药站','道路观察所','中央公路站'],
  ['后方联络站','北接防站','南接防站','北前沿壕沟','南前沿壕沟','前沿瞭望哨','英军集结地'],
  ['后方修配厂','磨坊搁浅车场','果园搁浅车场','北维修分站','南维修分站','水塔观察点','英军运输站'],
  ['德军装载场','北路终点','南路终点','北方转运站','南方转运站','制高点','英军预备阵地'],
  ['后方铺设营','北段浮桥','受损南桥','下游浅滩','东岸补给站','西岸观察岭','俄军铁路营地'],
  ['后方军需站','北方信号哨','南方信号哨','北翼集结所','南翼集结所','正面观察哨','英军中部指挥站'],
  ['德军谈判站','北铁路接引站','南铁路接引站','北运输场','南运输场','河岸观测点','俄军撤离集结地'],
  ['德军后方枢纽','北外环接点','南外环接点','北部军需站','南部军需站','中路观察哨','亚眠军用转运站']
];
const revisedFinales = {
  [BREST]:{
    title:'莫斯科：东线终局',date:'1918年春',place:'莫斯科西郊',kindLabel:'东线铁路战区',enemyName:'红军',
    siteNames:['德军铁路指挥所','北铁路接应站','南铁路接应站','北货运场','南货运场','西郊观察所','莫斯科铁路指挥部'],
    brief:[
      '道加瓦河的铁路已重新通车。在这条架空时间线中，俄国十月革命后拒绝接受德军提出的停战条件，东线司令部转而沿铁路进逼莫斯科。',
      '任选一处铁路接应站，由步兵控制后，让带「使」标记的铁路侦察队带回莫斯科外围铁路布防图。',
      '红军守住进城的线路。炮兵展开前先看清接应站，留足步兵掩护侦察队返程。总部可能在局势变化后下达后续命令。'
    ],
    requirementsLabel:'保住铁路侦察队、后方和两支步兵。',
    telegram:'北线铁路已修通。莫斯科方向仍无停战回电，参谋处正在等你的铁路布防图。',
    victoryText:'架空战报：莫斯科失守，十月革命政府的抵抗被镇压。重组后的苏维埃政权在这条时间线提前成立苏联，签署服从条款，成为德国的附属国。东线军团获得西调命令。'
  },
  [AMIENS]:{
    title:'巴黎：从城门到海峡',date:'1918年11月',place:'西线 · 巴黎外环与英吉利海峡（战区压缩）',kindLabel:'首都外环',enemyName:'法英联军',
    siteNames:['德军后方枢纽','海峡撤运站','南外环接点','北部军需站','南部军需站','城郊观察哨','巴黎铁路枢纽'],
    brief:[
      '在这条架空时间线中，里尔完成换防后，德国把腾出的西线列车和部队调往巴黎外环。法国守军仍控制首都的铁路枢纽。',
      '夺取巴黎铁路枢纽并接通后方，留下三支步兵，保持阵地35秒。',
      '准备应对联军防御。南北两翼都能通往巴黎，由你选择进攻方向。'
    ],
    requirementsLabel:'守住后方并保留至少三支步兵。',
    telegram:'里尔发出的列车已经在外环卸载。巴黎的铁路还在运转，司令部命你夺取枢纽。',
    victoryText:'架空终章：巴黎失守，法国投降。英国远征军渡海回国，英德两国签署和约。'
  }
};
const shapes = [
  {forests:[[445,355,78,100],[685,100,76,48],[605,610,87,47]], hills:[[375,262,76,48],[756,475,96,45]], towns:[[732,345,60,48],[315,215,35,28]]},
  {lakes:[[440,335,145,108],[720,375,80,70],[800,105,62,55]], forests:[[310,110,66,48],[540,585,80,43]], hills:[[365,145,68,42],[745,480,56,32]], towns:[[665,540,45,36],[555,145,30,26]]},
  {forests:[[480,100,78,40],[690,440,57,40]], hills:[[540,350,112,68],[665,560,76,42],[374,295,60,43]], towns:[[754,340,64,42],[530,211,42,32],[580,505,42,32]]},
  {forests:[[590,492,63,36],[276,366,57,85]], hills:[[520,320,76,72],[725,190,70,48]], towns:[[348,218,52,40],[310,490,55,38],[805,340,52,48]]},
  {forests:[[475,245,54,80],[733,555,68,70],[300,562,65,37]], hills:[[520,338,73,50],[779,245,63,35]], towns:[[630,180,60,45],[651,505,60,40],[402,495,52,40]]},
  {lakes:[[635,355,80,96]], forests:[[420,130,62,47],[560,555,68,47],[750,420,45,53]], hills:[[465,350,80,65],[640,170,90,42]], towns:[[800,175,55,35],[800,500,58,35],[468,487,42,35]]},
  {forests:[[352,350,79,100],[590,120,54,48],[794,525,92,51]],hills:[[320,165,68,50],[720,236,66,39]],towns:[[688,390,51,35],[857,310,58,37]]},
  {forests:[[517,220,75,54],[580,460,55,68],[812,540,45,80]],hills:[[510,355,75,53],[705,175,58,31]],towns:[[800,352,66,48],[376,519,51,31]],lakes:[[505,598,73,62]]},
  {forests:[[460,144,90,45],[486,537,85,52],[784,550,63,34]],hills:[[521,350,53,29],[700,432,58,40]],towns:[[623,162,45,38],[655,544,39,31],[826,346,65,43]],lakes:[[185,553,44,67]]},
  {forests:[[472,135,82,62],[467,565,74,52],[878,105,44,37]],hills:[[608,345,81,58],[795,493,57,36]],towns:[[765,353,66,54],[365,520,44,35]],lakes:[[532,432,63,43]]}
];
const choices = [
  [['north-rail','北翼加挂列车','北线增加一步兵；军需减少10。'],['mounted','南翼骑兵预备队','南线增加一骑兵；全军军需增加15。']],
  [['dispatch-riders','双骑传令','增派一支骑兵到南岸；军需减少10。'],['relief-column','前哨接应队','北岸增派一步兵，军需增加25。']],
  [['battery','炮弹列车','两支炮兵各多8发，军需减少15。'],['pioneers','工兵突击队','增派一工兵与一步兵；每处拆线只需10秒。']],
  [['depth','二线预备营','后方增加三支步兵；减少10军需。'],['fieldworks','预筑二线','两座接防站各增一处东向战壕，军需增加25。']],
  [['recovery','抢修车组','增派一工兵，修复后的坦克兵力为85%。'],['escort-detail','伴随步兵','增加两支步兵与20军需；修好的坦克兵力为60%。']],
  [['railhead','前移装载场','两支工兵各自带上一车军需从两座转运站出发，已扣除40军需。'],['storm-reserve','突击预备队','后方增派两支步兵与30军需；工兵从后方装运。']],
  [['bridgehead','浮桥工兵队','南桥方向新增一支工兵，工程物资+20；军需−15。'],['forward-rail','铁路步兵营','北路新增两支步兵，军需+20。']],
  [['signal-crew','迂回工兵营','北路新增一支工兵，工程物资+25。'],['observation-guns','前线炮兵观察组','南路新增一支步兵，炮兵各多6发；军需−15。']],
  [['truce-escort','铁路护送营','北运输场增加两支步兵；军需−20。'],['truce-riders','机动接应组','南运输场增加一支骑兵，军需+25。']],
  [['final-armor','西线联合先遣队','增加两支坦克；军需−35。'],['final-depth','铁路预备梯队','增加三支步兵和35军需。']]
];
const playerForces = [
  [['ford',3,0,0,1],['depot',3,0,1,1],['rear',0,1]],
  [['rear',3,1,1,1],['ford',2,0,0,1],['depot',1]],
  [['ford',3,1,1],['depot',3,1,1],['rear',1,0,0,1]],
  [['ford',2],['depot',2],['rear',3,1,1,1]],
  [['ford',3,0,1,1],['depot',3,1,1],['rear',1]],
  [['rear',8,1,2,1],['lookout',2,0,0,1]],
  [['lookout',4,1],['rear',2,0,1],['west-south',4,0,1]],
  [['ford',4,0,1],['depot',4,1,1],['rear',1,0,0,1]],
  [['ford',4,1],['depot',4,0,0,1],['rear',2,0,1]],
  [['ford',5,1,1],['depot',5,1,1],['rear',3,0,0,1]]
];
const defenders = [
  [['north',1],['south',1],['station',2],['lookout',0,0,0,1]],
  [['north',1],['south',1],['station',2,0,0,1]],
  [['north',2],['south',1],['station',2,1],['lookout',0,0,0,1]],
  [],
  [['north',2],['south',2],['station',2,1,0,1]],
  [['north',3],['south',3],['station',3,1,0,1],['depot',1]],
  [['depot',3],['station',2,1]],
  [['north',2],['south',2],['station',4,1],['lookout',1]],
  [['north',2],['south',2],['station',3,1,0,1]],
  [['north',3],['south',3],['station',5,1],['lookout',2]]
];
const sideKinds=['infantry','artillery','engineer','cavalry'];
const waveLists=[
  [['infantry','infantry']], [['cavalry','infantry']], [['infantry','infantry','cavalry']],
  [['infantry','infantry','infantry','infantry','cavalry'],['infantry','infantry','infantry','infantry','infantry'],['infantry','infantry','infantry','infantry','infantry','infantry']],
  [['infantry','infantry','cavalry']], [['infantry','infantry','cavalry'],['infantry','infantry','infantry','tank']],
  [['infantry','infantry','cavalry']], [['infantry','infantry','cavalry']],
  [['infantry','infantry','cavalry']],
  [['infantry','infantry','infantry','infantry','tank','cavalry','artillery'],['infantry','infantry','infantry','tank','tank','artillery','infantry','infantry','infantry','infantry','tank','artillery']]
];
const sommeWaves=[
  waveLists[3][0],
  ['infantry','infantry','infantry','infantry','cavalry','artillery'],
  ['infantry','infantry','infantry','artillery','cavalry','infantry','infantry','infantry']
];
const reinforcedPosts=[
  [['north',1],['south',1],['station',1,1]],
  [['north',1],['south',1],['station',1,1]],
  [['north',1],['south',1],['station',1]],
  [],
  [['north',2],['south',2],['station',1]],
  [['north',1],['south',1],['station',2]],
  [['depot',2],['station',1]],
  [['north',1],['south',1],['station',2]],
  [['north',1],['south',1],['station',2]],
  [['north',1],['south',1],['lookout',1],['station',1]]
];
const reinforcedWaves=[
  [['infantry','infantry','cavalry'],['infantry','infantry','infantry']],
  [['infantry','infantry','cavalry'],['infantry','cavalry','infantry']],
  [['infantry','infantry','infantry','cavalry'],['infantry','infantry','infantry','cavalry']],
  [
    ['infantry','infantry','infantry','infantry','cavalry'],
    ['infantry','infantry','infantry','infantry','artillery','infantry','cavalry'],
    ['infantry','infantry','infantry','infantry','artillery','infantry','infantry','infantry','cavalry','artillery']
  ],
  [['infantry','infantry','infantry','cavalry'],['infantry','infantry','infantry','cavalry']],
  [['infantry','infantry','infantry','cavalry'],['infantry','infantry','infantry','tank','tank']],
  [['infantry','infantry','infantry','cavalry'],['infantry','infantry','cavalry']],
  [['infantry','infantry','infantry','cavalry'],['infantry','infantry','cavalry']],
  [['infantry','infantry','infantry','cavalry'],['infantry','infantry','cavalry']],
  [
    ['infantry','infantry','infantry','infantry','infantry','tank','cavalry','artillery'],
    ['infantry','infantry','infantry','infantry','tank','tank','artillery','infantry','infantry','infantry','infantry','infantry','tank','artillery']
  ]
];
// Later echelons retain their strength, with most reinforcements arriving on foot.
const fieldGunWaves={
  3:[
    reinforcedWaves[3][0],
    ['infantry','infantry','infantry','infantry','infantry','infantry','cavalry'],
    ['infantry','infantry','infantry','infantry','artillery','infantry','infantry','infantry','cavalry','infantry']
  ],
  [AMIENS]:[
    ['infantry','infantry','infantry','infantry','infantry','tank','cavalry','infantry'],
    ['infantry','infantry','infantry','infantry','tank','tank','artillery','infantry','infantry','infantry','infantry','infantry','tank','infantry']
  ]
};
function waveSpecs(index,revision){
  if(revision===fieldGunRevision)return fieldGunWaves[index];
  if(revision>=3)return reinforcedWaves[index];
  return index===3&&revision===2?sommeWaves:waveLists[index];
}

const routeLinks=[['rear','ford'],['rear','depot'],['rear','lookout'],['ford','north'],['depot','south'],['north','station'],['south','station']];
const ellipse=([x,y,rx,ry])=>({x,y,rx,ry});
const revisedTerrain={
  [GORLICE]:{
    points:[[125,475],[535,134],[795,551],[324,624],[298,340],[405,396],[715,306]],
    names:['德奥炮兵阵地','北岭电话交换所','河谷电话交换所','低地集结场','北岭炮兵阵地','采石场观察哨','中央公路站'],
    links:[['rear','ford'],['rear','depot'],['depot','lookout'],['depot','north'],['ford','south'],['lookout','station'],['north','station'],['station','south']],
    relief:{
      mountains:[[431,215,93,121],[511,258,76,77]],
      hills:[[634,475,125,52],[685,185,88,43],[286,292,70,46]],
      forests:[[397,113,90,42],[611,587,83,38],[530,423,56,48]],
      towns:[[794,550,61,30],[714,306,53,36],[534,133,34,25]]
    },
    intel:'北岭会挡住横向视线并拖慢火炮，河谷公路距离较远但便于调动。两个交换所位于不同纵深，可分别切断。',
    labels:[{x:454,y:228,text:'北岭'},{x:639,y:628,text:'低地公路'}]
  },
  [MICHAEL]:{
    points:[[110,360],[825,212],[850,526],[433,370],[693,370],[560,370],[901,357]],
    names:['德军装载场','北路终点','南路终点','西岸集结地','东岸公路站','公路堤口','英军预备阵地'],
    links:[['rear','ford'],['ford','lookout'],['lookout','depot'],['depot','north'],['depot','south'],['north','station'],['south','station']],
    relief:{
      lakes:[[560,127,151,204],[555,573,156,169]],
      hills:[[325,319,79,54],[736,456,64,39]],
      forests:[[294,179,63,53],[319,538,92,68],[771,91,68,48]],
      towns:[[825,212,52,32],[850,526,53,40],[695,357,38,27]]
    },
    task:'守住公路堤口和东岸公路站，维持唯一补给通道。任选北、南终点之一，将两车军需送到同一处，在终点驻守三支步兵。',
    intel:'积水封住道路两翼，只剩中间一条堤道。控制堤口和东岸公路站后才能接通前线，过堤后可选北、南终点。',
    labels:[{x:552,y:193,text:'北侧积水区'},{x:552,y:542,text:'南侧积水区'}]
  }
};
function applyRevisedTerrain(scenario,layout){
  const terrain=Object.fromEntries(['hills','towns','forests','lakes','mountains'].map(type=>[type,(layout.relief[type]||[]).map(ellipse)]));
  const roads=layout.links.map(edge=>edge.map(id=>layout.points[keys.indexOf(id)]));
  const isMichael=scenario.operationIndex===MICHAEL;
  const facilities=scenario.facilities.map((site,i)=>{
    const [x,y]=layout.points[i];
    return {...site,x,y,name:layout.names[i],...(isMichael&&site.id==='lookout'?{kind:'depot',owner:null,description:'唯一堤道 · 控制后可连接西岸与东岸公路站'}:{})};
  });
  const choices=scenario.choices.map(choice=>{
    if(isMichael&&choice.id==='railhead')return {...choice,detail:'两支工兵各带一车军需，在西岸集结地出发；已扣除40军需。'};
    if(scenario.operationIndex===GORLICE&&choice.id==='pioneers')return {...choice,detail:'北岭炮兵阵地增派一工兵与一步兵；每处拆线只需10秒。'};
    return choice;
  });
  const [context,task]=scenario.brief;
  return {...scenario,terrainRevision:1,legacyTerrain:scenario,terrain:{...terrain,roads},facilities,choices,
    links:layout.links,labels:layout.labels,brief:[context,layout.task||task,layout.intel],
    railway:[layout.points[0],layout.points[3]],knownAtStart:isMichael?['ford','lookout','depot']:scenario.knownAtStart};
}
function parisStationQuarter(finale){
  // The open station forecourt meets both ring roads. Sidings and housing face the streets.
  const blocks=[
    [328,538,48,28],[383,483,45,29],                      // outer settlement by the southern depot
    [594,268,57,35],[602,311,50,27],[673,267,40,35],      // approach to the western gate
    [672,310,48,28],[682,365,43,37],[638,371,27,29],
    [754,235,56,32],[757,279,49,43],[833,264,48,59],      // northern goods sheds
    [797,366,33,29],[843,367,52,26],                      // station workers' street
    [796,413,32,33],[845,413,48,34],[794,463,61,26]
  ].map(([x,y,w,h])=>({x,y,w,h}));
  const streets=[
    [[585,350],[768,350],[911,350]],
    [[663,257],[663,350],[663,415]],
    [[896,239],[896,350]],
    [[781,350],[781,402],[901,402]]
  ];
  return {...finale,terrainRevision:1,legacyTerrain:finale,
    initialInfantryHouses:['house:0','house:1'],
    terrain:{...finale.terrain,...Actions.urbanBlocks(blocks),towns:[],roads:[...finale.terrain.roads,...streets]},
    railway:[[115,340],[222,275],[360,190],[494,193],[610,209],[732,210],[801,228],[821,253],[822,321],[800,339],[768,350]],
    labels:[{x:647,y:247,text:'城门外街巷'},{x:817,y:215,text:'铁路货栈'},{x:850,y:475,text:'铁路工人住宅'}]};
}
function branchPosition(branch,id){
  const position=branch.indexOf(id);
  return {chapter:position+1,prerequisites:position?[branch[position-1]]:[],nextScenarioId:branch[position+1]||null};
}
function createScenarios(roles) {
  const operations=titles.map(([id,title,date,place,kindLabel,context,task,intel,conditions,victoryText],i)=>{
    const points=geography[i],terrain={};
    for(const type of ['hills','towns','forests','lakes'])terrain[type]=(shapes[i][type]||[]).map(ellipse);
    const links=i===RIGA?roadsAcrossDvina:routeLinks;
    terrain.roads=links.map(([from,to])=>[points[keys.indexOf(from)],points[keys.indexOf(to)]]);
    const branch=east.includes(id)?east:west;
    const facilities=points.map(([x,y],j)=>{
      const id=keys[j],fed=j===0||j===3||j===4&&i!==5||i===3&&j<6||i===5&&j===5;
      if(i===RIGA){
        const kind=j===0?'base':j===1||j===2?'bridge':j===3?'ford':j===5?'lookout':'depot';
        return {id,name:siteNames[i][j],kind,x,y,hp:id==='south'?25:100,owner:j<=3||j===5?own:enemy};
      }
      return {id,name:siteNames[i][j],kind:j===0?'base':j===5?'lookout':j===6?'station':'depot',x,y,hp:100,owner:fed?own:j===6||(i<5||i>=LYS)&&flanks.includes(id)?enemy:null};
    });
    const scenario={id,title,date,place:place+' · 架空历史',kindLabel,route:'DE',german:true,alternateHistory:true,
      theatre:branch===east?'东线':'西线',enemyCountry:branch===east?'RU':'GB',enemyName:branch===east?'俄军':'英军',
      ...branchPosition(branch,id),
      operationIndex:i,missionType:'german-'+id.slice(3),width:1000,height:700,cell:20,roles,terrain,facilities,links,railway:i===RIGA?[points[0],points[5]]:[points[0],points[3]],labels:[],
      riverEnabled:i===RIGA,knownAtStart:i===RIGA?['north','south','ford']:[],tanksAllowed:[4,5,LYS,AMIENS].includes(i),formationSpacing:18,tacticalRevision:fieldGunWaves[i]?fieldGunRevision:operationRevision,startingSupplies:baseSupplies[i],limitSec:limits[i]*60,secureSec:0,reserveCount:0,reserveEntry:{x:968,y:360},
      landscapeStyle:['rail-country','river-valley','chalk-front','chalk-front','rail-country','chalk-front','river-valley','chalk-front','river-valley','rail-country'][i],
      constraints:conditions+' 时限'+limits[i]+'分钟。',requirementsLabel:conditions,
      brief:[context,task,followupRevision.has(i)?intel+' 总部可能在局势变化后下达后续命令。':intel],telegram:task,victoryText,
      choices:choices[i].map(([id,name,detail])=>({id,name,detail}))};
    if(i===LYS){
      const legacyOperation={...scenario,brief:[context,task,intel]};
      const order='任选南、北一路。工兵在己方信号哨停驻18秒，耗15工程物资断线。步兵夺下中部指挥站后，击退英军反扑，保住从这个哨所通回后方的道路。';
      const requirementsLabel='保住后方及两支步兵；断线前保全工兵和15工程物资。占站后守住同侧走廊，击退反扑。';
      return {...scenario,legacyOperation,tacticalRevision:lysRevision,scoreByLosses:true,requirementsLabel,constraints:requirementsLabel+' 时限'+limits[i]+'分钟。',
        brief:[context,order,'英国守军有一支机动预备队。中站失联后，他们会沿东面的道路回来；先遣步兵需要有人接应。'],telegram:order};
    }
    const finale=revisedFinales[i];
    if(!finale)return revisedTerrain[i]?applyRevisedTerrain(scenario,revisedTerrain[i]):scenario;
    const {siteNames:revisedNames,...revised}=finale;
    const finalScenario={...scenario,...revised,legacyOperation:{...scenario,tacticalRevision:3,brief:[context,task,intel]},
      constraints:revised.requirementsLabel+' 时限'+limits[i]+'分钟。',
      facilities:facilities.map((site,j)=>({...site,name:revisedNames[j]}))};
    return i===AMIENS?parisStationQuarter(finalScenario):finalScenario;
  });
  const byId=new Map([...operations,...Actions.createScenarios(roles),...Object.values(eastOperations).map(rules=>rules.createScenario(roles))].map(scene=>[scene.id,scene]));
  return [...east,...west].map(id=>{
    const scene=byId.get(id);
    if(scene.eastMission)return {...scene,...branchPosition(east,id)};
    return scene.sideAction?{...scene,...branchPosition(west,id)}:scene;
  });
}
function scenarioConfig(cfg,state){
  const operation=state.germanOperation;
  if(cfg?.operationIndex===LYS&&operation?.revision<lysRevision)return cfg.legacyOperation;
  if(operation?.revision<operationRevision&&cfg?.legacyOperation)return cfg.legacyOperation;
  if(operation&&operation.terrainRevision===undefined&&cfg?.legacyTerrain)return cfg.legacyTerrain;
  return cfg;
}

const index=b=>b.config.operationIndex;
const reinforced=b=>b.s.germanOperation?.revision>=3;
const hasFollowup=(mission,revision)=>revision>=followupRevision.get(mission);
const bridgeCounterRoles=['infantry','infantry','infantry','infantry','cavalry','artillery'];
const outpostCounterRoles=['cavalry','cavalry','cavalry','infantry'];
const lysCounterRoles=['infantry','infantry','infantry','infantry','cavalry','cavalry'];
const owned=(b,id)=>b.node(id).owner===own;
const closest=(p,units)=>units.reduce((best,u)=>!best||dist(u,p)<dist(best,p)?u:best,null);
const friendlyNear=(b,id,r,role)=>b.units(own).filter(u=>(!role||u.role===role)&&u.mode!=='retreat'&&u.hp>25&&dist(u,b.node(id))<=r);
const secured=(b,id)=>owned(b,id)&&friendlyNear(b,id,65,'infantry').length>0;
function contested(b,id,radius=85){
  const site=b.node(id);
  return b.units(enemy).some(u=>u.hp>25&&u.mode!=='retreat'&&u.role!=='artillery'&&dist(u,site)<radius);
}
function openGate(b,id){
  return secured(b,id)&&(!reinforced(b)||!contested(b,id,70));
}
const numberGoal=(id,label,count,total,unit='')=>({id,label,met:count>=total,value:Math.min(total,Math.floor(count))+' / '+total+unit,ratio:Math.min(1,count/total)});
const yesGoal=(id,label,met,yes='已完成',no='未完成')=>({id,label,met,value:met?yes:no,ratio:met?1:0});
function deploy(b,side,nodeId,counts) {
  const post=nodeId==='west-south'?{x:350,y:475}:b.node(nodeId),members=[];
  for(let n=0;n<sideKinds.length;n++){
    for(let k=0;k<(counts[n]||0);k++){
      const col=members.length%4,row=Math.floor(members.length/4);
      const x=Math.max(26,Math.min(974,post.x+(side===own?-1:1)*(15+row*22+(n===1?45:0))));
      const y=post.y+(col-1.5)*19;
      const u=b.spawn(side,sideKinds[n],x,y);
      if(side===enemy){u.germanPost=nodeId;u.hp=n===1?76:82;u.entrench=.24;u.ammo=n===1?8:0;}
      members.push(u);
    }
  }
  return members;
}
function initialDefenders(mission){
  const posts=new Map();
  const reinforcements=mission===BREST?[['station',3],['lookout',0,0,0,1]]:[];
  for(const [id,...unitCounts] of [...defenders[mission],...reinforcedPosts[mission],...reinforcements]){
    const posted=posts.get(id)||[0,0,0,0];
    unitCounts.forEach((count,i)=>{posted[i]+=count;});
    posts.set(id,posted);
  }
  return posts;
}
function setup(b) {
  if(b.config.sideAction){Actions.setup(b);return;}
  const i=index(b),s=b.s;
  s.germanOperation={revision:b.config.tacticalRevision,seal:0,waves:[],nextWaveAt:i===3?8:75,reports:{north:0,south:0},jobs:{north:0,south:0},recovered:[],delivered:{north:0,south:0},cargo:[],marks:[]};
  if(b.config.terrainRevision)s.germanOperation.terrainRevision=b.config.terrainRevision;
  s.supplies=b.config.startingSupplies;
  s.trenches=[];
  for(const [id,...counts] of playerForces[i])deploy(b,own,id,counts);
  for(const [id,counts] of initialDefenders(i))deploy(b,enemy,id,counts);
  if(i===3){
    for(const id of ['ford','depot']){const n=b.node(id);s.trenches.push({x:n.x,y:n.y,face:0,owner:own});}
  }
  if(i===2||i===5){const n=b.node('station');s.trenches.push({x:n.x,y:n.y,face:Math.PI,owner:enemy});}
  if(i===BREST){
    const courier=b.spawn(own,'cavalry',165,385);
    courier.germanEnvoy=true;
    s.germanOperation.talks='waiting';
  }
  if(i===AMIENS){
    s.spares=85;
    s.germanOperation.parisFallen=false;
    b.spawn(own,'tank',395,230);b.spawn(own,'tank',407,497);
    for(const id of b.config.initialInfantryHouses||[]){
      const house=b.coverSite({id,kind:'house'});
      const guard=closest(house,b.units(own).filter(u=>u.role==='infantry'&&!u.garrison));
      const post={x:house.x,y:house.y};
      Object.assign(guard,post,{target:{...post},garrison:{id,kind:'house',slot:0,...post,arrived:false}});
      b.settleCover(guard);
    }
    const n=b.node('station');
    s.trenches.push({x:n.x,y:n.y,face:Math.PI,owner:enemy});
  }
  if(i===RIGA||i===AMIENS)s.germanOperation.hold=0;
}
function choose(b,id) {
  if(b.config.sideAction){Actions.choose(b,id);return;}
  switch(id){
  case 'north-rail': deploy(b,own,'ford',[1]);b.s.supplies-=10;break;
  case 'mounted': deploy(b,own,'depot',[0,0,0,1]);b.s.supplies+=15;break;
  case 'dispatch-riders': deploy(b,own,'depot',[0,0,0,1]);b.s.supplies-=10;break;
  case 'relief-column': deploy(b,own,'ford',[1]);b.s.supplies+=25;break;
  case 'battery': for(const u of b.units(own).filter(u=>u.role==='artillery'))u.ammo=Math.min(40,u.ammo+8);b.s.supplies-=15;break;
  case 'pioneers': deploy(b,own,'depot',[1,0,1]);break;
  case 'depth': deploy(b,own,'rear',[reinforced(b)?3:2]);b.s.supplies-=reinforced(b)?10:20;break;
  case 'fieldworks':
    for(const id of flanks){const p=b.node(id);b.s.trenches.push({x:p.x,y:p.y,face:0,owner:own});}
    b.s.supplies+=25;break;
  case 'recovery': deploy(b,own,'rear',[0,0,1]);break;
  case 'escort-detail': deploy(b,own,'rear',[2]);b.s.supplies+=20;break;
  case 'railhead': {
    const engineers=b.units(own).filter(u=>u.role==='engineer');
    engineers.forEach((u,i)=>{
      const singleCrossing=!!b.config.terrainRevision,n=b.node(singleCrossing?'ford':i?'depot':'ford');
      u.x=n.x-45;u.y=n.y+(singleCrossing?(i?22:-22):-45);
      b.s.germanOperation.cargo.push(u.id);
    });
    b.s.supplies-=engineers.length*20;
    b.refreshVision();break;
  }
  case 'storm-reserve':deploy(b,own,'rear',[2]);b.s.supplies+=30;break;
  case 'bridgehead':deploy(b,own,'west-south',[0,0,1]);b.s.spares+=20;b.s.supplies-=15;break;
  case 'forward-rail':deploy(b,own,'lookout',[2]);b.s.supplies+=20;break;
  case 'signal-crew':deploy(b,own,'ford',[0,0,1]);b.s.spares+=25;break;
  case 'observation-guns':
    deploy(b,own,'depot',[1]);b.s.supplies-=15;
    for(const gun of b.units(own).filter(u=>u.role==='artillery'))gun.ammo=Math.min(40,gun.ammo+6);
    break;
  case 'truce-escort':deploy(b,own,'ford',[2]);b.s.supplies-=20;break;
  case 'truce-riders':deploy(b,own,'depot',[0,0,0,1]);b.s.supplies+=25;break;
  case 'final-armor':
    b.spawn(own,'tank',304,275);b.spawn(own,'tank',300,473);
    b.s.supplies-=35;break;
  case 'final-depth':deploy(b,own,'rear',[3]);b.s.supplies+=35;break;
  }
}
function event(b,id,message,save=true) {
  const o=b.s.germanOperation;
  if(o.marks.includes(id))return;
  o.marks.push(id);b.log(message);
  if(save)b.checkpoint();
}
function observesSite(b,site){
  const {cell,width}=b.config;
  return b.visible[enemy].has(Math.floor(site.y/cell)*(width/cell)+Math.floor(site.x/cell));
}
function waveTarget(b,seen,ordinal) {
  // Only consider an apparently weak sector if opposing scouts have eyes on it.
  const observed=flanks.filter(id=>observesSite(b,b.node(id)));
  if(observed.length===2){
    const pressure=id=>seen.filter(u=>dist(u,b.node(id))<155).length;
    if(pressure('north')!==pressure('south'))return pressure('north')<pressure('south')?'north':'south';
  }
  if(index(b)===5&&seen.length>=3){
    const mass=seen.filter(u=>u.y<=350).length;
    return mass>seen.length/2?'south':'north';
  }
  return flanks[ordinal%2];
}
function dispatchWave(b,seen) {
  const o=b.s.germanOperation,ordinal=o.waves.length,roles=waveSpecs(index(b),o.revision)[ordinal];
  if(!roles||b.s.t<o.nextWaveAt)return;
  const mission=index(b);
  if(mission===3){
    if(ordinal>0&&!o.waves[ordinal-1].spent)return;
  }else if(mission===AMIENS){
    if(parisOperation(b)&&!o.parisFallen)return;
    if(!ordinal&&!owned(b,'station')||ordinal>0&&!o.waves[ordinal-1].spent)return;
  }else if(!seen.length)return;
  let lane=waveTarget(b,seen,ordinal);
  if(parisOperation(b)&&!ordinal)lane='north';
  if(mission===2||reinforced(b)&&mission===LYS){
    const working=flanks.filter(id=>o.jobs[id]<1);
    if(!working.length)return;
    if(!working.includes(lane))lane=working[0];
  }
  if(mission===RIGA)lane='south';
  const dualAdvance=mission===3&&o.revision>=2&&ordinal===2||mission===AMIENS&&ordinal===1;
  const members=roles.map((role,j)=>{
    const division=reinforced(b)?Math.ceil(roles.length/2):mission===AMIENS?6:4;
    const axis=dualAdvance&&j>=division?flanks.find(id=>id!==lane):lane;
    const y=mission===RIGA?b.node(ordinal===0?'depot':'station').y:b.node(axis).y;
    const entryX=mission===3&&reinforced(b)?912:966;
    const u=b.spawn(enemy,role,entryX-(j%2)*22,y+(j%3-1)*27+Math.floor(j/3)*12);
    u.germanPost=axis;u.hp=index(b)===3?88:83;u.entrench=0;
    if(role==='artillery'&&(mission===3||mission===AMIENS))u.ammo=8;
    if(mission===RIGA)u.germanPost=reinforced(b)&&ordinal===1?'north':'depot';
    return u;
  });
  o.waves.push({lane,ids:members.map(u=>u.id),strength:waveStrength(b,members),spent:false});
  o.nextWaveAt=b.s.t+(mission===3?85:mission===AMIENS?90:reinforced(b)?130:175);
  if(mission===AMIENS)b.checkpoint();
}
function waveStrength(b,units){
  const mission=index(b), excludeSupport=mission===3&&b.s.germanOperation.revision>=2||mission===AMIENS;
  return units.reduce((total,u)=>total+(excludeSupport&&u.role==='artillery'||mission===AMIENS&&u.mode==='retreat'?0:u.hp),0);
}
function supportSommeAdvance(b,u,post){
  const firingLine={x:post.x+178,y:post.y+(post.id==='north'?-32:32)};
  if(b.artilleryTarget(u)||u.ammo<1){u.path=[];u.target=null;u.mode='defend';}
  else if(u.x-firingLine.x>20)b.aiOrder(u,firingLine,'move');
}
function visiblePriority(b,unit,nearby){
  const o=b.s.germanOperation;
  const exposed=nearby.filter(u=>{
    const carries=u.germanEnvoy||o.cargo.includes(u.id)||o.recovered.includes(u.id)||Object.values(o.reports).includes(u.id);
    return carries&&!nearby.some(guard=>guard.role==='infantry'&&guard.hp>25&&dist(guard,u)<55);
  });
  return closest(unit,exposed)||closest(unit,nearby.filter(u=>u.role==='artillery'));
}
function counterOrder(b,u,post,target){
  // Units on a reserve axis converge on several nearby positions, rather than piling onto the same tile.
  const centre=target||post;
  const lateral=((u.id%5)-2)*14;
  const separate={x:Math.max(25,Math.min(975,centre.x+(u.id%2)*14)),y:Math.max(25,Math.min(675,centre.y+lateral))};
  const point=b.config.riverEnabled||!b.passable(separate,u.role)?centre:separate;
  b.aiOrder(u,point,'attack');
}
const michaelFighter=role=>['infantry','cavalry','tank'].includes(role);
const michaelReady=(u,t)=>michaelFighter(u.role)&&u.hp>=43&&u.supply>=.28&&u.mode!=='retreat'&&u.suppressed<=t;
const michaelSites=cfg=>cfg.terrainRevision?[...flanks,'depot']:flanks;
function michaelContacts(seen,site){
  return seen.filter(u=>michaelFighter(u.role)&&dist(u,site)<135).length;
}
function michaelApproach(seen,site){
  return seen.filter(u=>u.role!=='artillery'&&Math.abs(u.y-site.y)<125&&dist(u,site)<225).length;
}
function michaelPosition(b,site,plan,u,atRally=false){
  const rear=b.node('station');
  const slot=plan.ids.indexOf(u.id),depth=Math.floor(slot/5),bias=atRally?.38:0;
  const point={x:Math.min(975,site.x+(rear.x-site.x)*bias+depth*20),
    y:site.y+(rear.y-site.y)*bias+((slot%5)-2)*16};
  return b.passable(point,u.role)?point:atRally?rear:site;
}
function chooseMichaelResponse(b,seen,ready){
  const observed=michaelSites(b.config).map(id=>b.node(id)).filter(site=>observesSite(b,site));
  const defenses=observed.filter(site=>flanks.includes(site.id)&&site.owner!==own).map(site=>{
    const other=b.node(flanks.find(id=>id!==site.id));
    const pressure=michaelApproach(seen,site),garrison=ready.filter(u=>dist(u,site)<90).length;
    const exposed=observesSite(b,other)&&pressure>=3&&pressure>=garrison-1&&pressure>=michaelApproach(seen,other)+3;
    const stretched=ready.length<=9&&pressure>=2&&pressure>garrison;
    return {site,pressure,respond:exposed||stretched};
  });
  const defense=defenses.filter(s=>s.respond&&ready.some(u=>dist(u,s.site)>=90)).sort((a,c)=>c.pressure-a.pressure)[0];
  if(defense&&ready.length>=2){
    return {kind:'concentrate',site:defense.site.id,ids:ready.slice().sort((a,c)=>dist(a,defense.site)-dist(c,defense.site)).map(u=>u.id)};
  }
  const counters=observed.filter(site=>site.owner===own).map(site=>{
    const pressure=michaelContacts(seen,site),otherSites=flanks.filter(id=>id!==site.id).map(id=>b.node(id));
    const guards=otherSites.map(flank=>closest(flank,ready.filter(u=>dist(u,flank)<80)));
    const candidates=ready.filter(u=>!guards.includes(u)&&dist(u,site)>=48&&dist(u,site)<290)
      .sort((a,c)=>dist(a,site)-dist(c,site));
    return {site,pressure,candidates,count:Math.max(3,pressure+2)};
  });
  const counter=counters.filter(s=>s.pressure<=2&&s.candidates.length>=s.count)
    .sort((a,c)=>a.pressure-c.pressure||Number(c.site.id==='depot')-Number(a.site.id==='depot'))[0];
  return counter?{kind:'counter',site:counter.site.id,ids:counter.candidates.slice(0,counter.count).map(u=>u.id)}:null;
}
function michaelResponse(b,seen){
  const {t,germanOperation:o}=b.s;
  const spent=new Set(o.waves.filter(w=>w.spent).flatMap(w=>w.ids));
  const units=b.units(enemy).filter(u=>!spent.has(u.id));
  let response=o.michaelResponse,plan=response?.plan;
  if(!plan&&t>=(response?.nextAt??42)){
    const choice=chooseMichaelResponse(b,seen,units.filter(u=>michaelReady(u,t)));
    if(choice){
      const expiresAt=t+(choice.kind==='counter'?150:230);
      plan={...choice,phase:'rally',readyAt:t+21,expiresAt};
      response={plan,nextAt:expiresAt+65};
      o.michaelResponse=response;
    }
  }
  if(!plan)return [];
  const site=b.node(plan.site);
  const counter=plan.kind==='counter';
  if(!counter){
    for(const u of units)if(michaelReady(u,t)&&!plan.ids.includes(u.id))plan.ids.push(u.id);
  }
  const unitStanding=u=>u.hp>=30&&u.supply>=.18&&u.mode!=='retreat';
  const members=units.filter(u=>plan.ids.includes(u.id)&&unitStanding(u));
  const observed=observesSite(b,site);
  const rallying=plan.phase==='rally';
  const pressure=michaelContacts(seen,site);
  const counterClosed=counter&&observed&&(site.owner!==own||pressure>=members.length);
  const rallyLimit=plan.readyAt+(counter?70:140);
  if(t>=plan.expiresAt||members.length<2||counterClosed||rallying&&t>=rallyLimit){
    delete response.plan;
    for(const u of members){u.path=[];u.target=null;u.mode='defend';}
    return members.map(u=>u.id);
  }
  const staged=members.filter(u=>(dist(u,site)<50||dist(u,michaelPosition(b,site,plan,u,true))<55)&&u.suppressed<=t).length;
  if(rallying&&t>=plan.readyAt&&(!counter||observed)&&staged>=Math.min(3,Math.ceil(members.length/2))){
    plan.phase='engage';
    for(const u of members){u.path=[];u.target=null;}
  }
  for(const u of members){
    if(!counter&&dist(u,site)<43){u.path=[];u.target=null;u.mode='defend';}
    else if(plan.phase==='rally')b.aiOrder(u,michaelPosition(b,site,plan,u,true),'move');
    else b.aiOrder(u,michaelPosition(b,site,plan,u),counter?'attack':'defend');
  }
  return members.map(u=>u.id);
}
function think(b) {
  if(b.config.sideAction){Actions.think(b);return;}
  const o=b.s.germanOperation,seen=b.seen(enemy),i=index(b);
  dispatchWave(b,seen);
  const committed=i===MICHAEL?michaelResponse(b,seen):[];
  if(i===3&&o.revision>=2){
    const observed=b.seen(own);
    if(observed.some(u=>u.role==='artillery'))event(b,'somme-guns','观察哨发现英军野战炮。可用己方炮兵反制，或把预备队转到仍有掩护的接防站。',false);
    const final=o.waves[2];
    if(final&&new Set(observed.filter(u=>final.ids.includes(u.id)).map(u=>u.germanPost)).size===2){
      event(b,'somme-flanks','北、南观察哨均发现英军进攻。请留兵守住接防站与后方联络站。',false);
    }
  }
  if(i===AMIENS){
    const observed=b.seen(own);
    if(o.waves[0]&&observed.some(u=>o.waves[0].ids.includes(u.id)))event(b,'amiens-wave-0','发现英军预备队向外环接点推进。',false);
    if(o.waves[1]&&observed.some(u=>o.waves[1].ids.includes(u.id)))event(b,'amiens-wave-1','第二轮反击已接敌。两翼均可能受压，请留意接点。',false);
  }
  for(const u of b.units(enemy)){
    if(committed.includes(u.id))continue;
    const followupCounter=o.followup?.ids?.includes(u.id);
    const wave=o.waves.find(w=>w.ids.includes(u.id));
    if(parisOperation(b)&&o.parisFallen&&!wave){
      if(u.mode!=='retreat')withdrawFromParis(b,u);
      continue;
    }
    if(followupCounter&&u.mode==='retreat')continue;
    if(wave?.spent){if(u.x<930)b.aiOrder(u,{x:965,y:b.node(u.germanPost||wave.lane).y},'retreat');continue;}
    const post=b.node(u.germanPost||'station');
    const visible=seen.filter(v=>dist(v,u)<(u.role==='cavalry'?205:155));
    const priority=reinforced(b)?visiblePriority(b,u,visible):closest(u,visible.filter(v=>v.role==='artillery'));
    const target=priority||closest(u,visible);
    if(u.hp<27&&i!==3){
      b.aiOrder(u,{x:942,y:post.y},'retreat');continue;
    }
    if(u.role==='artillery'){
      if(target&&dist(u,target)<90)b.aiOrder(u,{x:Math.min(965,u.x+90),y:post.y},'move');
      else if(followupCounter||wave&&(i===3&&o.revision>=2||i===AMIENS))supportSommeAdvance(b,u,post);
      else if(!b.artilleryTarget(u)&&dist(u,post)>115)b.aiOrder(u,{x:Math.min(945,post.x+80),y:post.y},'move');
      continue;
    }
    if(followupCounter||wave){
      const next=i===3&&post.owner===enemy?b.node('rear'):post;
      if(reinforced(b))counterOrder(b,u,next,target);
      else b.aiOrder(u,target||next,'attack');
    }else if(u.role==='cavalry'){
      if(target)b.aiOrder(u,target,'attack');
      else b.patrol(u,[{x:post.x-45,y:post.y},{x:post.x-115,y:post.y+50},post]);
    }else if(target&&dist(u,post)<125)b.aiOrder(u,target,'attack');
    else if(dist(u,post)>38)b.aiOrder(u,post,'defend');
  }
}
function infantryCount(b){return b.units(own).filter(u=>u.role==='infantry').length;}
function updateWaves(b) {
  if(index(b)!==3&&index(b)!==AMIENS)return;
  const o=b.s.germanOperation;
  for(const wave of o.waves){
    if(wave.spent)continue;
    const remaining=b.units(enemy).filter(u=>wave.ids.includes(u.id));
    if(waveStrength(b,remaining)>.40*wave.strength)continue;
    wave.spent=true;
    // Clear old orders even when a group is already standing on its return road.
    for(const u of remaining){u.mode='retreat';u.path=[];u.target=null;b.aiOrder(u,{x:963,y:b.node(u.germanPost||wave.lane).y},'retreat');}
    event(b,'repelled-'+o.waves.indexOf(wave),'观察哨报告，一梯队敌军已退出进攻。');
  }
}
function transferReports(b) {
  const o=b.s.germanOperation,active=b.units(own);
  for(const side of flanks){
    const id=o.reports[side];if(id===-1)continue;
    if(id>0){
      const courier=active.find(u=>u.id===id);
      if(!courier){o.reports[side]=0;b.log(b.node(side).name+'的信使失联，可向原哨所领取备用图件。');}
      else if(dist(courier,b.node('rear'))<=65){o.reports[side]=-1;event(b,'sent-'+side,b.node(side).name+'的图件已送到。');}
    }else if(owned(b,side)){
      const eligible=friendlyNear(b,side,55).filter(u=>u.role!=='artillery'&&!Object.values(o.reports).includes(u.id));
      const courier=eligible.find(u=>u.role==='cavalry')||eligible[0];
      if(courier){o.reports[side]=courier.id;b.log(b.node(side).name+'已交图给'+b.config.roles[courier.role].name+' '+courier.id+'，请返回集团军电报站。');}
    }
  }
}
function workSites(b,dt) {
  const o=b.s.germanOperation,repair=index(b)===4,engineers=b.units(own).filter(u=>u.role==='engineer'&&!u.path.length&&!u.workPaused);
  const duration=repair?20:b.s.choice==='pioneers'?10:15;
  for(const side of flanks){
    const site=b.node(side);
    if(o.jobs[side]>=1)continue;
    if(!repair){
      const impacts=b.s.shots.filter(s=>s.kind==='shell'&&s.side===own&&s.t===b.s.t&&Math.hypot(site.x-s.x,site.y-s.y)<=36);
      o.jobs[side]=Math.min(1,o.jobs[side]+impacts.length/3);
    }
    const safe=!b.seen(own).some(u=>u.mode!=='retreat'&&dist(u,site)<85);
    if(safe&&(!repair||owned(b,side)&&b.s.spares>=20)&&engineers.some(u=>dist(u,site)<=60)){
      o.jobs[side]=Math.min(1,o.jobs[side]+dt/duration);
    }
    if(o.jobs[side]+1e-8<1)continue;
    o.jobs[side]=1;
    if(repair){
      b.s.spares-=20;
      const tank=b.spawn(own,'tank',site.x-15,site.y);
      tank.hp=b.s.choice==='recovery'?85:60;tank.recoveredTank=true;
      o.recovered.push(tank.id);b.s.stats.repairs++;
      event(b,'repaired-'+side,site.name+'的坦克已修好。指挥坦克 '+tank.id+' 返回修配厂。');
    }else event(b,'cut-'+side,site.name+'已停止工作。');
  }
}
function signalPost(b,u){
  return flanks.find(id=>dist(u,b.node(id))<=60&&b.s.germanOperation.jobs[id]<1);
}
function workSignals(b,dt){
  const o=b.s.germanOperation;
  if(flanks.some(id=>o.jobs[id]>=1))return;
  for(const id of flanks){
    const site=b.node(id);
    if(!owned(b,id)||b.s.spares<15||b.seen(own).some(u=>u.mode!=='retreat'&&dist(u,site)<85))continue;
    if(!friendlyNear(b,id,60,'engineer').some(u=>!u.path.length&&!u.workPaused))continue;
    o.jobs[id]=Math.min(1,o.jobs[id]+dt/18);
    if(o.jobs[id]+1e-8<1)continue;
    o.jobs[id]=1;
    b.s.spares-=15;
    o.nextWaveAt=Math.max(o.nextWaveAt,b.s.t+105);
    event(b,'cut-signal-'+id,site.name+'的线路已切断。未出动的援军至少还要等105秒才能集结。');
    return;
  }
}
function updateEnvoy(b){
  const o=b.s.germanOperation,courier=b.units(own).find(u=>u.germanEnvoy);
  const moscow=hasFollowup(BREST,o.revision);
  if(!courier)return;
  if(o.talks==='waiting'){
    const post=flanks.find(id=>secured(b,id)&&dist(courier,b.node(id))<=50);
    if(!post)return;
    o.talks='return';
    event(b,'envoy-signed',(moscow?'铁路侦察队已在':'停战代表团已在')+b.node(post).name+'取得文件，请将它护送回后方。');
  }else if(o.talks==='return'&&dist(courier,b.node('rear'))<=65){
    o.talks='delivered';
    event(b,'envoy-home',moscow?'铁路布防图已送达，司令部正在核对进城线路。':'文件已送交后方；东线停战获准。');
  }
}
function holdFacts(b,id,radius,required){
  const station=b.node(id),hold=b.s.germanOperation.hold;
  const connected=station.owner===own&&b.connected().has(id);
  const infantry=friendlyNear(b,id,radius,'infantry').length;
  return {connected,infantry,ready:connected&&infantry>=required,hold};
}
function parisOperation(b){return index(b)===AMIENS&&b.s.germanOperation.revision>=4;}
function withdrawFromParis(b,u){
  u.mode='retreat';u.path=[];u.target=null;
  b.aiOrder(u,{x:961,y:Math.min(650,b.node(u.germanPost||'station').y+50)},'retreat');
}
function parisFacts(b){
  const o=b.s.germanOperation,capital=holdFacts(b,'station',90,3);
  if(!o.parisFallen)return {
    objectives:[
      yesGoal('capital','控制巴黎铁路枢纽并接通后方',capital.connected),
      numberGoal('garrison','至少三支步兵驻守巴黎枢纽',capital.infantry,3),
      numberGoal('hold','稳住巴黎枢纽',capital.hold,PARIS_HOLD,'秒')
    ],
    stageLabel:capital.ready?'巩固首都枢纽':'争夺巴黎'
  };
  const port=secured(b,'north')&&b.connected().has('north');
  return {
    objectives:[
      yesGoal('capital','保持巴黎枢纽与后方相连',capital.connected),
      yesGoal('channel','步兵控制并接通海峡撤运站',port),
      numberGoal('waves','击退英军远征军两波反击',o.waves.filter(w=>w.spent).length,2)
    ],
    stageLabel:'新军令 · 海峡撤运线'
  };
}
function updateParis(b,dt){
  const s=b.s,o=s.germanOperation;
  if(o.parisFallen){updateWaves(b);return;}
  const capital=holdFacts(b,'station',90,3);
  o.hold=capital.ready&&!contested(b,'station',82)?Math.min(PARIS_HOLD,o.hold+dt):0;
  if(o.hold<PARIS_HOLD||s.t>=b.config.limitSec||!owned(b,'rear')||infantryCount(b)<3)return;
  o.parisFallen=true;
  o.nextWaveAt=s.t+30;
  for(const unit of b.units(enemy))withdrawFromParis(b,unit);
  event(b,'paris-falls','紧急命令：巴黎枢纽失守，法国已接受投降。英军远征军正掩护撤离。保住巴黎补给线，控制海峡撤运站，击退英军反击。');
}
function securedFlank(b){
  return flanks.some(id=>owned(b,id)&&b.connected().has(id));
}
function germanWork(b,u){
  if(u.side!==own||u.role!=='engineer')return false;
  if(index(b)===LYS)return !flanks.some(id=>b.s.germanOperation.jobs[id]>=1)&&!!signalPost(b,u);
  if(![2,4].includes(index(b))||b.s.germanOperation.followup)return false;
  return flanks.some(id=>b.s.germanOperation.jobs[id]<1&&dist(u,b.node(id))<=60);
}
function engineerState(b,u){
  if(!germanWork(b,u)||u.path.length||u.workPaused)return null;
  if(index(b)===LYS){
    const post=signalPost(b,u),site=b.node(post);
    const blocked=!owned(b,post)?'等待控制信号哨':b.s.spares<15?'需要15工程物资':b.seen(own).some(e=>e.mode!=='retreat'&&dist(e,site)<85)?'周边有敌军，工程暂停':'';
    return {label:'切断信号',blocked:!!blocked,reason:blocked,status:blocked||'断线 '+Math.floor(b.s.germanOperation.jobs[post]*100)+'%'};
  }
  const id=flanks.find(k=>dist(u,b.node(k))<=60&&b.s.germanOperation.jobs[k]<1),repair=index(b)===4;
  const blocked=repair&&!owned(b,id)?'等待控制车场':repair&&b.s.spares<20?'需要20工程物资':b.seen(own).some(e=>e.mode!=='retreat'&&dist(e,b.node(id))<85)?'附近有敌军，工程暂停':'';
  return {label:repair?'回收坦克':'切断通信',blocked:!!blocked,reason:blocked,status:blocked||'作业 '+Math.floor(b.s.germanOperation.jobs[id]*100)+'%'};
}
function moveStores(b){
  const o=b.s.germanOperation;
  for(const u of b.units(own).filter(u=>u.role==='engineer')){
    const idx=o.cargo.indexOf(u.id);
    if(idx<0){
      if(b.s.supplies>=20&&dist(u,b.node('rear'))<=85){
        b.s.supplies-=20;o.cargo.push(u.id);b.log('工兵 '+u.id+' 已装一车军需，可以向前线出发。');
      }
      continue;
    }
    const lane=flanks.find(id=>owned(b,id)&&dist(u,b.node(id))<=60&&o.delivered[id]<2);
    if(!lane)continue;
    o.cargo.splice(idx,1);o.delivered[lane]++;
    event(b,'load-'+lane+'-'+o.delivered[lane],b.node(lane).name+'已接收第'+o.delivered[lane]+'车军需。');
  }
}
function startFollowup(b){
  const operation=b.s.germanOperation,mission=index(b);
  if(mission===0){
    operation.followup={kind:'rally-village'};
    event(b,'rally-village','紧急命令：俄军残部正向集结村收缩。保持出口在我军控制中，并占领村内指挥点。');
  }else if(mission===1){
    const lane=waveTarget(b,b.seen(enemy),operation.waves.length);
    const post=b.node(lane);
    const ids=outpostCounterRoles.map((role,i)=>{
      const unit=b.spawn(enemy,role,940+(i%2)*20,post.y+32+Math.floor(i/2)*24);
      unit.germanPost=lane;
      return unit.id;
    });
    operation.followup={kind:'lake-outpost',lane,ids};
    event(b,'lake-outpost','紧急命令：图件已经收到。撤下来的纵队还要经过'+post.name+'。先截住绕湖而来的俄军骑兵，再交接这座前哨。');
  }else if(mission===4){
    operation.followup={kind:'workshop-spares'};
    event(b,'workshop-spares','紧急命令：修配厂已收到缴获战车，但缺少备件。拿下英军运输站，接通后方，再派工兵进站清点备件。');
  }else if(mission===LYS){
    const lane=flanks.find(id=>operation.jobs[id]>=1);
    const ids=lysCounterRoles.map((role,i)=>{
      const post=role==='cavalry'?lane:'station';
      const unit=b.spawn(enemy,role,950+i%2*22,b.node(post).y+(i%4-1.5)*20);
      unit.germanPost=post;
      unit.entrench=0;
      counterOrder(b,unit,b.node(post));
      return unit.id;
    });
    operation.followup={kind:'lys-counter',lane,ids};
    event(b,'lys-counter','中站守军已撤。沿途的通信兵听见东面马蹄声：英军正来夺回走廊，守住中站和断线的哨所！');
  }else if(mission===BREST){
    operation.followup={kind:'moscow-breakthrough'};
    event(b,'moscow-breakthrough','紧急命令：布防图显示两处接应站都能通往莫斯科铁路指挥部。拿下指挥部，保住回程线，并留下两支步兵。');
  }else if(mission===RIGA){
    const depot=b.node('depot');
    const ids=bridgeCounterRoles.map((role,i)=>{
      const unit=b.spawn(enemy,role,944-(i%2)*19,depot.y+52+i*26);
      unit.germanPost='depot';
      unit.entrench=0;
      if(role==='artillery')unit.ammo=7;
      return unit.id;
    });
    operation.followup={kind:'bridge-counter',ids};
    event(b,'bridge-counter','紧急命令：东岸出现新的俄军反击。守住东岸补给站及补给线，击退这支有限兵力。');
  }
}
function counterRemaining(b){
  return b.units(enemy).filter(u=>b.s.germanOperation.followup.ids.includes(u.id)&&u.mode!=='retreat'&&u.hp>25&&(u.role!=='artillery'||u.ammo>0)).length;
}
function withdrawLysCounter(b){
  const operation=b.s.germanOperation;
  if(operation.marks.includes('lys-withdrawal')||counterRemaining(b)>2)return;
  for(const unit of b.units(enemy).filter(unit=>operation.followup.ids.includes(unit.id))){
    unit.mode='retreat';unit.path=[];unit.target=null;
    b.aiOrder(unit,{x:974,y:b.node(unit.germanPost).y},'retreat');
  }
  event(b,'lys-withdrawal','英军停止反扑，残部正在撤回。前沿可以检查走廊是否畅通。',false);
}
function followupFacts(b){
  const {kind,lane}=b.s.germanOperation.followup;
  if(kind==='lys-counter'){
    const relay=lane==='north'?'ford':'depot';
    const corridor=b.connected([['rear',relay],[relay,lane],[lane,'station']]).has('station');
    const station=secured(b,'station')&&!contested(b,'station',75);
    const repelled=b.s.germanOperation.marks.includes('lys-withdrawal');
    return {objectives:[
      yesGoal('line','保持后方经'+b.node(lane).name+'直通中站',corridor,'已接通','道路受阻'),
      yesGoal('command','步兵守住中部指挥站，肃清近敌',station,'已守稳','尚未守稳'),
      yesGoal('counter','击退英军机动预备队',repelled,'反扑已退','反扑进行中')
    ],stageLabel:'接应主力 · 守住走廊'};
  }
  if(kind==='rally-village'){
    const gates=flanks.filter(id=>owned(b,id)).length;
    const village=secured(b,'station')&&!contested(b,'station',75);
    return {
      objectives:[numberGoal('exits','保住两处出口',gates,2),yesGoal('rally','步兵占领俄军集结村',village,'已占领','村内有敌军或尚未留守')],
      stageLabel:'新军令 · 占领集结村'
    };
  }
  if(kind==='lake-outpost'){
    const remaining=counterRemaining(b),post=b.node(lane);
    const held=secured(b,lane)&&b.connected().has(lane)&&!contested(b,lane,75);
    return {
      objectives:[yesGoal('outpost','留步兵守住'+post.name+'并连通后方',held),yesGoal('riders','击退绕湖分队',remaining===0,'敌军已撤','仍有威胁 '+remaining+' 支')],
      stageLabel:'新军令 · 接应撤退纵队'
    };
  }
  if(kind==='workshop-spares'){
    const ready=secured(b,'station')&&b.connected().has('station')&&!contested(b,'station',85);
    const engineers=friendlyNear(b,'station',60,'engineer');
    return {
      objectives:[yesGoal('transport-hub','步兵占领并接通英军运输站',ready),yesGoal('spare-parts','工兵进站清点战车备件',ready&&engineers.some(u=>!u.path.length),'备件取得','等待工兵停驻')],
      stageLabel:'新军令 · 缴获战车备件'
    };
  }
  if(kind==='moscow-breakthrough'){
    const state=holdFacts(b,'station',85,2);
    return {
      objectives:[yesGoal('moscow-rail','控制莫斯科铁路指挥部并连通后方',state.connected&&!contested(b,'station',90)),numberGoal('moscow-garrison','在指挥部留下两支步兵',state.infantry,2)],
      stageLabel:'新军令 · 夺取莫斯科'
    };
  }
  const state=holdFacts(b,'depot',78,2),remaining=counterRemaining(b);
  return {
    objectives:[
      yesGoal('bridgehead','保持东岸补给线',state.connected),
      numberGoal('garrison','两支步兵驻守东岸站',state.infantry,2),
      yesGoal('repel','击退东岸反击',remaining===0,'敌军已撤','仍有威胁 '+remaining+' 支')
    ],
    stageLabel:'新军令 · 抵御东岸反击'
  };
}
function battleFacts(b){
  const s=b.s,o=s.germanOperation,i=index(b);
  if(parisOperation(b))return parisFacts(b);
  if(o.followup)return followupFacts(b);
  let objectives,stageLabel;
  if(i===0){
    const gates=flanks.filter(id=>openGate(b,id)).length;
    objectives=[numberGoal('exits','两处出口分别留守步兵',gates,2),numberGoal('seal','同时封锁两翼',o.seal,30,'秒')];
    stageLabel=gates===2?'收紧包围圈':gates===1?'另一翼尚未合拢':'两翼展开';
  }else if(i===1){
    objectives=flanks.map(id=>{
      const state=o.reports[id],label=b.node(id).name+'图件';
      return {id,label,met:state===-1,value:state===-1?'已送达':state===0?'待接应':(b.config.roles[s.units.find(u=>u.id===state)?.role]?.name||'信使')+' '+state+' 携带',ratio:state===-1?1:state>0?.5:0};
    });
    stageLabel=Object.values(o.reports).some(Boolean)?'护送图件':'恢复联络';
  }else if(i===2){
    objectives=[...flanks.map(id=>numberGoal(id,b.node(id).name+'失效',100*o.jobs[id],100,'%')),yesGoal('road','步兵控制中央公路站',secured(b,'station'))];
    stageLabel=flanks.every(id=>o.jobs[id]===1)?'打开公路':'切断通信';
  }else if(i===3){
    const routed=o.waves.filter(w=>w.spent).length;
    objectives=[numberGoal('waves','击退三个进攻梯队',routed,3),yesGoal('depth','步兵守住至少一座接防站',flanks.some(id=>secured(b,id)))];
    stageLabel=routed===0?'接敌与接防':'二线防御';
  }else if(i===4){
    const returned=b.units(own).find(u=>o.recovered.includes(u.id)&&dist(u,b.node('rear'))<=70);
    objectives=[yesGoal('recover','修好一辆搁浅坦克',o.recovered.length>0,'已修复',flanks.map(id=>Math.floor(100*o.jobs[id])+'%').join(' / ')),yesGoal('return','把缴获坦克开回修配厂',!!returned,'已归队',o.recovered.length?'等待坦克归队':'等待修复')];
    stageLabel=o.recovered.length?'护送坦克':'争夺回收点';
  }else if(i===5){
    const connected=b.connected();
    const choices=flanks.map(id=>({id,loads:o.delivered[id],count:friendlyNear(b,id,85,'infantry').length,open:owned(b,id)&&connected.has(id)}));
    choices.sort((a,c)=>c.loads-a.loads||Number(c.open)-Number(a.open)||c.count-a.count);
    const lane=choices.find(a=>a.loads>=2&&a.open&&a.count>=3)||choices[0];
    const cargo=b.units(own).filter(u=>o.cargo.includes(u.id)).map(u=>u.id);
    objectives=[numberGoal('freight','同一终点接收两车军需',lane.loads,2),yesGoal('line','该终点连通后方',lane.open,'已连通','未连通'),numberGoal('force','该处展开三支步兵',lane.count,3)];
    stageLabel=lane.loads?b.node(lane.id).name+' · 巩固战果':'前锋与军需 · '+(cargo.length?'载货工兵 '+cargo.join('、'):'工兵可回后方装载');
  }
  else if(i===RIGA){
    const state=holdFacts(b,'depot',78,2);
    objectives=[yesGoal('bridgehead','控制且连通东岸补给站',state.connected),numberGoal('garrison','两支步兵驻守东岸站',state.infantry,2),numberGoal('hold','保持桥头条件',state.hold,45,'秒')];
    stageLabel=state.ready?(reinforced(b)&&contested(b,'depot',92)?'东岸站附近仍在交战':'巩固桥头'):'侦察渡口';
  }else if(i===LYS){
    const cut=flanks.find(id=>o.jobs[id]>=1);
    const live=!!cut&&owned(b,cut);
    const station=secured(b,'station')&&b.connected().has('station');
    objectives=[yesGoal('signals','切断并控制任一信号哨',live,cut?b.node(cut).name:'已切断',cut?'哨所失守':flanks.map(id=>Math.floor(o.jobs[id]*100)+'%').join(' / ')),yesGoal('command','步兵控制并接通中部指挥站',station)];
    stageLabel=cut?'控制指挥站':'从侧翼逼近';
  }else if(i===BREST){
    const reached=o.talks!=='waiting',delivered=o.talks==='delivered';
    const moscow=hasFollowup(BREST,o.revision);
    objectives=[yesGoal('signature',moscow?'在任一接应站取得铁路布防图':'在任一接引站取得停战文件',reached,'文件已取得',moscow?'尚未接应':'尚未签署'),yesGoal('evac',moscow?'侦察队带图件回到后方':'代表团带文件回到后方',delivered,'已返回','尚未返回')];
    stageLabel=moscow?(reached?'掩护侦察队返程':'侦察铁路接应点'):(reached?'护送代表团返程':'押运代表团赴会');
  }else if(i===AMIENS){
    const state=holdFacts(b,'station',90,3),waves=o.waves.filter(w=>w.spent).length,flank=securedFlank(b);
    objectives=[yesGoal('rail','控制转运站与一处连通侧翼',state.connected&&flank),numberGoal('garrison','转运站附近至少三支步兵',state.infantry,3),numberGoal('waves','击退两波盟军反击',waves,2),numberGoal('hold','反击后巩固转运线',state.hold,70,'秒')];
    stageLabel=waves===2?'巩固转运线':o.waves.length?'击退反击':'打通转运线';
  }
  return {objectives,stageLabel};
}
function materialFailure(b){
  const o=b.s.germanOperation,i=index(b);
  if(i===4){
    if(o.followup)return b.units(own).some(u=>u.role==='engineer')?'':'保全至少一支工兵以清点备件';
    if(b.units(own).some(u=>o.recovered.includes(u.id)))return '';
    if(o.recovered.length===2)return '两辆已修复的坦克均已损失';
    if(!b.units(own).some(u=>u.role==='engineer'))return '保全至少一支工兵以修复坦克';
    if(b.s.spares<20)return '剩余工程物资不足20，无法回收坦克';
  }
  if(i===5){
    const delivered=Math.max(o.delivered.north,o.delivered.south);
    if(delivered>=2)return '';
    const haulers=b.units(own).filter(u=>u.role==='engineer');
    if(!haulers.length)return '交足两车前保全至少一支运输工兵';
    const loaded=haulers.filter(u=>o.cargo.includes(u.id)).length;
    if(delivered+loaded+Math.floor(b.s.supplies/20)<2)return '剩余军需及在途货物不足以向同一终点交足两车';
  }
  if(i===LYS&&!flanks.some(id=>o.jobs[id]>=1)){
    if(!b.units(own).some(u=>u.role==='engineer'))return '切断信号前须保留一支工兵';
    if(b.s.spares<15)return '工程物资不足15，无法切断信号';
  }
  if(i===BREST&&o.talks!=='delivered'&&!b.units(own).some(u=>u.germanEnvoy))return hasFollowup(BREST,o.revision)?'铁路侦察队失联':'停战代表团失联';
  return '';
}
function minimumInfantry(i){return i===5||i===AMIENS?3:2;}
function status(b){
  if(b.config.sideAction)return Actions.status(b);
  const s=b.s,o=s.germanOperation,i=index(b),result=battleFacts(b),min=minimumInfantry(i);
  const failures=result.objectives.filter(v=>!v.met).map(v=>v.label);
  if(!owned(b,'rear'))failures.push('保住后方');
  if(infantryCount(b)<min)failures.push('保留'+min+'支步兵');
  if(s.t>=b.config.limitSec)failures.push('在'+limits[i]+'分钟内完成任务');
  const exhausted=materialFailure(b);
  if(exhausted)failures.push(exhausted);
  const requirementsLabel=o.followup?.kind==='workshop-spares'?'保住后方、两支步兵和至少一支清点备件的工兵。':o.followup?.kind==='moscow-breakthrough'?'保住后方及两支步兵。':b.config.requirementsLabel;
  return {...result,stageLabel:s.phase==='won'?'行动完成':s.phase==='lost'?'行动结束':s.phase==='briefing'?'战前部署':result.stageLabel,failures,requirementsLabel,optionalObjectives:[]};
}
function tick(b,dt) {
  if(b.config.sideAction){Actions.tick(b,dt);return;}
  const s=b.s,o=s.germanOperation,i=index(b);
  if(i===0&&!o.followup){
    const sealed=flanks.every(id=>openGate(b,id));
    o.seal=sealed?Math.min(30,o.seal+dt):0;
    if(o.seal>0)event(b,'closing','两翼已经会合，出口守军须坚持到合围完成。');
  }
  else if(i===1)transferReports(b);
  else if(i===2||i===4&&!o.followup)workSites(b,dt);
  else if(i===3)updateWaves(b);
  else if(i===5)moveStores(b);
  else if(i===LYS){
    if(o.followup)withdrawLysCounter(b);
    else workSignals(b,dt);
  }
  else if(i===BREST)updateEnvoy(b);
  else if(parisOperation(b))updateParis(b,dt);
  else if(i===RIGA&&!o.followup||i===AMIENS){
    if(i===AMIENS)updateWaves(b);
    const riga=i===RIGA;
    const field=holdFacts(b,riga?'depot':'station',riga?78:90,riga?2:3);
    const quiet=!riga||!reinforced(b)||!contested(b,'depot',92);
    const ready=field.ready&&quiet&&(riga||securedFlank(b)&&o.waves.filter(w=>w.spent).length===2);
    o.hold=ready?Math.min(riga?45:70,o.hold+dt):0;
  }
  const minimum=minimumInfantry(i);
  if(!owned(b,'rear')||infantryCount(b)<minimum||materialFailure(b)){b.finish(false);return;}
  if(battleFacts(b).objectives.every(v=>v.met)){
    if(hasFollowup(i,o.revision)&&!o.followup)startFollowup(b);
    else b.finish(true);
  }else if(s.t>=b.config.limitSec)b.finish(false);
}
function validate(s,cfg){
  for(const name of Object.keys(eastOperations)){
    if(s[name]!==undefined&&cfg.eastMission!==name)throw Error('东线行动与所选战场不符');
  }
  if(cfg.eastMission){
    if(s.germanOperation!==undefined||s.germanAction!==undefined)throw Error('东线任务记录混入其他行动');
    eastOperations[cfg.eastMission].validate(s,cfg);return;
  }
  if(cfg.sideAction){Actions.validate(s,cfg);return;}
  if(s.germanAction!==undefined)throw Error('德国任务与所选战场不符');
  const o=s.germanOperation,i=cfg.operationIndex;
  const fail=()=>{throw Error('德国战役任务记录无效');};
  const number=(x,max)=>Number.isFinite(x)&&x>=0&&x<=max;
  const values=(v,p)=>v&&Object.keys(v).length===2&&flanks.every(k=>p(v[k]));
  const unit=(id,side,role)=>s.units.some(u=>u.id===id&&u.side===side&&(!role||u.role===role));
  if(!o||!([1,3,operationRevision].includes(o.revision)||i===3&&o.revision===2||i===LYS&&o.revision===lysRevision||fieldGunWaves[i]&&o.revision===fieldGunRevision))fail();
  if(o.terrainRevision!==undefined&&(o.revision<4||!cfg.terrainRevision||o.terrainRevision!==cfg.terrainRevision))fail();
  const specs=waveSpecs(i,o.revision);
  if(!number(o.seal,30)||!number(o.nextWaveAt,10000)||!Array.isArray(o.waves)||o.waves.length>specs.length||!Array.isArray(o.marks)||o.marks.some(m=>typeof m!=='string')||!values(o.jobs,v=>number(v,1))||!values(o.delivered,v=>Number.isInteger(v)&&number(v,2))||!values(o.reports,v=>v===0||v===-1||unit(v,own)))fail();
  for(const [idx,w] of o.waves.entries())if(!w||!flanks.includes(w.lane)||typeof w.spent!=='boolean'||!number(w.strength,100*specs[idx].length)||!Array.isArray(w.ids)||w.ids.length!==specs[idx].length||w.ids.some(id=>!unit(id,enemy)))fail();
  for(const [list,role] of [[o.recovered,'tank'],[o.cargo,'engineer']])if(!Array.isArray(list)||new Set(list).size!==list.length||list.some(id=>!unit(id,own,role)))fail();
  if(o.michaelResponse!==undefined){
    const response=o.michaelResponse;
    if(i!==MICHAEL||!response||typeof response!=='object'||!number(response.nextAt,10000))fail();
    const plan=response.plan;
    if(plan!==undefined){
      if(!plan||!['concentrate','counter'].includes(plan.kind)||!['rally','engage'].includes(plan.phase)||
        !(plan.kind==='counter'?michaelSites(cfg):flanks).includes(plan.site)||
        !number(plan.readyAt,10000)||!number(plan.expiresAt,10000)||plan.readyAt>=plan.expiresAt||plan.expiresAt>=response.nextAt||
        !Array.isArray(plan.ids)||plan.ids.length<2||plan.kind==='counter'&&plan.ids.length>4||new Set(plan.ids).size!==plan.ids.length||
        plan.ids.some(id=>!s.units.some(u=>u.id===id&&u.side===enemy&&michaelFighter(u.role))))fail();
    }
  }
  const paris=i===AMIENS&&o.revision>=4;
  if(i===RIGA||i===AMIENS){if(!number(o.hold,i===RIGA?45:paris?PARIS_HOLD:70))fail();}
  else if(o.hold!==undefined)fail();
  if(paris){
    if(typeof o.parisFallen!=='boolean'||(o.parisFallen?(o.hold!==PARIS_HOLD||!o.marks.includes('paris-falls')):o.waves.length||o.marks.includes('paris-falls')))fail();
  }else if(o.parisFallen!==undefined)fail();
  const envoys=s.units.filter(u=>u.germanEnvoy);
  if(i===BREST){
    if(!['waiting','return','delivered'].includes(o.talks)||envoys.length!==1||envoys[0].side!==own||envoys[0].role!=='cavalry')fail();
  }else if(o.talks!==undefined||envoys.length)fail();
  const followup=o.followup;
  if(followup!==undefined){
    if(!followup||!hasFollowup(i,o.revision))fail();
    const validCounter=roles=>Array.isArray(followup.ids)&&followup.ids.length===roles.length
      &&new Set(followup.ids).size===roles.length&&followup.ids.every((id,idx)=>unit(id,enemy,roles[idx]));
    if(i===0&&(followup.kind!=='rally-village'||o.seal!==30))fail();
    if(i===1&&(followup.kind!=='lake-outpost'||!flanks.includes(followup.lane)||!flanks.every(lane=>o.reports[lane]===-1)||!validCounter(outpostCounterRoles)))fail();
    if(i===4&&(followup.kind!=='workshop-spares'||!o.recovered.length))fail();
    if(i===LYS&&(followup.kind!=='lys-counter'||!flanks.includes(followup.lane)||o.jobs[followup.lane]!==1||!validCounter(lysCounterRoles)||!o.marks.includes('lys-counter')))fail();
    if(i===BREST&&(followup.kind!=='moscow-breakthrough'||o.talks!=='delivered'))fail();
    if(i===RIGA&&(followup.kind!=='bridge-counter'||o.hold!==45||!validCounter(bridgeCounterRoles)))fail();
  }
  if(o.recovered.length>2||s.units.some(u=>u.germanPost&&!keys.includes(u.germanPost)))fail();
}
function outcomeForVictory(b){
  if(b.config.sideAction||b.config.eastMission)return undefined;
  const operation=b.s.germanOperation;
  if(!battleFacts(b).objectives.every(goal=>goal.met))return;
  if(operation.followup?.kind==='moscow-breakthrough')return 'moscow-settlement';
  if(operation.parisFallen)return 'paris-channel';
}
function parisAssessment(b){
  const units=b.units(own),survivors=units.length,lost=b.s.losses[own],roads=b.connected();
  const strength=survivors?units.reduce((hp,u)=>hp+u.hp,0)/survivors:0;
  const supplied=units.filter(unit=>b.supplied(unit,roads)).length;
  const preservation=Math.max(0,20-3*lost);
  const readiness=Math.round(15*strength/100);
  const logistics=survivors?Math.round(5*supplied/survivors):0;
  return {survivors,lost,strength:Math.round(strength),supplied,preservation,readiness,logistics,
    total:60+preservation+readiness+logistics};
}
function score(b){
  if(b.isParisFinale())return parisAssessment(b).total;
  if(b.config.sideAction)return Actions.score(b);
  const survivors=b.units(own);
  const averageDamage=survivors.reduce((damage,u)=>damage+100-u.hp,0)/Math.max(1,survivors.length);
  return Math.max(60,100-8*b.s.losses[own]-Math.round(averageDamage/10));
}
return {createScenarios,scenarioConfig,eastOperations,setup,choose,think,tick,status,validate,outcomeForVictory,parisAssessment,score,engineer:germanWork,engineerState};
});
