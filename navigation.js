/* Shared feature directory and safe, buildless rulebook rendering. */
(function(root){
'use strict';
const features=[
 ['cabinet','内阁议程','选定九十天计划，调整生产与科研并分配成果','国家治理','议程 内阁 工人住宅 国立工学院 商港复航 前线储备','action','cabinet'],
 ['music','战地留声机','选择乐曲、调整音量或随战局切换','报告与帮助','配乐 音乐 音量 切歌 曲目','action','music'],
 ['opening-plan','开局建议','首月在指挥部安排科研与国策，之后查看参谋简报','报告与帮助','新手 入门 上手 开局 第一天 第一个月 科研 国策','action','opening-plan'],
 ['parliament','派系治理与国家议会','查看议案宣传、跨派协商、王室敕令、工人授权与税收','国家治理','议会 派系 赞成 反对 投票 宣传 税收 税制 审议 动员 宣战 王室 御前 合法性 军队忠诚 工人 工业动员 劳动保障','action','parliament-room'],
 ['staff','参谋简报与计划进度','汇总财政、军备、国内风险与闲置计划，点击前往处理','报告与帮助','待办 简报 提醒 休整 进度 计划 赤字 闲置','action','staff-brief'],
 ['budget','财政与经济政策','查看每日收支、债务，切换民用经济或动员政策','国家治理','财政 钱 赤字 收入 经济','development','budget'],
 ['political-decisions','政治决议台','按国内与外交分类查看措施、费用、执行和反弹','国家治理','政治决议 搜捕 共产党 审查 工人 议会 外交民意','action','political-decisions'],
 ['regions','地区建设','选建筑后直接点击地图，可建补给中心、铁路、防空阵地、工厂与军用设施','国家治理','地区建设 选址 建造 工事 碉堡 民用工厂 军用工厂 机场 空军基地 补给中心 铁路 防空 港口 海军基地','construction'],
 ['projects','国家建设','工业园区、铁路、教育和民生项目','国家治理','建设 工厂 铁路 教育 卫生 发展','development','projects'],
 ['decisions','国家决议与政治行动','演习、改革、政治搜捕、劳工保障、外交民意' ,'国家治理','演习 公债 改革 赚钱 搜捕 共产党 政治决议 议会 民意 饼图','development','decisions'],
 ['milestones','里程碑与设置','发展奖励、自动补兵和科研暂停','国家治理','里程碑 成就 自动补充 暂停 设置','development','settings'],
 ['focus','国策全图','同图浏览全部国策，搜索、缩放、前置与后续定位','国家治理','国策 阵营 中立 同盟 协约 转向','focus'],
 ['research','科技研发','选择科技分支、模块和科研槽位','工业与科研','科研 研发 底盘 机身 舰体 模块 科技','research'],
 ['allocation','工业配比与仓储','分配军工、民用与船坞产能，查看装备和工业点','工业与科研','生产 配比 仓库 装备 火炮 工业点','production','allocation'],
 ['tank','坦克设计与生产','自由组合装甲模块，定型并安排产线','工业与科研','坦克 装甲 引擎 炮塔 机枪 底盘 产线','production','tank'],
 ['plane','飞机设计与生产','组合机身、发动机、武器与装甲','工业与科研','飞机 机身 航空 自定义 设计 产线','production','air'],
 ['ship','军舰设计与生产','组合舰体、动力、武器与装甲','工业与科研','军舰 舰艇 舰体 自定义 设计 产线','production','navy'],
 ['army-command','陆军指挥与集团军','选择部队、建立编组并整组下令','军事指挥','陆军 指挥 集团军 编组 移动 进攻 停止','military','command','army'],
 ['division-builder','师编制工坊','配置营级模块、保存模板、招募和改编现役师','军事指挥','师编组 编制 模板 营 火炮 工兵 骑兵 坦克 卡车 改编','action','division-builder'],
 ['ordnance','军需产线','分配步兵装备、火炮、支援装备与卡车的产能','工业与科研','火炮 步枪 支援装备 卡车 军需 生产','action','ordnance'],
 ['army-training','训练陆军','查看陆军上限、训练编制与资源缺口','军事指挥','训练 陆军上限 扩军 招兵 组建 师 不足 坦克师 预设 编制','military','training','army'],
 ['army-roster','陆军部队名册','按国旗和部队名称定位可指挥的师','军事指挥','名册 师 部队 定位 军队','military','roster','army'],
 ['navy-command','海军编组与部署','拆分舰队、独立海域、巡逻或封锁','军事指挥','海军 舰队 编组 部署 制海 海域 封锁','military','command','navy'],
 ['navy-training','训练海军','现役型号选择、库存和舰艇训练','军事指挥','海军 训练 入役 舰艇 库存','military','training','navy'],
 ['air-command','空军编组与部署','设置基地、战区、制空、对地或反舰任务','军事指挥','空军 航空 编组 部署 基地 制空 支援 航程','military','command','air'],
 ['air-training','训练空军','现役型号选择、飞机库存与入役','军事指挥','空军 飞机 训练 入役 库存','military','training','air'],
 ['region','地区资料与建筑','查看选中地区的地形、本地建筑和建设入口','军事指挥','工事 防御 修建 地形 地区','action','region-tools'],
 ['map-relief','切换地形起伏','开关山脉明暗，只改变显示','地图与显示','地图 立体 山脉 晕渲 平面 地形 画质','action','map-relief'],
 ['interface-theme','浅色 / 深色模式','切换整套界面配色，当前浏览器记住选择','地图与显示','亮度 颜色 浅色 深色 昼夜 主题','action','interface-theme'],
 ['side-panels','切换侧栏显示','展开或收起左右面板，保留顶部资源与菜单','地图与显示','侧栏 面板 大地图 隐藏 展开 收起 指挥台','action','side-panels'],
 ['battles','前线接触战','定位当前战斗和正在接敌的部队','报告与帮助','战斗 接触战 前线 战场','action','battles'],
 ['country','选择国家与剧本','查看国家特色，选择新的战役起点','国家治理','国家 新游戏 换国家 1910 1914','action','countries'],
 ['subjects','附属国联合指挥','接管军队、召集共同参战或交还指挥','外交与战争','傀儡 附属国 联合指挥 参战 召集 接管','action','subject-room'],
 ['diplomacy','外交与国家情报','贸易、互不侵犯、改善关系、结盟和战争准备','外交与战争','外交 结盟 邀请结盟 贸易 情报 宣战 战争准备 关系','diplomacy','countries'],
 ['alignment','外交路线管理','查看阵营政策和重定外交条件','外交与战争','中立 阵营 路线 转向 自主集团','diplomacy','alignment'],
 ['peace','和平会议与附属关系','战后谈判、领土、建立傀儡国、接管附属国和赔款','外交与战争','和谈 谈判 点数 领土 吞并 傀儡 接管附属国 宗主 赔款 独立','peace'],
 ['war','当前战况与伤亡','己方、附属国、交战国当前力量及战争贡献','报告与帮助','战况 伤亡 战功 贡献 损失','action','war-report'],
 ['statistics','统计中心','集中查看繁荣稳定、财政生产、军队补给、伤亡贡献、科研外交与世界数据','报告与帮助','统计 数据 繁荣 稳定 伤亡 师数 财政 兵力 工业 人数 所有 总览','action','statistics'],
 ['world','世界力量排名','当前国力、逐项得分和各国情报','报告与帮助','国力 统计 排名 综合 世界','action','report'],
 ['political-reform','政体改革、支持度与内战','派别支持、制度国策、军队忠诚、宪制改革和国内战线','外交与战争','政体 政治 支持度 合法性 资本主义 社会主义 苏联 革命 内战 立宪','action','political-room'],
 ['autonomy','自治与独立进程','治理概览、独立条件对照、建设进度与请求回应','外交与战争','附属国 傀儡 自治 独立 殖民 支持度 独立战争 贡赋 冷却 治理','action','autonomy-room'],
 ['landing-repair','登陆损失补偿','旧版登陆损失修复，在战役菜单补领一次 25 个师','报告与帮助','登陆 补偿 消失 25 师 修复','action','menu'],
 ['news','国际大事与新闻档案','查阅七月危机的结局、政府回应与本局宣战号外','报告与帮助','新闻 历史 时代 史实 飞艇 飞机 发明 兴登堡 卫星 换阵营 外交动向 大事件 萨拉热窝 七月 危机 结局 原因 和平 宣战 报纸 国际','action','news-archive'],
 ['logs','世界电报','查看外交、战斗、建设和科研记录','报告与帮助','日志 电报 历史 记录','action','logs'],
 ['home','游戏主菜单','继续、新建、读取战役与查看规则','报告与帮助','首页 主菜单 开始 菜单','action','home'],
 ['save-safety','保存与备份中心','存档位置、窗口冲突、另存分支与备份文件','报告与帮助','保存 丢档 存档没了 本地 正式 迁移 备份 恢复 安全 另一窗口 冲突 保存失败 另存 云存档 JSON','action','save-safety'],
 ['archives','沙盒存档','独立存档、命名、删除、回收站恢复与导入导出','报告与帮助','战役档案 沙盒模式 存档 读档 档位 导入 导出 另存为 备份 删除 恢复 回收站','action','archive-library'],
 ['manual','完整规则手册','按章节或关键词查询全部规则','报告与帮助','规则 手册 教程 帮助 操作','action','rules'],
 ['save','存档与战役菜单','保存、读取、导入导出和新战役','报告与帮助','保存 读取 导入 导出 存档 换国家','action','menu']
].map(([id,title,description,group,keywords,tab,view,force])=>({id,title,description,group,keywords,tab,view,force}));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function inline(s){return escape(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,label,url)=>{const file=url.split('#')[0].split('/').at(-1);if(file.endsWith('.md'))return `<button class="rule-inline-link" data-action="rules" data-file="${escape(file)}">${label}</button>`;if(/^https:\/\//.test(url))return `<a class="rule-inline-link" href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;return label;});}
function markdown(source){const lines=source.split('\n'),out=[];let list=false,table=false,code=false;const close=()=>{if(list){out.push('</ul>');list=false;}if(table){out.push('</tbody></table></div>');table=false;}};for(const line of lines){if(line.startsWith('```')){close();out.push(code?'</code></pre>':'<pre><code>');code=!code;continue;}if(code){out.push(escape(line)+'\n');continue;}if(!line.trim()){close();continue;}if(/^\|(?:\s*:?-+:?\s*\|)+$/.test(line))continue;if(line.startsWith('|')){if(list){out.push('</ul>');list=false;}if(!table){out.push('<div class="rule-table"><table><tbody>');table=true;}out.push('<tr>'+line.split('|').slice(1,-1).map(c=>'<td>'+inline(c.trim())+'</td>').join('')+'</tr>');continue;}if(table){out.push('</tbody></table></div>');table=false;}const heading=line.match(/^(#{1,4}) (.+)/);if(heading){close();const n=Math.min(4,heading[1].length+1);out.push(`<h${n}>${inline(heading[2])}</h${n}>`);}else if(/^[-*] |^\d+\. /.test(line)){if(!list){out.push('<ul>');list=true;}out.push('<li>'+inline(line.replace(/^[-*] |^\d+\. /,''))+'</li>');}else{close();out.push('<p>'+inline(line.replace(/^> /,''))+'</p>');}}close();if(code)out.push('</code></pre>');return out.join('');}
root.WarNavigation={features,escape,markdown};
})(window);
