# In This Town, Lost Things Walk Home — 故事与分镜提示词（草稿版）

> 制作流程（周嘉 2026-12-27 固定流程）：爆款小镇规则结构复刻（规则钩子→后果蒙太奇→传说→主角不合群→异常→麻烦/群众反应→温暖反转→回调→订阅梗），内容与角色全部原创差异化，不抄任何现有视频。本文件为草稿版分镜依据，场景严格按此搭建；最终版在周嘉审核草稿后优化。

## 中文梗概
午夜，这个小镇丢了的东西会自己走回家：雨伞蹦跳过街、单只鞋自己走路、镇长的钥匙串叮当回家。传说它们认得主人的门。新搬来的 Leo 弄丢了红色风筝，等了一整夜它却没回来——第二天早上，风筝出现在独居的 Rose 奶奶家门口，她抱着它哭了。镇长怪 Leo 弄坏了规矩，东西开始走错门、街上一片混乱。反转：东西走回的不是主人的家，而是最想念它的人身边——Rose 年轻时有一只一模一样的红风筝。Leo 把风筝送给她，两人一起放。结尾梗：订阅吧，在你的袜子自己走掉之前。

## 英文旁白稿（97 词，TTS 实测 27.6 秒，混音 pitch +4 变童声，0.4 秒起）
```
In this town, lost things walk home at midnight.
Umbrellas hop. Shoes walk. The mayor's keys jingle home.
Everyone says they know their owner's door.
I'm Leo. I just moved here, and I lost my red kite.
I waited all night. It never came back.
Next morning, it sat at Grandma Rose's door. She hugged it, crying.
The mayor blamed me. Then everything walked to the wrong house!
Lost things don't find owners. They find who misses them most.
Rose once had a kite just like mine.
We flew it together. Subscribe, before your socks walk away!
```

## 角色（原创，互不重样）
- **Leo**（旁白主角，scale 0.92）：藏青棒球帽（盒体帽檐）、绿外套星星徽章、深灰裤、白鞋；圆眼+雀斑。
- **Grandma Rose**（scale 1.05）：灰白发髻、圆框眼镜、皱纹、紫色上衣。
- **Mayor**（scale 1.18）：秃顶侧发、粗眉八字胡、深蓝西装感上衣、红领带盒。
- **镇民群众**：crowd 系统随机发型服装，负责转头/跳/欢呼反应。
- **会走路的道具**（自建几何体）：蓝雨伞（锥面+弯柄，蹦跳）、红白单鞋（鞋盒+鞋头）、金钥匙串（圆环+钥匙齿）、红色菱形风筝（双三角+尾巴飘带）、白袜子（结尾梗）。

## 场景
一条主街贯穿全片：两侧带真实屋顶的房子（gable/hip/flat 商铺）、路灯、长椅、邮箱、树、规则海报板；夜晚（星空月亮+暖窗）与白天（蓝天云朵）按镜头切换 sky.setTime。Leo 家在左侧蓝房子，Rose 家在右侧粉房子，镇长站在商铺前。

## 逐段分镜表（17 镜，30fps，帧 1=0.00s，旁白 0.4s 起）
| 镜 | 时间/帧 | 旁白 | 画面详细提示词 | 动态提示词 | 字幕关键词 |
|---|---|---|---|---|---|
| S01 | 0.0-2.7s f1-81 | In this town, lost things walk home at midnight. | 夜晚小镇航拍：星空月亮、暖黄窗光、主街两侧彩色屋顶房子，街道上小道具在移动，竖屏构图街道纵深居中 | 相机高空缓降推近街道；雨伞/鞋/钥匙在街面各自朝房子移动；路灯微光 | LOST THINGS / MIDNIGHT |
| S02 | 2.7-4.6s f82-137 | Umbrellas hop. Shoes walk. | 街道低机位近景：蓝雨伞左前景、红白单鞋右前景，背景房子虚化感，夜光暖 | 相机横移跟拍；雨伞一蹦一蹦前进、伞面开合；鞋子左右摇摆迈步、鞋带晃动 | UMBRELLAS / SHOES |
| S03 | 4.6-6.2s f138-187 | The mayor's keys jingle home. | 镇长站在商铺门口台阶上，秃顶八字胡深蓝上衣，金钥匙串在前景地面 | 相机缓推；钥匙串蹦跳着滚向镇长脚边；镇长低头、伸手、满意点头 | MAYOR'S KEYS |
| S04 | 6.2-8.2s f188-246 | Everyone says they know their owner's door. | 白天广场：规则海报板居中，镇民群众分列两侧，房子在后 | 相机推近海报再横移；群众齐转头看海报、有人指向自家门 | OWNER'S DOOR |
| S05 | 8.2-9.6s f247-288 | I'm Leo. I just moved here, | 白天主街，Leo 藏青帽绿外套正面中景，背景搬家纸箱与蓝房子 | Leo 朝相机走来挥手；相机后退跟拍；表情笑 | LEO |
| S06 | 9.6-11.0s f289-330 | and I lost my red kite. | Leo 侧面，红风筝在头顶右上方，树与屋顶背景 | 风筝被风卷走飘向远处屋顶；Leo 伸手追两步停下，表情惊讶转难过；相机上摇跟风筝 | RED KITE |
| S07 | 11.0-13.1s f331-394 | I waited all night. It never came back. | 夜晚 Leo 家门廊：Leo 坐台阶，空门垫前景，月亮星空，暖窗光 | 相机慢推近；Leo 托腮、打哈欠、摇头，门垫始终空着；远处道具走过不进他家 | ALL NIGHT / NEVER |
| S08 | 13.1-14.3s f395-427 | Next morning, it sat at Grandma Rose's door. | 清晨 Rose 粉房子门口特写：红风筝靠在门边，门垫、花盆 | 相机推近风筝；风筝尾巴轻晃；门缓缓打开一条缝 | ROSE'S DOOR |
| S09 | 14.3-15.4s f428-460 | (同上句尾) | Rose 奶奶开门全景，灰发髻圆眼镜紫上衣，Leo 从画面左跑入停住 | Rose 低头看见风筝捂嘴；Leo 刹车、瞪大眼；相机横移 | — |
| S10 | 15.4-16.8s f461-503 | She hugged it, crying. | Rose 中近景抱风筝，Leo 在旁，晨光 | Rose 抱紧风筝肩膀微抖、闭眼笑中带泪；Leo 表情由惊讶转心软；相机慢推 | HUGGED / CRYING |
| S11 | 16.8-18.3s f504-548 | The mayor blamed me. | 低机位镇长占画面大半指着 Leo，群众在后，商铺背景 | 镇长手指点动、眉毛竖起；Leo 后退半步低头；群众齐转头看 Leo | BLAMED ME |
| S12 | 18.3-19.9s f549-598 | Then everything walked to the wrong house! | 街道全景：雨伞/鞋/钥匙/袜子交叉乱走，群众四散 | 相机快速横移；道具互相撞、转圈、进错门；群众跳起、抱头、追道具 | WRONG HOUSE |
| S13 | 19.9-21.5s f599-645 | Lost things don't find owners. | Leo 近景正面，背景混乱虚化的人群道具 | Leo 抬头眼睛一亮、举起一根手指；相机推近脸；周围动作放慢感 | OWNERS |
| S14 | 21.5-23.1s f646-692 | They find who misses them most. | 街道暖光：雨伞蹦向撑手的小女孩方向、钥匙回镇长、鞋回主人门前，群众安静微笑 | 相机缓拉远；道具各归其位、主人弯腰接住；群众点头鼓掌 | MISSES THEM MOST |
| S15 | 23.1-25.0s f693-749 | Rose once had a kite just like mine. | Rose 与 Leo 并排中景，Rose 抱风筝，背景她的粉房子 | Rose 轻抚风筝讲述状点头；Leo 把风筝线递给她、两人相视笑；相机慢推 | JUST LIKE MINE |
| S16 | 25.0-26.0s f750-781 | We flew it together. | 白天广角：Leo 与 Rose 在街心，红风筝高高飞在蓝天白云间，群众围观 | 相机上摇跟风筝再拉远；两人一起拉线、风筝左右摆尾；群众欢呼举手 | TOGETHER |
| S17 | 26.0-30.0s f782-900 | Subscribe, before your socks walk away! | Leo 正面近景+订阅按钮弹入上方，白袜子从前景走过，街道背景 | Leo 指向上方按钮眨眼笑；袜子迈步走出画面；最后 0.7s 定格 | SUBSCRIBE / SOCKS |

## 音效设计（合成音效，cues 对准动作帧）
雨伞蹦跳 boing、鞋步 knock、钥匙 rattle（小声）、风筝 whoosh、开门 knock、群众跳 boing 群、反转 shimmer、结尾 pop+ding。旁白 pitch +4。无背景音乐（草稿版，待周嘉定）。

## 拟用标题（草案）
- TikTok/YouTube Shorts: `In This Town, Lost Things Walk Home at Midnight 😱 #shorts`
- 备选: `My Kite Walked to the WRONG House...` / `Lost Things Find Who Misses Them Most ❤️`

## 标签草案
#robloxanimation #blocky #animation #shorts #storytime #townrule #lostthings #wholesome #cartoon #fyp

## 草稿渲染规格
540×960 以下草稿：scale=0.35（378×672）look=flat，CPU SwiftShader，渲染后放大 720×1280 供审核。最终版再按草稿优化（半分辨率电影感/全高清耗时另报）。
