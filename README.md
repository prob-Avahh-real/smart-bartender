# 智能调酒师 Smart Bartender

单页移动应用：37 款经典鸡尾酒谱（中英双语）+ 酒柜库存匹配 + 分步制作指引（计时/摇动计数）+ 摇一摇随机推荐。
Android APK 由 Capacitor 6 打包；手表窄屏有专属布局；支持戒指倾斜切步（DeviceOrientation）。
**双语版**：界面中/英可切换（顶栏按钮）；英文世界默认美制 oz 与美制标准杯提示；搜索支持英文原料名。

## 功能

| 功能 | 说明 |
|------|------|
| 双语 | 全部可读内容（酒名/简介/步骤/备注/标签/分类词表/UI 文案）均为 {zh, en}；顶栏切换，记忆选择；单位默认随语言（en→oz，zh→ml），手动选择后固定 |
| 酒单 | 搜索（中/英原料名均可，如 gin、味美思、vermouth）、按调制法与口味标签筛选、收藏 |
| 酒柜 | 50 种材料按 6 类勾选库存，本地持久化 |
| 可调清单 | 引擎实时计算三档：✅现在能调 / 🍋差一种 / ❌还缺不少（列出缺料，英文版缺料提示为英文） |
| 配方页 | 双语名称、调制法/杯型/装饰、酒精度条、配方（ml/oz 可切换）、标准杯换算（美制 14g 纯酒精）、分步 |
| 分步制作 | 全屏沉浸；带 `time` 的步骤自动倒计时，暂停/继续，归零自动进入下一步；无计时步骤不显示计时器与暂停按钮（Next 为主按钮）；摇和步骤用加速度计实时计数「摇了 N 下」 |
| 摇一摇 | 首页摇手机（或点 🎲）随机推荐一杯 |
| 手表 | `@media (max-width:280px)` 紧凑布局 |
| 戒指 | 制作页倾斜 >20° 切上/下一步（iOS 13+ 需授权） |

## 英文世界适配

- **单位**：英文默认 oz（45 ml → 1½ oz 分数显示）；中文默认 ml
- **标准杯**：英文版配方页显示标准杯数（美制 14g 纯酒精 ≈ 17.7 ml/杯）；`STANDARD_DRINK_ML = { us: 17.7, uk: 10 }` 参数化，可扩展
- **酒谱**：覆盖英文世界代表酒——Sazerac、Pimm's Cup、Paper Plane、Long Island Iced Tea、Bellini 等 37 款
- **搜索**：英文原料名大小写不敏感（vermouth 命中全部含味美思的 5 款）

## 架构

```
index.html         外壳 + 全部 CSS（无框架）
js/data.js         内容唯一来源：METHODS/GLASSES/KINDS/TAGS/ingredients/cocktails（全部 {zh,en}）
js/engine.js       纯函数引擎（无 DOM/无存储/无 Date.now）：canMake makeable filter abvOf pickRandom countShakes fmtAmount convertAmount totalAlcoholMl standardDrinks
js/i18n.js         UI 壳文案字典（zh/en 键对齐；占位符一致由测试保证）
js/ui.js           渲染层：读 state 出 HTML 字符串（含全部交互标记 data-*）
js/main.js         装配层（唯一副作用）：状态/事件委托/localStorage/传感器/计时器/语言检测
test/engine.test.js node:test（数据不变量 + 引擎行为 + ABV 区间 + 双语搜索 + 英制换算）
test/i18n.test.js  键对齐/占位符/UI 引用键覆盖
scripts/build-web.js 复制 6 文件到 www/（缺一即失败）
```

- **新增一款酒**：在 `data.js` 的 `cocktails` 加一条记录（zh+en 齐全）；材料必须引用 `ingredients` 已有 id；步骤加 `time` 即有倒计时，`action: 'shake'` 即有摇动计数。核心循环零改动。
- **新增一种语言**：i18n.js 与 data.js 各补一组键即可；语言检测/切换/单位默认已在装配层。
- **新增一种输入**：main.js 加传感器监听 → 调引擎/状态，UI 不动。

## 命令

```bash
npm test                  # 引擎 + i18n 测试（15 项）
npm run build             # 复制到 www/
npx cap sync android      # 同步到安卓工程
cd android && JAVA_HOME=/opt/homebrew/Cellar/openjdk@21/21.0.12.1/libexec/openjdk.jdk/Contents/Home ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

## 验收记录

### 2026-12-01（英文版）

- `npm test` 15/15 通过（exit 0）；`npm run build` 6 文件
- 真浏览器（Chromium, 390×844, en-US）全流程：英文默认 + oz；搜 vermouth 精确命中 5 款（修复大小写 bug）；勾选 gin+dry_vermouth+campari → 可调 1（Dry Martini）/差一种 1（Negroni 缺 Sweet Vermouth）/其余 35；分步 30s 倒计时（2s 后 28s）、暂停/继续/自动步进/完成页（Cheers!）；随机 modal 英文主名；收藏持久化；语言切换单位跟随（en→oz / zh→ml），手动单位选择不跟随
- 布局：390px 无横向溢出；滚动到底末卡与固定底栏净空 4px；截图 5 张（780×1688 @2x）
- APK：3.63 MB，`com.smart.bartender`，minSdk 22 / target 34，包内含 i18n.js 与 5 款英文世界新酒

### 2026-11-29（中文版）

- `npm test` 11/11 通过（exit 0）
- 真实浏览器（Chromium, 390×844 / 280×300）：首页/配方/制作/酒柜/可调清单 6 屏几何断言全通过（无横向溢出、无按钮越界、无文本截断）
- 流程实测：勾选 gin+dry_vermouth+campari → 可调 1（干马天尼）、差一种 1（尼格罗尼缺甜味美思）、其余 30 缺更多；30s 搅拌计时 2.2s 后显示 28s；暂停/继续/自动步进/完成页正常
- APK：3.77 MB，`com.smart.bartender`，minSdk 22 / target 34，包内 assets 为本应用文件

## 已知限制

- 传感器功能需要真实移动设备（桌面无加速度计/方向事件）；桌面可用 🎲 代替摇一摇
- iOS 13+ 方向权限在「开始制作」时请求（用户手势内）
