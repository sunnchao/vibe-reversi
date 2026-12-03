# 勘误 v1.1 · 糖果质感视觉规格（brand-spec.md v1.0 的权威订正）

> 触发方：体验设计在交接核验中复算了全部对比度并逐条核对现有 CSS，发现 13 处需订正。
> **优先级：本文件高于 `brand-spec.md` v1.0 的对应条目。** 凡两处冲突，以本文件为准。
> 订正依据：全部为独立复算 + 源码行号核对，不改任何已冻结的方向决策（主题、色板、棋子描边补偿方案、hero 纯 CSS）。
> 复算方法与被核对值：`#FFF/#6B4FE3`=5.45 · `#2A2233/#FFF6F3`=14.35 · `#6B6076/#FFF6F3`=5.54 · `#6B6076/#FFF`=5.90 · `#FFF/#5B3ED8`=6.72 · `#FFF/#D93A3A`=4.55 · `#6B4FE3/#D6CFE3`=3.61 · `#9C90A8/#FFF`=3.01 · `#2A2233/#FFF`=15.27 · `#6B6076/#FBF2F8`=5.38 · `#6B4FE3/#EDE7FF`=4.54 · `#C97A00/#F3EDF6`=2.91 —— 这 12 个双方逐位一致，方法无分歧。

---

## 一、数值订正（4 条）

| # | 条目 | v1.0 原值 | **订正为** | 错因 |
|---|---|---|---|---|
| 1 | 黑子 `#1B1722` / 棋盘 `#D6CFE3` | 10.94 | **11.65** | 10.94 是「`#1E1A26` / `#D3CCDF`」这一行废弃候选的值，我整行误抄进终稿（连棋子色一起抄错） |
| 2 | 白子 `#FFFFFF` / 棋盘 `#D6CFE3` | 1.56 | **1.51** | 同上，1.56 属于 `#D3CCDF` 而非 `#D6CFE3` |
| 3 | `#C02B52` / `#FFEDF2`（印章改造） | 5.16 | **5.03** | 5.16 属于 `#FFF1F4`，我把验算时的临时底色当成了终稿 `--candy-berry-soft` |
| 4 | 能量满格描边 `#C97A00` | 2.91（对白底） | **改为 `#A85F00`**：对空档 `#E7DEEF` **3.74** / 对白 4.88 / 对 bg 4.59 | 我校验时用错了相邻面：满格紧邻的是**空档**，不是白底 |

> 补充澄清（不影响结论，但必须说清）：体验设计指出「10.94 与 1.56 数学上互斥」。实际上这两个数**互相自洽**——它们来自同一行（`#1E1A26` / `#D3CCDF`），只是整行都用了被否决的棋盘色。正确配对 `#1B1722` / `#D6CFE3` 的 **11.65 / 1.51 同样自洽**（同一 `L_board`=0.6447 同时解出两者）。
> **三条结论全部不变**：黑子远超 AA、白子依然需要边界补偿、印章文字依然过 AA。

## 二、白棋描边：从半透明改为实色（唯一影响观感的订正）

v1.0 写「`rgba(94,78,124,.22)` 复合后边界对白 ≈ 2.2」——**这句话是错的，实测只有 1.33（对棋盘）/ 2.01（对白子）**。落影也补不上（`rgba(48,32,72,.28)` 复合到棋盘 1.68，且 6px blur 的实际峰值远低于标称 alpha）。

实测扫描 `rgba(94,78,124,α)`：

| α | 复合色（落在棋盘上） | 对棋盘 | 结论 |
|---|---|---|---|
| .22（原值） | `#BCB3CC` | 1.33 | 无效 |
| .45 | `#A095B5` | 1.86 | 无效 |
| .60 | `#8E82A5` | 2.36 | 无效 |
| **.75** | `#7C6E96` | 3.07 | 刚过线，无余量 |
| .85 | `#70618B` | 3.68 | 过 |

**订正：改用实色 `#746886`（不用半透明），对棋盘 3.42 / 对白子 5.16，双达标且留 14% 余量。**

```css
.reversi-app { --candy-stone-ring: #746886; }   /* 实色，不是 rgba */
.reversi-app .stone.white {
  background: linear-gradient(180deg, #FFFFFF 0%, #F8F4FC 100%);
  border: 1.5px solid var(--candy-stone-ring);   /* 1.5px 在 DPR≥2 设备上稳定；桌面 1x 由浏览器抗锯齿 */
  box-shadow:
    inset 0 1px 0 #FFFFFF,
    inset 0 -3px 0 rgba(140,124,168,.16),
    0 3px 6px -1px rgba(48,32,72,.24);           /* 落影只做氛围，不计入对比度 */
}
```

**为什么不用半透明**：半透明描边的实际对比度取决于它压在什么上（棋盘 / 白子各不同），无法给出确定的达标值；实色才可以被复核。若 Phase 3 上机觉得 1.5px 偏重，**只能改宽度（1.5px → 1px），不能改颜色**——对比度由颜色决定，缩宽度不影响达标。

## 三、规则订正（7 条，其中 1 条是阻塞级）

### 3.1【阻塞级】`.topbar` 主题块必须删掉三行

v1.0 §5.16 的示例代码里我写了 `height: 61px; min-height: 61px; grid-template-columns: 44px 1fr 94px;`，并标注"不改"——**但把它写进主题文件就是改了**。

`platform.css:30-36` 的 `.native-phone .topbar` 是 `(0,2,0)`，主题 `.reversi-app .topbar` 也是 `(0,2,0)`，主题在后会赢 → **微信标题会压到系统胶囊上**（`--native-capsule-right` 由 `computeNativeLayout` 运行时注入，被写死成 94px 后胶囊对齐全崩）。

```css
/* 订正后：只允许这三条，其余一律不写 */
.reversi-app .topbar {
  border-bottom: 0;
  box-shadow: 0 1px 0 var(--candy-line);
  background: var(--candy-bg);
}
/* 严禁在此处出现 height / min-height / grid-template-columns / padding-top */
```

### 3.2 Toast 不能动定位

v1.0 §5.13 的 `left: 32px; right: 32px` 会**让 toast 左半截出屏**。

**（本条于 v1.1.1 修正引证）** 生效规则其实是 **`polish.css:1205`**（`left:50%; top:calc(50px + safe-top); width:max-content; transform: translate(-50%,-6px); max-width:86%; padding:9px 14px; font-size:12px`），polish 在 design 之后加载，压过了 `design.css:3294` 与 `:2388`。所以 v1.1 里"生效的是 `:3294`、字号 14px"**是我又一次引错了层，应为 polish:1205 / 12px**。`前端工程` 已独立指认正确来源，以他们的引证为准。

```css
.reversi-app .toast {
  /* 不写 left/right/top/bottom/transform —— 现有水平居中 + width:max-content 是对的 */
  background: #2A2233;                     /* 现有 rgba(20,32,26,.94) → 不透明墨紫 */
  border: 0;                               /* 现有 1px rgba(245,238,221,.16) */
  border-radius: var(--candy-r-pill);      /* 3px → pill */
  padding: 11px 18px;                      /* 现有 9px 14px；药丸需要更松的横向内距 */
  font: 600 12px/1.5 var(--candy-font-sans);   /* 12px 是现有值，保持不变（v1.1 曾误写"应为 14px"） */
  color: #FFFFFF;
  box-shadow: 0 10px 24px -12px rgba(42,34,51,.55);
}
```

### 3.3 高度预算：353 → **349 − 安全区**

`design.css:2627` 的 `- 353px` 在 `@media(max-width:600px)` 内，但 `design.css:4007` 有一条**同选择器、无媒体查询的顶层规则**写 `- 349px`，靠源序恒生效：

```css
.reversi-app .phone .board-frame {
  width: min(100%, max(220px, calc(var(--phone-h) - 349px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))));
}
```

所以真实预算是 **349 再减上下安全区**。纪律不变（height / padding-block / aspect-ratio 照样不许动），只是措辞要改：不是"改 6px 就会溢出"，而是"**会吃掉本已紧张的余量**"（刘海机还要再减安全区）。

### 3.4 `border: 2px → 0` 的表述订正（不是"抵消"）

`box-sizing: border-box` 下 `width` 公式不变 → 外框**总宽、总高都不变**，border 归零只是让**内容区 board 边长 +4px**。实测：board 286→290（SE）/ 330→334（390），**cell 35.75→36.25**。这是正向收益。
但**不能**因此推论"动 padding 也无所谓"：`width` 公式里 padding 是常量，**padding 改了 board 就真的变了**，绝对不可动。

### 3.5 横屏 `.home > .chapter-link` 补丁：撤销

`platform.css:423-429` 早已存在：

```css
.reversi-app .home > .chapter-link {
  grid-column: 3; margin: 0; min-height: 48px;
  padding: 6px 9px; grid-template-columns: 26px minmax(0, 1fr) 16px; gap: 7px;
}
```

特异性 `(0,3,0)` 已压住主题的负边距。**Phase 3 不需要补，也不要去统一它**：横屏卡内边距是 **9px 不是 10px**，这是既有的"横屏更紧凑"正确行为。

### 3.6 底栏 Tab 默认色：以 §3 为准 → `--candy-ink-2`

v1.0 内部矛盾：§3 字号表写「ink-2 → active: ink」，§5.4 写 `color: var(--candy-ink-3)`。**§5.4 错**：ink-3（3.01:1）承载 10px 文案违反我自己的红线 2。

**最终取值**：默认 `--candy-ink-2`（5.90:1），激活 `--candy-primary`（5.45:1）——不是 §3 写的 ink。理由：底栏是"一屏只有一个彩色大块"之外的**允许的第二处小面积主色**，10px 字体下 primary 的饱和度比 ink 更能表达"选中"，且两者都过 AA。

```css
.reversi-app .bottom-nav button { color: var(--candy-ink-2); }
.reversi-app .bottom-nav button.active { color: var(--candy-primary); font-weight: 700; }
```

### 3.7 能量条：加深描边 + 明确接受"空档低于 3:1"

满格真正紧邻的是**空档 `#E7DEEF`**，不是白底。原 `#C97A00` 对空档只有 2.57。**订正描边为 `#A85F00`**（对空档 3.74 / 对白 4.88 / 对 bg 4.59）。

```css
.reversi-app .energy-pips .i.full {
  background: linear-gradient(180deg, #FFC46A 0%, #FFB03A 100%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.55), 0 0 0 1px #A85F00;
}
```

**明确接受的偏差**：空档 `#E7DEEF` 对白卡只有 ~1.15:1，达不到 3:1。要达标必须把空档压到中灰（`#949494` 级别），那会让能量条变成 6 个黑方块，与糖果风冲突。**判定：接受**。依据是 `.energy-pips` 内始终有 `{{ vm.energy }}/6` 文本（`index.vue:468`），信息不依赖色块 —— 符合 WCAG「信息可通过替代方式获得」的豁免逻辑。

## 四、事实补充（2 条，写入共享认知）

### 4.1 小程序端当前是零动效，主题不得为 MP 加动效

`platform.css:59-84` 有一条 `!important` 兜底，把 `.reversi-app view/text/button/image/scroll-view/input/slider` 及伪元素的 `animation` 与 `transition` 全关，连 `:active` 的 `transform` 也归零（白名单例外只有 `wx-screen-reveal` 等）。

后果：**§6.5 的动效基线只在 H5 生效**；6s 呼吸高光在小程序端会被这条兜底杀掉（`.home-poster::after` 命中 `.reversi-app view::after`）。**结论：接受**——两端共用同一份 CSS，MP 只是按既有性能守卫静态呈现。**Phase 3 不得为 MP 补 `!important`**（违反 §8.1 规则 1）。

### 4.2 `#C9C0D8` 备选：否决理由升级

v1.0 的理由是"整体偏灰"（偏审美，不够硬）。**更硬的实测理由**：`#C9C0D8` 下白子确实升到 1.75、黑子 10.08，但**可落点 `#6B4FE3` 会从 3.61 掉到 3.12**，几乎贴住 3:1 红线。用一个濒危项换另一个濒危项，不划算。**维持 `#D6CFE3`。**

---

## 五、冻结后的最终数值表（唯一事实源，Phase 3 照此写 CSS）

| 组合 | 值 | 判定 |
|---|---|---|
| `--candy-ink` `#2A2233` / `--candy-bg` `#FFF6F3` | **14.35** | AA 正文过 |
| `--candy-ink-2` `#6B6076` / `#FFF6F3` | **5.54** | 过 |
| `--candy-ink-2` `#6B6076` / `#FFFFFF` | **5.90** | 过 |
| `--candy-ink-3` `#9C90A8` / `#FFFFFF` | **3.01** | 仅装饰，禁文案 |
| `#FFFFFF` / `--candy-primary` `#6B4FE3` | **5.45** | 过 |
| `#FFFFFF` / `--candy-primary-2` `#5B3ED8` | **6.72** | 过 |
| `--candy-primary` `#6B4FE3` / `#FFF6F3` | **5.12** | 过 |
| `--candy-berry-ink` `#C02B52` / `#FFEDF2` | **5.03** | 过（订正） |
| `--candy-danger` `#D93A3A` / `#FFFFFF` | **4.55** | 过 |
| 黑子 `#1B1722` / 棋盘 `#D6CFE3` | **11.65** | 远超（订正） |
| 白子 `#FFFFFF` / 棋盘 `#D6CFE3` | **1.51** | 不足 → 描边补偿（订正） |
| 白棋描边 `#746886` / 棋盘 `#D6CFE3` | **3.42** | 过（订正，实色） |
| 白棋描边 `#746886` / 白子 `#FFFFFF` | **5.16** | 过 |
| 可落点 `#6B4FE3` / 棋盘 `#D6CFE3` | **3.61** | 过 |
| 最后落子白环 `#FFFFFF` / 黑子 `#1B1722` | **5.81** | 过 |
| 最后落子墨环 `rgba(42,34,51,.50)` 复合 / 白子 | ≈ **5.0** | 过 |
| 能量满格 `#FFB03A` / 空档 `#E7DEEF` | **1.40** | 填充不足 → 描边承担 |
| 能量满格描边 `#A85F00` / 空档 `#E7DEEF` | **3.74** | 过（订正） |
| 能量空档 `#E7DEEF` / `#FFFFFF` | ≈1.15 | **接受偏差**（有 `n/6` 文本兜底） |
| 页眉小字 `#6B6076` / `--candy-line` `#F0E1EC` | **4.69** | 过（分隔线边界） |

---

## 六、对 Phase 3 实现（`uniapp/styles/theme-candy.css`）的复核闸（v1.1.1）

按"交付前用最终 CSS 的实际色值再跑一次全量复算"的承诺，对已成型的 `theme-candy.css`（36 个 hex 令牌）重算，并做结构性检查。

### 6.1 闸门结果：**全部通过**

| 组合 | 实测 | 线 | 结论 |
|---|---|---|---|
| ink / bg | 14.35 | 4.5 | PASS |
| ink / surface | 15.27 | 4.5 | PASS |
| ink-2 / surface | 5.90 | 4.5 | PASS |
| ink-2 / bg | 5.54 | 4.5 | PASS |
| ink-2 / surface-2 | 5.38 | 4.5 | PASS |
| white / primary | 5.45 | 4.5 | PASS |
| white / primary-2 | 6.72 | 4.5 | PASS |
| primary / primary-soft | 4.54 | 4.5 | PASS |
| berry-ink / berry-soft | 5.03 | 4.5 | PASS |
| white / danger | 4.55 | 4.5 | PASS |
| ink / mango-soft | 13.92 | 4.5 | PASS |
| ink-2 / line | 4.69 | 4.5 | PASS |
| stone-black / board | 11.65 | 3.0 | PASS |
| legal / board | 3.61 | 3.0 | PASS |
| primary / bg | 5.12 | 3.0 | PASS |

结构性检查：`!important` **0 处**、无 `:root` 块、`.topbar` 未写 `height/min-height/grid-template-columns/padding-top`、`.toast` 未写 `left/right/top/bottom/transform` —— **全部通过**。
已接受偏差仍在位并已注释：白子/棋盘 1.51（实色环补偿）、energy-full/empty 1.40（`n/6` 文本兜底）。

### 6.2 实现方 3 处与规格不同、但**更优或等价，予以承认**

| 项 | 规格（本文件 §2） | 实现 | 实测 | 判定 |
|---|---|---|---|---|
| 白棋描边 | 实色 `#746886`（3.42 / 5.16） | `rgba(94,78,124,.85)` → 复合 `#70618B` | 对棋盘 **3.68** / 对白子 **5.01** | **采纳实现值**（对比度更高；半透明可接受，因复合色已固定写在注释里） |
| 能量满格描边 | `#A85F00`（对空档 3.74） | `#B36A00` | 对空档 **3.23** / 对白 4.22 | **采纳实现值**（≥3 达标，且更接近芒果色相） |
| 最后落子外环 | `rgba(42,34,51,.50)` | 不透明 `#2A2233` | 对白子 15.27 | **采纳实现值**（在小尺寸上比半透明更稳，视觉仍是一根细线） |

### 6.3 两处注释级偏差（不影响达标，建议顺手改）

1. `--candy-stone-ring` 注释写「对棋盘 3.70、对白子 5.03」，实算为 **3.68 / 5.01**（0.02 差，疑为中间量未按 8bit 舍入）。结论不变。
2. `--candy-mango-2` 仍为 `#C97A00`，而能量环硬编码 `#B36A00`。建议新增 `--candy-energy-ring: #B36A00` 并让 `.energy-pips .i.full` 用它，避免同一语义两个魔数。

### 6.4 本轮教训（写给自己）

四类错误全部源于同一动作：**从探索过程的中间表格里摘数**。
1. 对比度：终稿必须用终稿色值重算（v1.0 抄了废弃候选行）。
2. 引证：必须确认"生效规则"而不是"存在的规则"（Toast 连错两次：`:2388` → `:3294` → 实为 `polish:1205`）。
3. 层级：`platform.css` 里的同特异性覆盖必须逐条查（`.topbar` 差点压掉微信胶囊）。
4. 组件示例代码里不许出现"我不打算改"的属性——写进文件就是改了。

---

## 七、目标尺寸（WCAG 2.5.8 / 24×24）复核 —— v1.1.2 新增

来源：体验设计指出 §3.3 的尺寸表漏减安全区，我按其公式重算全机型后发现**换肤前既有的不达标**，一并备案。

### 7.1 盒模型链条（唯一正确算式）

```
frame = min(W − 28, max(220, phone_h − 349 − safeTop − safeBottom))
board = frame − 28 (frame padding 10+18) − frameBorder(原 4 / 主题 0)
cell  = (board − boardBorder(原 2 / 主题 0)) / 8
```

`phone_h` 有两个分支，**不可混用**：
- H5 手机壳 `design.css:284`：`min(844px, 100dvh − 42px)`
- 小程序 native `platform.css:44`：`100dvh`

### 7.2 实测（cell，px）

| 场景 | frame | 换肤前 | 换肤后 | 判定 |
|---|---|---|---|---|
| 375×600 矮屏 H5 | 220（地板） | 23.25 | **24.00** | 原不达标 → 压线通过 |
| 320×568 H5 | 220（地板） | 23.25 | **24.00** | 原不达标 → 压线通过 |
| 320×568 小程序 | 220（地板） | 23.25 | **24.00** | 原不达标 → 压线通过 |
| 360×640 H5 | 225 | 23.88 | 24.62 | 原不达标 → 通过 |
| 375×600 小程序 | 231 | 24.62 | 25.38 | 通过 |
| 375×667 H5 / 小程序 | 256 / 298 | 27.75 / 33.00 | 28.50 / 33.75 | 充裕 |
| 390×844 / 430×932 | 362 / 402 | 41.00 / 46.00 | 41.75 / 46.75 | 充裕 |

**结论**：换肤前的 `border`（frame 4px + board 2px = 6px 水平）是这三档不达标的原因。主题把两处 border 归零后，每格 +0.75px，**恰好**把三档拉过 24 线。

### 7.3 由此产生的硬约束（比 v1.0 的"不许改高度"更强）

1. `.board-frame` / `.board` 上**不得新增任何 padding 或 border**，含 hover 态；格内强调一律用 `inset box-shadow`。
2. 地板档 `board = 192`，**每 8px 水平留白 = cell −1px**；实测 **+2px 即破线**（190 → 23.75 < 24）。
3. 可执行判据：`(frameWidth − 28) / 8 ≥ 24`，等价 **`frameWidth ≥ 220`**。`max(220px, …)` 这个地板**本身就是设计下限**，不是保护值。
4. `--phone-h` 不得改写（5 处：`design.css:284/2609`、`platform.css:44/327-328`、`index.vue:147`）。

### 7.4 待主理人决策（A/B）

- **A（视觉设计推荐）**：接受 24.00 零余量，收尾不改代码，靠 7.3 的护栏维持。
- **B**：`.board-frame` 水平 padding 28px → 12px，地板档 cell 24.0 → 26.0；代价是托盘视觉变窄（放弃"糖纸托盘"隐喻）+ `.board-labels` 的 `left:18px` 与 `.board-ranks` 定位需重做。
- 无 C：抬高 `max(220px)` 会让 board 超出可用高度、把下方操作区挤出折叠线。

---

## 八、隐性依赖：行为性属性（v1.1.3，由体验设计复核触发）

我 §6 的闸门只校验了"颜色 / 圆角 / 字号 / 定位属性"，漏掉了**一类不出现在主题块里、但决定组件行为**的属性。体验设计指出后我复核并扩展了闸门。

### 8.1 Toast 的逐属性胜出者（实测，polish 与 design 各贡献一半）

| 属性 | 胜出者 | 值 | 备注 |
|---|---|---|---|
| `opacity` | **`design.css:2401` / `:2408`** | `0` / `1` | polish 未声明 → 隐藏/显示全靠它 |
| `z-index` | **`design.css:3311`** | `60` | `:2393` 的 50 被压；polish 未声明 |
| `position` | `design.css:2389` | `absolute` | — |
| `left/right/top/bottom` | `polish.css:1206-1209` | `50% / auto / calc(50px+safe) / auto` | — |
| `transform` | `polish.css:1211` / `:1225` | `translate(-50%,-6px)` / `translate(-50%,0)` | 6px 上浮已实现 |
| `width` / `max-width` | `polish.css:1210` / `:1212` | `max-content` / `86%` | — |
| `transition` | `polish.css:1221` | `opacity .18s ease, transform .18s ease` | — |

`z-index: 60` > `.sheet-overlay` 的 `30`（`design.css:1890`）→ **弹层打开时 toast 仍浮在最上**，这是正确的既有行为，不可破坏。

### 8.2 七类「行为性属性」及本次审计结果

以下属性在主题里**写了就等于接管行为**，必须逐个确认是"有意改"还是"顺手抄"：

| 属性 | 接管后的风险 | theme-candy.css 审计 |
|---|---|---|
| `opacity` | 控件常驻/永不可见（toast 的开关） | 6 处，全部在 disabled/locked 状态上做**反向**修正（把 `opacity` 拉回 1 并用实色替代半透明），符合红线 5；未触及 toast / sheet-overlay ✅ |
| `z-index` | 层级倒挂（toast 被弹层压住、格子盖住弹层） | 1 处（`.cell.last .stone:after` 的 2），局部有效 ✅ |
| `display` | 隐藏/展开逻辑被覆盖 | 4 处 `none`（toast 黄铜线、技能章号、stone 椭圆高光、桌面画框）+ 2 处 `block`（底栏指示条、票券打孔，均为「design 曾 display:none、主题重新点亮」）✅ |
| `position` | 绝对定位基准漂移 | 只在 hero 装饰与票券打孔上新增；`.home-poster { position: relative }` 为 `::after` 提供基准 ✅ |
| `transform` | 居中偏移被清掉（如 toast 左移半屏） | 3 处：印章 `none`、显式 `translate(-50%,-50%)`（末手双环）、`translateY(1px)`（按钮按下）✅ |
| `pointer-events` | 透明层挡住点击 | 1 处（`.profile-change` 伪元素置 none），正确 ✅ |
| `visibility` | — | 未声明 ✅ |

### 8.3 扩展后的结构闸门（可直接复用的判据清单）

1. `!important` 计数 = 0
2. 无 `:root {` 块
3. `.topbar` 块不含 `height/min-height/grid-template-columns/padding-top`
4. `.toast` 块不含 `left/right/top/bottom/transform/opacity/z-index`
5. `.sheet-overlay` 块不含 `display/opacity/pointer-events/visibility/transform`
6. `.board-frame` 块不含 `padding*`；`border` 只能是 `0`（load-bearing，见 §7）
7. `.board` 块不含 `padding/width/height`；`border` 只能是 `0`
8. `.bottom-nav` 块不含 `display/grid-template-columns/height/min-height`
9. 棋盘区（`.board` / `.cell`）不得出现 `--candy-primary/berry/mint` 作为底色
10. 全局 `backdrop-filter` / `filter: blur` 必须被清零（见 8.4）

### 8.4 「零毛玻璃」的实际达成情况

| 位置 | 原值 | 处理 |
|---|---|---|
| `.sheet-overlay` `design.css:1893` | `backdrop-filter: blur(2px)` | `polish.css:162` 已置 `none`（既有） |
| `.capsule` `design.css:3014-3015` | `blur(12px)` + `-webkit-` | `theme-candy.css:1714-1719` 已置 `none` |
| 全站 `filter: blur` | 无 | — |

结论：规格宣称的"零毛玻璃"成立，但**是靠两处既有/新增的显式清零**，不是靠"没写"。

### 8.5 一处有意回补，留档

`polish.css:161` 曾把 `.sheet-overlay` 背景设为 `transparent`（无遮罩），主题改回 `rgba(42,34,51,.38)`（`--candy-overlay`）。这是规格 §5.12 的要求（居中卡片需要压暗底），属**有意回补**，但它改变了既有观感——若视觉走查觉得遮罩偏重，唯一可调的是这个 alpha（上限 .42，下限 .28）。
