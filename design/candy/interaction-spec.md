# 翻盘棋 · 葡萄奶霜 交互与可访问性规范 v1.0（Phase 2）

> 输入：`design/candy/brand-spec.md`（884 行，Phase 1 定稿）+ 仓库实测代码
> 输出对象：Phase 3 前端落地（只写 CSS，不改 DOM / class 名 / 盒子高度）
> 本文件所有仓库引用均带 `文件:行号`，所有对比度为 WCAG 2.1 相对亮度公式**独立复算**（脚本见 §6）

---

## 0. 结论先行

### 0.1 五条必须知道的硬结论

| # | 结论 | 依据 |
|---|---|---|
| **A** | **微信小程序端当前是「零动效」状态**：`platform.css:59-79` 有一条对 `.reversi-app view/text/button/image/scroll-view/input` 全量 `animation:none!important; transition:none!important` 的兜底规则（`#ifdef MP-WEIXIN` 块内，`platform.css:47-148`）。落子/翻子/可落点呼吸/末手印章/爆破/比分/能量/Tab 弹跳**全部被它关掉**，只有 **5 条**自带 `!important` 的动画存活（`platform.css:86-135`：`wx-screen-reveal` ×2、`wx-room-dot`、`wx-sheet-reveal`、`wx-sheet-dismiss`）。主题层若不写 `!important`，MP 端**一条新动效也不会生效**。 | 实测 `dist/build/mp-weixin/app.wxss`：`stone-drop`/`stone-flip`/`legal-breathe`/`seal-in`/`ring`/`energy-pop`/`tab-pop`/`soft-press` 规则均**无** `!important`，被 blanket 压死 |
| **B** | **Phase 3 不要试图给 MP 加动效。** 要让 MP 动，只能在 `theme-candy.css` 里写 `!important`，直接违反 `brand-spec.md` §8.1 规则 1。本阶段结论：**动效只在 H5 落地，MP 保持现状（切页淡入 + 房间号点闪 + 弹层 scale 进出）**，MP 动效列为 Phase 4 议题（需改 `platform.css` 白名单）。 | `brand-spec.md:813` |
| **C** | **规格有 4 处对比度数值复算不符**（详见 §4.1）：黑子/棋盘 规格 10.94 → 实算 **11.65**；白子/棋盘 1.56 → **1.51**；berry-ink/berry-soft 5.16 → **5.03**；白环/黑子 5.81 → **17.61**。其中前两个数的错因已查明：来自**同一行废弃候选**（`#1E1A26` / `#D3CCDF`，复算 10.945 / 1.559），终稿换棋盘色时没同步棋子色。**已由 v1.1 errata 订正为 11.65 / 1.51**。结论方向全部不变。 | §4.1 |
| **D** | **规格自身有 3 处违反自己定的红线**，Phase 3 必须改：①`.bottom-nav button` 用 `ink-3` 承载 10px 文案（3.01:1，违反 §2.3 红线 2，须改 `ink-2` 5.90）；②`.mode-check` 未选中描边 `line-2` 对白卡 1.43:1（< 3，WCAG 1.4.11 不过）；③`.last-ring` 墨环写 `rgba(42,34,51,.50)`，复合到白子只有 **3.11:1**，不是规格写的 5.0 —— 必须用**不透明** `#2A2233`（15.27）。 | §4.1 / §4.3 |
| **E** | **`theme-candy.css` 里禁止声明 `.topbar` 的 `height / min-height / grid-template-columns / margin-top`。** 规格 §5.16 原样照抄了 `grid-template-columns: 44px 1fr 94px` 与 `height: 61px`（并注明「不改」），但 `platform.css:30-36` 用 `.native-phone .topbar` 把这三条改写为 `var(--native-capsule-right) / var(--native-header)`。两者**特异性同为 (0,2,0)**，主题文件在后 → 主题胜 → **微信顶部标题会压到系统胶囊上**。 | `platform.css:30-36`、`design.css:310-320`、`design.css:2621-2625` |

> **§1.6 另有一组与 Phase 1 交接的核对结果**：动效参数 / 呼吸高光 / 语义规则全部采纳；**3 处对比度算错**（黑子/棋盘 10.94→11.65、白子/棋盘 1.56→1.51、berry-ink 5.16→5.03；错因是「废弃候选行数值 + 终稿颜色」混拼，已由 `errata-v1.1.md` 订正）；**2 处事实需修正**（真实高度预算是 **349 且需再减上下安全区**，不是 353；`border: 2px→0` 不是「抵消」而是棋盘变大 4px）；**1 处交接要求的补丁已存在**（`platform.css:424` 已有 `margin: 0`）。

### 0.2 关键任务流与线框要点（状态视角）

```
【落子主链】                    【好友房链】                     【章节/技能链】
legal 格 → tap                 home → 邀请好友 → room            chapters → 锁/未锁
  ↓                              ↓ 生成房间号(loading)             ↓
locked=true (700ms)            room 等待(offline/wait dot)      chapter 练习(棋盘)
  ↓                              ↓ 好友入座                       ↓ 完成
drop 300ms → flip 380ms         room 就绪 → 房主开局              chaptersDone++
  (stagger 32ms, cap 160ms)      ↓                              ↓
  ↓                            game(同落子主链)                  解锁下一章
blast 640ms(可选)
  ↓
计分 score-bump 220ms
  ↓
over → 700ms 后 navigate('result')
```

**线框要点（三处最容易做错）**

1. **棋盘是唯一的信息载体**：`last` / `legal` / `suggested` 三种标记必须在**灰度下也能区分**（§4.3），且三者形状互不重叠（中心圆点 / 双环 / 格内框）。
2. **游戏页高度预算是刚性约束**：`calc(var(--phone-h) - 349px)`（`design.css:4008` 实际生效值，覆盖了 `:2736` 的 322），任何 `height / padding-block / aspect-ratio` 改动都会把棋盘挤出首屏。
3. **底栏三 Tab 只在 home/records/chapters 出现**（`vm.isTabScreen`，`index.vue:631`），modes/join 走 `.mode-dock`（`index.vue:626`，仅 `shortScreen` 时）。两套底部动作区不可同时出现。

---

## 1. 动效系统表

### 1.1 前提事实（先看这段，否则会白做）

| 事实 | 位置 | 对 Phase 3 的含义 |
|---|---|---|
| MP 端全量关闭 animation/transition | `platform.css:59-79`（`#ifdef MP-WEIXIN` 块内） | MP 端任何非 `!important` 动效无效 |
| MP 端 `:active` transform 也被关掉 | `platform.css:80-85` | 按下反馈在 MP 端只能靠 `background/box-shadow` 变化 |
| H5 端无该兜底 | `dist/build/h5/assets/index-C_-Ck0MJ.css` 中无 `.reversi-app scroll-view,...slider{animation:none!important}` | H5 动效正常 |
| `.effects-off` 只覆盖 `.stone/.screen/.sheet` + 一份白名单 | `design.css:2412-2419`、`3170-3173`、`3211-3213`；`polish.css:1305-1317` | **新动效必须显式追加进 `.effects-off`**，否则用户关掉「界面动效」后仍在动 |
| `prefers-reduced-motion` 是元素级兜底 | `design.css:2889-2903`（H5 编译为 `uni-view/uni-text/...`）、`platform.css:171-179` | 挂在 `view/text/button/image` 及伪元素上的新动效**自动**被关；挂在 `scroll-view`/`slider` 上也覆盖 |
| `.sheet` 在 H5 已 `animation: none` | `polish.css:170-182`（`:181`） | 弹层进入动效需要主题层重新声明 |
| 弹层在 H5 **没有退场动画** | `BottomSheet.vue:15-24`：仅 MP 有 150ms `dismissTimer`，H5 直接 `rendered=false` 移除节点 | H5 退场不做（做不了，需改 JS） |
| `.sheet-overlay.is-closing` 是死代码 | `design.css:1897`；全仓库仅 `ChessBoard.vue:47` 在查询它，无人添加 | 不要依赖它做退场 |
| `.sheet-handle` 是死代码 | `design.css:1916-1936`、`3365-3367`；`BottomSheet.vue` 模板中**不存在**该节点 | 规格 §5.12 的拖拽条改造无落点，跳过 |
| 翻子错峰已是 32ms / 上限 160ms | `ChessBoard.vue:62`：`Math.min(changed.indexOf(i) * 32, 160)` | 规格要求**已满足**，不用改 |
| 输入锁盘窗口 700ms / 减弱后 100ms | `use-reversi.ts:359` | 所有落子链动效总和必须 < 700ms |
| 爆破 800ms > 锁盘 700ms | `design.css:1313`（`bomb-ring .8s`）vs `use-reversi.ts:359` | **现有 bug**：爆破被提前切断。本次顺手修到 640ms |
| 结算分数靠 `:key` 重挂载触发 `score-bump` | `index.vue:453`、`457`、`599` + `polish.css:1122-1125` | 见 §1.4 |

### 1.2 参数表（可照抄）

> 列「端」：`H5` = 本阶段生效；`MP` = 小程序端**不生效**（见 §1.1），保留 CSS 声明以便 Phase 4 打开白名单后自动生效。

| # | 交互 | 触发条件 | 时长 | 缓动 | 属性 | 退场 | 端 | 落点 / 备注 |
|---|---|---|---|---|---|---|---|---|
| 1 | **落子** `.stone.drop` | `changed.includes(i) && last === i`（`ChessBoard.vue:61`） | **300ms** | `cubic-bezier(.2,.9,.25,1.05)` | `transform: translateY(-10px) scale(1.12) → none`；`opacity 0 → 1`（前 30%） | 不反放（终态即稳态） | H5 | 新建 `@keyframes candy-stone-drop`。**不能改现有 `stone-drop`**：`design.css:2445-2460` 在 70% 处有 `translateY(1px) scale(.96)` 二次回弹，正是规格要否掉的「弹两次」 |
| 2 | **翻子** `.stone.flip` | `changed.includes(i) && last !== i` | **380ms** | `ease-in-out` | `rotateY 0 → 180`，中点用 `--old-fill` 垫底（`design.css:2462-2480` 逻辑不变） | 不反放 | H5 | 新建 `@keyframes candy-stone-flip`；`animation-delay` 沿用 `ChessBoard.vue:62` 的 32ms/上限 160ms。**总时长 380+160 = 540ms < 700ms 锁盘** ✓ |
| 3 | **可落点出现** `.cell.legal:after` | 类名出现 | **120ms** | `ease-out` | 仅 `opacity 0 → 1`；**不缩放** | 120ms 反向淡出 | H5 | 覆盖 `polish.css:1056-1061` 的 `legal-breathe`（2.6s 无限呼吸）。**建议保留呼吸但降为 1 次**（见 #4） |
| 4 | **可落点呼吸**（现有） | 同上 | 2600ms ×1（原 infinite） | `ease-in-out` | `opacity .78 ↔ 1` + 3 层 halo | — | H5 | 建议改 `animation: legal-breathe 2.6s ease-in-out 1`（跑一次即停）。理由：无限动画在低端机常驻合成层，且与 #3 的淡入抢同一属性 |
| 5 | **最后落子标记** `.cell.last .stone:after` | `last === i` | **200ms** | `cubic-bezier(.2,.8,.2,1)` | `opacity 0 → 1`；`scale 1.08 → 1`（幅度 ≤8%） | 直接消失（换手即撤） | H5 | 对应 `polish.css:1118` 的 `seal-in .26s`（`scale 1.12`）。缩到 200ms/1.08，双环改由 `box-shadow` 画（见 §4.3），不再用「末」字 |
| 6 | **建议落点** `.cell.suggested` | `hint === i` | **160ms** | `ease-out` | 仅 `box-shadow` 内框宽度 `0 → 2px`（用 `inset` 阴影扩散，不做 scale） | 160ms 淡出 | H5 | 新建。**不要用 `transform`**：`.cell` 是 grid item，`transform` 会与 `outline-offset:-2px!important` 打架 |
| 7 | **爆破** `.blast-center` | `state.effect`（`use-reversi.ts:351`） | **640ms** | `ease-out` | `scale .4 → 2.1`（普通）/ `→ 2.7`（bomb）；`opacity .85 → 0` | 自终结（`both`） | H5 | 改 `design.css:1288`(.65s) / `1313`(.8s) 的**副本**：新建 `candy-ring` / `candy-bomb-ring`，640ms 保证 < 700ms 锁盘，播完再清 |
| 8 | **弹层进入** `.sheet` | `state.sheetOpen` 变 true | **220ms** | `cubic-bezier(.2,.8,.2,1)` | `translateY(24px) → 0` + `opacity .6 → 1`；**不加 scale** | — | **H5 only** | 覆盖 `polish.css:181` 的 `animation:none`。⚠️ **MP 端被 `platform.css:112` 的 `wx-sheet-reveal ... !important`（含 `scale(.985)`）压住，改不动，也不该改**（规格 §6.5 说「不加 scale」，但那条 `!important` 属 Phase 1 之前的既有实现，本阶段接受） |
| 9 | **弹层退出** | `state.sheetOpen` 变 false | MP: **140ms**（`platform.css:118` 现有）<br>H5: **不做** | `ease-in` | MP: `opacity 1→0` + `scale 1→.985`（反放） | 反放 | MP only | H5 节点立即移除，无退场。若要 H5 也有，必须改 `BottomSheet.vue` 的 `rendered` 逻辑 → **超出换肤范围，明确不做** |
| 10 | **遮罩** `.sheet-overlay` | 同上 | 180ms | `ease` | `opacity 0 ↔ 1`（`design.css:1893` 已有 transition） | 反放 | H5 | 注意 `polish.css:161` 把 `background` 设成了 `transparent`，主题必须补 `background: var(--candy-overlay)` |
| 11 | **Toast 进入** `.toast` | `s.toast` 非空 | **180ms** | `ease-out` | `opacity 0→1` + `transform: translate(-50%,-6px) → translate(-50%,0)`（= 6px 上浮 + 水平居中） | 180ms 反放 | H5 | ✅ **现状已满足，Phase 3 无需改动**（v1.2 更正：我原先写「需把 translateY 换成 `translate(-50%, calc(-50% + 6px))`」是错的）。实际层叠：隐藏态 `opacity:0` ← `design.css:2401`、`transform: translate(-50%,-6px)` ← `polish.css:1211`；显示态 `opacity:1` ← `design.css:2408`、`transform: translate(-50%,0)` ← `polish.css:1225`；`transition: opacity .18s ease, transform .18s ease` ← `polish.css:1221`。**目标值 180ms / ease-out / 6px 与现状逐项一致** |
| 12 | **页面 push** | `state.nav === 'push'` | **220ms** | `cubic-bezier(.22,.7,.2,1)` | `translateX(14px) → 0` | 旧页 `screen-leave .14s` 淡出 | H5 | 生效的是 `polish.css:253-255` 的 `screen-enter`，**不是** `design.css:2421` 的 `page-in`。规格 §6.5「沿用 page-in，把 4px 提到 6px」**指错了规则**，改 `page-in` 无效果 |
| 13 | **页面 pop** | `nav === 'pop'` | **200ms** | 同上 | `translateX(-10px) → 0` | 同上 | H5 | `polish.css:257-259` `screen-enter-back` |
| 14 | **Tab 切换** | `nav === 'tab'` | **160ms** | `ease-out` | `translateY(6px) → 0` | 旧页淡出 140ms | H5 | `polish.css:261-263` `screen-enter-tab` |
| 15 | **Tab 图标点按** | `s.tap === 'tab-*'` | **220ms** | `ease-out` | 仅 `opacity .55 → 1` | 不反放 | H5 | `polish.css:343-348` 的 `soft-press`（`design.css:3118` 的 `tab-pop` 弹跳已被 polish 覆盖，实际不弹）。规格 §6.5 未覆盖此项，本表补上：**保持不弹**，糖果风不做位移弹跳 |
| 16 | **能量条变化** | `energy` 变化 | **200ms** | `ease-out` | 单格 `opacity .35 → 1`（`energy-pop`，`polish.css:1160`）；轨道底色 `transition: background-color .18s`（`polish.css:1153`） | 不反放 | H5 | 高度不变（`brand-spec` §5.11 明确 16×6，不增高）。⚠️ 6 格 ×16px + 5×4px gap = **116px**（现 10px 圆点为 80px），在 320 宽屏需验算不换行（`energy-row` 剩余 ≈ 46px，够） |
| 17 | **比分变化** | `score.black/white` 变化 | **220ms** | `ease-out` | 仅 `opacity .45 → 1`（`score-bump`，`polish.css:1122-1125`） | 不反放 | H5 | **不做数字滚动**，见 §1.4 |
| 18 | **首页糖霜呼吸** | 小程序 hero 隐藏后，`s.screen==='home' && s.visible` | **6000ms** | `ease-in-out` | `opacity .18 ↔ .50`（**只动 opacity**，不动 `transform`/`filter`） | infinite | **H5 only**（MP 被 blanket 静态化，已与视觉设计确认为有意接受） | 挂 `.home-poster::after`。**核实**：`.home-poster` 在 `design.css`/`polish.css` **无任何基础规则**，仅在 `platform.css:394-398` 的横屏断点里作 grid 定位 → `position: relative` 是纯增量声明，不冲突（与 `brand-spec.md:753` 一致）。⚠️ **不能挂 `.table-scene::before/::after`**——两个伪元素已被规格 §7.1 用于画装饰棋子 |
| 19 | **房间号生成中** | `s.creatingRoom` | 1100ms | `ease-in-out` | 6 个 7px 圆点 `opacity .28 ↔ 1` + `scale .75 ↔ 1`，错峰 90ms | infinite | **MP only** | `platform.css:98-105`（自带 `!important`，MP 唯一活着的循环动画）。H5 走文案分支（`index.vue:512-514`），无此动画 |
| 20 | **状态点呼吸** | `.status-dot.wait` / `.offline` | 1800ms / 1400ms | `ease-in-out` | `box-shadow` 扩散环 | infinite | H5 | `polish.css:1133-1140`。⚠️ **box-shadow 动画是 paint-bound**，低端安卓 1x 会掉帧。建议改为「外环 `::after` + opacity」，或直接降为静态双色（`wait`=mango-2、`offline`=danger），本阶段推荐**保留但只允许一个点呼吸**（游戏页 `turn-line` 与 `room-status` 不会同屏，安全） |

**全局动效纪律（写进 `theme-candy.css` 文件头注释）**

1. 只允许 `opacity` / `transform` / `box-shadow` / `background-color` 四个属性参与动画；**禁止** `width/height/top/left/margin/filter/backdrop-filter`。
2. 单个元素的动效层数 ≤ 2；同一屏同时运行的循环动画 ≤ 1。
3. 所有新 `@keyframes` 命名前缀 `candy-`，**禁止复用或改写** `design.css:551/568/2421/2433/2445/2462/2482/2494/2510/3100/3130/3148/3189/3260/3272/3284` 与 `polish.css:309/350/1355/1364/1373/1383/1393/1403/1413` 的既有 keyframe 名。
4. 新增动效必须同时出现在 §4.5 的 reduced-motion 清单与 `.effects-off` 清单里。

### 1.3 与现有实现的对照（改 / 新建 / 放弃）

| 目标 | 动作 | 具体做法 |
|---|---|---|
| 落子 300ms 不双弹 | **新建 keyframe + 覆盖 animation** | `.reversi-app .cell .stone.drop { animation: candy-stone-drop 300ms cubic-bezier(.2,.9,.25,1.05) both }`（覆盖 `design.css:1259-1261`） |
| 翻子 380ms | **新建 keyframe** | `.reversi-app .cell .stone.flip { animation: candy-stone-flip 380ms ease-in-out both }`（覆盖 `design.css:1263-1265`） |
| 可落点 120ms 淡入 | **覆盖 animation + transition** | 覆盖 `polish.css:1056-1061`；`transition: opacity 120ms ease-out` 覆盖 `design.css:1237-1239` 的 `.12s`（数值相同，可不动） |
| 弹层 220ms | **覆盖 animation** | `.reversi-app .sheet-overlay .sheet { animation: candy-sheet-in 220ms cubic-bezier(.2,.8,.2,1) both }`（必须用 `.sheet-overlay .sheet` 三点选择器，否则被 `polish.css:170` 的 `animation:none` 压住） |
| 爆破 640ms | **新建 keyframe** | `.reversi-app .blast-center { animation: candy-ring 640ms ease-out both }`；`.blast.bomb .blast-center { animation: candy-bomb-ring 640ms ease-out both }` |
| 弹层退出 | **放弃（H5）/ 保留（MP）** | H5 无退场，写 CSS 无用；MP 已有 140ms，不碰 |
| 结算数字滚动 | **明确不做** | 见 §1.4 |
| MP 落子/翻子 | **本阶段放弃** | 见 §0.1-A/B |

### 1.4 结算比分数值滚动：**不做**（并给出理由与「如果要做」的落点）

**结论：本阶段不做数字滚动。**

理由三条：

1. **实现位置在业务代码里，不在 CSS**。`.result-scores .b` 当前是纯插值 `{{ current.black }}`（`index.vue:599`），并用 `:key="result-black-${current.black}"` 强制重挂载来触发 `score-bump`（`polish.css:1122-1125`）。要做「0 → 22 滚动」，必须在 `uniapp/lib/use-reversi.ts` 或 `index.vue` 里加一个 `requestAnimationFrame` 补间（或 `setInterval`），把 `current.black` 换成一个 `ref` 数字。这是**改 DOM 数据源**，超出「只覆盖样式」的边界。
2. **CSS 做不到「数字滚动」**：`@property` + `counter` 在微信小程序不支持；`transform: translateY` 滚动数字条需要额外 DOM（10 个数字切片），违反「不改 DOM」。
3. **收益低**：结算页已经在 `score-bump` 里做了 220ms 淡入，且 `font-variant-numeric: tabular-nums` 保证宽度不跳（`polish.css:1127-1131`）。滚动数字在 44px 大字上还会引入 1px 抖动，与「奶油底 + 静态排印」的调性相反。

**如果主理人坚持要做**，落点是（供 Phase 4 排期，本次不实现）：
- 新增 `uniapp/lib/count-up.ts`（约 25 行：`rAF` + `easeOutCubic`，接受 `duration` 与 `prefers-reduced-motion` 短路）
- 改 `index.vue:599` 两处 `{{ current.black }}` / `{{ current.white }}` 为 `{{ displayBlack }}` / `{{ displayWhite }}`
- 时长 **600ms**、缓动 `cubic-bezier(.22,.7,.2,1)`，与页面 push 同族
- reduced-motion 下**直接跳到终值**（不缩短到 1 帧，因为「跳」本身就是无动画）

### 1.5 性能备注（按风险排序）

| 风险 | 说明 | 缓解 |
|---|---|---|
| `box-shadow` 动画 | `status-breathe`（`polish.css:1133-1140`）与建议点内框都是 paint-bound；`blast` 的 3 层 `box-shadow`（`design.css:1291-1310`）在 1x 屏更贵 | 呼吸环改为伪元素 + `opacity`；`blast` 的十字线只保留 1 层阴影 |
| 64 格同时重绘 | 翻子 380ms 期间每格都在跑 `transform: rotateY`，`transform-style: preserve-3d`（`design.css:1193`）会强制分层 | 错峰 32ms/上限 160ms 已把并发压在 ≤5 格（8 方向最大翻子数理论 18，实际常见 2–6），可接受；**不要**给 `.cell` 加 `will-change`（64 个合成层会 OOM） |
| 渐变重绘 | 主按钮 `:active` 从 `linear-gradient` 切到纯色（`brand-spec.md:277`）会触发重绘而非合成 | 按下态时长压到 120ms，且只在 `:active` 期间存在，可接受 |
| `backdrop-filter` | `design.css:3014` 的 `.capsule { backdrop-filter: blur(12px) }` **未被规格重置**（规格 §9② 声称「零 backdrop-filter」） | Phase 3 必须显式 `backdrop-filter: none; -webkit-backdrop-filter: none` |
| 无限动画数量 | 首页糖霜呼吸（6s）+ 可落点呼吸（2.6s，建议改 1 次） | 首页与游戏页不同屏，最坏同屏 1 个循环动画 |

### 1.6 与视觉设计（Phase 1）交接的核对结果

> Phase 1 移交的动效基线、呼吸高光参数、状态语义、高度算式与对比度数值，我逐条核验。**动效参数、语义规则、呼吸高光实现全部采纳**；**3 处对比度数值需更正**，**2 处事实需修正**（含 1 处硬缺陷）。

**A. 采纳（与我的独立复算一致，无需改动）**

| 项 | 交接值 | 我的复算 | 状态 |
|---|---|---|---|
| 落子 300ms / `cubic-bezier(.2,.9,.25,1.05)` / -10px / 1.12→1，不二次弹跳 | §6.5 | 一致 | ✅ 采纳为 §1.2 #1 |
| 翻子 380ms / ease-in-out / rotateY 0→180 / 错峰 32ms 上限 160ms / `--old-fill` 不改 | §6.5 | 一致 | ✅ 采纳为 §1.2 #2 |
| 可落点 120ms / ease-out / 只动 opacity / 不缩放 | §6.5 | 一致 | ✅ 采纳为 §1.2 #3 |
| 弹层 220ms / `cubic-bezier(.2,.8,.2,1)` / translateY 24→0 + opacity .6→1 / **禁 scale** | §6.5 | 一致 | ✅ 采纳为 §1.2 #8 |
| Toast 180ms / ease-out / translateY 6→0 | §6.5 | 一致 | ✅ 采纳为 §1.2 #11 |
| 6s 呼吸高光：只动 opacity、不用 `filter: blur()` / `backdrop-filter`、`.home-poster` 补 `position: relative` | 交接 §二 | 一致（且 `.home-poster` 在 `design.css`/`polish.css` 确无基础规则，`position` 是纯增量） | ✅ 采纳为 §1.2 #18 |
| 白字禁落 berry/mint/mango（2.72 / 2.52 / 1.82） | 交接 §三-1 | 一致 | ✅ 已写入 §2 |
| ink-3 禁承载文案；11px 最低 ink-2 | 交接 §三-2 | 一致 | ✅ 已写入 §2 |
| 焦点环统一 `--candy-primary`（白 5.45 / 棋盘 3.61） | 交接 §三-3 | 一致 | ✅ 已写入 §2.1 / §4.4 |
| 允许改：颜色/圆角/阴影/字体/字距/`padding-inline`+负 `margin-inline`/透明装饰 | 交接 §四 | 一致 | ✅ 已写入 §3.3 |
| **底栏激活态用 `--candy-primary`（不是 ink）** | v1.1 回改 | 5.45 on 白卡 / 5.12 on bg，均过 AA；现有 `design.css:3079` 已用 `var(--felt)` → 重绑 primary 即生效 | ✅ 已改 §2.4 |
| **能量描边 `#A85F00`；空档对白卡 1.15 明确接受（文本兜底）** | v1.1 定案 | 复算 3.74 / 4.88 / 4.59 全部吻合 | ✅ 已改 §2.4 + §4.1 |
| **白棋描边改实色 `#746886`（不用 alpha .75）** | v1.1 定案 | 复算 3.42 / 5.16 / 3.41 全部吻合；alpha 的实际色随背景变，无法给固定复核值 | ✅ 已改 §4.1 |
| **6s 呼吸仅 H5 生效，MP 静态** | v1.1 确认 | 与 §0.1-A 一致 | ✅ 已改 §1.2 #18 + §4.5 |
| **349 需再减上下安全区** | v1.1 提醒 | **我第一版漏了**，已重算：SE 318→298（cell 35.8→33.3）、矮屏 251→231（27.4→24.9），其余机型被内容宽封顶不变 | ✅ 已重算 §3.2 全表 |
| **Toast 生效规则是 `polish.css:1205-1226`，不是 `design.css:3294`** | v1.2 指出 | 我独立核验（源文件 + 构建产物双层确认）：polish 在 design 之后加载，逐属性胜出者已列表 | ✅ 已改 §1.2 #11 + §2.6 + §5-R2 |
| **`max-width` 是 86% 不是 78%** | v1.2 指出 | 78% 属被压掉的 `design.css:3294`；`polish.css:1212` 是 86% | ✅ 已改 §2.6 |
| **6px 上浮入场已实现，行动项可关** | v1.2 指出 | 隐藏 `translate(-50%,-6px)`（`polish.css:1211`）→ 显示 `translate(-50%,0)`（`:1225`），`transition` 在 `:1221`。**目标 180ms / ease-out / 6px 逐项一致** | ✅ 已改 §1.2 #11，标注「Phase 3 无需改动」 |

**B. 三处对比度需更正（公式相同，是规格算错）**

> 交叉验证：规格里 12 个可核对值（`#FFF/#6B4FE3` 5.45、`#2A2233/#FFF6F3` 14.35、`#6B6076/#FFF6F3` 5.54、`#6B6076/#FFF` 5.90、`#FFF/#5B3ED8` 6.72、`#FFF/#D93A3A` 4.55、`#6B4FE3/#D6CFE3` 3.61、`#9C90A8/#FFF` 3.01、`#2A2233/#FFF` 15.27、`#6B6076/#FBF2F8` 5.38、`#6B4FE3/#EDE7FF` 4.54、`#C97A00/#F3EDF6` 2.91）**逐位一致**，证明两边公式完全相同（WCAG 2.1，含 sRGB 线性化）。差异不是方法问题。

| # | 项 | 交接/规格值 | 我的复算 | 差异性质 |
|---|---|---|---|---|
| ① | 黑子 `#1B1722` / 棋盘 `#D6CFE3` | 10.94 | **11.65** | 算错。错因已查明：10.94 来自**废弃候选行** `#1E1A26` / `#D3CCDF`（我复算该行 = **10.945**）。终稿换棋盘色时未同步棋子色 |
| ② | 白子 `#FFFFFF` / 棋盘 `#D6CFE3` | 1.56 | **1.51** | 同上，1.56 来自同一废弃行的 `#D3CCDF`（复算 **1.559**） |
| ③ | `#C02B52` / `#FFEDF2` | 5.16 | **5.03** | 算错。反解：5.16 需 `L_bg=0.9068`（约 `#FFF1F5`），而 `#FFEDF2` 的 L 是 0.8824 |

> **①与②已由 `errata-v1.1.md` 订正为 11.65 / 1.51**，并已在 `brand-spec.md` 顶部加警示行。
> **更正我先前的错误推论**：我曾断言「10.94 与 1.56 数学互斥」。**这个推论是错的** —— 同一 `L_board` 完全可以同时解出两者（取 `L_board ≈ 0.6236`，即 `#D3CCDF`，得 10.945 / 1.559）。真正错因是「废弃行的数值 + 终稿的颜色」混拼，不是「两个数各自来自不同棋盘」。订正后的 11.65 / 1.51 由 `L_board = 0.6447`（`#D6CFE3`）解出，**同样自洽**。
> 教训留档：**判断「数值不可能」之前，先确认两个数是否来自同一组输入**。我按「终稿颜色」去反推，得出无解就下了「互斥」结论，漏掉了「整行被误抄」这个更简单的解释。

**C. 两处事实需修正**

| # | 交接断言 | 实测 | 影响 |
|---|---|---|---|
| ④ | 「游戏页高度预算 = `calc(var(--phone-h) - 353px)`」 | **353 是 `@media (max-width:600px)` 内的值（`design.css:2627-2628`）；但 `design.css:4007-4008` 有一条同选择器 `.reversi-app .phone .board-frame` 的顶层规则写 `-349px`，无媒体查询包裹 → 手机端恒生效，靠源序在后覆盖掉 353 与 322** | 实际预算是 **349**，不是 353（也不是 H7 断点写的 322）。这个 bug 对 Phase 3 是**好消息**：预算比规格以为的更宽松 4px，且「不改 height/padding-block/aspect-ratio」的纪律仍然完全成立。**本阶段不动它**，但所有涉及 353 的推导都要按 349 算（§3.2 表已按 349 计算） |
| ⑤ | 「`.board-frame` `border: 2px → 0`，board 边长 +4px 与外框高度 −4px 恰好抵消，安全」 | **不成立**。`box-sizing: border-box`（`design.css:30-32` 全局）下 `width` 公式不变 → 外框**总宽不变**，`border` 归零让**内容区（board）边长 +4px**，同时外框**总高也不变**（`width` 决定高度，因为 `.board` 是 `aspect-ratio: 1`）。真实变化：**board 从 286→290（SE）、330→334（390）**，即**棋盘变大 4px，不是「抵消」** | 这是**正向收益**（cell 从 35.75→36.25），不构成风险。但规格「抵消」的表述会误导 Phase 3 以为可以再动 padding 而不改预算。**结论：padding 依然不能动**，理由不是「抵消」而是「`width` 公式里的 padding 是常量」 |

**D. 一处硬缺陷：`platform.css:424` 已覆盖横屏 `margin`，交接要求的补丁是多余的（但方向正确）**

交接 §四 要求 Phase 3 在横屏断点补 `.home > .chapter-link { margin-inline: 0; padding-inline: 10px }`。实测 **`platform.css:423-429` 已经写了 `.reversi-app .home > .chapter-link { grid-column: 3; margin: 0; ... padding: 6px 9px; ... }`**，`margin: 0` 已把 `margin-inline` 归零，且特异性 (0,3,0) > 主题的 (0,2,0)。

→ **Phase 3 不需要补这条**。但要警惕反向问题：`padding: 6px 9px`（(0,3,0)，platform 内）会**覆盖主题的 `padding-inline: 10px`**（(0,2,0)）→ 横屏下卡内边距是 9px 而非 10px。这是**既有正确行为**（横屏更紧凑），**不要试图统一**。

**E. 关于「不要提议降棋盘到 `#C9C0D8`」**

同意，理由比规格给的更强：`#C9C0D8` 下白子 1.75、黑子 10.08，**但可落点 `#6B4FE3` 会掉到 3.12**（现 3.61），几乎贴住 3:1 红线 —— 用一个达标项换一个濒危项，不划算。**本阶段保留 `#D6CFE3`**。

---

## 2. 状态矩阵

> 图例：✅ = 现有代码已有该状态的样式；🟡 = 有类名/属性但无专门视觉；❌ = 代码里没有，Phase 3 **只能用 CSS 表达**（不得改 DOM）
> 「Phase 3 做法」列给出**可直接落地的选择器**（不写 `!important`，靠文件顺序取胜）

### 2.1 按钮族

| 组件 | 状态 | 现状 | 视觉规格 | 文案反馈 | Phase 3 做法 |
|---|---|---|---|---|---|
| **主按钮** `.btn.primary` | 默认 | ✅ `design.css:3510-3515` | `linear-gradient(180deg,#6B4FE3,#5B3ED8)`，`1px solid #5B3ED8`，白字 5.45:1，3 层糖霜阴影 | — | 照抄 `brand-spec.md:267-275` |
| | 按下 | 🟡 `polish.css:335-337` 全局 `scale(.985)` | `background:#5B3ED8`；阴影压到 2 层；`translateY(1px)` | — | `brand-spec.md:276-280`。**MP 端 `:active` transform 被 `platform.css:80-85` 关掉**，只剩颜色变化——这是 MP 唯一能感知的按下反馈，颜色差必须够：`#6B4FE3 → #5B3ED8` ΔE 明显 ✓ |
| | 悬停 | ✅ `design.css:3517-3521` | 同按下色（`#5B3ED8`） | — | 保持。触屏端由 `.touch-device` 规则清掉（`polish.css:1265-1268`） |
| | 聚焦 | 🟡 全局 `outline: 2px solid var(--accent)`（`design.css:74-77`） | **`--accent` 重绑为 `berry-2 #E8466B`，对 `#6B4FE3` 只有 1.43:1 → 不可见** | — | **必须改**：`.reversi-app .btn.primary:focus-visible, .reversi-app .segmented button[aria-checked="true"]:focus-visible { outline-color: #FFFFFF }`（白对 `#6B4FE3` 5.45 / 对 `#5B3ED8` 6.72） |
| | 禁用 | ✅ `polish.css:31-41` | 透明底 + `--border` 边 + `rgba(29,43,37,.72)` 文字 | 不变（`index.vue:589` 用「正在连接棋桌…」替换） | 改为 `background:#E7DEEF; border-color:#E7DEEF; color:#6B6076`（**不用规格的 `#9C90A8`，见下**） |
| | 禁用（文字色修正） | — | 规格 `#9C90A8` on `#E7DEEF` = **2.31:1**（复算）→ 连非文本 3:1 都不到 | — | 改 **`#6B6076` on `#E7DEEF` = 4.52:1** ✓ |
| | 加载中 | ❌ | 无 loading 态 | `s.busy` 时文案变「正在连接棋桌…」（`index.vue:589`），按钮同时 `disabled` | 纯 CSS：`.reversi-app .btn.primary[disabled]` 已足够；**不要**加 spinner（需 DOM） |
| | 错误 | ❌ | 按钮本身不表达错误 | 错误由 `.join-error` / toast 承担 | 不加 |
| **次按钮** `.btn.secondary` | 默认 | ✅ `design.css:3523-3527` | 白底 + `1.5px solid line-2` + ink | — | `brand-spec.md:293-297` |
| | 按下 | 🟡 | `background: surface-2`；`border-color: primary`；`color: primary` | — | `brand-spec.md:299-304` |
| | 聚焦 | 🟡 | 同主按钮问题（berry-2 对白 3.80 ✓，**这次是达标的**） | — | 统一改 `outline-color: var(--candy-primary)`（5.45 on white）更一致 |
| | 禁用 | 🟡 仅 `opacity:.4`（`design.css:69-72`）+ `polish.css:43-46` 清 hover | 建议显式：`background:#F3EDF6; border-color:#E7DEEF; color:#6B6076`（4.52 ✓） | — | 覆盖 `.btn.secondary[disabled]` |
| **文字按钮** `.text-btn` | 默认 | ✅ `design.css:3548-3551` | `ink-2`，600 12px | — | `brand-spec.md:310-315` |
| | 按下 | 🟡 | `background: primary-soft; color: primary` | — | 同规格 |
| | 聚焦 | 🟡 全局 | 见上 | — | 统一 primary 环 |
| | 禁用 | ❌ **无 disabled 样式**（`design.css:69-72` 的 `opacity:.4` 是全局兜底） | `opacity .4` 会让 ink-2 掉到 ≈1.9:1 | — | **必须补**：`.reversi-app .text-btn[disabled] { opacity:1; color:#9C90A8 }` —— 但 `#9C90A8` 承载 12px 文案违反红线 2 → **改 `color:#A79CB0`（≈2.6）也不达标**，正解是 `color:#6B6076` + `opacity:.55` 叠乘（≈4.5×0.55 不够）。**最终结论：文字按钮禁用态保留 `opacity:.4`，但文案一律带 `aria-disabled` 语义，且禁用项在游戏页仅「悔棋」（`index.vue:483`，无棋可悔时不可用），属「无内容可操作」而非「权限不足」，可接受弱化** |
| **图标按钮** `.icon-btn` | 默认 | ✅ `design.css:376-383`（44×44） | `ink-2`，`border-radius: 999px` | — | `brand-spec.md:317-321` |
| | 按下 | 🟡 | `background: surface-2; color: primary` | — | 同规格 |
| | 聚焦 | 🟡 | 见上 | — | 统一 primary 环 |
| | 禁用 | ❌ | 无 | — | 与文字按钮同策略 |

### 2.2 卡片族

| 组件 | 状态 | 现状 | 视觉规格 | 文案反馈 | Phase 3 做法 |
|---|---|---|---|---|---|
| **模式单选卡** `.mode-option` | 默认 | ✅ `design.css:804-816` | 白底 + `1.5px solid line` + `r-md` | — | `brand-spec.md:399-404` |
| | 悬停 | ✅ `design.css:818-821` | `border-color: line-2`，底不变白 | — | `brand-spec.md:405`。触屏端已清（`polish.css:1255-1257`） |
| | 按下 | 🟡 全局 `scale(.985)` | 建议 `background: #FFFDFF`（不位移） | — | 覆盖 `:active` |
| | **选中** | ✅ `design.css:823-827` + `:3746-3755` | `border-color: primary` + `inset 0 0 0 1px primary` + `background: primary-soft`；`.mode-check` 变实心 primary + 白勾 | 由 `role="radio" :aria-checked` 承载（`index.vue:426-428`） | `brand-spec.md:406-415` |
| | 聚焦 | ❌ **无 `:focus-visible` 规则** | 只有全局 `outline: 2px solid berry-2`（3.80 on white ✓） | — | 补 `.mode-option:focus-visible { outline: 2px solid var(--candy-primary); outline-offset: 2px }` |
| | 禁用 | ❌ | 模式卡不存在禁用（三选一永远可选） | — | 不需要 |
| | **未选中单选圈** `.mode-check` | 默认 | ✅ 22px 圆，`1px solid line-2` | — | ⚠️ `line-2 #E3D3E2` 对白卡 **1.43:1 < 3**（WCAG 1.4.11 不过）→ **改 `border-color: #9C90A8`（3.01 ✓）或 `2px solid #A79CB0`** |
| **章节入口卡** `.chapter-link` | 默认 | ✅ `design.css:704-713` | 白底 + `1px solid line` + `r-md` + 负边距 20px 栏 | — | `brand-spec.md:373-381` |
| | 按下 | 🟡 全局 | `border-color: primary; background: #FFFDFF` | — | `brand-spec.md:382` |
| | 聚焦 | ❌ 无专门规则 | 全局环 | — | 补 primary 环 |
| | 禁用 | ❌ 无（首页两张卡恒可用） | — | — | 不需要 |
| **章节卡** `.chapter-card`（chapters 页） | 默认 | ✅ `design.css:3836-3862`（78px） | 白底 + `r-md` | — | 同 `chapter-link` |
| | **锁定** | ✅ `design.css:1712-1714`：`[aria-disabled="true"] { opacity: .55 }` | `opacity .55` 把 ink 降到 **3.52:1**（复算），ink-2 降到约 2.4:1 | `index.vue:620` 文案已改「完成上一章后开启。」+ 锁图标 | **不要用 opacity**（红线 5）。改：`.chapter-card[aria-disabled="true"] { opacity:1; background:#F3EDF6 } .chapter-card[aria-disabled="true"] .strong { color:#6B6076 }`（5.13 ✓） |
| | 点击锁定卡 | — | 无视觉变化 | toast「完成上一章后，这一章会自然开启。」（`use-reversi.ts:696`） | toast 已覆盖，视觉保持静态 |
| **技能卡** `.skill-card` | 默认 / 选中 | ✅ `design.css:2063-2099` + `polish.css` 内联块 | — | `skill-lesson-status` 显示「已装配 / 已解锁 / 未解锁」 | 同卡片族 |
| | 禁用（未解锁） | ✅ `:disabled` + `tabindex="-1"`（`GameSheets.vue:248`） | `opacity .4`（全局） | 按钮文字已改「练习解锁」 | 同 chapter-card 处理 |
| **记录行** `.record-item` | 默认 | ✅ `design.css:3787-3793`（68px） | 白底 + `1px line` 分隔 | — | 卡化 |
| | 悬停 / 聚焦 | ✅ `design.css:1743-1746`（`.record-seal` 变色） | — | — | 保留 |

### 2.3 棋盘格（本主题核心）

> `ChessBoard.vue` 渲染 64 个 `<button class="cell">`，`aria-label` 由 `label()`（`:20-22`）逐格生成，形如 `C4，可落子，上一手`。

| 状态 | 类名 / 属性 | 现状 | 视觉规格 | 灰度可辨 | Phase 3 做法 |
|---|---|---|---|---|---|
| **空格（不可落点）** | `.cell` + `disabled` | ✅ | 纯棋盘底 `#D6CFE3` + 1px 格线 | — | 无标记 |
| **可落点** | `.cell.legal` | ✅ `design.css:1162-1173` + `polish.css:1056-1061` | **中心实心圆点 14%**，`#6B4FE3`，对棋盘 **3.61 ✓**；外圈 3px `legal-halo`（1.18，纯装饰，不计入） | ✓ 有形状 | `brand-spec.md:681-687`。⚠️ 现有是 19%（`polish.css:1057`）+ 三层 halo + 无限呼吸，改 14% + 单层 halo |
| **可落点 + 悬停** | `.cell.legal:hover` | ✅ `design.css:1242-1248` | 提亮 `rgba(255,255,255,.35)`；`:after` 淡出、`:before` 鬼影淡入 | — | `brand-spec.md:686` |
| **可落点 + 按下** | `.cell.legal:active` | ✅ `design.css:3179-3187` | 底 `rgba(107,79,227,.14)` + `inset 0 0 0 1px legal` | — | `brand-spec.md:687`。**MP 端 `:active` transform 被关（`platform.css:80-85`）**，只保留底色+内框 |
| **落子预览（鬼影）** | `.cell.legal:before` | ✅ `design.css:1224-1235` | 72% 圆，`--preview`，`opacity .34`（悬停）/ `.3`（聚焦） | ⚠️ **黑方 `.34` = 2.03:1，白方 `.34` = 1.16:1 → 白方鬼影在棋盘上几乎不可见** | 提高：黑 `.34 → .52`（3.20 ✓）；白方改用 `background: rgba(255,255,255,.85)` + `border: 1px solid #6B6076`（环对棋盘 3.90 ✓） |
| **最后一手** | `.cell.last` | ✅ `design.css:1196-1210`（「末」字印章）+ `polish.css:1106-1120` | **双环**：内 `2px solid #FFFFFF`，外 `box-shadow: 0 0 0 1px #2A2233`，尺寸 30% | ✓ 有形状（同心双环） | `brand-spec.md:700-711`，但**外环必须不透明**（见 §4.1-③） |
| **建议落点** | `.cell.suggested` | ✅ `design.css:1212-1214`（`inset 0 0 0 2px var(--brass)`） | **格内 2px 方框**（`border-radius: 8px`），`#6B4FE3` | ✓ 有形状（方框 vs 圆点 vs 双环） | `brand-spec.md:713-716`，但 **alpha 必须 ≥ .90**（`.75` 复合后仅 2.58 < 3）→ 直接不透明 `#6B4FE3`（3.61 ✓） |
| **聚焦** | `.cell:focus-visible` | ✅ `design.css:1185-1188`：`outline-color: var(--ivory)` | **`--ivory` 重绑为 `#FFFFFF`，对棋盘 1.51:1 → 焦点环在空格上完全不可见**（合法落点都是空格！） | — | **必须改**：`.reversi-app .cell:focus-visible { outline-color: var(--candy-primary) }`（3.61 ✓）。`outline-offset: -2px!important`（`design.css:1159`）保持不动 |
| **聚焦 + 可落点** | `.cell.legal:focus-visible` | ✅ `design.css:1251-1257` | `:before` 淡入 .3、`:after` 淡出 | — | 保留（焦点靠鬼影 + 环双重表达） |
| **爆破** | `.blast` / `.blast-center` | ✅ `design.css:1267-1314` | 2px 环，`mango-2` 2.22 / `berry-2` 2.52（对棋盘，**均 < 3**） | 形状是扩散环，可辨 | ⚠️ 对比不达标但属**瞬时装饰**（640ms 后消失），不承载信息 → 可接受，**但不得作为唯一反馈**：同时有 `gameHint` 文案（`index.vue:481`）+ 音效 |

**结论：三种标记的形状差异足够**（中心圆点 / 同心双环 / 格内方框），尺寸也不同（14% / 30% / 格宽减 4px）。灰度下：可落点 L=0.143、末手墨环 L=0.019、末手白环 L=1.0、棋盘 L=0.645 —— 三者在**亮度维度**也分得开（详见 §4.3）。

### 2.4 底栏 Tab 与分段控件

| 组件 | 状态 | 现状 | 视觉规格 | Phase 3 做法 |
|---|---|---|---|---|
| **底栏 Tab** `.bottom-nav button` | 默认 | ✅ `design.css:744-753`（`--muted`） | 规格写 `ink-3` → **3.01:1，10px 文案不达 4.5** | **改 `color: var(--candy-ink-2)`（5.90 ✓）**。这是规格与自身红线 2 的冲突，必须修 |
| | 选中 | ✅ `design.css:3079-3082` 已用 `var(--felt)`（→ 重绑 primary），`:760-775` 被其覆盖 | **`color: var(--candy-primary)`（对白卡 5.45 ✓ / 对 bg 5.12 ✓）**，`font-weight: 700`，`::after` 22×4 pill | `brand-spec.md:334-339`。**已与视觉设计确认：激活态用 `primary`，不是 ink** —— 10px 字号下 primary 比 ink 更能表达选中，且 5.45 同样过 AA。底栏允许这一处小面积主色。⚠️ 现有 `design.css:3084-3086` 把 `:after` 设为 `display:none`，规格的 `:after` 需要重新 `display:block` |
| | 按下 | ✅ `design.css:3092-3094`（图标 `scale(.86)`） | 保留 | MP 端 transform 被关 → 只剩 `soft-press` 的 opacity 也不生效（MP 无 transition）→ **MP 端 Tab 按下无反馈，可接受** |
| | 聚焦 | 🟡 全局环 | 统一 primary 环 | 补 `.bottom-nav button:focus-visible` |
| | 禁用 | ❌ | 不存在 | 不需要 |
| **分段控件** `.segmented button` | 默认 | ✅ `design.css:3576-3581`（44px） | `ink-2`，pill | `brand-spec.md:430-434` |
| | 选中 | ✅ `design.css:3583-3587` | `linear-gradient(180deg,#6B4FE3,#5B3ED8)`，白字 5.45 ✓ | `brand-spec.md:435-439` |
| | 聚焦 | ✅ `design.css:925-928`：`outline-offset:-2px; outline-color: var(--accent)` | ⚠️ `berry-2` 对 primary 填充 **1.43** → 选中项焦点环不可见 | **改**：`.segmented button[aria-checked="true"]:focus-visible { outline-color: #FFFFFF }`（5.45 ✓） |
| | 禁用 | ❌ | 无禁用场景（难度/规则恒可选） | 不需要 |
| **能量条** `.energy-pips .i` | 空 | ✅ `polish.css:1147-1154` | `#E7DEEF`，16×6，pill | `brand-spec.md:503-508` |
| | 满 | ✅ `polish.css:1156-1161` | `linear-gradient(180deg,#FFC46A,#FFB03A)` + `0 0 0 1px #A85F00` | ✅ **已与视觉设计定案：描边改 `#A85F00`**（对空档 `#E7DEEF` **3.74** ✓ / 对白卡 4.88 / 对 bg 4.59）。原 `#C97A00` 对空档仅 2.57、`#B36A00` 仅 3.23（余量太薄）。**空档 `#E7DEEF` 对白卡 1.15 明确接受** —— 依据是 `index.vue:468` 的 `{{ vm.energy }}/6` 文本始终存在，符合 WCAG「信息可由替代方式获得」；**不要为凑 3:1 把空档压成中灰**（会变成 6 个黑方块） |

### 2.5 输入类

| 组件 | 状态 | 现状 | 视觉规格 | 文案反馈 | Phase 3 做法 |
|---|---|---|---|---|---|
| **房间号 `.room-code`** | 默认 | ✅ `design.css:1517-1523`（35px） | 34px / 800 / `letter-spacing:.09em` / `tabular-nums` | — | `brand-spec.md:463-468` |
| | **加载中** | ✅ MP：6 个 7px 圆点错峰（`platform.css:98-105`）<br>✅ H5：`roomCode` computed 返回字面量 `'······'`（`use-reversi.ts:129`） | MP 圆点 1100ms 循环、错峰 90ms；H5 为 6 个中点字 | `aria-label="正在生成房间号"`（`index.vue:508`） | **两端都已有 loading 表达，Phase 3 只需换色**：MP 圆点 `background: currentColor`（继承 `room-code` 的 ink）→ 已是 ink，无需改；H5 中点字符继承 ink。**不要用 `:empty::after`**（节点非空，不会命中） |
| | 错误 | ❌ | — | `room-status` 文案 + toast | 不加 |
| **验证码格 `.digit-boxes .text`** | 空 | ✅ `design.css:1609-1615` | `1px solid line-2` + `2px solid ink` 下边 | — | `brand-spec.md` 未覆盖，本表补：`border:1px solid #E3D3E2; border-bottom:2px solid #2A2233; border-radius:10px` |
| | **当前格** `.next` | ✅ `design.css:1617-1620` + `polish.css:61-78` | `border-color: brass` → 改 primary；`box-shadow: inset 0 0 0 1px rgba(107,79,227,.22)`；**闪烁光标**（`caret-blink 1.1s steps(1)`） | — | 光标色改 `--candy-primary`；`caret-blink` 保留（`steps(1)` 无渐变，reduced-motion 下应停在第 1 帧） |
| | 已填 `.filled` | ✅ `polish.css:55-59`（`digit-in .18s`） | 白底 + ink 字 | — | 保留 |
| | 聚焦 | 🟡 `.join-digits input:focus-visible` 走全局环（`outline-offset: 5px`，`design.css:1632`） | primary 环，在 bg 上 5.12 ✓ | — | 保留 |
| | 禁用 | ✅ `:disabled="s.busy"`（`index.vue:586`） | 无专门视觉 → 输入透明不可见变化 | `join-error` 变「正在连接棋桌…」 | 纯 CSS：`.join-digits input[disabled] + .digit-boxes` 无法反向选择（input 在后）→ **不改视觉，靠文案** |
| | 错误 | ✅ `.join-error`（`design.css:1635-1644`） | `accent-ink` → 重绑 `berry-ink #C02B52`，对 bg **5.32 ✓** | 文案由 `s.joinError` 提供（`index.vue:587`） | 保留 |
| **数字键盘 `.keypad button`** | 默认 | ✅ `design.css:1653-1659`（57px） | 白底 + `1px line` + `r-sm` | — | 本表补 |
| | 按下 | ✅ `design.css:1671-1674` | `background: surface-2; border-color: primary` | — | MP 端靠这两条颜色变化 ✓ |
| | 禁用 | ✅ `:disabled="s.busy"` | `opacity .4` | — | 接受 |
| **粘贴按钮 `.join-paste`** | 默认 / 禁用 | ✅ `polish.css:100-121`（44×44，`[disabled]{opacity:.4}`） | — | — | 保留 |
| **昵称输入 `.profile-input`** | 聚焦 | ✅ `GameSheets.vue:412`：`border-color: var(--fg)` | 改 `border-color: var(--candy-primary)` | — | 覆盖 |

### 2.6 Toast / 空态 / 断线

| 组件 | 状态 | 现状 | 视觉规格 | 文案 | Phase 3 做法 |
|---|---|---|---|---|---|
| **Toast** | 显示 | ✅ **生效的是 `polish.css:1205-1226`**（`left:50%; right:auto; top:calc(50px + safe-top); bottom:auto; width:max-content; transform:translate(-50%,-6px); max-width:86%; padding:9px 14px; font-size:12px`），它**压掉了 `design.css:3294`**（居中 `top:50%`、`max-width:78%`、`scale(.94)`、`14px`）和 `:2388`（底部 80px）。<br>⚠️ **但 `opacity` 仍来自 `design.css`**：`:2401` 隐藏 `0`、`:2408` 显示 `1` —— polish 的基础块**没有**声明 opacity，只声明了 transition | 见下方 ⚠️ | `s.toast`（`use-reversi.ts:223-227`，2400ms 自动清） | ⚠️ **`brand-spec.md:542-551` 抄错了源块**：它写 `left:32px; right:32px`，但生效规则是 `left:50%` + `translate(-50%,…)`。若照抄，toast 会被拉成 326px 宽再左移 163px → **左半截出屏**。<br>✅ **正确做法（已由 `theme-candy.css:931-940` 落地）**：只改 `background: var(--candy-ink)` / `color: var(--candy-ink-inv)` / `border:0` / `border-radius: var(--candy-r-pill)` / `padding:11px 18px` / `font:600 12px/1.4` / `box-shadow`。**`left/right/top/bottom/transform/max-width` 一律不写**。<br>⚠️ **`max-width` 是 86% 不是 78%**（v1.2 更正：我原表写「`max-width:78%` 保留」是错的，78% 属于被压掉的 `design.css:3294`）。主题不写 `max-width`，继承 polish 的 86% 即正确 |
| | 隐藏 | ✅ `transition` 反向 | — | — | H5 有反向过渡；MP 无 transition → 瞬间消失 |
| **空态** `.empty-state` | 记录页 / 结算页 | ✅ `design.css:1759-1783` | `padding:56px 12px`；两枚 34px 棋子；h2 22px/800；p 12px ink-2 | 文案已定（`index.vue:608`、`613-614`） | `brand-spec.md:558-562` |
| **断线 / 等待** | `.status-dot.wait` / `.offline` | ✅ `design.css:1073-1088` + `polish.css:1133-1140` | `wait` → `mango-2 #C97A00`（对白 3.35 ✓）；`offline` → `danger #D93A3A`（4.55 ✓）；呼吸环 | `turnText`：`'连接暂停，等待好友…'`（`use-reversi.ts:166`）；`roomStatus`：`'好友暂时离线，等待重连…'`（`:179`） | 颜色重绑即可。**`--brass` → `mango-2`、`--accent` → `berry-2` 会把 `offline` 变成草莓粉**（`design.css:1086-1088` 用 `--accent`）→ 必须显式覆盖 `.status-dot.offline { background: var(--candy-danger) }`，否则「离线」和「技能/装饰」同色 |
| **游戏内提示** `.game-toast` | — | ✅ `design.css:1457-1463`（11px，`aria-live="polite"`） | `ink-2`，`min-height:18px` | `gameHint`（`use-reversi.ts:174`） | 保留，**不改高度**（占 18px 高度预算） |

**Toast 逐属性胜出者（v1.2 实测，四层叠加）**

> ⚠️ 这里有一个**连视觉设计都漏掉**的点：`polish.css:1205` 的基础块**没有声明 `opacity`**，只声明了 `transition`。所以 `opacity` 仍然由 `design.css:2388`（隐藏 `0`）/ `:2408`（显示 `1`）提供。**逐属性层叠，不是整块覆盖**。

| 属性 | 胜出来源 | 值 |
|---|---|---|
| `position` | `design.css:2389` | `absolute`（polish 未声明） |
| `left` / `right` | `polish.css:1206-1207` | `50%` / `auto` |
| `top` / `bottom` | `polish.css:1208-1209` | `calc(50px + env(safe-area-inset-top,0px))` / `auto` |
| **`z-index`** | **`design.css:3311`** | **`60`**（polish 未声明 → design 的 60 存活，**不是** `:2393` 的 50） |
| **`opacity`** | **`design.css:2401` / `:2408`** | **`0` / `1`**（polish 未声明） |
| `transform` | `polish.css:1211` / `:1225` | `translate(-50%,-6px)` / `translate(-50%,0)` |
| `transition` | `polish.css:1221` | `opacity .18s ease, transform .18s ease` |
| `max-width` / `width` | `polish.css:1212` / `:1210` | **`86%`** / `max-content` |
| `padding` / `background` / `color` / `border` / `border-radius` | `theme-candy.css:931-940` | `11px 18px` / `var(--candy-ink)` / `var(--candy-ink-inv)` / `0` / `var(--candy-r-pill)` |

**由此得到两条 Phase 3 注意事项**

1. **主题绝不能声明 `opacity`**。若主题写了 `opacity: 1`（想让 toast 可见），toast 会**常驻显示**（因为 `s.toast` 为空时节点仍在，靠 `opacity:0` 隐藏）。现有 `theme-candy.css:931-940` 没有声明，✅ 正确。
2. **`z-index: 60` 高于 `.sheet-overlay` 的 `30`（`design.css:1890`）**，所以 toast 会浮在弹层之上。这是既有行为，弹层打开时的 toast（如「已复制」）能正常可见 —— **主题不要给 toast 加 `z-index`**，否则可能反被压低。另注意 `.home-indicator` 是 `101`（`design.css:3232`），层级最高，属既有设计。

### 2.7 缺失状态总清单（Phase 3 只能用 CSS 表达）

| 缺失项 | 能否纯 CSS 解决 | 方案 |
|---|---|---|
| `.mode-option:focus-visible` | ✅ | 补选择器 |
| `.chapter-link:focus-visible` | ✅ | 补选择器 |
| `.bottom-nav button:focus-visible` | ✅ | 补选择器 |
| `.text-btn[disabled]` 可读性 | 🟡 | 保留 `opacity:.4`（语义为「无内容可操作」），文档留档 |
| `.chapter-card[aria-disabled]` 用 opacity | ✅ | 改实底 `#F3EDF6` + `ink-2` |
| `.mode-check` 未选中边界 < 3:1 | ✅ | `border-color:#9C90A8` |
| H5 房间号 loading | ✅ **已存在** | `use-reversi.ts:129` 返回 `'······'`，无需处理 |
| `.room-code` 空态 | ✅ | 已由 `'------'`（`use-reversi.ts:129`）表达，无需处理 |
| 弹层 H5 退场 | ❌ | 需改 `BottomSheet.vue` 的 `rendered` → **不做** |
| 结算数字滚动 | ❌ | 需改 JS → **不做**（§1.4） |
| MP 端任何动效 | ❌ | 需改 `platform.css` 白名单 → **Phase 4** |
| 按钮 loading spinner | ❌ | 需 DOM → **不做**，靠文案 + disabled |

---

## 3. 响应式与安全区

### 3.1 断点清单（**全部来自仓库，无一条自创**）

| # | 断点 | 位置 | 作用 |
|---|---|---|---|
| W1 | `max-width: 340px` | `platform.css:710` | 最窄安卓：缩字号、缩棋盘相关、`game-tools` 切 `compact-only` |
| W2 | `max-width: 350px` | `design.css:4028`、`platform.css:150`、`design.css:2521`(`@container`) | 小屏字号/内边距降档 |
| W3 | `max-width: 600px` | `design.css:2607`、`platform.css:43` | H5 手机态：`.phone` 去掉外框，`--phone-h: 100dvh` |
| W4 | `min-width: 601px and min-height: 561px` | `platform.css:227` | 小程序平板：`.screen.pad/.home` 限宽 560 居中 |
| W5 | `max-width: 1099px` | `design.css:2591`、`4096` | 隐藏 `.statusbar` / `.margin-note` / `.desk:before` / `.home-indicator` |
| W6 | `min-width: 1100px` | `design.css:2581`、`polish.css:14/685/1294` | H5 桌面：`.phone` 固定 390 宽 + 左右手注，`--game-chrome-top: 85px` |
| H1 | `max-height: 560px` + `orientation: portrait` | `platform.css:247` | 竖屏矮机：棋盘预算改 `-242px`，隐藏 caption/eyebrow |
| H2 | `max-height: 560px` + `orientation: landscape` + `min-width: 560px` | `platform.css:311` | **横屏两列/三列栅格** |
| H3 | `max-height: 320px` + landscape | `platform.css:679` | 极矮横屏：再砍 `section-line` / `empty-stones` / `page-intro` |
| H4 | `max-height: 600px` | `design.css:2790`、`polish.css:720/852` | 矮屏降档 |
| H5 | `max-height: 680px` | `design.css:2382`、`4063` | `.btn` → 44px，`sheet` max-height 92%，`replay-board` 212px |
| H6 | `max-height: 700px` | `polish.css:215/692/727` | 结算卡压缩、`room-profile-cta` → 32px、`keypad` 44px |
| H7 | `max-height: 730px` | `design.css:2632` | 棋盘预算 `-322px`，hero 限宽 261px，`topbar` 53px |
| H8 | `min-height: 760px` | `platform.css:235` | 高屏：`chapter-link` 62px |
| — | **JS 阈值 `700`** | `viewport.ts:26`（`SHORT_SCREEN_HEIGHT`） | `isShortScreen()` 驱动 `mode-dock` 与 `mode-footer` 二选一（`index.vue:442/626`） |

> **重要**：`design.css:4008` 的 `-349px` 在源文件顺序上**晚于** `:2736` 的 `-322px`，同特异性 → **H5 竖屏实际预算是 349，不是 322**。H7 的 322 被自己覆盖了。这是既有 bug，本阶段**不动**（动它会改变棋盘尺寸），但 Phase 3 若在此加规则必须知道真实值是 349。

### 3.2 每档关键尺寸（实算）

> 公式：`frame = min(容器宽, max(220, phone_h − 349 − safe_top − safe_bottom))`；`board = frame − 2×border − 18(padding-left) − 10(padding-right)`；`cell = board / 8`
> ⚠️ **安全区必须一起减**（`design.css:4008` 的公式是 `calc(var(--phone-h) - 349px - env(safe-area-inset-top) - env(safe-area-inset-bottom))`）。视觉设计 v1.1 提醒的这一点是对的，**我第一版表漏了它** —— 影响仅限「预算触底」的机型（SE、矮屏），其余机型被内容宽封顶所以无变化。
> 现有 `border: 2px`（`design.css:1099`），规格改为 `0`（`brand-spec.md:609`）。

| 设备 | 视口 | safe(top/bot) | `.board-frame` | board（现状 2px 边） | cell | board（规格 0 边） | cell |
|---|---|---|---|---|---|---|---|
| iPhone SE | 375×667 | 20 / 0 | **298** | 266 | **33.3** | 270 | **33.8** |
| 常规 | 390×844 | 47 / 34 | 362（内容宽封顶） | 330 | **41.3** | 334 | **41.8** |
| iPhone 14 Pro | 393×852 | 59 / 34 | 365（封顶） | 333 | **41.6** | 337 | **42.1** |
| Pro Max | 430×932 | 47 / 34 | 402（封顶） | 370 | **46.3** | 374 | **46.8** |
| Android 小屏 | 360×800 | 24 / 0 | 332（封顶） | 300 | **37.5** | 304 | **38.0** |
| Android 极窄 | 320×568 | 24 / 0 | 220（触底） | 188 | **23.5** | 192 | **24.0** |
| 矮屏 | 375×600 | 20 / 0 | **231** | 199 | **24.9** | 203 | **25.4** |
| **小程序** SE | 375×667 | 由 `computeNativeLayout` 算 | 279 | 247 | **30.9** | 251 | **31.4** |
| **小程序** 13 | 390×844 | 同上 | 362（封顶） | 330 | **41.3** | 334 | **41.8** |
| **小程序** ProMax | 430×932 | 同上 | 402（封顶） | 370 | **46.3** | 374 | **46.8** |
| **小程序** Android | 360×800 | 同上 | 332（封顶） | 300 | **37.5** | 304 | **38.0** |
| **横屏** 667×375 | 667 宽 | — | 227 | 195 | **24.4** | 199 | **24.9** |

> **与第一版的差异（Phase 3 请按本表）**：SE `frame 318→298`（cell **35.8→33.3**）、矮屏 `251→231`（**27.4→24.9**）。其余机型不变。这两档的 cell 都**逼近 WCAG 2.5.8 的 24px 底线**（SE 33.3 尚有余量，矮屏 24.9 与 320 极窄 23.5 已在线上）→ 见 §4.2 的补偿说明。
> 小程序数字按 `platform.css:215`：`width: min(100%, 480px, max(192px, calc(var(--match-height) - max(8px, var(--safe-bottom)) - 324px)))`，`--match-height = var(--phone-h) - var(--game-chrome-top)`（`platform.css:185`）。**`min(100%, …)` 里的 `100%` 是 `.match` 内容宽（视口 − 28），在 390 及以上机型才是真正生效的约束**，`480px` 上限在手机上永不触发。

### 3.3 每档：哪些可栅格化、哪些必须继续压缩

| 档位 | 可栅格化（安全） | 必须压缩（禁止新增占位） | 依据 |
|---|---|---|---|
| **320–340 宽** | ❌ 不栅格化。`game-tools` 已 4 列（`polish.css:1163-1166`），320 下每格 ≈70px，够 | `--candy-r-md` 保持 16 不减；`chapter-link` 字号 14（`platform.css:795-801`）；`keypad` 44（`design.css:2831-2833`）；`room-code` 28 | `platform.css:710-834` |
| **341–600 竖屏** | ❌ 单列。**不要**把 `chapter-link`/`record-item` 做两列：父级是 block 流，改 grid 会改高度预算 | `home` padding-inline 16（`design.css:3623`）；`pad` 16（`:3594`） | `design.css:2607-2630` |
| **601–1099**（小程序平板） | ✅ `.screen.pad` / `.home` 限宽 560 居中（`platform.css:227-233`），**内容不栅格化** | 同竖屏 | `platform.css:227` |
| **≥1100 H5 桌面** | ✅ `.phone` 固定 390×`min(844, 100dvh−42)`（`design.css:283-297`），左右 `.margin-note`；`.phone` 内**仍是手机布局**，不栅格化 | `--game-chrome-top: 85px`（`polish.css:14-18`）已吃掉状态栏 44 + topbar 41 | `design.css:2581-2589` |
| **横屏 ≤560 高** | ✅ **已全栅格化**：home 3 列、modes/join/records/chapters 2 列、skill-center 3 列、skill-practice 2 列、game 2 列（`minmax(0,1fr) minmax(220px,38%)`） | 棋盘预算改 `-104px`；`board-caption` 隐藏（`:259-261`）；`energy-row` padding 4（`:700-702`） | `platform.css:311-677` |
| **横屏 ≤320 高** | ✅ 沿用上档栅格 | 再砍 `section-line`/`empty-stones`/`page-intro`（`:679-708`） | `platform.css:679` |
| **竖屏 ≤560 高** | ❌ | 棋盘预算 `-242px`，`board-caption` 隐藏，`match` gap 4 | `platform.css:247-309` |

**「游戏页高度预算不变」下的三条硬规则**

1. **可以栅格化的只有横屏**（H2/H3 已存在）。竖屏任何新增两列都会改变 `.match` 的 flex 高度，直接挤掉棋盘。
2. **可以压缩的只有字号 / gap / `padding-inline`**，且必须落在已有断点内（新增断点会与 `design.css:4063` 的 `max-height:680` 打架，见 §5-R4）。
3. **`energy-pips` 从 10px 圆点改 16×6 pill 时宽度 +36px**（80→116），这是本阶段唯一会改变横向占位的改动。验算：320 宽下 `energy-row` 内宽 ≈ 292 − 28 = 264，标签「你的能量」≈48 + pips 116 + 「每落一子 +1」≈66 + 2×8 gap = **246 < 264** ✓，不换行。**但若文案变成「黑棋能量」+ 数值 + 说明（`index.vue:468` 最坏情况），总宽 ≈ 254，仍 < 264 ✓**。留档。

### 3.4 安全区与微信胶囊避让

| 项 | 现状 | 结论 |
|---|---|---|
| `--safe-bottom` 来源 | `platform.css:184`（H5 用 `env()`）；`index.vue:148` 用 `computeNativeLayout().bottom`（MP） | **MP 端必须用 `--safe-bottom`，不要用 `env()`**：小程序 `env(safe-area-inset-bottom)` 多数返回 0，而 `computeNativeLayout` 用 `windowBottom − safeArea.bottom` 精确算出，并 clamp 到 64（`viewport.ts:29-33`） |
| 底栏 | `.bottom-nav { padding-bottom: env(...) }`（`design.css:738`）→ MP 覆盖为 `var(--safe-bottom)`（`platform.css:190-192`） | 保留，**规格 §5.4 说「不改」是对的** |
| `mode-dock` | `padding-bottom: calc(8px + var(--safe-bottom))`（`platform.css:194-196`） | 保留 |
| 弹层 | `.sheet-overlay { padding: max(14px, var(--safe-bottom)) }`（`platform.css:198-206`） | 保留。**弹层内容不需要再加 safe-bottom**，否则双计 |
| 游戏页 | `.match { padding-bottom: max(8px, var(--safe-bottom)) }`（`design.css:4012`、`platform.css:208-212`） | 保留 |
| 横向安全区 | `.phone { padding-left/right: var(--safe-left/right) }`（`platform.css:181-188`） | 横屏刘海机已处理 |
| **微信胶囊** | `.native-phone .topbar { margin-top: var(--native-top); padding: 0 8px; height/min-height: var(--native-header); grid-template-columns: var(--native-capsule-right) 1fr var(--native-capsule-right) }`（`platform.css:30-36`） | ⚠️ **主题层严禁声明 `.topbar` 的 `height/min-height/grid-template-columns/margin-top`**（见 §0.1-E）。只允许改 `background` / `box-shadow` / `border` |
| 胶囊宽度算法 | `capsuleRight = max(72, capsuleInset + 8)`，默认 92（`viewport.ts:27/57`）；`capsuleHeight = max(44, capsuleHeight + gap×2)`（`:58`） | 标题居中由 `1fr` 保证，**主题不要给 `.nav-title` 加 `padding` 或 `max-width`**，否则会在窄胶囊下截断 |
| `max-width: 340px` 胶囊兜底 | `platform.css:710-713`：`grid-template-columns: min(25%, var(--native-capsule-right)) minmax(0,1fr) var(--native-capsule-right)` | 已有，不要覆盖 |
| H5 `.capsule` | `design.css:3004-3016` 含 `backdrop-filter: blur(12px)` | **主题必须重置** `backdrop-filter: none; -webkit-backdrop-filter: none`（规格 §9② 声称零 blur，实际漏了这条） |
| H5 桌面 `.phone` 外框 | `design.css:283-297`：390 宽、`--phone-h: min(844px, 100dvh − 42px)`、`border-radius: 26px` | 规格改 36px（`brand-spec.md:207`）。⚠️ `border-radius` 从 26→36 会让 `.phone` 的圆角超出 `overflow: hidden` 裁切范围 → 必须同时保持 `overflow: hidden`（已有）。**不要改 `--phone-h`**（改了棋盘预算就变） |

---

## 4. 可访问性复核（复算，不背书）

### 4.1 对比度复算（WCAG 2.1 相对亮度公式）

> 公式：`L = 0.2126·R + 0.7152·G + 0.0722·B`（R/G/B 为 sRGB 线性化值，`c ≤ 0.03928 ? c/12.92 : ((c+0.055)/1.055)^2.4`）；`CR = (L_hi + 0.05) / (L_lo + 0.05)`
> 判定：正文 ≥ 4.5、非文本图形 ≥ 3（WCAG 1.4.3 / 1.4.11）

| # | 组合 | 前景 | 背景 | 规格值 | **复算值** | 差 | 判定 |
|---|---|---|---|---|---|---|---|
| 1 | 白字 / 主色 | `#FFFFFF` | `#6B4FE3` | 5.45 | **5.45** | +0.001 | ✅ 一致 |
| 2 | 白字 / 主色按下 | `#FFFFFF` | `#5B3ED8` | 6.72 | **6.72** | −0.001 | ✅ |
| 3 | ink / bg | `#2A2233` | `#FFF6F3` | 14.35 | **14.35** | −0.003 | ✅ |
| 4 | ink / 白卡 | `#2A2233` | `#FFFFFF` | 15.27 | **15.27** | +0.002 | ✅ |
| 5 | ink-2 / surface-2 | `#6B6076` | `#FBF2F8` | 5.38 | **5.38** | +0.002 | ✅ |
| 6 | ink-2 / 白卡 | `#6B6076` | `#FFFFFF` | 5.90 | **5.90** | −0.001 | ✅ |
| 7 | ink-2 / bg | `#6B6076` | `#FFF6F3` | 5.54 | **5.54** | +0.002 | ✅ |
| 8 | ink-3 / 白卡 | `#9C90A8` | `#FFFFFF` | 3.01 | **3.01** | +0.004 | ✅（仅装饰） |
| 9 | **berry-ink / berry-soft** | `#C02B52` | `#FFEDF2` | **5.16** | **5.03** | **−0.13** | ⚠️ **不一致**。5.16 对应底色约 `#FFF1F5`；用规格的 `#FFEDF2` 实为 5.03。**结论不变（AA 通过），但数值需订正** |
| 10 | **黑子 / 棋盘** | `#1B1722` | `#D6CFE3` | **10.94** | **11.65** | **+0.71** | ⚠️ **不一致**。错因：10.94 来自废弃候选行 `#1E1A26` / `#D3CCDF`（复算 10.945），终稿换棋盘色未同步棋子色。**已由 v1.1 errata 订正为 11.65**。结论不变（远超 AA） |
| 11 | **白子 / 棋盘** | `#FFFFFF` | `#D6CFE3` | **1.56** | **1.51** | **−0.05** | ⚠️ **不一致**。错因：1.56 来自废弃候选行 `#D3CCDF`（复算 1.559），终稿换棋盘色未同步。**已由 v1.1 errata 订正为 1.51**（`L_board = 0.6447`）。结论不变（依然不足，靠描边补偿） |
| 12 | 可落点 / 棋盘 | `#6B4FE3` | `#D6CFE3` | 3.61 | **3.61** | −0.004 | ✅ 非文本 ≥3 |
| 13 | mango-2 / surface-3 | `#C97A00` | `#F3EDF6` | 2.91 | **2.91** | +0.003 | ✅（但 <3，不能作图形边界） |
| 14 | danger / 白卡 | `#D93A3A` | `#FFFFFF` | 4.55 | **4.55** | −0.001 | ✅ |
| 15 | mint / 白卡 | `#16B98A` | `#FFFFFF` | 2.52 | **2.52** | −0.002 | ✅（仅图形） |
| 16 | berry / 白卡 | `#FF6B8A` | `#FFFFFF` | 2.72 | **2.72** | −0.001 | ✅（仅图形） |
| 17 | ink / primary-soft | `#2A2233` | `#EDE7FF` | 12.71 | **12.71** | −0.001 | ✅ |
| 18 | primary / primary-soft | `#6B4FE3` | `#EDE7FF` | 4.54 | **4.54** | −0.004 | ✅ |
| 19 | ink-2 / line | `#6B6076` | `#F0E1EC` | 4.69 | **4.69** | −0.003 | ✅ |
| 20 | **白环 / 黑子** | `#FFFFFF` | `#1B1722` | **5.81** | **17.61**（不透明，= 规格 §6.4 的 `border: 2px solid #FFFFFF`）<br>反解：5.81 对应 alpha ≈ **.536** | **+11.80** | ⚠️ **不一致（大偏差）**。规格 §6.4 写的是**不透明**白环（`border: 2px solid #FFFFFF`），实算 **17.61**；5.81 只有在 alpha ≈ .54 时才成立，而规格没写任何 alpha。**正解：2px 不透明 `#FFFFFF`，17.61** —— 按 5.81 去「凑」会做出半透明白环，在黑子上发灰 |
| 21 | **墨环 / 白子** | `#2A2233` | `#FFFFFF` | **5.0** | **15.27**（不透明）<br>**3.11**（规格写的 `rgba(42,34,51,.50)` 复合）<br>反解：5.0 对应 alpha ≈ **.659** | — | ⚠️ **不一致且规格的写法不达标**。`.50` alpha 复合后只有 **3.11**（勉强过非文本 3，但远低于规格自称的 5.0）；要得 5.0 需 alpha ≈ **.66**。**必须改不透明 `#2A2233`（15.27）或 alpha ≥ .70（5.71）** |

**补充复算（规格未列、Phase 3 会用到的）**

| 组合 | 复算 | 判定 | 处置 |
|---|---|---|---|
| 白子 1.5px 描边 `rgba(94,78,124,.22)` 复合 = `#BCB3CC` | **对棋盘 1.33 / 对白子 2.01** | ✗ < 3 | 规格 §2.2 与 §6.3 均称「复合后边界对白 ≈ 2.2」，**两种读法都到不了 2.2**。**已由 v1.1 errata 改为实色 `#746886`（对棋盘 3.42 / 对白子 5.16 双达标）**。§6.3 的「3px 落影」补不上：`rgba(48,32,72,.28)` 复合后对棋盘仅 **1.68**，且 6px blur 的实际峰值远低于标称 alpha → **落影仅算氛围，不计入对比度** |
| `#6B6076` 描边 对棋盘 / 对白子 | **3.90 / 5.90** | ✓ | 推荐「1.5px `rgba(94,78,124,.22)`（视觉）+ 1px `#6B6076`（合规）」双描边 |
| 建议点内框 `rgba(107,79,227,.75)` 复合 → 对棋盘 | **2.58** | ✗ < 3 | 需 alpha ≥ **.88**（3.07）；**直接不透明 `#6B4FE3`（3.61 ✓）** |
| 可落点 halo `rgba(107,79,227,.14)` 对棋盘 | **1.18** | 装饰，不计入 | 保留 |
| 黑方落子预览 `#1B1722 @ .34` 对棋盘 | **2.03** | ✗ | 提到 **.52**（3.20 ✓） |
| 白方落子预览 `#FFFFFF @ .34` 对棋盘 | **1.16** | ✗ | 白子预览必须加 1px `#6B6076` 环（3.90 ✓） |
| 底栏 Tab 默认 `ink-3` 对白卡 | **3.01** | ✗ 10px 文案需 4.5 | **改 `ink-2`（5.90）** —— 规格 §5.4 违反自身红线 2 |
| `.mode-check` 未选中 `line-2` 对白卡 | **1.43** | ✗ 1.4.11 需 3 | **改 `#9C90A8`（3.01）** |
| 输入框边 `line` 对白卡 | **1.26** | ✗ 1.4.11 需 3 | 输入框靠 `surface-2` 底 + `ink` 下边线区分（`digit-boxes` 有 2px ink 下边），**可接受** |
| 主按钮禁用文字 `#9C90A8` on `#E7DEEF` | **2.31** | ✗ | **改 `#6B6076`（4.52 ✓）**。注：规格 §5.1 直接写 `color: #9C90A8`，与 §2.3 红线 2「ink-3 禁止承载文案」冲突 |
| `.bottom-nav button` 默认 `ink-3` 承载 10px 文案 | **3.01** | ✗ 需 4.5 | ⚠️ **规格内部自相矛盾**：§5.4（`:332`）写 `color: var(--candy-ink-3)`，但 §3 字号表（`:179`）写「ink-2 → active: ink」。**以 §3 为准**，用 `ink-2`（5.90）。Phase 3 请按 §3 落地 |
| 能量满格描边 `#C97A00` 对空档 `#E7DEEF` | **2.57** | ✗ | **改 `#B36A00`（3.23 ✓）** |
| 棋盘坐标 `ink-3` 对棋盘 | **1.99** | 装饰（`aria-hidden`） | 可接受；若要可见改 `ink-2`（3.90） |
| 遮罩 `rgba(42,34,51,.38)` 复合 → 白 sheet 对遮罩 | **2.40** | 弹层边界 | 提到 **.50** → 3.27 ✓（规格上限 .42 得 2.64，仍 <3）。**建议 .50，并说明「上限 .42」这条自定约束应放宽**。注：弹层边界属 1.4.11 的「视觉信息」，但 sheet 与页面同为浅底、边界本就靠阴影区分（`--candy-shadow-3`），故此项列为**建议而非阻断** |
| **能量满格填充 `#FFB03A` vs 空档 `#E7DEEF`** | **1.40** | 接受（有文本兜底） | 规格 §5.11 只校验了「描边对白底 2.91」，**漏了真正的相邻对**：满格紧邻空档 `#E7DEEF`。填充 1.40、原描边 `#C97A00` 仅 **2.57**。**定案**：描边改 **`#A85F00`（对空档 3.74 ✓）**；空档与白卡 1.15 由 `{{ vm.energy }}/6` 文本兜底（`index.vue:468`），符合 WCAG「信息可由替代方式获得」 |
| **白棋描边 `#746886`（实色，v1.1 定案）** | **对棋盘 3.42 / 对白子 5.16 / 对黑子 3.41** | ✓ 双达标 | 替代原 `rgba(94,78,124,.22)`（对棋盘仅 1.33）。**用实色而非 alpha .75**（alpha 的实际色随背景变化，无法给固定复核值）。若上机嫌重，**只许改宽度 1.5px→1px，不许改颜色**（对比度由颜色决定） |
| 焦点环 `berry-2 #E8466B` 对 `#6B4FE3` 主按钮 | **1.43** | ✗ | **主按钮/选中态焦点环改白色（5.45）** |
| 焦点环 `berry-2` 对 bg / 白卡 | **3.57 / 3.80** | ✓ | 次按钮、卡片可继续用 |
| 焦点环 `primary` 对 bg / 白卡 / surface-2 / 棋盘 | **5.12 / 5.45 / 4.97 / 3.61** | ✓ | **建议全站默认焦点环改 `primary`** |
| 焦点环 `ink` 对 primary 填充 | **2.80** | ✗ | 不要用 ink 做焦点环 |

### 4.2 触控尺寸核对（逐个实测）

| 元素 | 选择器 | 实测尺寸 | 位置 | 判定 | 解决方案 |
|---|---|---|---|---|---|
| 主/次按钮 | `.btn` | 48h（≤680 高时 44；≤350 宽时 46） | `design.css:589`、`:4065`、`:4035` | ✅ | — |
| 图标按钮 | `.icon-btn` | 44×44 | `design.css:377-378` | ✅ | — |
| 文字按钮 | `.text-btn` | 44×44（min-width 44） | `design.css:645-646` | ✅ | — |
| 返回 | `.nav-back` | 44×44 | `design.css:2973-2974` | ✅ | — |
| 胶囊按钮 | `.capsule button` | 44×44 | `design.css:3020-3021` | ✅ | — |
| 底栏 Tab | `.bottom-nav button` | 52h / 58h | `design.css:3060`、`:746` | ✅ | — |
| 分段控件 | `.segmented button` | 44h | `design.css:3577` | ✅ | — |
| 模式卡 | `.mode-option` | 86 / 74 / 62 | `design.css:814`、`:2664`、`:4086` | ✅ | — |
| 章节入口 | `.chapter-link` | 67 / 57 / 62 | `design.css:711`、`:2651`、`platform.css:241` | ✅ | — |
| 章节卡 | `.chapter-card` | 78 / 70 | `design.css:3837`、`:4090` | ✅ | — |
| 技能卡 | `.skill-card` | 79 | `design.css:2065` | ✅ | — |
| 记录行 | `.record-item` | 68 | `design.css:3792` | ✅ | — |
| 键盘键 | `.keypad button` | 57 / 48 / 44 | `design.css:1654`、`:2559`、`:2831` | ✅ | — |
| 验证码行 | `.digit-boxes`（热区是 `input inset:0`） | 54h | `design.css:1598`、`:1624-1626` | ✅ | — |
| 粘贴 | `.join-paste` | 44×44 | `polish.css:102-103` | ✅ | — |
| 换色选项 | `.room-color-option` | 44h | `polish.css:489` | ✅ | — |
| 回看步进 | `.replay-steps .btn` | 44h | `design.css:2299` | ✅ | — |
| 回看记录行 | `.replay-log button` | 44h | `design.css:2345` | ✅ | — |
| 日志跳转 | `.game-sheets-log-jump` | 44h | `GameSheets.vue:371` | ✅ | — |
| 动作表 | `.action-list button` | 56h | `design.css:3473` | ✅ | — |
| 开关 | `.toggle` | 44×44 | `design.css:1991-1992` | ✅ | — |
| 音量 | `.volume-control input` | 44h | `design.css:2048` | ✅ | — |
| **mode-dock 文字按钮** | `.mode-dock .text-btn` | **40h** | `polish.css:329-331` | ❌ | **透明热区**：`.mode-dock .text-btn { position: relative }` + `::after { content:''; position:absolute; inset:-2px 0; }`（40+4=44，不改布局） |
| **房间名片 CTA** | `.room-profile-cta` | **34h**（≤700 高时 **32h**） | `polish.css:434`、`:698-700` | ❌ | 同上：`::after { inset: -5px 0 }`（34+10=44）；≤700 时 `inset: -6px 0` |
| **换头像按钮** | `.profile-change` | **36h**（仅 MP，`#ifdef MP-WEIXIN`） | `GameSheets.vue:401`、`:214` | ❌ | 同上：`::after { inset: -4px 0 }`（36+8=44）。⚠️ 该按钮是 `open-type="chooseAvatar"`（`:214`），**伪元素必须 `pointer-events: none`**，否则会吞掉 `chooseavatar` 事件 |
| **棋盘格** | `.cell` | SE **33.3**、390 **41.8**、430 **46.8**、320 **24.0**、矮屏 **25.4**、小程序 SE **31.4**、横屏 **24.9** | §3.2 | ⚠️ | **8×8 在手机上不可能做到 44**。判定：满足 **WCAG 2.5.8（AA，2.2）≥ 24×24**，但**余量很薄** —— 320 极窄 24.0、矮屏 25.4、横屏 24.9 三者都在线上 1–2px。补偿：①「悔棋」始终可达（`index.vue:483`）；②落子有 700ms 锁盘防连点（`use-reversi.ts:359`）；③`aria-label` 逐格播报（`ChessBoard.vue:20-22`）；④方向键可跨格导航（`:29-43`）。**不提供放大方案**（会破坏高度预算）。⚠️ **任何让 board 变小的改动（改 padding、加 border、改 `--phone-h`）都会把这三档直接推下 24 线**，是硬红线 |
| `.sheet-handle` | — | 44×14 | `design.css:1916-1918` | — | **死代码**（`BottomSheet.vue` 无此节点），无需处理；若 Phase 3 想启用，需同时改 JS |

### 4.3 非颜色区分（灰度 / 色盲模拟）

| 标记 | 形状 | 尺寸 | 相对棋盘 | 去色后 L 值 | 与其它标记的差异维度 |
|---|---|---|---|---|---|
| **可落点** `.cell.legal:after` | **实心圆点（居中）** | 14% 格宽 | 3.61 ✓ | L = **0.143** | 形状=圆点、位置=正中、亮度=暗 |
| **最后落子** `.cell.last .stone:after` | **同心双环** | 30% 格宽 | 白环 17.61 / 墨环 15.27 ✓ | L = **1.0（白） + 0.019（墨）** | 形状=环、位置=棋子正中、亮度=两端极值 |
| **建议落点** `.cell.suggested` | **格内方框** | 格宽 −4px | 3.61 ✓ | L = **0.143** | 形状=方框、位置=格边界、亮度=暗 |

**结论：三者形状差异足够。** 三个维度都不同（形状 / 位置 / 尺寸），任意两者不会混淆：

- **圆点 vs 方框**：中心 vs 边界；方框边长 ≈ 格宽，圆点直径 ≈ 格宽 × 14%。
- **圆点 vs 双环**：双环只出现在**有棋子的格**（`last` 必是刚落的子），圆点只出现在**空格**（`legal` 是空位）—— 两者逻辑互斥，永不同格。验证：`ChessBoard.vue:58` 的 `class` 绑定里 `legal: canPlay && legalSet.has(i)` 与 `last: last === i` 可以同名共存，但 `legalSet` 由 `vm.legal` 计算得出，落子格不在合法落点集合内，故实际不会同时命中。**留档：Phase 3 不要给 `.cell.legal.last` 写样式，这个组合不会出现。**
- **方框 vs 双环**：方框在格边界，双环在棋子内部；且 `suggested` 是空位、`last` 是棋子格 → 同样互斥。

**色盲复核**：`#6B4FE3` 在 deuteranopia/protanopia 下会偏蓝灰，但**不影响形状识别**；三者唯一的「颜色依赖」是可落点圆点（紫）vs 棋盘（灰紫）—— 已由 3.61 的亮度差保证，去色后 0.143 vs 0.645 仍可辨。

**唯一需要补强的是「白子预览」**（§4.1 补充表）：`#FFFFFF @ .34` 对棋盘 1.16，灰度下几乎消失 → 必须加环。

### 4.4 键盘与读屏

| 项 | 现状 | Phase 1 视觉改动的影响 | 结论 / 处置 |
|---|---|---|---|
| 棋盘方向键导航 | ✅ `ChessBoard.vue:29-43`：`ArrowUp/Down/Left/Right` 沿方向找**下一个合法格**（不是简单 ±1/±8），`Enter`/`Space` 落子 | 无影响（纯逻辑） | 保留 |
| 棋盘 roving tabindex | ✅ `:tabindex="firstFocus === i ? 0 : -1"`（`ChessBoard.vue:59`） | 无影响 | 保留。`firstFocus` 计算在 `:13-17`，依赖 `last` |
| 棋盘 `aria-label` | ✅ 逐格 `${坐标}，${黑/白/可落子/空格}${，上一手}${，建议落点}`（`:20-22`） | **无影响**：标签由 `props.board/legal/last/hint` 生成，与 CSS 无关 | ✅ 保留。**Phase 3 禁止改 `ChessBoard.vue`** |
| 棋盘 `role="group"` + `aria-label="8乘8黑白棋棋盘"` | ✅ `:56` | 无影响 | 保留 |
| `.cell` 焦点环可见性 | ⚠️ `outline: 2px solid var(--ivory)`（`design.css:74-77` + `:1187`），`outline-offset: -2px!important`（`:1159`） | **`--ivory` 重绑为 `#FFFFFF` → 焦点环对棋盘 1.51:1，在空的可落点上完全不可见** | **必须改**：`.reversi-app .cell:focus-visible { outline-color: var(--candy-primary) }`（3.61 ✓）。`outline-offset` 不动（`!important`，且 -2px 让环画在格内不溢出） |
| `.cell` `opacity: 1!important` | `design.css:1157` | 无影响 | 不动 |
| 全局焦点环 | ⚠️ `outline: 2px solid var(--accent)`（`design.css:74-77`）→ `berry-2` | 对 bg 3.57 / 白卡 3.80 ✓；对 primary 填充 **1.43 ✗** | 见 §2.1：默认改 `primary`，主按钮/选中态改 `#FFFFFF` |
| `.segmented button:focus-visible` | `outline-offset: -2px; outline-color: var(--accent)`（`design.css:925-928`） | 选中项 1.43 ✗ | 选中项改白 |
| `.screen` 焦点抑制 | ✅ `design.css:434-436`：`.screen:focus { outline: none }` | — | 保留（屏幕容器靠 `tabindex="-1"` 接焦点，不该有环） |
| 弹层焦点陷阱 | ✅ `BottomSheet.vue:31-64`：`focusable()` + `Tab` 循环 + `Esc` 关闭 + 焦点归还（`:39-51`） | 无影响 | 保留 |
| 弹层 `role="dialog" aria-modal="true"` | ✅ `BottomSheet.vue:76-77` | 无影响 | 保留 |
| `aria-live` 区域 | ✅ 6 处：`skill-practice-guide`（`index.vue:402`）、`turn-line`（`:464`）、`game-toast`（`:481`）、`room-status`（`:564`）、`join-error`（`:587`，`role="status"`）、`toast`（`:638`，`role="status"`）、`replay-status`（`GameSheets.vue:301`，`aria-atomic`）—— 实为 **7 处** | 无影响 | 保留。⚠️ `toast` 同时有 `role="status"` + `aria-live="polite"`（`index.vue:638`），**双声明会双播报**（部分读屏）。建议 Phase 3 不动 DOM，留档 |
| `aria-current` | ✅ 底栏 Tab（`index.vue:633`）、日志行（`GameSheets.vue:285/319`） | 无影响 | 保留 |
| `aria-disabled` 章节锁定 | ✅ `index.vue:620` | 无影响 | 保留；但视觉上不能再用 `opacity .55`（§2.2） |
| `.cell` 的 `disabled` | ✅ `:disabled="!canPlay \|\| !legalSet.has(i)"` | 无影响 | ⚠️ 原生 `disabled` 会让读屏跳过该格，但 `ChessBoard` 用 `tabindex` 管理焦点，方向键仍能落到 legal 格 → 实际可用。留档 |
| `slider`（音量/回看） | ✅ `role="slider"` + `aria-valuenow` + 键盘 `sliderKey()`（`GameSheets.vue:158-169`） | 无影响 | 保留 |

### 4.5 动效可关（reduced-motion 降级清单）

**两层开关**：① 用户系统 `prefers-reduced-motion`（H5 自动、MP 无）；② App 内「界面动效」开关 → `.effects-off` 类（`index.vue:301`）。

| 动效 | `prefers-reduced-motion` 现状 | `.effects-off` 现状 | Phase 3 必须补 |
|---|---|---|---|
| 落子 `candy-stone-drop` | ✅ 自动（`design.css:2890` 覆盖 `uni-view`，`.stone` 是 `view`） | ✅ 在 `.effects-off .stone`（`:2416`） | 无需补，但**必须新建 keyframe 名仍挂在 `.stone` 上**，否则漏网 |
| 翻子 `candy-stone-flip` | ✅ 同上 | ✅ 同上 | 同上 |
| 可落点呼吸 / 淡入 | ✅ `design.css:2890` 覆盖 `uni-view:after` | ✅ `polish.css:1310`（`.effects-off .cell.legal:after`） | — |
| 末手双环 `seal-in` | ✅ `polish.css:1327` 显式列出 | ✅ `polish.css:1311` | — |
| 建议点 | ✅ 自动 | ❌ **未列出** | **补** `.reversi-app.effects-off .cell.suggested { transition: none }` |
| 爆破 | ✅ 自动；另有 `design.css:2896` 把 `opacity:.8` 静态保留（很好的降级） | ✅ `.effects-off .blast { display:none }`（`design.css:2412`） | — |
| 弹层进入 `candy-sheet-in` | ✅ `design.css:2890` 覆盖 `uni-view`（`.sheet` 是 view） | ✅ `.effects-off .sheet`（`design.css:2416`） | — |
| 弹层退出（MP） | ✅ `platform.css:136-147` 显式列出 + `visibility: hidden` | — | — |
| Toast | ✅ `design.css:2890` | ✅ `polish.css:1304-1306`（`.effects-off .toast`） | — |
| 页面 push/pop/tab | ✅ `polish.css:1320-1335` 列出 `.screen.active/.leaving` | ✅ `polish.css:319-323` | — |
| Tab 图标 `soft-press` | ✅ 自动（`uni-button` 覆盖） | ✅ `.effects-off .bottom-nav .app-icon`（`design.css:3170`） | — |
| 能量 `energy-pop` | ✅ `polish.css:1332` | ✅ `polish.css:1316` | — |
| 比分 `score-bump` | ✅ `polish.css:1328-1329` | ✅ `polish.css:1312-1313` | — |
| 状态点呼吸 | ✅ `polish.css:1330-1331` | ✅ `polish.css:1314-1315` | — |
| **首页糖霜呼吸** | ✅ 自动（挂 `.home-poster::after` → `uni-view:after`） | ❌ **未列出**（`.effects-off` 只覆盖 `.stone/.screen/.sheet`） | **必须补** `.reversi-app.effects-off .home-poster:after { animation: none }` |
| 房间号点闪（MP） | ✅ `platform.css:136-147` | — | — |

> ⚠️ **首页糖霜呼吸在 MP 端不会动**（§0.1-A 的 blanket 兜底），**这是有意接受的结果，不是遗漏**。已与视觉设计确认：**6s 呼吸仅 H5 生效，MP 静态呈现**，不为 MP 补 `!important`。理由：两端共用一份 CSS，MP 按既有性能守卫静态化，符合「不为换肤破坏平台性能基线」的原则。§1.2 #18 的「端」列已据此标注。

**降级策略分两类（写进代码注释）**

| 类别 | 处置 | 适用动效 |
|---|---|---|
| **直接变静态**（信息不依赖动效） | `animation: none`，终态由基础样式给出 | 落子、翻子、末手双环、可落点、建议点、Tab 图标、比分、能量、状态点呼吸、首页糖霜呼吸、爆破（`opacity:.8` 静态环） |
| **缩短到 1 帧**（需要「有变化」这件事本身） | `animation-duration: .01ms; animation-iteration-count: 1` | 页面 push/pop/tab（保留方向感）、弹层进出（保留「出现了」的感知） |

> 现有 `platform.css:171-179` 用的正是「缩短到 1 帧」方案（`.01ms` + `iteration-count:1`），而 `design.css:2889-2894` 用的是「直接 none」。两套并存，**Phase 3 不要新增第三套**，沿用 `design.css` 的 `none`（更彻底）。

---

## 5. 风险与红线（Phase 3 最容易踩的 5 条）

### R1｜主题层重写 `.topbar` 尺寸 → 微信标题压到系统胶囊上

| | |
|---|---|
| **症状** | 小程序真机上标题被胶囊挡住，或标题偏左/偏右不居中；iOS 上顶部内容顶到状态栏 |
| **原因** | `brand-spec.md:580-586` 把 `.topbar { height: 61px; min-height: 61px; grid-template-columns: 44px 1fr 94px }` 原样抄进主题。而 `platform.css:30-36` 用 `.native-phone .topbar`（**特异性同为 (0,2,0)**）把这三条改写为 `var(--native-header)` / `var(--native-capsule-right) 1fr var(--native-capsule-right)`。主题文件在 `platform.css` 之后 → **主题胜** → 胶囊避让失效 |
| **检查方法** | ① 在 `theme-candy.css` 里 `grep -n "\.topbar"`，确认没有 `height/min-height/grid-template-columns/margin-top`；② 微信开发者工具选 iPhone 13，看 `.nav-title` 是否在胶囊左侧空白区正中；③ 真机对比 `--native-capsule-right` 计算值（`viewport.ts:57`，默认 92）与 `.topbar` 第一列宽度是否一致 |

### R2｜Toast 照抄规格的 `left:32px; right:32px` → 药丸左半截出屏

| | |
|---|---|
| **症状** | toast 变成贴边宽条，文字被截断，或者整块左移一半看不见 |
| **原因** | 规格 §5.13 引的是 `design.css:2388-2405`（`bottom: 80px; left: 24px; right: 24px`），但**实际生效的是 `polish.css:1205-1226`**（polish 在 design 之后加载）：`left: 50%; right: auto; top: calc(50px + env(safe-area-inset-top)); bottom: auto; width: max-content; transform: translate(-50%,-6px); max-width: 86%`。若主题设 `left:32px; right:32px`，元素被拉成 `宽−64`，再被 `translateX(-50%)` 左移一半 → 390 宽下左移 163px，可见区从 −131 到 195。**注意 `design.css:3294` 的 `top:50%` / `translate(-50%,-50%)` / `max-width:78%` / `scale(.94)` 全部被 polish 压掉，不能作为依据** |
| **检查方法** | ① 在 H5 触发任意 toast（如「已复制房间邀请」），量 `getBoundingClientRect().left` 是否 ≥ 0；② 在 `theme-candy.css` 的 toast 块里 grep `left` / `right` / `transform`，确认**三个都没有**；③ 视觉上药丸应水平居中、宽度 ≤ 78% |

### R3｜焦点环用 `--accent`（berry-2）→ 主按钮和选中分段上完全不可见

| | |
|---|---|
| **症状** | Tab 键走到「加入棋桌」主按钮或「趣味技能」选中项时，看不到焦点在哪 |
| **原因** | `design.css:74-77` 全局 `outline: 2px solid var(--accent)`；`brand-spec.md:828` 把 `--accent` 重绑为 `berry-2 #E8466B`。`berry-2` 对 `#6B4FE3` 只有 **1.43:1**，对 `#5B3ED8` 1.77:1 —— 均远低于 3:1 |
| **检查方法** | ① 计算：`berry-2` 对 `#6B4FE3` = 1.43（脚本 §6 可复现）；② 键盘 Tab 遍历首页 → 模式页 → 游戏页，逐个数焦点环是否可见；③ 断言主题里有这两条：`.btn.primary:focus-visible { outline-color:#FFFFFF }`、`.segmented button[aria-checked="true"]:focus-visible { outline-color:#FFFFFF }` |

### R4｜在主题里新写 `@media (max-height: 680px)` 等断点 → 与既有断点打架，棋盘尺寸跳变

| | |
|---|---|
| **症状** | 某些安卓机（如 640 高）棋盘突然变小或变大，或出现两套不同的字号 |
| **原因** | 仓库已有 **18 个断点**（§3.1），其中 `max-height: 680px` 在 `design.css:2382` 与 `:4063` 各出现一次（后者在后、覆盖前者），`max-height: 700px` 在 `polish.css:215/692/727` 出现三次。媒体查询**不增加特异性**，主题里同选择器 + 同断点会靠顺序覆盖，但如果**断点值不同**（如写 690px），就会出现两个都生效的区间，规则叠加顺序不可预测 |
| **检查方法** | ① `grep -n "@media" theme-candy.css`，把每个断点值与 §3.1 的表逐条比对，**只允许复用既有值**；② 在 375×667 / 375×600 / 390×844 三档各截一张游戏页图，量 `.board-frame` 的 `offsetWidth`，与 §3.2 的表对齐（**298 / 231 / 362**，注意 SE 与矮屏已含安全区扣减）；③ 若必须新增断点，先用 `getComputedStyle` 打印冲突属性，确认没有第二条规则命中 |
| **补充（v1.1）** | 棋盘尺寸对 **`--phone-h` 的任何变化都敏感**，而 `--phone-h` 在 5 处被改写：`design.css:284`（桌面 `min(844px, 100dvh−42px)`）、`:2609`（`max-width:600px` → `100dvh`）、`platform.css:44`、`:327-328`（横屏）、`index.vue:147`（MP 注入 `layout.height`）。**主题不要碰 `--phone-h`**，否则 SE / 矮屏 / 320 极窄三档的 cell 会直接跌破 24px 底线 |

### R5｜用 `opacity` 表达禁用/锁定 → 文字对比度跌破 4.5

| | |
|---|---|
| **症状** | 锁定章节卡的说明文字、禁用按钮文字在小屏上糊成一团灰 |
| **原因** | `design.css:69-72` 全局 `button[disabled] { opacity: .4 }`；`design.css:1712-1714` `.chapter-card[aria-disabled="true"] { opacity: .55 }`。复算：ink 在 bg 上 `.55` → **3.52:1**（不达 4.5）；`.40` → **2.38:1**。规格 §2.3 红线 5 明令「不用 opacity 调浅文字」，但仓库现状正是这么做的，而 `brand-spec.md` 没有给出替代 |
| **检查方法** | ① 断言主题里有 `.chapter-card[aria-disabled="true"] { opacity: 1; background: #F3EDF6 }` 与 `.chapter-card[aria-disabled="true"] .strong { color: #6B6076 }`（5.13 ✓）；② 主按钮禁用改 `background:#E7DEEF; color:#6B6076`（4.52 ✓，**不用规格的 `#9C90A8`**，那是 2.31）；③ 用取色器量锁定章节卡正文，确认是实色 `#6B6076` 而非半透明墨 |

### 附：三条次级红线（不占名额，但会返工）

| # | 内容 |
|---|---|
| R6 | **不要改 `design.css` 的 `@keyframes stone-drop / stone-flip`**，改用新名 `candy-stone-drop / candy-stone-flip`。改原 keyframe 会同时影响 H5 与 MP 两端的既有行为（虽然 MP 被关掉了，但 Phase 4 打开白名单时会立刻变样）。 |
| R7 | **`.effects-off` 必须补两条**：`.cell.suggested`、`.home-poster:after`。现有 `.effects-off` 只覆盖 `.stone/.screen/.sheet` + 一份白名单（`design.css:2412-2419`、`polish.css:1305-1317`），新动效漏网 → 用户关掉「界面动效」后仍在动。 |
| R8 | **`.capsule` 的 `backdrop-filter: blur(12px)`（`design.css:3014`）必须显式重置**。规格 §9② 声称「零 backdrop-filter」，但漏了这条；`.sheet-overlay` 的 `blur(2px)`（`design.css:1893`）已被 `polish.css:162` 清掉，`capsule` 没有。 |

---

## 6. 附录：复算脚本

以下脚本可复现 §4.1 全部数值（Python 3，无依赖）。规格中的数值若有疑义，以此为准。

```python
def h2rgb(h):
    h = h.strip().lstrip('#')
    return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4))

def lin(c):
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4

def Lr(t):
    r, g, b = t
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)

def L(h):
    return Lr(h2rgb(h))

def cr(a, b):
    la, lb = L(a), L(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

def comp(fg, alpha, bg):
    F, B = h2rgb(fg), h2rgb(bg)
    c = tuple(F[i] * alpha + B[i] * (1 - alpha) for i in range(3))
    return '#%02X%02X%02X' % tuple(round(x * 255) for x in c), c

def cra(fg, alpha, bg):
    """半透明前景复合到背景后，与背景的对比度"""
    hx, c = comp(fg, alpha, bg)
    lc, lb = Lr(c), L(bg)
    hi, lo = max(lc, lb), min(lc, lb)
    return (hi + 0.05) / (lo + 0.05), hx

# 关键复算
print('黑子/棋盘', round(cr('#1B1722', '#D6CFE3'), 2))       # 11.65  (规格 10.94)
print('白子/棋盘', round(cr('#FFFFFF', '#D6CFE3'), 2))       # 1.51   (规格 1.56)
print('berry-ink/berry-soft', round(cr('#C02B52', '#FFEDF2'), 2))  # 5.03 (规格 5.16)
print('白环/黑子', round(cr('#FFFFFF', '#1B1722'), 2))       # 17.61  (规格 5.81)
print('墨环@.50/白子', round(cra('#2A2233', .50, '#FFFFFF')[0], 2))  # 3.11 (规格 5.0)
print('白子描边@.22/棋盘', round(cra('#5E4E7C', .22, '#D6CFE3')[0], 2))  # 1.33 (规格 ≈2.2)
print('建议点内框@.75/棋盘', round(cra('#6B4FE3', .75, '#D6CFE3')[0], 2))  # 2.58 (<3)
print('焦点环 berry-2/primary', round(cr('#E8466B', '#6B4FE3'), 2))  # 1.43 (<3)
print('禁用文字 9C90A8/E7DEEF', round(cr('#9C90A8', '#E7DEEF'), 2))  # 2.31 (<4.5)
print('底栏 Tab ink-3/白', round(cr('#9C90A8', '#FFFFFF'), 2))       # 3.01 (<4.5)
print('mode-check line-2/白', round(cr('#E3D3E2', '#FFFFFF'), 2))    # 1.43 (<3)
print('能量描边 C97A00/E7DEEF', round(cr('#C97A00', '#E7DEEF'), 2))  # 2.57 (<3)
```

---

*本文件为 Phase 2 唯一交付物。Phase 3 落地时请把 §1.2 的参数表与 §2 的状态矩阵当作实现清单逐条勾选，§5 的 5 条红线当作 code review 必查项。*
