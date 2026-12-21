/* Curated real-world era references, separate from alternate campaign politics. */
(function(root,factory){if(typeof module!=='undefined'&&module.exports)module.exports=factory;else factory(root.WarGame,root.WarData);})(typeof window!=='undefined'?window:globalThis,function(Game,D){
'use strict';const P=Game.prototype;
const stories=[
 ['wright','1903-12-17','莱特兄弟实现动力飞行','美国 · 基蒂霍克','aviation','莱特兄弟在北卡罗来纳州完成了可操纵、持续的载人动力飞行。首次飞行持续约 12 秒，开启了航空发展的新时代。','https://www.nps.gov/wrbr/learn/historyculture/thefirstflight.htm'],
 ['south-pole','1911-12-14','阿蒙森探险队抵达南极点','南极','science','阿蒙森率领的挪威探险队抵达南极点。极地考察推动了地理知识、严寒装备与远距离后勤经验的积累。','https://www.rmg.co.uk/stories/maritime-history/race-south-pole-scott-amundsen'],
 ['eclipse','1919-05-29','日全食考察观测星光偏折','普林西比岛 / 巴西','science','两支考察队利用日全食拍摄太阳附近的恒星，为检验广义相对论提供观测资料。分析结论在随后公布，不能把观测当天写成成果已经宣布。','https://science.nasa.gov/mission/hubble/science/science-behind-the-discoveries/hubble-gravitational-lenses/'],
 ['atlantic-flight','1919-06-15','首次不间断跨大西洋飞行完成','爱尔兰 · 克利夫登','aviation','阿尔科克与布朗从纽芬兰起飞，于次日抵达爱尔兰，完成首次不间断跨大西洋飞行。这次航行展示了航空跨越大洋的可能，也暴露了气象与导航方面的挑战。','https://www.rafmuseum.org.uk/blog/a-transatlantic-tale/'],
 ['bbc-radio','1922-11-14','BBC 开始每日无线电广播','英国 · 伦敦','science','BBC 通过伦敦的 2LO 电台开始每日广播。无线电逐渐成为新闻、音乐与公共信息传递的新渠道。','https://blog.scienceandmediamuseum.org.uk/this-week-in-broadcasting-history-the-bbc-began-daily-transmissions/'],
 ['tutankhamun','1923-02-16','图坦卡蒙墓室开启','埃及 · 帝王谷','science','考古人员正式开启图坦卡蒙墓葬的墓室，原始记录保存了现场过程。这是 1922 年发现墓葬之后的另一重要节点，并非首次发现日期。','https://tutankhamun.griffith.ox.ac.uk/miscellaneous/maces-typewritten-account-opening-burial-chamber-taa-iv01'],
 ['television','1926-01-26','贝尔德展示电视影像','英国 · 伦敦','science','贝尔德向来宾展示能够传送活动影像的电视设备。早期机械电视的画面仍很有限，但为后来的影像传播提供了实验基础。','https://collection.sciencemuseumgroup.org.uk/objects/co34789'],
 ['liquid-rocket','1926-03-16','戈达德液体燃料火箭首飞','美国 · 奥本','science','戈达德试射了液体燃料火箭，飞行时间短暂，却验证了这种推进方式。它是实验航空与航天史的一步，不代表本战役已经研制出实用导弹。','https://www.si.edu/object/nasm_A19850176000'],
 ['lindbergh','1927-05-21','林德伯格独自飞抵巴黎','法国 · 巴黎','aviation','林德伯格驾驶圣路易斯精神号完成纽约至巴黎的独自不间断飞行。这次航行使跨大西洋航空受到更广泛的公众关注。','https://airandspace.si.edu/explore/stories/charles-lindbergh'],
 ['pluto','1930-03-13','冥王星发现向公众公布','美国 · 洛韦尔天文台','science','洛韦尔天文台宣布发现后来被命名为冥王星的天体。汤博此前在 2 月 18 日比较照相底片辨认出它的移动；今日的天体分类与当时不同。','https://collectionslowellobservatory.omeka.net/exhibits/show/historic-buildings/pluto-discovery-telescope-dome'],
 ['stratosphere','1931-05-27','载人气球进入平流层','欧洲 · 高空探测','aviation','皮卡尔与基普费尔乘密闭吊舱气球升入平流层，创造了当时的高度纪录。高空观测为大气研究及密闭舱技术积累了经验。','https://collection.sciencemuseumgroup.org.uk/objects/co74659/world-altitude-record-commemorative-medal'],
 ['earhart','1932-05-21','埃尔哈特独自飞越大西洋','北爱尔兰','aviation','埃尔哈特从纽芬兰起飞，于次日抵达北爱尔兰，成为首位独自飞越大西洋的女性。这项成就推动了公众对长途航空及女性飞行员的关注。','https://www.nps.gov/articles/amelia-earhart-birthplace.htm'],
 ['bbc-tv','1936-11-02','BBC 正式电视服务开播','英国 · 亚历山德拉宫','science','BBC 从亚历山德拉宫开始正式电视服务。电视从实验演示走向定期节目，但早期接收范围与家庭普及程度仍然有限。','https://www.alexandrapalace.com/our-history/bbc-at-the-palace/'],
 ['hindenburg','1937-05-06','兴登堡号飞艇失事','美国 · 莱克赫斯特','airship','兴登堡号飞艇在准备降落时起火坠毁，现场影像与广播记录使灾难广为人知。事故加深了社会对大型载客飞艇安全的担忧。','https://www.archives.gov/press/press-releases/2003-12'],
 ['penicillin','1945-12-11','弗莱明发表青霉素诺贝尔演讲','瑞典 · 斯德哥尔摩','science','弗莱明在诺贝尔演讲中回顾青霉素研究，并提醒人们注意不当使用药物的风险。这是演讲日期，不能与 1928 年的早期发现混为一谈。','https://www.nobelprize.org/uploads/2018/06/fleming-lecture.pdf'],
 ['who','1948-04-07','世界卫生组织宪章生效','国际卫生合作','science','世界卫生组织宪章在获得所需数量的批准后正式生效。这个机构为各国在疾病防治、卫生信息与公共健康方面的协作提供了新的组织框架。','https://www.who.int/about/governance/constitution'],
 ['sputnik','1957-10-04','人类首颗人造地球卫星升空','地球轨道','science','现实历史中，苏联发射斯普特尼克一号，将人造卫星送入地球轨道。地面接收到了它的无线电信号，人类航天活动由此迈入新的阶段；这不意味着本局俄国必然成为苏联。','https://www.nasa.gov/history/dawn-of-the-space-age/']
];
for(const [key,date,title,place,illustration,history,source]of stories)D.internationalEvents.push({key,date,title,place,illustration,history,source,section:'时代新闻 · 史实档案',choices:illustration==='airship'?[{label:'推动交通安全与国际协作',detail:'稳定度 +2 · 与各国关系 +3；不直接改变飞艇、飞机或舰艇数量',action:'safety'},{label:'组织专家研究安全经验',detail:'政治力 +15；不自动解锁装备模块',action:'study'}]:[{label:'组织学界研究与公开交流',detail:'政治力 +15；不自动解锁科技、武器或新增部队',action:'study'},{label:'鼓励民间技术与公共事业发展',detail:'繁荣度 +2；不自动增加工厂或改变阵营',action:'transport'}]});
D.internationalEvents.sort((a,b)=>a.date.localeCompare(b.date)||a.key.localeCompare(b.key));
P.eraNewsContext=function(){return '本条按照现实历史的时间线收录，属于史实档案，不断言架空战役中的国家、人物或机构必定经历相同事件。即使本局未爆发一战或相关国家已改变，仍可了解这个时代的真实新闻；政府回应只影响本局的政治力、繁荣或社会政策，不强制战争、不赠送装备。';};
P.processEraNews=function(){const due=D.internationalEvents.filter(e=>{const day=this.dayForDate(e.date);return day>=0&&day>this.s.eraNewsThrough&&day<=this.s.day&&!this.s.newsSeen[e.key];});this.s.eraNewsThrough=this.s.day;if(!due.length)return;const latest=due.at(-1);for(const e of due.slice(0,-1))this.s.newsSeen[e.key]=true;this.publishNews(latest.key,{...latest,kind:'historical',context:this.eraNewsContext()});};
P.eraNewsArchive=function(){const today=this.date().toISOString().slice(0,10);return D.internationalEvents.filter(e=>e.date<=today).slice().reverse();};
const init=P.initializeCampaign;
P.initializeCampaign=function(fresh=false){init.call(this,fresh);if(this.s.eraNewsVersion===undefined){this.s.eraNewsVersion=1;this.s.eraNewsThrough=fresh?-1:Math.max(-1,this.s.day-1);}if(this.s.eraNewsVersion!==1||!Number.isInteger(this.s.eraNewsThrough)||this.s.eraNewsThrough< -1||this.s.eraNewsThrough>this.s.day)throw Error('存档时代新闻进度无效');return this;};
});
