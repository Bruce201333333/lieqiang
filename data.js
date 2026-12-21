/* Original, deliberately simplified 1914 scenario. Coordinates approximate the European theatre. */
(function(root){
const countries={
 DE:{name:'德意志帝国',short:'德国',en:'GERMAN EMPIRE',color:'#899584',accent:'#334b3d',flag:'de',capital:'berlin',leader:'威廉二世',faction:'central',industry:48,manpower:820,ships:32,planes:14,stability:78,pp:120,doctrine:'总参谋部',desc:'欧洲大陆的工业巨人。以精锐陆军打开局面，避免陷入两线消耗。',bonus:'陆军攻击 +10%',attack:1.1},
 GB:{name:'大英帝国',short:'英国',en:'BRITISH EMPIRE',color:'#b1a08c',accent:'#8a6452',flag:'gb',capital:'london',leader:'乔治五世',faction:'entente',industry:45,manpower:620,ships:52,planes:12,stability:85,pp:120,doctrine:'海上霸权',desc:'以皇家海军控制航路，保护盟友，并从海岸开辟新的战线。',bonus:'海军战力 +25%',navy:1.25},
 FR:{name:'法兰西共和国',short:'法国',en:'FRENCH REPUBLIC',color:'#9caeb5',accent:'#436677',flag:'fr',capital:'paris',leader:'雷蒙·普恩加莱',faction:'entente',industry:37,manpower:680,ships:22,planes:18,stability:75,pp:120,doctrine:'保卫祖国',desc:'守住巴黎与东北防线。以火炮和航空兵支援反攻，收复失地。',bonus:'本土防御 +15%',defense:1.15},
 RU:{name:'俄罗斯帝国',short:'俄国',en:'RUSSIAN EMPIRE',color:'#b2b69b',accent:'#717a4b',flag:'ru',capital:'moscow',leader:'尼古拉二世',faction:'entente',industry:34,manpower:1600,ships:18,planes:10,stability:61,pp:120,doctrine:'纵深动员',desc:'拥有广阔国土与充足兵员。改善工业和补给，让数量转化为优势。',bonus:'每月人力补充 +40%',recruit:1.4},
 AH:{name:'奥匈帝国',short:'奥匈',en:'AUSTRIA-HUNGARY',color:'#c2ae83',accent:'#8c7445',flag:'ah',capital:'vienna',leader:'弗朗茨·约瑟夫一世',faction:'central',industry:29,manpower:700,ships:14,planes:8,stability:58,pp:120,doctrine:'多瑙河之盾',desc:'多民族帝国面临巴尔干危机。稳住国内，协调德军，掌控南方。',bonus:'国策速度 +15%',focus:1.15},
 OT:{name:'奥斯曼帝国',short:'奥斯曼',en:'OTTOMAN EMPIRE',color:'#b5a19a',accent:'#865f58',flag:'ot',capital:'constantinople',leader:'穆罕默德五世',faction:null,industry:20,manpower:650,ships:10,planes:4,stability:62,pp:120,doctrine:'海峡守卫',desc:'扼守欧亚通道。通过外交选择阵营，以海峡和山地抵消工业劣势。',bonus:'本土防御 +15%',defense:1.15},
 IT:{name:'意大利王国',short:'意大利',en:'KINGDOM OF ITALY',color:'#9fa88a',accent:'#626f43',flag:'it',capital:'rome',leader:'维托里奥·埃马努埃莱三世',faction:null,industry:26,manpower:560,ships:20,planes:8,stability:72,pp:120,doctrine:'地中海雄心',desc:'在两大阵营间寻找机会。建设舰队，在阿尔卑斯与地中海争取优势。',bonus:'民用建设速度 +20%',build:1.2},
 BE:{name:'比利时王国',short:'比利时',color:'#c1b997',flag:'be',capital:'belgium',industry:9,manpower:110,ships:1,planes:2,stability:80,pp:50},
 NL:{name:'荷兰王国',short:'荷兰',color:'#c8b08d',flag:'nl',capital:'netherlands',industry:10,manpower:140,ships:4,planes:2,stability:80,pp:50},
 ES:{name:'西班牙王国',short:'西班牙',color:'#bdad8a',flag:'es',capital:'madrid',industry:15,manpower:300,ships:8,planes:3,stability:75,pp:50},
 PT:{name:'葡萄牙共和国',short:'葡萄牙',color:'#99a496',flag:'pt',capital:'portugal',industry:6,manpower:100,ships:3,planes:1,stability:70,pp:50},
 CH:{name:'瑞士联邦',short:'瑞士',color:'#c8c2a8',flag:'ch',capital:'swiss',industry:6,manpower:100,ships:0,planes:1,stability:95,pp:50},
 DK:{name:'丹麦王国',short:'丹麦',color:'#b6b49a',flag:'dk',capital:'denmark',industry:5,manpower:80,ships:3,planes:1,stability:85,pp:50},
 NO:{name:'挪威王国',short:'挪威',color:'#b2bba9',flag:'no',capital:'norway',industry:5,manpower:80,ships:3,planes:1,stability:85,pp:50},
 SE:{name:'瑞典王国',short:'瑞典',color:'#b3bba2',flag:'se',capital:'sweden',industry:10,manpower:160,ships:6,planes:2,stability:85,pp:50},
 RO:{name:'罗马尼亚王国',short:'罗马尼亚',color:'#c0b98d',flag:'ro',capital:'romania',industry:8,manpower:240,ships:1,planes:2,stability:70,pp:50},
 RS:{name:'塞尔维亚王国',short:'塞尔维亚',color:'#aa9c9b',flag:'rs',capital:'serbia',industry:6,manpower:180,ships:0,planes:1,stability:72,pp:50},
 BG:{name:'保加利亚王国',short:'保加利亚',color:'#a8af97',flag:'bg',capital:'bulgaria',industry:6,manpower:160,ships:1,planes:1,stability:74,pp:50},
 GR:{name:'希腊王国',short:'希腊',color:'#9caaa7',flag:'gr',capital:'greece',industry:6,manpower:140,ships:5,planes:1,stability:75,pp:50},
 AL:{name:'阿尔巴尼亚',short:'阿尔巴尼亚',color:'#b3a593',flag:'al',capital:'albania',industry:3,manpower:70,ships:0,planes:0,stability:60,pp:50}
};
// [id, name, owner, polygon in lon/lat, label, terrain, industry, coastal sea, neighbours]
const raw=[
['scotland','苏格兰','GB',[[-6,56],[-5.5,58],[-3,58.8],[-1.5,57.5],[-3,56],[-2,55],[-4.5,55]],[-4.1,57], 'hills',3,'north','england'],
['england','英格兰北部','GB',[[-4.5,55],[-2,55],[-.5,54],[-.3,53],[-1.8,52.5],[-4.5,52],[-5,53],[-3.5,53.5]],[-2.5,53.7],'plains',5,'north','london'],
['london','英格兰南部','GB',[[-4.5,52],[-1.8,52.5],[-.3,53],[1.6,52.7],[1.8,51.2],[.5,50.7],[-2.5,50.5],[-5.5,50],[-5,51]],[-1.2,51.5],'urban',7,'channel',''],
['ireland','爱尔兰','GB',[[-10,51.5],[-10.5,53],[-9.5,54.4],[-7.5,55.3],[-6,55],[-5.5,54],[-6,52],[-7.5,51.5]],[-8,53.3],'plains',2,'atlantic',''],
['brittany','布列塔尼','FR',[[-5,48.5],[-2,48.7],[-1.5,47.5],[-2,46.5],[-4.5,47.8]],[-3,48],'plains',2,'channel','normandy bordeaux'],
['normandy','诺曼底','FR',[[-2,48.7],[-1.8,49.7],[0,49.4],[1.6,50.2],[2.5,50.8],[3,50.8],[3,49.3],[1.6,48.2],[-1.5,47.5]],[-.2,49],'plains',3,'channel','paris'],
['paris','法兰西岛','FR',[[3,50.8],[4.4,50],[4.8,49],[4.5,47.5],[1.6,47],[1.6,48.2],[3,49.3]],[2.8,48.5],'urban',6,null,'lorraine lyon bordeaux'],
['lorraine','洛林','FR',[[4.4,50],[6,49.5],[7.5,48.5],[7.6,47.6],[6,46.5],[4.5,47.5],[4.8,49]],[5.8,48.3],'forest',4,null,'rhineland bavaria lyon'],
['bordeaux','阿基坦','FR',[[-2,46.5],[-1.5,47.5],[1.6,48.2],[1.6,47],[2,44.5],[1,42.7],[-1.8,43.4],[-1.2,45.5]],[-.1,45.4],'plains',3,'atlantic','lyon marseille madrid'],
['lyon','罗讷','FR',[[1.6,47],[4.5,47.5],[6,46.5],[7.2,45],[6.8,44.5],[4.5,44],[2,44.5]],[4.5,45.8],'hills',3,null,'marseille swiss piedmont'],
['marseille','普罗旺斯','FR',[[2,44.5],[4.5,44],[6.8,44.5],[7.6,43.8],[6,43],[3,43.2],[3.2,42.4],[1,42.7]],[4.5,43.6],'hills',3,'med','barcelona piedmont'],
['rhineland','莱茵兰','DE',[[6,51.7],[8.3,51.5],[8.5,49.4],[7.5,48.5],[6,49.5],[5.8,50.8]],[7.1,50.4],'urban',7,null,'westphalia bavaria belgium'],
['westphalia','威斯特法伦','DE',[[6,51.7],[6.8,53.5],[8.5,53.5],[9.5,52.8],[8.3,51.5]],[7.8,52.5],'urban',8,'north','hannover netherlands'],
['hannover','汉诺威','DE',[[6.8,53.5],[8.6,54],[9,54.8],[10,54.8],[10.6,53.6],[11.5,53.7],[11.5,51.5],[8.3,51.5],[9.5,52.8],[8.5,53.5]],[10,53],'plains',5,'north','berlin pomerania bavaria denmark'],
['berlin','勃兰登堡','DE',[[11.5,53.7],[14.6,53.4],[16,52.5],[16,51.5],[11.5,51.5]],[13.4,52.5],'urban',7,null,'pomerania silesia bavaria'],
['pomerania','波美拉尼亚','DE',[[11.5,53.7],[10.6,53.6],[10,54.8],[13,54.5],[14.2,54],[16.5,54.8],[18.5,54.5],[18.5,53.5],[16,52.5],[14.6,53.4]],[15.5,53.8],'plains',3,'baltic','prussia silesia'],
['silesia','西里西亚','DE',[[11.5,51.5],[16,51.5],[18.5,53.5],[18.5,51],[19,50.5],[17,49.5],[15,50.5],[12.5,50.2]],[16.4,51],'hills',5,null,'prussia warsaw bohemia galicia bavaria'],
['prussia','东普鲁士','DE',[[18.5,54.5],[20,55.2],[21.2,55.3],[22.8,54.6],[22.8,53.5],[18.5,53.5]],[20.8,54.4],'forest',3,'baltic','warsaw minsk'],
['bavaria','巴伐利亚','DE',[[8.3,51.5],[11.5,51.5],[12.5,50.2],[13.8,48.6],[13,47.6],[10.4,47.4],[7.6,47.6],[7.5,48.5],[8.5,49.4]],[10.5,49],'hills',5,null,'bohemia vienna swiss'],
['bohemia','波希米亚','AH',[[12.5,50.2],[15,50.5],[17,49.5],[17,48],[13.8,48.6]],[15.1,49.3],'hills',5,null,'vienna hungary galicia'],
['vienna','奥地利','AH',[[13.8,48.6],[17,48],[16.5,46.5],[13.5,46],[10.4,46.5],[10.4,47.4],[13,47.6]],[14.5,47.3],'mountains',5,null,'hungary trieste piedmont'],
['hungary','匈牙利','AH',[[17,49.5],[19,49.5],[23,48],[24,47],[22,45],[19,45],[16.5,46.5],[17,48]],[19.6,47.1],'plains',4,null,'galicia bosnia serbia romania trieste'],
['galicia','加利西亚','AH',[[17,49.5],[19,50.5],[22.5,50.6],[25.5,49.2],[26.5,48],[24,47],[23,48],[19,49.5]],[22.5,49.1],'hills',3,null,'warsaw kiev romania'],
['trieste','的里雅斯特','AH',[[10.4,46.5],[13.5,46],[16.5,46.5],[19,45],[16.5,44.5],[15,43],[13.5,45],[12.5,45.5]],[14.5,45.2],'mountains',3,'med','piedmont bosnia'],
['bosnia','波斯尼亚','AH',[[16.5,44.5],[19,45],[19.5,43],[18.5,42.3],[17,42.8],[15,43]],[17.5,43.8],'mountains',2,'med','serbia albania'],
['warsaw','波兰','RU',[[18.5,53.5],[22.8,53.5],[24.5,52],[24.5,50.4],[22.5,50.6],[19,50.5],[18.5,51]],[21.3,52],'plains',4,null,'minsk kiev'],
['minsk','白俄罗斯','RU',[[22.8,54.6],[21.2,55.3],[22,57],[24,57.5],[27,57],[31,55.5],[31,52],[24.5,52],[22.8,53.5]],[26.5,54.7],'forest',3,'baltic','petrograd moscow kiev'],
['petrograd','彼得格勒','RU',[[22,57],[23,59],[27,59.5],[28,60],[25,60],[23,59.8],[21,60.5],[21,63],[24,65.5],[28,69],[33,69.5],[38,67],[41,63],[35,59],[35,56],[31,55.5],[27,57],[24,57.5]],[30,60.2],'forest',5,'baltic','moscow sweden'],
['moscow','莫斯科','RU',[[31,55.5],[35,56],[35,59],[41,63],[49,61],[49,50],[40,50],[34,51],[31,52]],[38,55.7],'urban',7,null,'kiev odessa caucasus'],
['kiev','乌克兰','RU',[[24.5,52],[31,52],[34,51],[35,48],[30,46.3],[28,46.5],[26.5,48],[25.5,49.2],[22.5,50.6],[24.5,50.4]],[29,49.5],'plains',4,null,'odessa romania'],
['odessa','黑海沿岸','RU',[[34,51],[40,50],[42,48],[40,46],[37,45],[36,45.3],[36,44.5],[34,44.4],[33.5,45.8],[30,46.3],[35,48]],[36.8,47.7],'plains',3,'black','caucasus'],
['caucasus','高加索','RU',[[40,46],[42,48],[49,50],[49,41],[45,39.8],[41.5,41.5],[39,43],[37,45]],[44.5,43.7],'mountains',2,'black','anatolia'],
['piedmont','意大利北部','IT',[[7.2,45],[6,46.5],[7.6,47.6],[10.4,47.4],[10.4,46.5],[12.5,45.5],[13.5,45],[12.5,44.5],[12,43.5],[10,44],[9,44],[7.6,43.8],[6.8,44.5]],[9.8,45.5],'mountains',6,'med','rome swiss'],
['rome','意大利中部','IT',[[9,44],[10,44],[12,43.5],[13.5,42.8],[14,41.5],[13,41],[12,41.5],[11,42.5],[10,43.5]],[12.1,42.5],'hills',4,'med','naples'],
['naples','意大利南部','IT',[[14,41.5],[16,41.9],[15.8,41],[18.3,40],[18.5,39.8],[17,40],[16.5,39],[16.2,38],[15.5,38],[15.7,39.3],[14.5,40.5],[13,41]],[15.5,40.6],'hills',3,'med','sicily'],
['sicily','西西里','IT',[[12.5,38.2],[15.6,38.3],[15.3,37],[14,36.7],[12.5,37.5]],[14,37.6],'hills',1,'med',''],
['constantinople','色雷斯','OT',[[26,42],[28,42],[29.2,41.2],[28.4,40.3],[26,40],[26.5,41]],[27.3,41.3],'hills',3,'black','bulgaria anatolia greece'],
['anatolia','安纳托利亚','OT',[[26,40],[28.4,40.3],[29.2,41.2],[32,42],[35,42.2],[37,41],[41.5,41.5],[45,39.8],[44,37],[40,37],[36,36],[35,36.8],[33,36.1],[30.5,36.2],[29,36.8],[28,36.5],[27,37.5],[26,38.5]],[34,39],'mountains',6,'med','syria'],
['syria','黎凡特','OT',[[36,36],[40,37],[44,37],[45,32],[39,31],[35,31],[34,31.5],[35.5,34.5]],[39,34.5],'desert',2,'med','egypt'],
['belgium','比利时','BE',[[2.5,50.8],[3.5,51.5],[4.5,51.5],[5.8,50.8],[6,49.5],[4.4,50],[3,50.8]],[4.5,50.8],'plains',4,'channel','netherlands'],
['netherlands','荷兰','NL',[[3.5,51.5],[4.2,52.3],[4.8,53.2],[6.8,53.5],[6,51.7],[5.8,50.8],[4.5,51.5]],[5.4,52.3],'plains',3,'north',''],
['swiss','瑞士','CH',[[6,46.5],[7.6,47.6],[10.4,47.4],[10.4,46.5],[7.2,45]],[8.1,46.5],'mountains',2,null,''],
['denmark','丹麦','DK',[[9,54.8],[8.2,55.5],[8.2,56.5],[10.3,57.6],[10.6,56],[10,55.5],[10,54.8]],[9.4,56],'plains',2,'north',''],
['norway','挪威','NO',[[5,58],[4,59],[5,61],[7,62],[9,63],[11,65],[14,67],[18,69],[23,70.5],[28,71],[31,70],[28,69],[24,68],[20,68],[16,66],[13,64],[12,61],[11,59],[10,58.5],[8,58]],[8,61],'mountains',3,'north','sweden'],
['sweden','瑞典','SE',[[11,59],[12,61],[13,64],[16,66],[20,68],[24,68],[28,69],[24,65.5],[21,63],[21,60.5],[18.5,59],[16.5,58],[16,56],[14,55.4],[12.7,55.5],[12,57]],[15.8,62],'forest',4,'baltic',''],
['madrid','西班牙北部','ES',[[-9,43],[-7,43.7],[-3,43.5],[-1.8,43.4],[1,42.7],[3.2,42.4],[2,41],[-1,40],[-6.8,40],[-7,42],[-8.7,42]],[-3.5,41.8],'hills',5,'atlantic','barcelona portugal'],
['barcelona','西班牙南部','ES',[[2,41],[.5,40.6],[0,38.5],[-.8,37.5],[-2,36.7],[-5.6,36],[-7.5,37],[-7.2,39],[-6.8,40],[-1,40]],[-3.1,38.6],'plains',4,'med','portugal'],
['portugal','葡萄牙','PT',[[-8.7,42],[-7,42],[-6.8,40],[-7.2,39],[-7.5,37],[-9,37],[-9.5,38.7],[-8.8,40]],[-8.1,39.5],'plains',2,'atlantic',''],
['romania','罗马尼亚','RO',[[24,47],[26.5,48],[28,46.5],[28.8,45.3],[29.6,45],[28.5,44],[27.5,44],[25,43.8],[22.5,44.5],[22,45]],[25.5,45.5],'hills',3,'black','serbia bulgaria'],
['serbia','塞尔维亚','RS',[[19,45],[22,45],[22.5,44.5],[22.8,43],[22.5,42],[21,41.5],[20.5,42],[19.5,43]],[21,43.3],'mountains',2,null,'bulgaria albania greece'],
['bulgaria','保加利亚','BG',[[22.5,44.5],[25,43.8],[27.5,44],[28,42],[26,42],[26.5,41],[24.5,41],[22.5,42],[22.8,43]],[25,42.5],'hills',2,'black','greece'],
['albania','阿尔巴尼亚','AL',[[19.5,43],[20.5,42],[21,41.5],[20.5,40],[20,39.5],[19.2,40.5],[19,42],[18.5,42.3]],[19.8,41.4],'mountains',1,'med','greece'],
['greece','希腊','GR',[[20,39.5],[20.5,40],[21,41.5],[22.5,42],[24.5,41],[26.5,41],[26,40],[24,40.8],[23,40],[24,39.4],[23,39],[23.7,38],[23,37],[22.5,36.4],[21.5,37],[21,38.5]],[22,39.1],'mountains',2,'med',''],
['morocco','摩洛哥保护地','FR',[[-12,31],[-10,33],[-9,34.5],[-6,36],[-2,35],[-2,31]],[-7,32.5],'desert',1,'atlantic','algeria'],
['algeria','阿尔及利亚','FR',[[-2,35],[1,36.5],[3,36.8],[6,37],[8.5,36.9],[8,34],[10,32],[8,31],[-2,31]],[3,34],'desert',2,'med','tunisia'],
['tunisia','突尼斯','FR',[[8.5,36.9],[10,37.3],[11,36.7],[10,35],[11.5,33],[10,32],[8,34]],[9.8,35.3],'desert',1,'med','libya'],
['libya','利比亚','IT',[[11.5,33],[13,32.8],[15,32.3],[18,30.8],[20,32],[22,32.8],[25,31.5],[25,29],[10,29],[10,32]],[18,30.5],'desert',1,'med','egypt'],
['egypt','埃及保护地','GB',[[25,31.5],[29,31],[31,31.5],[32.5,31],[34,31.5],[35,31],[34.5,29],[25,29]],[30,30.2],'desert',2,'med','']
];
const provinces=Object.fromEntries(raw.map(([id,name,owner,points,label,terrain,industry,sea,near])=>[id,{id,name,owner,points,label,terrain,industry,sea,near:near?near.split(' '):[]}]));
for(const p of Object.values(provinces)) for(const n of p.near) if(provinces[n]&&!provinces[n].near.includes(p.id)) provinces[n].near.push(p.id);
const techs=[
{id:'rifle',name:'制式步枪改良',branch:'陆军',icon:'rifle',days:35,year:1914,desc:'改良枪机与标准化弹药，提高步兵火力。',effect:'陆军攻击 +12%',bonus:{attack:.12}},
{id:'artillery',name:'重型野战炮',branch:'陆军',icon:'artillery',days:50,year:1914,desc:'发展大口径火炮，压制堑壕与坚固阵地。',effect:'陆军攻击 +18%',bonus:{attack:.18}},
{id:'trench',name:'纵深堑壕体系',branch:'陆军',icon:'trench',days:40,year:1914,desc:'构筑多重交通壕、铁丝网和防炮掩体。',effect:'陆军防御 +20%',bonus:{defense:.2}},
{id:'logistics',name:'军用铁路运输',branch:'工业',icon:'industry',days:40,year:1914,desc:'统一调度铁路，改善前线补给与行军效率。',effect:'补给 +15% · 调动时间 −2天',bonus:{supply:.15}},
{id:'industry',name:'流水线生产',branch:'工业',icon:'industry',days:55,year:1914,desc:'标准化军工零件，提高工厂产出。',effect:'生产效率 +20%',bonus:{production:.2}},
{id:'dreadnought',name:'改进型无畏舰',branch:'海军',icon:'navy',days:60,year:1914,desc:'强化舰炮射控与装甲防护。',effect:'海军战力 +20%',bonus:{navy:.2}},
{id:'submarine',name:'远洋潜艇',branch:'海军',icon:'sub',days:50,year:1914,desc:'隐蔽袭击运输船队，增强海上封锁。',effect:'封锁效率 +25%',bonus:{blockade:.25}},
{id:'recon',name:'航空侦察',branch:'空军',icon:'air',days:30,year:1914,desc:'训练侦察机分队，解锁航空部队扩编。',effect:'解锁航空编队 · 空军支援 +10%',bonus:{air:.1}},
{id:'fighter',name:'同步机枪战斗机',branch:'空军',icon:'air',days:60,year:1915,requires:'recon',desc:'安装机枪同步射击装置，争夺战场制空权。',effect:'空军战力 +35%',bonus:{air:.35}},
{id:'tank',name:'履带式装甲战车',branch:'陆军',icon:'tank',days:90,year:1916,requires:'artillery',desc:'用装甲与履带突破铁丝网和堑壕。',effect:'解锁装甲师 · 陆军攻击 +25%',bonus:{attack:.25}},
{id:'bomber',name:'战术轰炸机',branch:'空军',icon:'air',days:70,year:1916,requires:'fighter',desc:'以多发飞机打击地面部队和交通线。',effect:'空军支援 +40%',bonus:{air:.4}},
{id:'storm',name:'突击群战术',branch:'陆军',icon:'army',days:80,year:1917,requires:'trench',desc:'精锐步兵分散渗透，绕过坚固防线。',effect:'陆军攻击 +25%',bonus:{attack:.25}}
];
const focuses=[
{id:'mobilize',name:'全国动员',path:0,level:0,icon:'army',days:30,desc:'征召后备军，备战即将到来的风暴。',effect:'人力 +200k · 政治力 +40',reward:{manpower:200,pp:40}},
{id:'staff',name:'重组总参谋部',path:0,level:1,requires:'mobilize',icon:'compass',days:40,desc:'统一战区指挥，提高协同作战能力。',effect:'陆军攻击 +10%',reward:{attack:.1}},
{id:'offensive',name:'决定性攻势',path:0,level:2,requires:'staff',icon:'artillery',days:50,desc:'集中火力，建立突破敌军防线的战略预备队。',effect:'陆军攻击 +15% · 装备 +300',reward:{attack:.15,equipment:300}},
{id:'war',name:'总体战',path:0,level:3,requires:'offensive',icon:'tank',days:55,desc:'将国家全部力量投入前线。',effect:'人力 +300k · 稳定度 −8',reward:{manpower:300,stability:-8}},
{id:'industrial',name:'工业扩张',path:1,level:0,icon:'industry',days:35,desc:'扩大工业区，建立战略生产储备。',effect:'工厂 +4 · 装备 +120',reward:{industry:4,equipment:120}},
{id:'railway',name:'国家铁路计划',path:1,level:1,requires:'industrial',icon:'train',days:40,desc:'连接工厂、矿区与边境军用车站。',effect:'补给 +10% · 工厂 +3',reward:{supply:.1,industry:3}},
{id:'laboratory',name:'国家科学委员会',path:1,level:2,requires:'railway',icon:'research',days:45,desc:'将大学与军方研究机构纳入联合研发计划。',effect:'第三个科研槽位 · 科研速度 +15%',reward:{slots:1,research:.15}},
{id:'arsenal',name:'国家兵工厂',path:1,level:3,requires:'laboratory',icon:'rifle',days:50,desc:'让标准化军工生产覆盖全国。',effect:'工厂 +6 · 生产效率 +20%',reward:{industry:6,production:.2}},
{id:'unity',name:'团结国民',path:2,level:0,icon:'flag',days:25,desc:'以政治协商与公共宣传巩固国内支持。',effect:'稳定度 +12 · 政治力 +60',reward:{stability:12,pp:60}},
{id:'diplomats',name:'重返外交舞台',path:2,level:1,requires:'unity',icon:'diplomacy',days:35,desc:'扩大外交使团，为新盟约奠定基础。',effect:'各国关系 +20 · 政治力 +80',reward:{relations:20,pp:80}},
{id:'maritime',name:'远洋战略',path:2,level:2,requires:'diplomats',icon:'navy',days:45,desc:'建设远洋舰队，保护贸易和海外利益。',effect:'舰艇 +8 · 海军战力 +15%',reward:{ships:8,navy:.15}},
{id:'peace',name:'属于我们的时代',path:2,level:3,requires:'maritime',icon:'star',days:50,desc:'以坚定的国家意志塑造新秩序。',effect:'稳定度 +10 · 政治力 +150',reward:{stability:10,pp:150}}
];
const seas={north:{name:'北海',en:'NORTH SEA',pos:[3,57],near:['channel','baltic','atlantic']},channel:{name:'英吉利海峡',en:'ENGLISH CHANNEL',pos:[-2,50],near:['north','atlantic']},atlantic:{name:'大西洋',en:'ATLANTIC OCEAN',pos:[-12,47],near:['channel','north','med']},baltic:{name:'波罗的海',en:'BALTIC SEA',pos:[19,57],near:['north']},med:{name:'地中海',en:'MEDITERRANEAN SEA',pos:[16,36],near:['atlantic','black']},black:{name:'黑海',en:'BLACK SEA',pos:[33,43],near:['med']}};
const terrains={plains:{name:'平原',defense:1,icon:'▱'},urban:{name:'城市',defense:1.2,icon:'▥'},forest:{name:'森林',defense:1.18,icon:'♠'},hills:{name:'丘陵',defense:1.15,icon:'⌁'},mountains:{name:'山地',defense:1.4,icon:'△'},desert:{name:'荒漠',defense:1.1,icon:'∴'}};
// A multi-year campaign uses slower research and lasting national development.
const earlyYears={rifle:1908,artillery:1910,trench:1910,logistics:1910,industry:1911,dreadnought:1912,submarine:1913,recon:1912};
for(const t of techs){t.days=Math.round(t.days*2.6);if(earlyYears[t.id])t.year=earlyYears[t.id];for(const key of Object.keys(t.bonus))t.bonus[key]*=.7;const labels={attack:'陆军攻击',defense:'陆军防御',supply:'补给',production:'生产效率',navy:'海军战力',blockade:'封锁效率',air:'航空支援'};t.effect=(t.id==='recon'?'解锁航空编队 · ':t.id==='tank'?'解锁装甲师 · ':'')+Object.entries(t.bonus).map(([k,v])=>(labels[k]||k)+' +'+Math.round(v*100)+'%').join(' · ');}
for(const f of focuses)f.days*=3;
techs.push(
{id:'radio',name:'战场无线电',branch:'工业',icon:'research',days:240,year:1918,requires:'logistics',desc:'建立跨兵种无线电通信网络。',effect:'补给 +8% · 科研速度 +5%',bonus:{supply:.08,research:.05}},
{id:'motor',name:'机械化运输',branch:'陆军',icon:'train',days:280,year:1920,requires:'radio',desc:'改善后勤车辆与道路运输。',effect:'陆军攻击 +8% · 补给 +8%',bonus:{attack:.08,supply:.08}},
{id:'electric',name:'工业电气化',branch:'工业',icon:'industry',days:280,year:1922,requires:'industry',desc:'以更完善的电网与电动设备提升生产。',effect:'生产效率 +12%',bonus:{production:.12}},
{id:'lighttank',name:'新式轻型坦克',branch:'陆军',icon:'tank',days:320,year:1924,requires:'tank',desc:'以可靠的发动机与轻型装甲改良装甲兵。',effect:'陆军攻击 +10%',bonus:{attack:.1}},
{id:'airframe',name:'全金属机身',branch:'空军',icon:'air',days:300,year:1926,requires:'bomber',desc:'提高航空兵的可靠性与飞行性能。',effect:'空军支援 +18%',bonus:{air:.18}},
{id:'firecontrol',name:'舰队火控网络',branch:'海军',icon:'navy',days:320,year:1928,requires:'dreadnought',desc:'改善舰队协同与射击解算。',effect:'海军战力 +12%',bonus:{navy:.12}},
{id:'advancedIndustry',name:'持续工业研究',branch:'工业',icon:'industry',days:300,year:1920,requires:'industry',repeatable:true,desc:'可以反复研究的长期材料与工艺计划。',effect:'每阶生产效率 +4%（收益递减）',bonus:{production:.04}},
{id:'advancedDoctrine',name:'持续军事理论',branch:'陆军',icon:'army',days:300,year:1920,requires:'storm',repeatable:true,desc:'持续总结实战经验，改良军队组织。',effect:'每阶陆军防御 +4%（收益递减）',bonus:{defense:.04}}
);
const data={countries,provinces,techs,focuses,seas,terrains,playable:['DE','GB','FR','RU','AH','OT','IT'],startDate:'1910-01-01',version:3};
if(typeof module!=='undefined'&&module.exports) module.exports=data; else root.WarData=data;
})(typeof window!=='undefined'?window:globalThis);
