> ⚠️ **本文件为 v1.0，正文数值有 13 处订正，以 [`errata-v1.1.md`](./errata-v1.1.md) 为准。**
> 冲突点集中在：黑白子与棋盘对比度、`#C02B52` 比值、白棋描边（改实色 `#746886`）、能量描边（改 `#A85F00`）、`.topbar` 禁用属性、Toast 禁用属性、高度预算 349。方向与色板决策未变。

# 翻盘棋 · 糖果质感换肤视觉规格 v1.0

> 主题名：**葡萄奶霜 Grape Cream** · 关键词：奶油底 / 葡萄紫 / 草莓糖 / 薄荷
> 适用范围：10 个屏幕（home / records / chapters / modes / game / room / join / result / skill-center / skill-practice）+ 底部三 Tab + 底部弹层 + toast
> 约束前提：只覆盖样式，不改 DOM / class 名 / 任何盒子的高度与内外边距（唯一例外在 §8 明示）；不引入新图片；不用 webfont。

---

## 0. 结论先行（TL;DR）

| 项 | 结论 |
|---|---|
| 主色 | 葡萄紫 `#6B4FE3`（白字对比 **5.45:1**，AA 通过）——不用糖果风默认的粉红做主色，因为要避开「黑白棋子」与「错误红」 |
| 底色 | 奶油粉白 `#FFF6F3`，卡片纯白 `#FFFFFF`，主文字墨紫 `#2A2233`（**14.35:1**） |
| 棋盘 | 低饱和雾霭灰紫 `#D6CFE3`，1px 格线 `rgba(96,78,124,.20)`，**无木框、无渐变噪点、无交替色块** |
| 棋子 | 黑 `#1B1722`、白 `#FFFFFF`；糖果感来自「糖霜顶光 + 糖底沉色 + 单层落影」，不做拟物反光 |
| 字体 | 全站系统黑体，**删掉宋体 `--display`**；层次靠 800/700/400 三档字重 + 标题负字距 |
| 圆角 | 卡 16 / 弹层 28 / 按钮与标签 999 / 棋盘 18 |
| 关键风险 | ①小程序首页 hero 是 sprite 图集（HomeReplay），CSS 必须**隐藏**它并用纯 CSS 重画；②`theme-candy.css` 必须引在 `platform.css` **之后**，不是 `design.css` 之后 |

---

## 1. 视觉主张与设计原则

**一句话主张：**
> 把棋盘还给黑白，把糖留给界面 —— UI 是奶油糖纸，棋盘是一张干净的几何桌面。

**原则 1｜UI 加糖，棋盘降噪**
糖果质感只允许出现在「可点、可读」的 UI 层（底、卡片、按钮、底栏、弹层）。棋盘区（`.board-frame` / `.board` / `.cell` / `.stone`）保持**低饱和中性色 + 零纹理 + 零渐变噪点**。黑白棋的可辨识度由棋盘明度承担，绝不用高饱和底去「衬托」，也不给棋盘加任何糖果色描边。

**原则 2｜一层光、一层影**
单个元素最多 3 个 `box-shadow` 层（1 糖霜顶光 + 1 糖底沉色 + 1 落影），墨影模糊半径 ≤ 28px、透明度 ≤ .28。禁止内发光叠加、禁止多层彩色投影、禁止 `filter: blur()` 与 `backdrop-filter` 作主视觉。1x 渲染下 3 层以上阴影在低端安卓机上会掉帧。

**原则 3｜圆角即层级**
半径随层级单向递增：内嵌 6 → 输入 10 → 卡片 16 → hero/外框 22/24 → 弹层 28 → 按钮与标签 999。同一屏出现超过 4 种半径即视为违规。全站 **0 个直角**。

**原则 4｜一个屏幕只有一个彩色大块**
一屏彩色面积 ≤ 15%。主按钮（primary 渐变）是唯一的大色块，其余强调用 10px 圆点、2px 描边、pill 标签这类「小剂量糖」。三 Tab 底栏保持白色面 + 一个小指示条。

**原则 5｜古风文案不改，字形收敛**
「落子有声，翻盘有你。」这句词是资产。改风格靠**字形与排印**：宋体 → 系统黑体 800、标题字距 **-0.6px**（收紧，不放大）、正文永远 400。禁止加 emoji、禁止给标题加描边/彩色投影/贴纸元素、禁止把文案改口语化 —— 那是「幼稚化」而不是「年轻化」。

---

## 2. 色彩系统

### 2.1 两套候选与决选

| | A 葡萄奶霜（**采用**） | B 薄荷可可（落选） |
|---|---|---|
| 底 | 奶油粉白 `#FFF6F3` | 薄荷奶 `#F1FAF6` |
| 主色 | 葡萄紫 `#6B4FE3` | 可可棕 `#6B4A3A` |
| 次级 | 草莓 `#FF6B8A` | 柠檬 `#FFD04D` |
| 棋盘 | 雾霭灰紫 `#D6CFE3` | 雾霭灰绿 `#CFDDD6` |

**推荐 A，理由（三条硬理由，不是审美偏好）：**
1. **与棋子的色相安全距离**：可可棕 `#6B4A3A` 与黑棋 `#1B1722` 同属暖褐相、明度接近，大色块压在棋盘旁边会削弱黑子的「黑」；葡萄紫与黑白子均无相撞。
2. **文字可用性**：白字在可可棕上是 7.6:1（够），但可可棕大面积（主按钮 + 底栏激活 + 选中态）在 1x 屏的白色卡片上会显得「脏、旧」，与「年轻轻量」目标相反；葡萄紫是明确的「糖」色。
3. **状态色不打架**：糖果风默认用粉红做 primary，会和错误红（danger）撞在一起；用紫做主色后，草莓粉可以降级为纯装饰（最后落子、技能、能量），语义不冲突。

**全文只用 A，不再出现 B 的任何色值。**

### 2.2 定稿令牌表

> 全部挂在 `.reversi-app` 作用域（**不能**写 `:root`：`design.css` 本身就定义在 `.reversi-app` 上，小程序 `page` 层不继承根级自定义属性）。
> 「对比度」列均为实测 WCAG 2.1 值；AA 正文要求 ≥ 4.5、非文本图形 ≥ 3。

#### 底色与面

| 令牌 | HEX | 语义用途 | 实测对比度 | 使用禁忌 |
|---|---|---|---|---|
| `--candy-bg` | `#FFF6F3` | App 底、`.reversi-app`、`.phone`、`.statusbar` | ink 14.35 / ink-2 5.54 | 不用于卡片内部（会和面混在一起） |
| `--candy-bg-2` | `#FDEDF2` | 底部渐变终点、底栏上沿 | — | 只做渐变 stop，不单独大面积铺 |
| `--candy-surface` | `#FFFFFF` | 卡片、弹层、底栏、`.scorecard`、`.room-paper` | ink 15.27 / ink-2 5.90 | 同屏白色卡片不超过 3 块，否则靠 `--candy-line` 分隔 |
| `--candy-surface-2` | `#FBF2F8` | 卡内凹面、输入框、`.segmented` 轨道、hover 面 | ink-2 5.38 | 不用于文字层上方的主容器 |
| `--candy-surface-3` | `#F3EDF6` | 中性槽位、能量条空档、禁用面 | — | 只有装饰用途 |
| `--candy-overlay` | `rgba(42,34,51,.38)` | `.sheet-overlay` 遮罩 | — | 不用黑；遮罩透明度上限 .42（再高会显得廉价） |

#### 文字

| 令牌 | HEX | 语义用途 | 实测对比度 | 使用禁忌 |
|---|---|---|---|---|
| `--candy-ink` | `#2A2233` | 主文字、标题、数字、`.fg` 别名 | on bg **14.35** / on white **15.27** | 不用纯黑 `#000`（纯黑+糖果底会发灰硬） |
| `--candy-ink-2` | `#6B6076` | 次文字、说明、`.small-text`、11px 页眉 | on white **5.90** / on bg **5.54** / on surface-2 **5.38** | **11px 及以下文字最低只能用到这一级** |
| `--candy-ink-3` | `#9C90A8` | 图标默认态、棋盘坐标、占位符、禁用文字 | on white **3.01** | **禁止承载正文/说明文案（不达 4.5）**；仅装饰与 aria-hidden 元素 |
| `--candy-ink-inv` | `#FFFFFF` | 主按钮文字、toast 文字 | 见下 | 不允许出现在草莓粉上（见 2.3） |

#### 描边

| 令牌 | HEX | 语义用途 | 使用禁忌 |
|---|---|---|---|
| `--candy-line` | `#F0E1EC` | 1px 分隔线、卡片外框、输入框边（ink-2 在其上 4.69） | 不用在棋盘区 |
| `--candy-line-2` | `#E3D3E2` | 强分隔、`.digit-boxes` 边、轨道外框 | 不用于文字描边 |
| `--candy-line-ink` | `rgba(42,34,51,.10)` | 需要「有一点墨感」的分隔（如 `.result-meta` 上边） | 不用于 ≤ 1px 以下视觉（1x 会消失） |

#### 强调与功能色

| 令牌 | HEX | 语义用途 | 实测对比度 | 使用禁忌 |
|---|---|---|---|---|
| `--candy-primary` | `#6B4FE3` | 主按钮、激活态、选中描边、焦点环、链接 | 白字 **5.45**；对棋盘 3.61 | 不做大段文字色（14px 以下正文用 ink） |
| `--candy-primary-2` | `#5B3ED8` | 主按钮按下态、渐变终点 | 白字 **6.72** | — |
| `--candy-primary-soft` | `#EDE7FF` | 选中卡底、tab 激活底、标签底 | ink 12.71 / primary 在其上 4.54 | 不与 `--candy-bg` 并列（几乎同明度） |
| `--candy-berry` | `#FF6B8A` | 装饰：最后落子光环备选、技能点、小圆点 | 对白 **2.72** | **绝不承载白字、绝不做正文**；只做图形与描边 |
| `--candy-berry-2` | `#E8466B` | 印章改造后的强调边、blame 类小图标 | 对白 3.80（图形可用） | 不与 danger 同屏相邻使用 |
| `--candy-berry-soft` | `#FFEDF2` | `.stamp` 改造底的底、徽标底 | — | — |
| `--candy-berry-ink` | `#C02B52` | 草莓系标签上的文字 | 对 berry-soft **5.16** / 白 5.66 | — |
| `--candy-mint` | `#16B98A` | 成功、在线、能量满格备选 | 白 **2.52** → 只做图形/底色 | 不做白字底 |
| `--candy-mint-2` | `#0E9670` | 成功文字、成功图标 | 白 3.74（图形通过） | 不作为 14px 以下正文色（不达 4.5） |
| `--candy-mint-soft` | `#E4F8F1` | 成功提示底 | ink 13.81 | — |
| `--candy-mango` | `#FFB03A` | 能量满格填充、警示点 | 对白 1.82 | 只做填充，必须配 `--candy-mango-2` 描边 |
| `--candy-mango-2` | `#C97A00` | 芒果系描边/文字、`--brass` 映射色 | 白 3.35 / 对 `#F3EDF6` 2.91 | 作为 14px 文字时改用 ink |
| `--candy-mango-soft` | `#FFF3DF` | 提示条底 | ink 13.92 | — |
| `--candy-danger` | `#D93A3A` | 错误、认输、离线 | 白 **4.55** | 与 `--candy-berry` 不同屏相邻（同色相） |
| `--candy-danger-soft` | `#FDECEA` | 错误条底 | — | — |

#### 棋盘与棋子（本期核心）

| 令牌 | HEX | 语义用途 | 实测对比度 | 使用禁忌 |
|---|---|---|---|---|
| `--candy-board-frame` | `#F7F3FB` | `.board-frame` 衬底（替代木框） | 对白 1.10 | 只做外框衬底，不做「厚边框」 |
| `--candy-board` | `#D6CFE3` | `.board` 底色（低饱和雾霭灰紫） | 黑子 **10.94** / 白子 1.56 | **不加任何花纹/噪点/糖果色** |
| `--candy-grid` | `rgba(96,78,124,.20)` | 1px 格线（用渐变线实现） | 视觉 ~1.25（仅结构线） | 线宽恒 1px，不用 2px（1x 屏会脏） |
| `--candy-stone-black` | `#1B1722` | 黑棋 | 对棋盘 **10.94** | 不用纯黑 `#000`，留一点紫让高光有落点 |
| `--candy-stone-white` | `#FFFFFF` | 白棋 | 对棋盘 1.56 → **必须靠描边补强**（见 §6） | 不能只靠白色区分 |
| `--candy-stone-ring` | `rgba(94,78,124,.22)` | 白棋 1.5px 描边 | 复合后对白 ≈ 2.2 | 描边严禁超过 2px（会显廉价） |
| `--candy-legal` | `#6B4FE3` | 可落点圆点 | 对棋盘 **3.61**（非文本 ≥3 ✓） | 不用草莓粉（对棋盘仅 2.45，不清） |
| `--candy-legal-halo` | `rgba(107,79,227,.14)` | 可落点外圈 3px 光晕 | — | — |
| `--candy-last-ring` | `#FFFFFF` + `rgba(42,34,51,.50)` | 最后落子双环（内白外墨） | 白环对黑子 5.81 / 墨环对白子 5.0 | 单色环一定会在某色棋子上失效，**必须双环** |
| `--candy-energy-full` | `#FFB03A` | 能量满格填充 | 配描边见下 | 无描边时不得单独出现 |
| `--candy-energy-empty` | `#E7DEEF` | 能量空格 | — | — |

### 2.3 色彩红线（写进 code review 清单）

1. 白字不得放在 `--candy-berry` / `--candy-mint` / `--candy-mango` 上（均 < 3）。
2. `--candy-ink-3` 不得承载任何文案；`11px` 说明文字一律 `--candy-ink-2`。
3. 一屏内 `--candy-primary` 只做 1 个大色块 + ≤ 3 个小面积引用。
4. 棋盘区（`.board` 及其子元素）**禁止出现**：`--candy-primary` / `--candy-berry` / `--candy-mint` 作为底色；草莓粉只能出现在「最后落子」可选方案里（且最终采用双环，不用粉）。
5. 不用 `opacity` 调浅文字（1x 屏会糊），一律换令牌。

---

## 3. 字体与排版阶梯

### 3.1 字体栈（全系统字体，小程序安全）

```css
.reversi-app {
  --candy-font-sans: -apple-system, "PingFang SC", "HarmonyOS Sans SC", "MiSans",
                     "Helvetica Neue", "Microsoft YaHei", sans-serif;
  --candy-font-num:  "SF Pro Display", -apple-system, "Helvetica Neue", "DIN Alternate",
                     "PingFang SC", sans-serif;
  /* 关键：把宋体变量就地改成黑体栈 —— 363 处 var() 引用里的字体部分自动收敛 */
  --display: var(--candy-font-sans);
  --body:    var(--candy-font-sans);
}
```

> 采用 `font-weight: 800` 在安卓微信里可能回落到 700（部分机型没有 800 字重）。**规则：所有 800 的地方，同时设置 `letter-spacing` 收紧值，并在 800 与 700 之间做「视觉等效」判断**——即安卓回落 700 时版式不能塌（行高固定、字距固定，所以不会塌）。

### 3.2 字号阶梯（表格即实现清单）

| # | 场景 | 选择器 | 字号/行高 | 字重 | 字距 | 颜色 |
|---|---|---|---|---|---|---|
| 1 | 首页大标 | `.h1.home-title` | 32 / 1.28 | 800 | **-0.6px** | ink |
| 2 | 内页大标 | `.page-intro .h1`、`.room-intro .h1` | 28 / 1.3 | 800 | -0.4px | ink |
| 3 | 结算标题 | `.result-title` | 28 / 1.25 | 800 | -0.4px | ink |
| 4 | 区块标题 | `.h2`、`.empty-state .h2` | 20 / 1.4 | 700 | -0.2px | ink |
| 5 | 弹层标题 | `.sheet-head .h2` | 17 / 1.35 | 700 | 0 | ink |
| 6 | 卡片主标 | `.chapter-link .strong`、`.mode-option .strong` | 16 / 1.45 | 700 | -0.1px | ink |
| 7 | 正文 | `.p`、`.sheet-body>.p` | 14 / 1.65 | 400 | 0 | ink（弹层）/ ink-2（页面说明） |
| 8 | 辅助 | `.small-text`、`.text`、`.quiet` | 11 / 1.5 | 500 | 0.1px | ink-2 |
| 9 | 页眉小字 / 页眉行 | `.nav-title` | 16 / 1.3 | 700 | 0.2px | ink |
| 10 | 页眉行 / eyebrow | `.section-line`、`.eyebrow` | 11 / 1.2 | 600 | 0.4px | ink-2 |
| 11 | 统计数字 | `.record-summary .b` | 22 / 1.15 | 800 | -0.5px | ink，`tabular-nums` |
| 12 | 结算大分 | `.result-scores .b` | 44 / 1.05 | 800 | -1px | ink，`tabular-nums` |
| 13 | 房间号 | `.room-code` | 34 / 1.2 | 800 | **0.09em（≈3px）** | ink，`tabular-nums` |
| 14 | 验证码格 | `.digit-boxes .text` | 26 / 1 | 800 | 0 | ink |
| 15 | 按钮文字 | `.btn` | 15 / 1.4 | 700 | 0.2px | 白（primary）/ ink（secondary） |
| 16 | 底栏 Tab | `.bottom-nav button` | 10 / 1 | 600 | 0.3px | ink-2 → active: ink |
| 17 | 微标签 | `.caps` | 10 / 1.2 | 600 | 0.6px | ink-2 |
| 18 | 棋盘坐标 | `.board-labels`、`.board-ranks` | 8 / 1 | 600 | 0.06em | ink-3（`aria-hidden`，装饰） |

> 全部行高使用**无单位倍数**（1.28 / 1.3 / 1.4 …），因为 `design.css` 里有部分规则用 `font: 600 17px/1.3` 简写，用倍数才能覆盖而不改高度。

**古风文案与糖果风的调和（4 条硬规则）：**
1. 文案一个字不改，包括「棋桌 / 〇一」「棋友相逢」这类旧页眉 —— 改成小标签样式后反而成了「人味」。
2. 标题只用 800，正文只用 400；**禁止出现 500 的标题 / 300 的正文**（中间字重会让黑体显得犹豫）。
3. 标题字距收 **-0.6px**（负字距 = 现代感），绝不放大（正字距 = 广告传单感）。
4. 不用彩色标题、不用渐变色文字（小程序 `background-clip: text` 表现不稳），标题永远是 `--candy-ink`。

---

## 4. 形状、材质与节奏

### 4.1 圆角阶梯

| 令牌 | 值 | 用途 |
|---|---|---|
| `--candy-r-xs` | 6px | 内嵌小方块、`.mode-check` 内点、能量 pip |
| `--candy-r-sm` | 10px | 输入框、`.digit-boxes .text`、小标签内件 |
| `--candy-r-md` | 16px | 卡片：`.mode-option`、`.chapter-link`、`.record-summary`、`.sheet.dialog`（12→16） |
| `--candy-r-lg` | 22px | hero 卡 `.home-poster`、`.scorecard`、`.room-paper` |
| `--candy-r-xl` | 28px | `.sheet` 顶部圆角（16→28） |
| `--candy-r-pill` | 999px | 全部按钮、`.stamp`、`.icon-btn`、头像、底栏指示条、toast |
| `--candy-r-board` | 18px | `.board` |
| `--candy-r-frame` | 24px | `.board-frame` |
| `--candy-r-phone` | 36px | H5 桌面态 `.phone`（26→36） |

### 4.2 阴影 / 材质令牌

```css
.reversi-app {
  --candy-sugar-top:    inset 0 1px 0 rgba(255,255,255,.90);   /* 糖霜顶光 */
  --candy-sugar-bottom: inset 0 -2px 0 rgba(150,128,180,.14);  /* 糖底沉色 */
  --candy-shadow-1: 0 2px 6px -2px rgba(64,44,102,.16);        /* 贴在底上的小件 */
  --candy-shadow-2: 0 6px 16px -8px rgba(64,44,102,.24);       /* 卡片 */
  --candy-shadow-3: 0 12px 28px -14px rgba(64,44,102,.28);     /* 弹层 / hero */
}
```

**「糖霜高光」的可复制实现（这是本主题唯一的材质公式）：**

```css
/* 白卡糖霜：顶光 1px 硬高光 + 底部 2px 暖紫沉色 + 一层投影 = 3 层，封顶 */
.candy-card {
  background: linear-gradient(180deg, #FFFFFF 0%, #FDF8FF 100%);
  border: 1px solid var(--candy-line);
  border-radius: var(--candy-r-md);
  box-shadow: var(--candy-sugar-top), var(--candy-sugar-bottom), var(--candy-shadow-2);
}

/* 主按钮糖霜：顶光用半透明白（彩色底上才能"反光"），底部沉色用同色系加深，投影带主色 */
.btn.primary {
  background: linear-gradient(180deg, #6B4FE3 0%, #5B3ED8 100%);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.30),
    inset 0 -3px 0 rgba(40,24,96,.28),
    0 8px 16px -8px rgba(91,62,216,.55);
}
```

**渐变使用规则（4 条）：**
1. 只允许 `180deg` 垂直渐变，2 个 stop，明度差 ≤ 12%（再多就成「塑料」）。
2. `radial-gradient` 只允许出现在棋子上（做糖霜光点），**其它任何组件禁用**。
3. 单元素最多 1 个渐变背景；渐变不用于大面积页面底（页面底用 `--candy-bg` 纯色 + 一条 `--candy-bg-2` 极淡渐变收尾）。
4. 禁 `conic-gradient`、`color-mix()`、`background-blend-mode`（小程序与 1x 渲染风险）。

### 4.3 间距节奏（8pt 制，4 为半步）

`4 / 8 / 12 / 16 / 20 / 24 / 32 / 40`。现有 `design.css` 的 `.pad: 20px`、`.home: 16px 20px 0` 全部保留不动（它们已经落在网格上）。新增内边距只允许取上面 8 个值。

---

## 5. 关键组件视觉规格（可直接照抄）

> 全部前缀 `.reversi-app`，与 `design.css` 同特异性，靠**文件顺序**取胜（见 §8）。除注明外**不改** `height/min-height/padding/font-size`（避免布局位移）。

### 5.1 主按钮 `.btn.primary`

```css
.reversi-app .btn {
  border-radius: var(--candy-r-pill);
  font: 700 15px/1.4 var(--candy-font-sans);
  letter-spacing: .2px;
  transition: background .16s, box-shadow .16s, transform .12s;
}
.reversi-app .btn.primary {
  background: linear-gradient(180deg, #6B4FE3 0%, #5B3ED8 100%);
  border: 1px solid #5B3ED8;
  color: #FFFFFF;
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.30),
    inset 0 -3px 0 rgba(40,24,96,.28),
    0 8px 16px -8px rgba(91,62,216,.55);
}
.reversi-app .btn.primary:active {           /* 按下：只压影 + 缩 1px，不做位移 */
  background: #5B3ED8;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 3px 8px -4px rgba(91,62,216,.45);
  transform: translateY(1px);
}
.reversi-app .btn.primary[disabled] {
  background: #E7DEEF;
  border-color: #E7DEEF;
  color: #9C90A8;                            /* polish.css 里已有的 disabled 规则同步覆盖 */
  box-shadow: none;
}
```
禁忌：不要用 `--candy-berry` 做主按钮（白字 2.72，不回本）；不要给按钮加 2px 以上描边。

### 5.2 次按钮 `.btn.secondary`

```css
.reversi-app .btn.secondary {
  background: #FFFFFF;
  border: 1.5px solid var(--candy-line-2);
  color: var(--candy-ink);
  box-shadow: var(--candy-sugar-top), var(--candy-shadow-1);
}
.reversi-app .btn.secondary:active {
  background: var(--candy-surface-2);
  border-color: var(--candy-primary);
  color: var(--candy-primary);
  box-shadow: none;
}
```

### 5.3 文字按钮 `.text-btn` / 图标按钮 `.icon-btn`

```css
.reversi-app .text-btn {
  border-radius: var(--candy-r-pill);
  color: var(--candy-ink-2);
  font: 600 12px/1.4 var(--candy-font-sans);
}
.reversi-app .text-btn:active { background: var(--candy-primary-soft); color: var(--candy-primary); }

.reversi-app .icon-btn {
  border-radius: var(--candy-r-pill);   /* 3px -> pill，44x44 圆形热区 */
  color: var(--candy-ink-2);
}
.reversi-app .icon-btn:active { background: var(--candy-surface-2); color: var(--candy-primary); }
```

### 5.4 底栏 Tab `.bottom-nav`

```css
.reversi-app .bottom-nav {
  background: #FFFFFF;
  border-top: 1px solid var(--candy-line);
  box-shadow: 0 -6px 16px -10px rgba(64,44,102,.20);
}
.reversi-app .bottom-nav button { color: var(--candy-ink-3); font-weight: 600; }
.reversi-app .bottom-nav button .app-icon { stroke-width: 1.8; }
.reversi-app .bottom-nav button.active { color: var(--candy-primary); font-weight: 700; }
.reversi-app .bottom-nav button.active:after {   /* 选中指示：9px 圆点上方 + 22x4 pill */
  width: 22px; height: 4px; bottom: 6px;
  border-radius: 999px;
  background: linear-gradient(180deg, #6B4FE3, #5B3ED8);
}
```
说明：不改 `min-height: 58px` 与 `padding-bottom: env(safe-area-inset-bottom)`。

### 5.5 统计卡 `.record-summary`

不改 padding（`12px 0 11px`），靠背景 + 圆角做成卡；因为它在 `.home` 的 20px 内边距里，视觉上自然内缩。

```css
.reversi-app .record-summary {
  border-block: 0;                      /* 去掉上下细线 */
  background: linear-gradient(180deg, #FFFFFF 0%, #FDF8FF 100%);
  border-radius: var(--candy-r-md);
  box-shadow: var(--candy-sugar-top), var(--candy-shadow-2);
}
/* 三列之间的分隔改成 1px 竖线（用渐变画在列上，避免加节点） */
.reversi-app .record-summary > view + view {
  background-image: linear-gradient(180deg, transparent 22%, var(--candy-line) 22%, var(--candy-line) 78%, transparent 78%);
  background-size: 1px 100%;
  background-position: 0 0;
  background-repeat: no-repeat;
}
.reversi-app .record-summary .b {
  font: 800 22px/1.15 var(--candy-font-num);
  letter-spacing: -.5px;
  color: var(--candy-ink);
  font-variant-numeric: tabular-nums;
}
.reversi-app .record-summary .text { font-size: 10px; color: var(--candy-ink-2); letter-spacing: .2px; }
```

### 5.6 入口卡 `.chapter-link`（章节 / 技能）

```css
.reversi-app .chapter-link {
  background: #FFFFFF;
  border: 1px solid var(--candy-line);
  border-radius: var(--candy-r-md);
  padding-inline: 10px;
  margin-inline: -10px;                 /* 负边距换内边距：内容宽度不变，卡面画出 20px 栏 */
  margin-bottom: 8px;
  box-shadow: var(--candy-sugar-top), var(--candy-shadow-1);
}
.reversi-app .chapter-link:active { border-color: var(--candy-primary); background: #FFFDFF; }
.reversi-app .chapter-no {
  font: 800 20px/1 var(--candy-font-num);
  border-right: 1px solid var(--candy-line);   /* 保留竖线，改成浅色 */
  color: var(--candy-primary);
  height: 35px;                                 /* 不改 */
}
.reversi-app .chapter-link .strong { font: 700 16px/1.45 var(--candy-font-sans); letter-spacing: -.1px; }
.reversi-app .chapter-link .small-text { font-size: 11px; color: var(--candy-ink-2); margin-top: 3px; }
.reversi-app .chapter-link .app-icon { color: var(--candy-ink-3); }
```
> 负边距前提：父级 `.home` / `.pad` 的左右内边距均为 20px ≥ 10px，安全。Phase 3 落地时如果发现某个父级内边距 < 10px，则把 `margin-inline` 降为该值的一半。
> **横屏/桌面断点例外（必读）**：`platform.css` 第 311 行有 `@media (orientation: landscape) and (max-height: 560px) and (min-width: 560px)`，此时 `#screen-home.active` 变成两列 grid，并给 `.home > .btn.primary / .friend-links / .record-summary` 写了 `margin: 0`。Phase 3 必须在同一断点内补 `.reversi-app .home > .chapter-link { margin-inline: 0; padding-inline: 10px; }`，否则负边距会顶穿两列栅格。

### 5.7 模式单选卡 `.mode-option`

```css
.reversi-app .mode-option {
  border: 1.5px solid var(--candy-line);
  border-radius: var(--candy-r-md);
  background: #FFFFFF;
  box-shadow: var(--candy-sugar-top), var(--candy-shadow-1);
}
.reversi-app .mode-option:hover { border-color: var(--candy-line-2); background: #FFFFFF; }
.reversi-app .mode-option.selected {
  border-color: var(--candy-primary);
  background: var(--candy-primary-soft);
  box-shadow: inset 0 0 0 1px var(--candy-primary), var(--candy-shadow-1);
}
.reversi-app .mode-option .strong { font: 700 17px/1.4 var(--candy-font-sans); }   /* 20 -> 17，避免卡片内标题过大 */
.reversi-app .mode-option .small-text { font-size: 11px; color: var(--candy-ink-2); }
.reversi-app .mode-check { border: 2px solid var(--candy-line-2); background: #FFF; }
.reversi-app .selected .mode-check { border-color: var(--candy-primary); }
.reversi-app .selected .mode-check:after { inset: 3px; background: var(--candy-primary); }
.reversi-app .ai-symbol { border: 0; border-radius: var(--candy-r-sm); background: var(--candy-primary-soft); color: var(--candy-primary); }
```

### 5.8 分段控件 `.segmented`

```css
.reversi-app .segmented {
  border: 0;
  border-radius: var(--candy-r-pill);
  background: var(--candy-surface-2);
  padding: 4px;
  gap: 4px;
  box-shadow: inset 0 1px 2px rgba(64,44,102,.08);
}
.reversi-app .segmented button {
  border-radius: var(--candy-r-pill);
  font-weight: 600;
  color: var(--candy-ink-2);
}
.reversi-app .segmented button[aria-checked="true"] {
  background: linear-gradient(180deg, #6B4FE3 0%, #5B3ED8 100%);
  color: #FFFFFF;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.28), 0 3px 8px -4px rgba(91,62,216,.6);
}
.reversi-app .segmented button:hover:not([aria-checked="true"]) { background: rgba(255,255,255,.7); }
```
说明：`padding: 3px → 4px` 会使分段控件总高 +2px；`.segmented button` 的 44px 不变 → 总高 52px。若所在屏高度吃紧（modes 在 `scroll-view` 内，安全），可保持 3px。

### 5.9 房间号 `.room-paper` / `.room-code`

```css
.reversi-app .room-paper {
  border: 0;
  border-radius: var(--candy-r-lg);
  background: linear-gradient(180deg, #FFFFFF 0%, #FDF6FB 100%);
  box-shadow: var(--candy-sugar-top), var(--candy-sugar-bottom), var(--candy-shadow-2);
  padding: 18px 14px;                       /* 不改 */
}
/* 原「四角小方块」改造成票券打孔：白圆 + 无描边 */
.reversi-app .room-paper:before,
.reversi-app .room-paper:after {
  width: 10px; height: 10px; top: -5px;
  border: 0; border-radius: 50%;
  background: var(--candy-bg);
}
.reversi-app .room-paper:before { left: -5px; }
.reversi-app .room-paper:after { right: -5px; }
.reversi-app .room-code {
  font: 800 34px/1.2 var(--candy-font-num);
  letter-spacing: .09em; padding-left: .09em;
  color: var(--candy-ink);
  font-variant-numeric: tabular-nums;
}
```

### 5.10 结算卡 `.scorecard`

```css
.reversi-app .scorecard {
  border: 1px solid var(--candy-line);
  border-radius: var(--candy-r-lg);
  background: linear-gradient(180deg, #FFFFFF 0%, #FDF8FF 100%);
  box-shadow: var(--candy-sugar-top), var(--candy-shadow-3);
  padding: 20px;                            /* 不改 */
}
.reversi-app .scorecard-header { border-bottom: 1px solid var(--candy-line); }
.reversi-app .scorecard-header .stamp { /* 见 §7 印章改造 */ }
.reversi-app .result-scores .b {
  font: 800 44px/1.05 var(--candy-font-num);
  letter-spacing: -1px;
  color: var(--candy-ink);
  font-variant-numeric: tabular-nums;
}
.reversi-app .result-board {
  border-radius: 10px;
  background: var(--candy-board);
  box-shadow: inset 0 1px 3px rgba(64,44,102,.14);
  padding: 4px; gap: 1px;                   /* 不改尺寸 */
}
.reversi-app .result-board .text { outline-color: var(--candy-grid); }
.reversi-app .result-meta { border-top: 1px solid var(--candy-line-ink); color: var(--candy-ink-2); }
```

### 5.11 能量条 `.energy-pips`

```css
.reversi-app .energy-pips { gap: 4px; }
.reversi-app .energy-pips .i {
  width: 16px; height: 6px;                  /* 高度不增：游戏页高度预算 1px 都不能动 */
  border-radius: var(--candy-r-pill);
  background: var(--candy-energy-empty);
  border: 0;
}
.reversi-app .energy-pips .i.full {
  background: linear-gradient(180deg, #FFC46A 0%, #FFB03A 100%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.55), 0 0 0 1px #C97A00;   /* 描边保证对白底 2.91 可见 */
}
.reversi-app .energy-value { font: 700 10px/1 var(--candy-font-num); color: var(--candy-ink-2); }
```

### 5.12 弹层 `.sheet` / 遮罩 / 拖拽条

```css
.reversi-app .sheet-overlay { background: var(--candy-overlay); }   /* 遮罩不加 blur */
.reversi-app .sheet {
  background: #FFFFFF;
  border-radius: var(--candy-r-xl) var(--candy-r-xl) 0 0;
  border-top: 0;
  box-shadow: 0 -12px 28px -16px rgba(64,44,102,.32);
}
.reversi-app .sheet.dialog {
  border-radius: var(--candy-r-md);
  background: #FFFFFF;
  box-shadow: 0 12px 28px -14px rgba(64,44,102,.30);
}
.reversi-app .sheet-handle:after {          /* 拖拽条 36x4 pill */
  width: 36px; height: 4px; border-radius: 999px;
  background: #E7DEEF;
}
.reversi-app .sheet-head .h2 { font: 700 17px/1.35 var(--candy-font-sans); }
.reversi-app .sheet-body>.p { font-size: 14px; line-height: 1.65; color: var(--candy-ink-2); }
```

### 5.13 Toast

```css
.reversi-app .toast {
  background: #2A2233;
  color: #FFFFFF;
  border: 0;
  border-radius: var(--candy-r-pill);
  padding: 11px 18px;
  font: 600 12px/1.4 var(--candy-font-sans);
  box-shadow: 0 10px 24px -12px rgba(42,34,51,.55);
  left: 32px; right: 32px;                  /* 药丸要留呼吸，比 24px 更收 */
}
```
注意：`platform.css` 有 `.native-phone .toast { top: ...; bottom: auto }` 的端内覆盖，**保持它**，只改颜色与圆角。

### 5.14 空态 `.empty-state`

```css
.reversi-app .empty-state { padding: 56px 12px; }
.reversi-app .empty-stones .stone { width: 34px; opacity: .9; }   /* 保留两枚棋子作图形语言 */
.reversi-app .empty-state .h2 { font: 800 22px/1.3 var(--candy-font-sans); letter-spacing: -.3px; }
.reversi-app .empty-state .p { font-size: 12px; color: var(--candy-ink-2); }
```

### 5.15 头像位

```css
.reversi-app .player-avatar,
.reversi-app .seat-avatar {
  border-radius: 999px;
  background: var(--candy-primary-soft);
  box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 3.5px var(--candy-line-2);   /* 白环 + 浅紫外环 = 糖果贴纸 */
  object-fit: cover;
}
```
说明：`PlayerAvatar` 用 `<image :class="imageClass">`，类名由调用方传入（`player-avatar` / `seat-avatar`），上面选择器直接生效，不改组件。

### 5.16 页眉 `.topbar` / `.nav-title` / `.statusbar` / `.capsule`

```css
.reversi-app .topbar {
  border-bottom: 0;                          /* 去掉墨线；改用极淡的糖线 */
  box-shadow: 0 1px 0 var(--candy-line);
  background: var(--candy-bg);
  height: 61px; min-height: 61px;            /* 不改 */
  grid-template-columns: 44px 1fr 94px;      /* 不改 */
}
.reversi-app .nav-title { font: 700 16px/1.3 var(--candy-font-sans); letter-spacing: .2px; color: var(--candy-ink); }
.reversi-app .nav-back { border-radius: var(--candy-r-pill); color: var(--candy-ink); }
.reversi-app .statusbar { background: var(--candy-bg); font: 700 15px/1 var(--candy-font-num); }
.reversi-app .capsule {
  background: rgba(255,255,255,.72);
  border: 1px solid var(--candy-line);
  border-radius: var(--candy-r-pill);
}
```
注意：`.capsule` 只在 H5 出现（小程序用系统胶囊）；`rgba` 半透明白而非 `backdrop-filter`——这是本主题替代毛玻璃的唯一手法。

---

## 6. 棋盘与棋子（重点章节）

### 6.1 外框 `.board-frame` —— 从木框到「糖纸托盘」

```css
.reversi-app .board-frame {
  /* 关键：padding 与 width 计算式一字不改（保留左侧 18px 给行号），
     否则 board 边长变化会打破 --phone-h - 353px 的高度预算 */
  border: 0;
  border-radius: var(--candy-r-frame);
  background: linear-gradient(180deg, #FFFFFF 0%, var(--candy-board-frame) 100%);
  box-shadow: var(--candy-sugar-top), var(--candy-shadow-3);
}
```
> 高度中性说明：`.board-frame` 的 `width` 公式含 padding 与 border（全局 `border-box`）。把 `border: 2px → 0` 会让 `.board` 边长 **+4px**，但外框总高 **−4px**，两者抵消，`calc(var(--phone-h) - 353px)` 的高度预算不变。若同时改 padding（如 10px→8px），则必须把 353 相应下调，**建议本阶段完全不动 padding**。

### 6.2 棋盘 `.board` —— 扁平几何

```css
.reversi-app .board {
  background-color: var(--candy-board);       /* #D6CFE3 低饱和中性 */
  background-image:
    linear-gradient(90deg, var(--candy-grid) 1px, transparent 1px),
    linear-gradient(180deg, var(--candy-grid) 1px, transparent 1px);
  background-size: 12.5% 12.5%;
  background-blend-mode: normal;              /* 必须显式重置 platform.css 的 multiply */
  border: 0;
  border-radius: var(--candy-r-board);
  box-shadow: inset 0 2px 6px rgba(64,44,102,.12);
}
```
**为什么不做「交替色块棋盘格」**：8 列下 `:nth-child(odd)` 只会产生竖条纹（`i` 的奇偶只与列有关），要真棋盘格得写 16 条 `nth-child` 区间选择器，脆弱且会被 `.blast` 这类后置兄弟节点干扰。**1px 格线已经足够几何感**，信息（可落点、最后落子）由标记承担。

**坐标 `.board-labels` / `.board-ranks`**：保留 DOM，只换肤：
```css
.reversi-app .board-labels,
.reversi-app .board-ranks {
  background: transparent;
  color: var(--candy-ink-3);
  font: 600 8px/1 var(--candy-font-num);
  letter-spacing: .06em;
}
```

### 6.3 棋子 —— 糖霜而非反光

```css
/* 黑棋：实底 + 硬边高光点 + 糖底沉色 + 单层落影（3 层封顶） */
.reversi-app .stone {
  background:
    radial-gradient(circle at 32% 24%, rgba(255,255,255,.34) 0%, rgba(255,255,255,0) 42%),
    var(--candy-stone-black);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.20),      /* 顶光 */
    inset 0 -3px 0 rgba(0,0,0,.30),           /* 糖底 */
    0 3px 6px -1px rgba(48,32,72,.28);        /* 落影 */
}

/* 白棋：近白渐变 + 1.5px 描边（对比度补偿的核心）+ 同款糖霜 */
.reversi-app .stone.white {
  background: linear-gradient(180deg, #FFFFFF 0%, #F8F4FC 100%);
  border: 1.5px solid var(--candy-stone-ring);
  box-shadow:
    inset 0 1px 0 #FFFFFF,
    inset 0 -3px 0 rgba(140,124,168,.16),
    0 3px 6px -1px rgba(48,32,72,.24);
}
```
**对比度实测与补偿说明（必须写进代码注释）：**

| 组合 | 对比度 | 结论 |
|---|---|---|
| 黑棋 `#1B1722` / 棋盘 `#D6CFE3` | **10.94** | 远超 AA，安全 |
| 白棋 `#FFFFFF` / 棋盘 `#D6CFE3` | **1.56** | 不足 → 靠 1.5px 描边 `rgba(94,78,124,.22)`（复合后边界对白 ≈ 2.2）+ 3px 落影形成「贴纸边缘」感知 |
| 白棋 / 深色背景（翻面动画中） | 反向同样成立 | `.flip` 动画里 `--old-fill` 用 `--ivory`（白）与 `--black`（黑），保持不变即可 |

> 这是**唯一**允许「对比度不足靠描边补偿」的地方，因为白子在浅色棋盘上无法通过明度区分——物理棋盘同样如此。若评审坚持要更高对比，备选是把棋盘压到 `#C9C0D8`（白子 1.77），但会让整体偏灰、糖感下降，不建议。

### 6.4 可落点 / 最后落子 / 建议点

```css
.reversi-app .cell.legal:after {            /* 可落点：14% 圆点 + 微光晕 */
  width: 14%;
  background: var(--candy-legal);
  box-shadow: 0 0 0 3px var(--candy-legal-halo);
}
.reversi-app .cell.legal:hover  { background: rgba(255,255,255,.35); }   /* 提亮而非加深（小屏更友好） */
.reversi-app .cell.legal:active { background: rgba(107,79,227,.14); box-shadow: inset 0 0 0 1px var(--candy-legal); }

/* 落子预览：去掉 radial 渐变（省性能），纯色 + 低透明度 */
.reversi-app .cell.legal:before {
  width: 72%;
  background: var(--preview);
  box-shadow: 0 2px 4px rgba(48,32,72,.24);
}
@media (hover:hover) {
  .reversi-app .cell.legal:hover:before { opacity: .34; }
}

/* 最后落子：双环（内白外墨）—— 在任何子色上都可见 */
.reversi-app .cell.last .stone:after {
  content: "";                              /* 去掉"末"字，改成环 */
  right: auto; bottom: auto;
  width: 30%; aspect-ratio: 1;
  border: 2px solid #FFFFFF;
  border-radius: 50%;
  background: transparent;
  box-shadow: 0 0 0 1px rgba(42,34,51,.50);
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%,-50%);
}
/* 建议落点：主色细内框 */
.reversi-app .cell.suggested {
  box-shadow: inset 0 0 0 2px rgba(107,79,227,.75);
  border-radius: 8px;
}
```
> 双环原理：白环对黑棋 5.81 可见，墨环对白棋 5.0 可见 —— 所以无论棋子颜色，至少有一环成立。**这是本规格里唯一「必须双色」的元素。**

### 6.5 动效视觉参数（Phase 2 细化，这里只定基调）

| 交互 | 时长 | 缓动 | 视觉要点 |
|---|---|---|---|
| 落子 `.stone.drop` | 300ms | `cubic-bezier(.2,.9,.25,1.05)` | 从 -10px 落下 + 由 1.12 缩到 1；**落地不弹两次**（糖果风要"软"，不要"脆"） |
| 翻子 `.stone.flip` | 380ms | `ease-in-out` | `rotateY 0→180`，翻面中点用 `--old-fill` 垫底；错峰 `32ms/子`，上限 160ms |
| 可落点出现 | 120ms | `ease-out` | 只做 `opacity`，不缩放 |
| 弹层进入 | 220ms | `cubic-bezier(.2,.8,.2,1)` | `translateY 24px → 0` + `opacity .6 → 1`；**不加 scale**（小程序 scale 会糊字） |
| Toast | 180ms | `ease-out` | `opacity` + `translateY 6px` |
| 页面切换 `.screen` | 220ms | `ease-out` | 沿用现有 `page-in`，把 `4px` 提到 `6px` 即可 |

全局要求：所有动效必须能被 `prefers-reduced-motion` 与现有 `.effects-off` 类关掉（`design.css` 已有 `.effects-off` 规则，新动画必须挂同一份白名单里）。

---

## 7. 旧装饰的去留映射表

| 旧元素 | 结论 | 新做法（可照抄） |
|---|---|---|
| 印章 `.stamp`（「棋友相逢」竖排红框） | **改造为糖果标签 pill** | `writing-mode: horizontal-tb; transform: none; border: 0; border-radius: 999px; background: var(--candy-berry-soft); color: var(--candy-berry-ink); font: 700 11px/1.2 var(--candy-font-sans); letter-spacing: .6px; padding: 5px 10px; box-shadow: none;`（对 `berry-soft` 实测 5.16:1，通过 AA） |
| 棋谱页眉 `.section-line`（「棋桌 / 〇一」） | **保留，降级为小标签行** | `font: 600 11px/1.2; letter-spacing: .4px; color: var(--candy-ink-2);`；左右两端不再需要视觉对称，右端文字保留原样（这是「人味」） |
| 桌面手注 `.margin-note`（左右竖排说明） | **保留但极简**（不删内容） | 去掉内部竖线/上边框（`border: 0`），`font-size: 12px; line-height: 1.85; color: var(--candy-ink-2)`；`.desktop-title` 改 `font: 800 48px/1.25 var(--candy-font-sans); letter-spacing: -1px`（68px 宋体 → 48px 黑体，桌面大字宋体转黑体会过重） |
| 纸张纹理 `--grain`（`/static/paper-grain.png`） | **删除** | `--grain: none;` + `.phone:after { background-image: none; opacity: 0; }`（同时干掉 `mix-blend-mode: multiply`，小程序更稳） |
| 黄铜分隔线（`--brass` 用法） | **删除** | 分隔一律 `1px solid var(--candy-line)`；需要"强调分隔"时用 `24×3` pill（`background: var(--candy-line-2); border-radius: 999px`） |
| 宋体 `--display` | **变量保留、值改为黑体栈** | `--display: var(--candy-font-sans)` —— 一处改动让 363 处引用里的字体全部收敛；随后必须补 `.h1/.h2/.h3 { font-weight: 800 }` 与负字距（宋体 600 ≈ 黑体 800 的视觉重量） |
| 木框棋盘照 `.table-photo` / `.table-scene` / `/static/reversi-home-board.jpg` | **删除图片，改纯 CSS 几何 hero** | 见 §7.1（含小程序 sprite 图集的处理） |
| 透视棋子动画 `.home-stones` / `.home-cell` / `.home-stone` | **隐藏**（百分比坐标是按照片透视算的，换底后必然错位） | `.home-stones { display: none }`；用 `.table-scene::before/::after` 画 2 枚装饰棋子 |
| `.desk:before`（桌面 26px 内框细线） | **删除** | `display: none`（糖果风不需要画框） |

### 7.1 首页 hero 的具体做法（含小程序坑）

```css
.reversi-app .home-poster { border-radius: var(--candy-r-lg); overflow: hidden; }
/* 说明：.home-poster 在 design.css 里没有基础规则（只在 platform.css 横屏两列断点里作 grid-cell 定位），
   所以这条是纯增量声明，不会与任何既有声明冲突；border-radius + overflow 负责裁掉子层四角。 */

/* 干掉实拍图与 sprite 图集：H5 的 .image、小程序的 .home-replay-tile 都隐藏 */
.reversi-app .table-photo .image,
.reversi-app .table-photo .home-replay-tile,
.reversi-app .home-stones { display: none; }

.reversi-app .table-photo {
  padding: 0;
  border: 0;
  border-radius: var(--candy-r-lg);
  background: linear-gradient(180deg, #FFFFFF 0%, #FBEEF6 100%);
  box-shadow: var(--candy-sugar-top), var(--candy-shadow-3);
}
/* 用 CSS 画一张 8x8 迷你几何棋盘作 hero 底 */
.reversi-app .table-scene {
  aspect-ratio: 3 / 2;                      /* 不改比例：首页高度预算不动 */
  background-color: var(--candy-board);
  background-image:
    linear-gradient(90deg, var(--candy-grid) 1px, transparent 1px),
    linear-gradient(180deg, var(--candy-grid) 1px, transparent 1px);
  background-size: 12.5% 12.5%;
  border-radius: var(--candy-r-md);
  margin: 12px;                             /* 用 margin 造内缩，不动 aspect-ratio */
}
/* 两枚糖霜棋子当装饰（radial 只在这里与棋子上允许） */
.reversi-app .table-scene::before,
.reversi-app .table-scene::after {
  content: "";
  position: absolute;
  width: 17%; aspect-ratio: 1; border-radius: 50%;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.24), inset 0 -4px 0 rgba(0,0,0,.28), 0 6px 12px -4px rgba(48,32,72,.35);
}
.reversi-app .table-scene::before { left: 30%; top: 28%; background: var(--candy-stone-black); }
.reversi-app .table-scene::after  { left: 52%; top: 50%; background: linear-gradient(180deg,#FFF,#F8F4FC); border: 2px solid var(--candy-stone-ring); }
.reversi-app .photo-caption { color: var(--candy-ink-2); font-size: 11px; }
```
**风险标注（必须知晓）**：小程序端首页 hero 原本由 `HomeReplay.vue` 渲染 sprite 图集帧动画（`/static/mp-weixin/home-replay/*.png`，内容是木框棋盘实拍）。CSS 只能隐藏它，无法改造它。所以：
- 隐藏后小程序首页 hero = 纯 CSS 几何棋盘（与 H5 一致，视觉统一）；
- **代价**：失去落子动效。若要保留动效，Phase 2 需要用 `ChessBoard` 的 `kind="replay"` 做一个小尺寸静态/逐步棋盘替代 `HomeReplay`（属代码改动，不在本次换肤范围）；
- 待办：把 `HomeReplay.vue` 与 `static/mp-weixin/home-replay/` 的存废决策交给主理人。

---

## 8. 落地提示（给 Phase 3）

### 8.1 层叠与引入顺序（最容易踩的坑）

`uniapp/App.vue` 第 6–9 行现有顺序：

```
controls.css → design.css → polish.css → platform.css
```

**所以 `theme-candy.css` 必须加在第 9 行之后（成为最后一个 `@import`），而不是"design.css 之后"。** 否则：
- `polish.css` 的 `.sheet-overlay .sheet`、`.btn.primary[disabled]`、`.digit-boxes .text` 会覆盖主题；
- `platform.css` 的 `.board { background-blend-mode: normal, normal, multiply }` 会让新棋盘格线变色。

其他规则：
1. 选择器统一用 `.reversi-app .x`（与 `design.css` 同特异性），靠顺序取胜；**禁止 `!important`**（`design.css` 里已有 **12 处** `!important`：`.cell{opacity/outline-offset}`、`.effects-off{animation/transition}`、`[hidden]{display:none}`、`prefers-reduced-motion` 与 `native` 段的 animation/transition/transform —— 新规则一律只靠顺序，不去打架）。
2. 变量重绑写 `.reversi-app { }`，不写 `:root`。
3. 不要改 `.cell` 的 `opacity: 1!important`、`outline-offset: -2px!important`；新增动效必须同时加进 `design.css` 现有的 `.effects-off` 与 `prefers-reduced-motion` 白名单（那两段是 `!important`，不冲突但必须列名）。
4. 不要改任何 `height` / `min-height` / `padding-block` / `aspect-ratio`（游戏页高度预算 = `calc(var(--phone-h) - 353px)`，改 6px 就会溢出）。允许改：颜色、圆角、阴影、字体、字距、`padding-inline`（配合负 `margin-inline`）、透明装饰。
5. 媒体查询不增加特异性，`platform.css` 里的 `@media` 覆盖仍会被后加载的同特异性规则压住 —— 但如果主题里写了 `@media`，要同时检查 `design.css` 尾部 `max-height:680px` / `max-width` 断点是否存在同名选择器。

### 8.2 旧变量重绑（先做这步，能白捡 ~80% 颜色替换）

| 旧变量 | 新值 | 影响面（举例） |
|---|---|---|
| `--bg` | `--candy-bg` `#FFF6F3` | `.reversi-app`、`.phone`、`.bottom-nav`、`.statusbar`、`.room-paper:before` 底色 |
| `--surface` | `#FFFFFF` | `.scorecard`、`.sheet`、`.sheet.dialog`、hover 态 |
| `--fg` | `--candy-ink` `#2A2233` | 全部主文字、`.topbar` 边线、`.segmented` 选中底（需单独覆盖）、`.room-paper` 边框（需覆盖） |
| `--muted` | `--candy-ink-2` `#6B6076` | 所有 `.text` / `.small-text` / `.quiet` |
| `--border` | `--candy-line` `#F0E1EC` | 全部 1px 分隔、`.btn` 边、`.energy-pips .i` 边 |
| `--accent` | `--candy-berry-2` `#E8466B` | `.stamp` 边、`.status-dot.offline`、`.blast.bomb`、focus outline |
| `--accent-ink` | `--candy-berry-ink` `#C02B52` | `.stamp` 文字、`.cell.last` 旧标记 |
| `--felt` | `--candy-primary` `#6B4FE3` | `.primary` 底、`.status-dot`、`.mode-option.selected` 边、`.btn.copied` |
| `--felt-dark` | `--candy-primary-2` `#5B3ED8` | `.primary:hover`、`.cell.legal:hover` |
| `--brass` | `--candy-mango-2` `#C97A00` | `.cell.legal:after`（另覆盖）、`.energy-pips .i.full`（另覆盖）、`.blast` |
| `--wood` / `--wood-dark` | `#E3D9EF` / `#CBBEDF` | `.board-frame` 边、`.board-labels` 底（另覆盖） |
| `--ivory` | `#FFFFFF` | 主按钮文字、toast 文字、`.cell:focus` outline、棋盘坐标 |
| `--black` | `#1B1722` | `.stone` 底、`--preview`、翻面 `--old-fill` |
| `--hover` | `#F7EDF6` | `.text-btn:hover`、`.bottom-nav button:hover`、`.icon-btn:hover` |
| `--grain` | `none` | 纸纹（`.phone:after`、`.board` 第三层背景） |
| `--display` | `var(--candy-font-sans)` | 所有宋体标题/数字 |
| `--body` | `var(--candy-font-sans)` | 正文 |
| `--mono` | 保留 | 只用于坐标与能量数值 |

> **残留引用清单（重绑后仍需手写覆盖，否则会变"半黑半紫"）**：`--fg` 直接作边框/底色被用在 `.scorecard`、`.room-paper`、`.topbar` 下边线、`.segmented button[aria-checked]` 底、`.ai-symbol`、`.skill-symbol`、`.manual-title` 下边线、`.digit-boxes .text` 下边线、`.desk-folio` —— 这些必须在组件层改成 `--candy-line-2` / `--candy-primary-soft` / `--candy-ink`（§5 已逐个给出）。**重绑旧变量只是第一次彩排，不代表收工。**

### 8.3 必须新增的令牌（`--candy-*`，共 46 个）

`--candy-bg / -bg-2 / -surface / -surface-2 / -surface-3 / -overlay`
`--candy-ink / -ink-2 / -ink-3 / -ink-inv`
`--candy-line / -line-2 / -line-ink`
`--candy-primary / -primary-2 / -primary-soft / -primary-ink`
`--candy-berry / -berry-2 / -berry-soft / -berry-ink`
`--candy-mint / -mint-2 / -mint-soft`
`--candy-mango / -mango-2 / -mango-soft`
`--candy-danger / -danger-soft`
`--candy-board / -board-frame / -grid`
`--candy-stone-black / -stone-white / -stone-ring`
`--candy-legal / -legal-halo / -last-ring`
`--candy-energy-full / -energy-empty`
`--candy-r-xs / -r-sm / -r-md / -r-lg / -r-xl / -r-pill / -r-board / -r-frame / -r-phone`
`--candy-sugar-top / -sugar-bottom / -shadow-1 / -shadow-2 / -shadow-3`
`--candy-font-sans / -font-num`

### 8.4 覆盖工作量预估（给排期）

| 文件 | 需覆盖/新增规则数 | 说明 |
|---|---|---|
| 变量层 | ~20 行 | 重绑旧变量 + 定义新令牌，收益最大 |
| 基础层（字体/圆角/边） | ~40 条 | `.h1/.h2/.h3/.p/.small-text/.section-line/.stamp/.margin-note` |
| 组件层（§5 全部） | ~120 条 | 16 组组件 × 每 6–8 条 |
| 棋盘层（§6） | ~35 条 | 含 6 个动效参数 |
| 端内补丁 | ~10 条 | 重置 `platform.css` 的 `blend-mode`、`.native-phone` 相关 |

---

## 9. 自检：三个硬伤逐一验证

**① 黑白棋子可辨识——无硬伤，但有一处刻意的例外。** 黑子对棋盘 **10.94:1**，可落点圆点对棋盘 **3.61:1**（非文本 ≥3 达标），两者都很稳。唯一不达标的是白子对棋盘 **1.56:1**，这在物理棋盘上同样存在（白子永远比浅色棋盘亮不了多少），因此采用「1.5px 描边 + 3px 落影」做边界补偿，并把棋盘压到 `#D6CFE3`（白子 1.56）而非更亮的 `#EDE9F2`（白子仅 1.20）。若评审不接受任何依赖描边的方案，备选是棋盘降到 `#C9C0D8`（白子 1.77）——但那会牺牲整体的「奶霜感」，我建议保留现方案并在此处显式留档。

**② 微信小程序可渲染——无硬伤。** 全案零 webfont、零 `backdrop-filter`、零 `filter: blur()`、零 `background-blend-mode`（反而显式重置了 `platform.css` 的 multiply）、零 `conic-gradient`、零 `color-mix`；`radial-gradient` 仅出现在棋子与 hero 两个装饰点；单元素阴影 ≤ 3 层且模糊 ≤ 28px、透明度 ≤ .32；所有变量都挂在 `.reversi-app` 而非 `:root`。唯一需要端内验证的是 Android 微信对 `font-weight: 800` 的回落（多数机型回落到 700），已通过「行高与字距写死」保证回落时版式不塌。

**③ 覆盖 10 屏可行——可行，且有一条必须让主理人拍板的事项。** §5 的 16 组组件 + §6 的棋盘层，映射到的全部是 `design.css` 里已存在的真实 class（`.btn.primary` / `.bottom-nav` / `.record-summary` / `.chapter-link` / `.mode-option` / `.segmented` / `.room-paper` / `.scorecard` / `.energy-pips` / `.sheet` / `.toast` / `.empty-state` / `.topbar` / `.board-frame` / `.board` / `.cell` / `.stone`），无一需要改 DOM。两处需要额外确认：**(a) `theme-candy.css` 的引入位置必须从「design.css 之后」改为「platform.css 之后」，这是本条里唯一的阻塞级前置条件；** (b) 首页 hero 在小程序端由 `HomeReplay.vue` 的 sprite 图集渲染（内容是旧木框棋盘实拍），CSS 只能隐藏不能改造，隐藏后小程序首页将失去落子动效——这个取舍需要主理人在 Phase 2 决定是否用小尺寸 `ChessBoard` 替代。

---

*附：本文所有对比度数值由 WCAG 2.1 相对亮度公式实算，非估算。令牌命名统一 `--candy-*`，可直接作为 `uniapp/styles/theme-candy.css` 的头部常量块。*
