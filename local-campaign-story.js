/* Fictional theatre reports recap the line of battle without revealing the mission orders. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.WarLocalCampaignStory=factory();
})(typeof window==='undefined'?globalThis:window,function(){
'use strict';

const wires={
 'ourcq-rail':{
  sender:'法军第六集团军 · 运输处',
  focus:['rear','station'],
  opening:'德军右翼已抵达乌尔克河，巴黎外围吃紧。第六集团军奉命迎击，首批援兵已经到站。',
  scene:'司机已经上车，又探出头来看了一眼站长。站长让他留着炉火，自己守在乌尔克方向的电报机旁。'
 },
 'aisne-bridgehead':{
  sender:'法军 · 桥头联络站',
  focus:['depot','rear'],
  recaps:[[['ourcq-rail'],'乌尔克枢纽已经通车。运输处把肯走夜路的司机派到了埃纳河。']],
  opening:'德军从马恩河后撤，正在埃纳河高地重新组织防线。南岸的部队和运输人员已到桥头。',
  scene:'南岸站里摊着出车簿。每有一辆车下桥，司机就来这里报个号。值班员在最后一页给守桥的后卫留了位置。'
 },
 'champagne-offensive':{
  sender:'法军 · 香槟前线观察站',
  focus:['rear','lookout'],
  recaps:[[['aisne-bridgehead'],'埃纳河的撤运车队已经返回。幸存的司机与车辆后来随部队转入香槟。']],
  opening:'西线陷入堑壕战，香槟的村路和高地仍被德军防线截断。今早，法军炮兵已在白垩坡外展开。',
  scene:'观察员把素描压在炮队的地图下，白垩粉还沾在纸角。步兵联络员带走了另一份，后续梯队也能认出前锋报回来的地名。'
 },
 'verdun-lifeline':{
  sender:'法军 · 凡尔登后方调度所',
  focus:['rear','station'],
  recaps:[[['champagne-offensive'],'香槟的报告已经归档。那一仗让司令部看清，前沿每挪一步都得让运输线跟上。']],
  opening:'德军正向凡尔登北面的高地加压。后方的轮换车辆已经出发，守军仍控制通向堡垒的公路。',
  scene:'路口的宪兵已把下山的道让给救护车。车队在另一侧排好，只等守军从前面递回通车的消息。'
 },
 'vosges-raids':{
  sender:'法军 · 孚日山前沿联络站',
  focus:['rear','north'],
  recaps:[[['verdun-lifeline'],'凡尔登的生命线守住了。轮换下来的工兵带着旧路图，到了孚日山的新阵地。']],
  opening:'孚日山两军隔着林脊对峙。炮兵很难看清山背后的动静，工兵与当地向导已经在山口会合。',
  scene:'飞行员圈出的山口旁有座废木场。向导认得那条路：昨夜他就在木场听见车轮声，一直没断。'
 },
 'marne-rock':{
  sender:'美军第3师 · 南岸联络站',focus:['lookout','station'],
  recaps:[[['vosges-raids'],'去年孚日山的回电还在法国联络处的案卷里。今晨送来的是美军第3师的报告：南岸铁路上的电话线仍通。']],
  opening:'天还没亮，铁路边的电话已响个不停。对岸有人下水，穆兰方向的守军正在接回沿河的观察员。',
  scene:'穆兰的接线员又摇了一次电话。铁路岗亭还有人应声，谷道上的车夫也听见了铃声，正给赶来接防的步兵让路。'
 },
 'fr-amiens-1918':{
  sender:'协约国联络处 · 皮卡第',focus:['rear','station'],
  recaps:[[['soissons-counterstroke'],'从苏瓦松开出的车列昨晚抵达。站台上，加拿大和澳大利亚的联络官已经等了半宿。']],
  opening:'车灯一盏接一盏熄了。拂晓前，来自三个军队的联络员在雾里对好最后一次表。',
  scene:'向导折起行军表的时候，雾还盖着田埂。北边传来履带声，南翼的法军联络员也赶到了，几路部队终于对上了表。'
 },
 'soissons-counterstroke':{
  sender:'法军 · 勒茨森林前进指挥所',
  focus:['rear','station'],
  recaps:[[['marne-rock'],'三天前还在穆兰接电话的联络员，今天送来了南岸守住的消息。林子里，第一列坦克已经发动。']],
  opening:'德军春夏攻势已逼近马恩河。协约国正从苏瓦松外的林地集结，准备转入反攻。',
  scene:'骑手靴子上的泥掉在履带旁。他给步兵联络员指认了那条车道，林外又响起一阵运货车的轮声。'
 },
 'piave-crossing':{
  sender:'意法联军 · 佩德罗巴联络处',
  focus:['rear','north'],
  recaps:[[['soissons-counterstroke'],'苏瓦松外的指挥站已经接通补给线。法国战报沿联络线送到了意大利，军官在河边传阅。']],
  opening:'意军已在皮亚韦河西岸集结，奥匈军仍保持东岸防线。联军把舟桥器材连夜送到了河边。',
  scene:'佩德罗巴来电。昨夜刻水印的那根桩子还看得见。法军和意军的工兵已在岸边碰头，渡河信号也对过了。'
 },
 'de-tannenberg':{
  sender:'德军第八集团军 · 总调度所',
  focus:['rear','station'],
  opening:'俄军第二集团军已深入东普鲁士。第八集团军的列车赶到集结站，两翼都有部队可以调动。',
  scene:'卸车表上的最后一栏刚填完，两翼的联络兵都来报到了。站长把铅笔和地图往旁边挪了挪，给他们腾出地方架电话。'
 },
 'de-masuria':{
  sender:'德军 · 湖区前线电报站',
  focus:['rear','lookout'],
  recaps:[[['de-tannenberg'],'坦嫩贝格的两翼已经合拢。第八集团军的列车调转方向，沿湖区栈道继续运送部队。']],
  opening:'俄军第一集团军在湖区北岸活动。两个前哨断了联络，我军的机动分队已经到达湖区。',
  scene:'司机把昨夜掉头的地方指给了电报员。值班簿上还夹着前哨上回送来的草图，湖岸的路画到了纸边，往下就接不上了。'
 },
 'de-lodz':{
  sender:'德军第九集团军 · 北方接应哨',focus:['depot','rear'],
  recaps:[[['de-masuria'],'在马祖里湖区送过地图的传令兵，又在罗兹以东跑了一夜。这回他带回的只有一张沾泥的点名册。']],
  opening:'天刚亮，布热济内方向传来断断续续的马蹄声。一位传令兵从南方赶到，带来了失联纵队的点名册。',
  scene:'骑手喝了口热汤，问锅里还剩多少。他翻开册子，在炮队那一页上按了按手指。炊事兵听懂了，又往灶里添了把柴。'
 },
 'de-gorlice':{
  sender:'德奥军 · 加利西亚联合通信处',
  focus:['rear','station'],
  recaps:[[['de-lodz'],'罗兹突围的点名册已经送回军部。一个冬天过去，列车改向南开，加利西亚的联络官正在站台等候。'],[['de-masuria'],'马祖里湖区的两份路线图送回了通信站，撤下的部队得以转运至加利西亚。']],
  opening:'德奥两军已在加利西亚展开，俄军仍控制通向纵深的公路。联合炮兵已经就位。',
  scene:'联络官把草图交给工兵。几排电杆跨过公路，消失在远处的屋顶之间。随队的炮兵观察员挪了个位置，也看见了那些屋顶。',
  terrainScene:'北岭挡住观察。联络官转过草图，指给我们看河谷的另一头。公路沿着低处拐弯，几根电杆越过树梢，一直通到村子里。'
 },
 'de-naroch':{
  sender:'德军 · 纳罗奇湖岸电话所',focus:['station','depot'],
  recaps:[[['de-gorlice'],'去年在加利西亚随军北上的电话兵，如今驻在了湖边。今早他从两个哨所接到同一句话：冰在化。']],
  opening:'湖边的哨兵今早跺了一脚，水就从靴底冒上来。北岸和南岸的电话还通，换班的人还在路上。',
  scene:'巡线员从湖边回来，外套下摆往机房地上滴着水。他试了试两岸的线路。北岸先答了一声，隔了一会儿，南岸也有人接。'
 },
 'de-riga':{
  sender:'德军 · 道加瓦河工兵联络队',
  focus:['rear','depot'],
  recaps:[[['de-naroch'],'纳罗奇湖的春汛早已退去。去年接应守军的车夫这次载着桥材北上，前方就是道加瓦河。'],[['de-gorlice'],'戈尔利采的电话线已断，公路站已经转运过北上的车。今天最后一列把舟桥送到了河边。']],
  opening:'德军抵达道加瓦河西岸，俄军仍掌握东岸铁路。工兵已备齐桥材，援军正在向河边靠拢。',
  scene:'头一车面包已经盖好了篷布。工兵从车旁抬过最后一块桥板，车夫把货单折好塞进衣袋，仍旧给收货人留着那一栏。'
 },
 'de-brest':{
  sender:'德军 · 俄国铁路联络处',
  focus:['rear','station'],
  recaps:[[['de-riga'],'里加东岸补给站已经接通。铁路把人员和桥材送往俄国内地，最后一列停在莫斯科外。']],
  opening:'北方部队沿铁路逼近莫斯科西郊。彼得格勒更换了铁路调度命令，俄军尚未完成整编。',
  scene:'车头还停在那盏红灯前。扳道员递给骑兵一张旧线路图。铁轨和车站都标得很清楚，今天究竟是谁在守，图上一个字也没有。'
 },
 'de-somme':{
  sender:'德军 · 西线后方联络站',
  focus:['rear','lookout'],
  recaps:[[['de-trench-relief'],'阿图瓦换下来的守军已经到站。索姆河的电话断了，几名熟悉交通壕的联络兵随你一同下车。']],
  opening:'英军向索姆河阵地发起猛攻，前沿壕沟多处通信中断。接防部队已经在铁路后方到齐。',
  scene:'接防站门口已经挂起了路牌，字朝着前沿。刚才来报信的传令兵喝完了水，正在等站里派个人跟他一块儿回去认路。'
 },
 'de-cambrai':{
  sender:'德军 · 西线修配厂',
  focus:['rear','lookout'],
  recaps:[[['de-somme'],'索姆河的接防站仍在名单上。保存下来的步兵和工兵随部队转到了康布雷。']],
  opening:'英军装甲突击深入了康布雷近郊，攻势正失去速度。德军增援已经到达，反攻随即展开。',
  scene:'修配厂把靠门的检修位腾了出来。工作台上摊着那张草图，履带的位置画得模糊，得等赶到现场的工兵回话。'
 },
 'de-michael':{
  sender:'德军 · 春季攻势运输处',
  focus:['rear','lookout'],
  recaps:[[['de-cambrai'],'康布雷拖回的坦克已进修配厂。那次回收留下的车组，这回编进了先遣分队。']],
  opening:'春季攻势已经打响，英军前沿被冲开。先头部队抢到了先机，运输纵队紧跟着进入战区。',
  scene:'装载场上，最后一袋面包刚刚封口。司机把前锋的新驻地写在送货单背面，又翻过来核对了一遍，免得再把东西送到空营地。',
  terrainScene:'装载场的面包已经封袋。司机带回了路况：两翼积水，公路堤口仍然通车。他把前锋的新驻地写在送货单背面，夹在驾驶座旁。'
 },
 'de-lys':{
  sender:'德军 · 佛兰德前线通信组',
  focus:['rear','station'],
  recaps:[[['de-michael'],'两车军需在米夏埃尔攻势中赶上了前锋。运输处现在把可用车辆转给佛兰德部队。']],
  opening:'西线春季攻势已延伸至佛兰德，步兵正向利斯河靠拢。向北转进的炮兵和工兵已经到达。',
  scene:'通信组核对过素描，路口的电线通往英军中继站。林边已经听得见我军步兵整队的口令，他们正等先遣队从前头传回消息。'
 },
 'de-amiens':{
  sender:'德军 · 西线铁路总调度所',
  focus:['rear','station'],
  recaps:[
   [['de-city-hold','de-brest'],'里尔守军已经交班，莫斯科方面也发来结报。现在巴黎城外的列车开始卸车。','moscow-settlement'],
   [['de-city-hold'],'里尔值勤处交回了最后一本街区名册。西线铁路调度所已经把车次都排向了巴黎。'],
   [['de-lys','de-brest'],'莫斯科易手，苏维埃政府接受从属地位。东线车列沿利斯河走廊开往巴黎外。','moscow-settlement'],
   [['de-lys','de-brest'],'利斯河走廊仍在手中，东线也已收尾。腾出的车皮正沿西线走廊开往巴黎外。'],
   [['de-lys'],'利斯河已接通西进的走廊。铁路调度所仍在等俄国战场的消息。'],
   [['de-brest'],'莫斯科易手，苏维埃政府接受从属地位。东线空下来的车皮还在等西线铁路调度。','moscow-settlement'],
   [['de-brest'],'东线已经收尾。空下来的车皮还在等西线铁路调度。']
  ],
  opening:'佛兰德和东线的报告陆续送到，德军铁路调度转向巴黎方向。首都外环的联军正在收拢。',
  scene:'法军已退守巴黎外环。先遣队已在城郊卸车。司机指了指铁轨旁的进站信号：红灯，列车必须停车。前面的调度室还在法军手里，他只能等步兵拿下枢纽再开车。'
 },
 'de-city-hold':{
  sender:'德军 · 里尔街区值勤处',
  focus:['rear','center'],
  recaps:[[['de-lys'],'从利斯河回来的通信组进了里尔。电台换到了市场街，撤出的车队还没走完。']],
  opening:'里尔街区的守军正在等待轮换。联络员仍留在城内，进出街区的路还能通行。',
  scene:'市场街又来了一通电话。这回接线员听清了街名，在墙上的地图上插了一枚大头针，等那一班人进来报到就把它拔掉。'
 },
 'de-trench-relief':{
  sender:'德军 · 阿图瓦换防联络站',
  focus:['rear','center'],
  opening:'阿图瓦的老守军已在前沿熬过多轮进攻。接防纵队到了，两个阵地之间的通路仍可使用。',
  scene:'值勤簿已经送回壕口。一个等着下岗的老兵把自己的名字指给接班人看，又在泥墙上画了个拐弯，告诉他雨天哪段木板最滑。'
 }
};

// Preserve the setting of German finale battles already in progress before revision 4.
const legacyFinales={
 'de-brest':{
  sender:'德军 · 东线代表团联络处',focus:['rear','station'],
  recaps:[[['de-riga'],'里加东岸补给站已经接通。北方铁路终于能把参谋人员和停战文件送往接引站。']],
  opening:'布列斯特的铁路接引站亮起了信号灯。两边还在交火，约定见面的代表却已经上路了。',
  scene:'接引站回电了。对方代表认得那只文件袋，也约好了见面的站台。站外还听得见枪声，他们会等我们的人来。'
 },
 'de-amiens':{
  sender:'德军 · 西线铁路总调度所',focus:['rear','station'],
  recaps:[
   [['de-lys','de-brest'],'利斯河走廊仍在手中，东线也已收尾。腾出的车皮正沿西线走廊开往亚眠。'],
   [['de-lys'],'利斯河走廊仍在手中。铁路调度所还在等东线的消息。'],
   [['de-brest'],'东线已经收尾。空下来的车皮还在等西线铁路调度。']
  ],
  opening:'德军部队已经调向亚眠。外环铁路仍在转运前线物资，东西两线的调度员正在汇总车次。',
  scene:'亚眠外站值班员已把那张空白时刻表带到装卸点。远处有火车鸣笛，哪边的车能进站，要看站场能否守住。'
 }
};

// A separate opening broadcast covers the broader war before the local orders arrive.
const strategicOpenings={
 'ourcq-rail':[
  '过去几天，从前线开回巴黎的火车挤满了撤下来的部队。今早，站台上的人终于换了个方向上车。德军右翼已经逼近乌尔克河，第六集团军要从巴黎迎上去。',
  '载着援兵的头一列车已经生好火，东边的车站却始终没有回信。指挥官，带先遣队拿回那座枢纽，把通往后方的路接上。等站长打来放行的信号，这一车人就能赶上马恩河的反击。'
 ],
 'aisne-bridgehead':[
  '德军从马恩河后撤，联军一路追到埃纳河。昨天咱们的卡车还能跟着步兵往北开，今早头车就倒回了桥头。司机指了指高处，坡上的德军已经站稳了脚。',
  '北岸还有几批车没回来，替他们守桥的士兵也在那里。指挥官，桥头的掩护交给你。等司机把车开回南岸，记得把最后一班岗上的人也接回来。'
 ],
 'champagne-offensive':[
  '从埃纳河打到香槟，地图上那条铅笔线已经好几个月没挪了。今天清早，观察员从白垩坡送来一张素描。坡后的村子旁边，还有一道先前看不见的壕沟。',
  '第一批人即使冲过去，后面的部队也得有路跟上。指挥官，你带先遣步兵和炮队打开缺口，把这条路留给他们。今天傍晚，我希望能在那张图的另一边标出咱们的位置。'
 ],
 'verdun-lifeline':[
  '香槟的战壕还在拉锯，德军的重炮已经在凡尔登北面响了几天。从巴勒迪克开来的卡车排成了长队。上山的车厢里坐着接防的兵，下山的车得给伤员腾地方。',
  '领头的司机在山脚熄了火。他等的是前面路口还在我们手里的消息。指挥官，公路沿线的守军归你调度。让车队接着走，堡垒里熬了一整夜的那班人才能下来。'
 ],
 'vosges-raids':[
  '凡尔登和索姆河的大战过后，双方都在补充兵力。美国虽已参战，眼下守西线的还是这些老部队。北面这段战线刚喘过一口气，从南面返航的侦察机却带回了消息：大队德军正在孚日山一带集结。',
  '飞行员在图上圈出了一个山口。德军步兵身后跟着一车车炮弹，新一轮攻势怕是快了。指挥官，向导在山里等你。带破袭队和工兵去截住这批炮弹，给守山的弟兄争取几天。'
 ],
 'marne-rock':[
  '天还没亮，马恩河南岸的铁路岗亭就打来了电话。值班兵听见对岸有船桨碰在一起。德军今夏又一次攻势已经到了河边，穆兰村后的谷道里，联军车马还在往回走。',
  '接电话的是美军第3师的联络员。他把听筒递过来，说谷口的步兵已经就位。指挥官，接防部队还在赶路，穆兰就靠你来守了。给车队留出谷道，让撤下去的人有地方重新整队。'
 ],
 'fr-amiens-1918':[
  '德军从马恩河突出部撤下去，联军的军列随即开往亚眠。雾里，澳大利亚和加拿大的联络员找到了法国第一集团军的向导。几个人蹲在路边，就着一盏遮住的灯核对行军表。',
  '拂晓一到，英国第四集团军和南面的法军就要并肩向东。指挥官，雾里谁都看不远，你得替各纵队照看身旁的友军。等雾散了，我们要把阵线一同往前推，让亚眠的铁路离炮火远一些。'
 ],
 'soissons-counterstroke':[
  '三天前，德军还在马恩河争渡。今天，联军已把反攻部队集结在苏瓦松附近的勒茨森林。一个骑手从林缘回来，说往马恩河送货的德国车队从天没亮就没断过。',
  '那些车往南跑，林里的坦克却已停在它们侧面。指挥官，带步兵和坦克截断德军的补给。只要前方的德军得回头顾自己的粮弹，马恩河畔的友军就有机会向前迈一步。'
 ],
 'piave-crossing':[
  '西线传来联军反攻的消息时，意法两军已在皮亚韦河边等了几夜。昨晚工兵在岸边的木桩上划了一道水印，今早再去看，那道印子已经没入水中。',
  '岸上等着渡河的人越聚越多。指挥官，第十二集团军的先遣队由你带过去。东岸得有人接住舟桥，身后这些步兵才能跟上维托里奥·韦内托的攻势。'
 ],
 'de-tannenberg':[
  '德军主力远在西线，两支俄军已从不同方向进入东普鲁士。坦嫩贝格一带的车站忙了一夜。天亮时，站长把卸车地点逐个标在图上，铅笔印正好落在俄军第二集团军的两侧。',
  '最后一列车已经到站，第八集团军的两翼都已就位。指挥官，先头部队等你调度。趁两支俄军还没会合，把深入边境的这一支围住。我们自己能稳住东线，就用不着再向西面催援兵了。'
 ],
 'de-masuria':[
  '坦嫩贝格打完了，俄军第一集团军还在马祖里湖区。集团军的司机指着地图上画得笔直的一条路，说他昨夜照着走，最后竟把车赶进了一片芦苇荡。',
  '岸边的前哨在自己的图上改过那些路，这几天却一直没有音讯。指挥官，带人去找他们，把图接回来。电报员等着给行军中的纵队指路，那些车已经耽搁了一夜。'
 ],
 'de-lodz':[
  '第九集团军向罗兹推进时，一支纵队被俄军隔在了城东。布热济内的接应哨守了一夜，天快亮才看见一匹马。骑手从大衣里掏出纵队的点名册，最后一页还写着昨晚的日期。',
  '昨晚还点过名，他们就还在一起。指挥官，纵队和北边接应的人都听你调度。把这些人带回来吧，炮车跟得慢，也给他们留条归队的路。'
 ],
 'de-gorlice':[
  '开往加利西亚的军列把德军送到了戈尔利采。站台上，奥匈联络官摊开一幅草图。前几次他的步兵刚走出村口，对面就调来了援兵。他们琢磨了好一阵，才弄清消息怎么传得这么快。',
  '联络官在草图上描出村外的一排电杆。俄军的电话线从前沿一直通到后方。指挥官，你带工兵和炮兵去切断这层联系。让对面的援兵晚来一阵，奥匈步兵就有时间把好不容易走到的地方守下来。'
 ],
 'de-naroch':[
  '俄军在纳罗奇湖发动攻势，想替凡尔登的法军分担压力。湖岸电话所今早收到的头一条消息却是说水的。昨天还冻得梆硬的壕底，哨兵一脚踩下去，靴印里竟渗满了水。',
  '前沿的战壕还能待多久，谁也说不准。指挥官，湖后的两条公路交给你。阵地可以往后挪，只要俄军没从路口涌过去，等换班的人赶到，就还能把岸上的弟兄接下来。'
 ],
 'de-riga':[
  '战线沿波罗的海向北推到了里加。道加瓦河西岸，舟桥器材刚卸完，送面包的车也到了。车夫递来的货单上写着东岸的站名，收货人那一栏却还空着。',
  '河上可以架起桥，过河的人总得有地方领到下一顿饭。指挥官，带工兵和先遣队去东岸，让车夫过河时有地方卸货。头一车面包送到，我们才养得起跟过河的大队人马。'
 ],
 'de-brest':[
  '十月革命以后，俄国的铁路几经易手。如今德军已来到莫斯科城外，头一列军车却停在进站信号前。灯还是红的，调度员守着电话，叫了半天也没人回答。',
  '后面的车一列列停了下来。指挥官，带铁路侦察队去看看，城外的线路究竟在谁手里。把可靠的消息送回车头，司机才敢扳动手柄，载着主力走完进城的这段路。'
 ],
 'de-somme':[
  '凡尔登还在打，英军又在索姆河发起了进攻。连日的炮击打断了前沿的电话，最先赶到接防站报信的，是一个跑丢了帽子的传令兵。',
  '他顾不上要水，只问前沿的人该往哪儿撤。前面那批守军还在等他的回话。指挥官，预备队由你调遣。给撤下来的人留一处站得住脚的阵地，别让英军一路跟进后方。'
 ],
 'de-cambrai':[
  '英军坦克一度在康布雷碾过了德军战壕。如今英军攻势放缓，巡逻兵循着那两道履带印走过去，发现尽头停着一辆英国战车，车组已经弃车离去。',
  '修配厂收到了巡逻兵画的草图。厂里的师傅看了半天，说这车还有机会自己开回来。指挥官，带工兵去看看，步兵也拨给你。等我们的车组学会开它，下次出战就能给步兵领路。'
 ],
 'de-michael':[
  '春季攻势打开了缺口，法军正在后撤，协约国部队往圣康坦方向重新集结。可前锋回电说，昨天留下的车辙到宿营地就断了，今天的补给车还没露面。',
  '英军仍在抵抗，送货的车队又在途中遇袭，后方军需一度断供。指挥官，你接管运输队和护卫。前锋背包里只剩最后一顿口粮，让车赶上他们，主力才有力气接着推进。'
 ],
 'de-lys':[
  '春季攻势转到佛兰德，英军在利斯河一带仍能随时调来增援。我们的巡逻兵昨天经过一处空路口，今晨折返，那里已有卡车在卸步兵。',
  '巡逻兵带回来的素描里，一排电话杆从路口通向英军信号哨。指挥官，带上工兵，替等在后面的步兵打开通路。等主力走这条路的时候，别让对面的卡车再抢在他们前头。'
 ],
 'de-amiens':[
  '巴黎城郊的居民清早就听见了火车声。我们的人在站外卸下弹药时，隔着一排屋顶，还能听见另一列车正往城里开。法军握着外环的道岔，英军的补给还能送进去。',
  '司机把手套摊在膝头，坐在脚踏板上等消息。指挥官，带先遣队接管外环的铁路枢纽。只要这段铁路通了，他就能把后面几车物资直接送到城下。'
 ],
 'de-city-hold':[
  '佛兰德的战事逼近里尔，德军还在穿城换防。市场街的临时指挥所接起电话，听筒那头是城外的枪声，还有一句听得很清楚的话：接班的人还没到。',
  '指挥官，里尔的街区守备交给你，守到换防到位。市场街的指挥所只要还能应一声，散在各个街区的部队就知道有人在等他们回来。'
 ],
 'de-trench-relief':[
  '西线两军隔壕相望，阿图瓦的战线已经好些日子没挪过。送饭的人从前沿捎回一本值勤簿。翻了好几页，守夜的总是那几个名字。',
  '接班的队伍终于到了，有些新兵连要接替的人叫什么都不知道。指挥官，两道战壕之间的换防交给你，把原守军带回后方。我们得保住防线，也得让这些老兵睡上一觉。'
 ]
};

const legacyOpenings={
 'de-brest':[
  '德国和俄国已经坐下来商议停战，布列斯特前线却仍不时传来枪声。今天一早，联络员提着空文件袋，在铁路旁等到了出发的通知。',
  '这只袋子回来时，里面应当装着双方签过字的文件。指挥官，把代表团平安送到接引站，再接他们回来。那些守在铁路线上的人还在等停火的消息。'
 ],
 'de-amiens':[
  '春夏的攻势把德军带到了亚眠外围。铁路调度员从窗口望出去，载满军需的列车正等着进站，可他手边的时刻表连明早第一班车开往哪里都没填。',
  '英法两军也指望这处转运站把南北部队接起来。指挥官，你带先遣队去接管站场，让咱们的列车开进去。等谈判桌上摊开地图，这条铁路在谁手里就有分量了。'
 ]
};

function legacyFinale(battle,scenario){
 return scenario===battle.config&&battle.s.germanOperation?.revision<4&&Object.hasOwn(legacyFinales,scenario.id);
}

function prologue(battle,scenario=battle.config){
 const sender=scenario.italy?'意法联军统帅部':scenario.german?'德军最高统帅部':'法军最高统帅部';
 const catalog=legacyFinale(battle,scenario)?legacyOpenings:strategicOpenings;
 const paragraphs=Object.hasOwn(catalog,scenario.id)?catalog[scenario.id]:[
  '统帅部正在汇总各战线的最新战报。','指挥官，你负责该地区的先遣部队。前线联络处会发来当地战况和作战命令。'
 ];
 return {sender,paragraphs:[...paragraphs]};
}

function dispatch(battle,scenario=battle.config){
 const catalog=legacyFinale(battle,scenario)?legacyFinales:wires;
 const wire=Object.hasOwn(catalog,scenario.id)?catalog[scenario.id]:null;
 if(!wire)return {sender:scenario.fieldName||'战时统帅部',recap:'',paragraphs:scenario.brief.slice(0,1),focus:[]};
 const completed=new Set(battle.routeProgress().filter(stage=>stage.completed).map(stage=>stage.id));
 const eastResult=battle.s.career.missions?.['de-brest']?.outcome;
 const recap=wire.recaps?.find(([required,,outcome])=>required.every(id=>completed.has(id))&&(!outcome||outcome===eastResult))?.[1]||'';
 const focus=wire.focus.filter(id=>scenario.facilities.some(node=>node.id===id));
 const scene=scenario.terrainRevision===1&&wire.terrainScene?wire.terrainScene:wire.scene;
 return {sender:wire.sender,recap,paragraphs:[recap||wire.opening,scene],focus};
}

const finalTelegrams={
 france:{
  id:'france-armistice',missionId:'fr-amiens-1918',title:'停战的钟声',
  sender:'法军最高统帅部',date:'1918年11月11日 · 贡比涅',alternateHistory:false,
  paragraphs:[
   '协约国持续进攻，德军已无力维持西线。长期封锁造成粮食和原料短缺，国内经济也撑不住继续作战的开支。',
   '德国代表在贡比涅森林签署了停战协定。1918年11月11日上午十一时，西线停止交火。法国与协约国赢得了这场战争。',
   '从乌尔克河到亚眠，你一路把部队带了过来。亚眠之后，联军又走过三个月的战斗。干得好，指挥官！'
  ]
 },
 moscow:{
  id:'germany-east-moscow',missionId:'de-brest',title:'莫斯科回电',
  sender:'德军东线总指挥部',date:'1918年春 · 莫斯科',alternateHistory:true,
  paragraphs:[
   '莫斯科铁路指挥部已由德军控制。十月革命政府的抵抗被镇压，重组后的苏维埃政府提前成立苏联，接受了德国的从属条款。',
   '东线的战事告一段落。调度处正在点验还能开动的列车，获准西调的部队将带着军需转赴另一条战线。',
   '致东线各部。最后一份战报已送达柏林。辛苦了，诸位。'
  ]
 },
 brest:{
  id:'germany-east-brest',missionId:'de-brest',title:'布列斯特停战回电',
  sender:'德军东线总指挥部',date:'1918年2月 · 布列斯特',alternateHistory:true,
  paragraphs:[
   '代表团已经平安返回，签署的停战文件送到东线总指挥部。沿铁路作战的各军接到停止交火的通知。',
   '东线的运力将用于补充西线。今天第一列西行军列过站时，调度员把战壕名单换成了车次表。'
  ]
 },
 paris:{
  id:'germany-west-paris',missionId:'de-amiens',title:'巴黎与海峡',
  sender:'德军最高统帅部',date:'1918年秋 · 西线',alternateHistory:true,
  paragraphs:[
   '巴黎失守后，法国政府宣布投降。英军远征军结束在大陆的作战，最后一批部队已渡过海峡撤回英国本土。',
   '伦敦传来消息。商船接连误期，面粉涨价，几座港口已经停工。议会不肯再批战费，英国内阁已与德国签署和约。',
   '柏林发来了和约附图。法国本土和比利时都已并入德国。西行军列开始调头，站台上在点验返程人员。',
   '指挥官，干得好，我们胜利了。'
  ]
 },
 amiens:{
  id:'germany-west-amiens',missionId:'de-amiens',title:'亚眠停战回电',
  sender:'德军最高统帅部',date:'1918年8月 · 亚眠',alternateHistory:true,
  paragraphs:[
   '亚眠外侧的转运线已由德军控制。协约国接受停战，德国与同盟国取得战争胜利。',
   '各军接到停止交战的命令。铁路调度处开始安排补充民用物资，前线和后方都将逐步恢复平时的秩序。'
  ]
 }
};

const retiredFrance={...finalTelegrams.france,id:'france-piave-armistice',missionId:'piave-crossing',
 paragraphs:[...finalTelegrams.france.paragraphs.slice(0,2),'从乌尔克河到皮亚韦河，你带领部队坚持到了最后。干得好，指挥官！']};
function endings(battle){
 const completed=new Set(battle.routeProgress().filter(stage=>stage.completed).map(stage=>stage.id));
 const main=battle.routeScenarios;
 const fullyWon=main.every(scenario=>completed.has(scenario.id));
 if(battle.route==='FR'){
  const oldRouteWon=battle.s.career.missions?.['piave-crossing']?.best>=60&&main.filter(c=>!c.marne&&!c.amiens).every(c=>completed.has(c.id));
  return [...(oldRouteWon?[retiredFrance]:[]),...(fullyWon?[finalTelegrams.france]:[])];
 }
 if(battle.route!=='DE')return [];
 const eastWon=completed.has('de-brest')&&(battle.s.career.legacyEastEnding||main.every(scenario=>scenario.theatre!=='东线'||completed.has(scenario.id)));
 const records=battle.s.career.missions;
 const result=[];
 if(eastWon)result.push(records?.['de-brest']?.outcome==='moscow-settlement'?finalTelegrams.moscow:finalTelegrams.brest);
 if(completed.has('de-amiens')&&(records?.['de-amiens']?.outcome==='paris-channel'||battle.s.career.legacyWestEnding||main.every(scenario=>scenario.theatre!=='西线'||completed.has(scenario.id))))result.push(records?.['de-amiens']?.outcome==='paris-channel'?finalTelegrams.paris:finalTelegrams.amiens);
 return result;
}

function victoryEnding(battle){
 if(battle.s.phase!=='won')return null;
 const telegram=endings(battle).find(report=>report.missionId===battle.s.scenario);
 if(!telegram)return null;
 if(battle.isParisFinale()&&(!battle.s.germanOperation.parisFallen||!battle.status().objectives.every(goal=>goal.met)))return null;
 if(legacyFinale(battle,battle.config))return battle.s.scenario==='de-brest'?finalTelegrams.brest:finalTelegrams.amiens;
 // The new German finales must record their actual victory conditions before showing the current result.
 if(telegram===finalTelegrams.brest||telegram===finalTelegrams.amiens)return null;
 return telegram;
}

const historyNotes={
 'ourcq-rail':'取材自1914年9月第一次马恩河战役中的乌尔克河战斗。铁路枢纽与补给网是对局部战场的缩写。',
 'aisne-bridgehead':'背景是第一次马恩河战役后联军推进至埃纳河、德军依托高地阻击的局势。车队撤运为原创任务。',
 'champagne-offensive':'取材自1915年9月第二次香槟战役。这里用村庄与第二道阵地表现突破纵深防御的困难。',
 'verdun-lifeline':'原型是1916年凡尔登战役，以及经巴勒迪克通向凡尔登的公路运输和部队轮换。',
 'vosges-raids':'以一战孚日山脉的山地阵地战为背景。侦察机的报告、山口车队与这次破袭均为游戏推演。',
 'marne-rock':'1918年7月15日，美军第3师在马恩河南岸参与阻击。第38步兵团坚守河畔铁路一带，“马恩磐石”之名源于这场战斗。谷口、渡点和接防时限经过压缩。',
 'soissons-counterstroke':'1918年7月18日，协约国自苏瓦松方向反攻，步兵与坦克从勒茨森林方向展开。合围目标与守军调动为游戏推演。',
 'fr-amiens-1918':'1918年8月8日，英国第四集团军与法国第一集团军在亚眠以东发动攻势。澳大利亚军与加拿大军承担主要突击，法军从南面推进。游戏把宽正面压缩为三条轴线，每枚军标代表一个可指挥分队。',
 'piave-crossing':'旧版盟军关取材自1918年10月意法部队在佩德罗巴河段渡过皮亚韦河。',
 'de-trench-relief':'以阿图瓦与维米岭一带的长期堑壕对峙为原型。三段阵地上的这次轮换属于架空行动。',
 'de-city-hold':'1918年10月德军撤离里尔，英军于17日进入该城。本关把撤离前的街区交接改编成守备任务。',
 'de-tannenberg':'取材自1914年8月坦嫩贝格战役。铁路调动、德军合围与俄军分散是本关背景。',
 'de-masuria':'取材自1914年9月第一次马祖里湖战役。失联前哨与侦察任务为局部推演。',
 'de-lodz':'取材自1914年11月罗兹战役。舍费尔所部在布热济内一带突围、与德军主力重新会合。点名册、林间道路与归队人数为关卡缩放。',
 'de-gorlice':'取材自1915年5月德奥军的戈尔利采—塔尔努夫攻势。切断通信是原创局部目标。',
 'de-naroch':'取材自1916年3月俄军为策应凡尔登而发起的纳罗奇湖攻势，交战期间出现解冻和泥泞。湖岸出口、接防时间与具体部队为玩法改编。',
 'de-riga':'取材自1917年9月德军强渡道加瓦河、进攻里加的行动。桥位和工兵作业经过缩放。',
 'de-somme':'背景是1916年7月1日开始的索姆河攻势。三个梯队和接防站用来表现纵深守备。',
 'de-cambrai':'原型是1917年康布雷战役中的英军坦克攻势与11月30日德军反攻。具体战车回收任务经过改编。',
 'de-michael':'取材自1918年3月21日开始的米夏埃尔攻势。车运军需任务表现快速推进与补给脱节。',
 'de-lys':'取材自1918年4月德军在佛兰德的利斯河攻势，中继站与通信破袭为游戏设计。',
 'de-brest':'从东线战争、十月革命与布列斯特和谈分岔。攻占莫斯科、苏联提前成立并成为德国附属国都是架空结局。',
 'de-amiens':'从1918年西线攻势分岔。史实中协约国赢得了战争；本路线的巴黎陷落、法国投降和英军渡海均为架空结局。'
};
function historicalNote(scenario){return historyNotes[scenario.id]||'';}
return {dispatch,prologue,endings,victoryEnding,historicalNote};
});
