# 智能调酒师 Smart Bartender

单页移动应用：32 款经典鸡尾酒谱 + 酒柜库存匹配 + 分步制作指引（计时/摇动计数）+ 摇一摇随机推荐。
Android APK 由 Capacitor 6 打包；手表窄屏有专属布局；支持戒指倾斜切步（DeviceOrientation）。

## 功能

| 功能 | 说明 |
|------|------|
| 酒单 | 搜索、按调制法（摇和/搅拌/直调/捣压/搅拌机）与口味标签筛选、收藏 |
| 酒柜 | 44 种材料按 6 类勾选库存，本地持久化 |
| 可调清单 | 引擎实时计算三档：✅现在能调 / 🍋差一种 / ❌还缺不少（列出缺料） |
| 配方页 | 中英文名、调制法/杯型/装饰、酒精度条、配方（ml/oz 可切换）、分步 |
| 分步制作 | 全屏沉浸；带 `time` 的步骤自动倒计时（SVG 进度环），暂停/继续，归零自动进入下一步；摇和步骤用加速度计实时计数「摇了 N 下」 |
| 摇一摇 | 首页摇手机（或点 🎲）随机推荐一杯 |
| 手表 | `@media (max-width:280px)` 紧凑布局 |
| 戒指 | 制作页倾斜 >20° 切上/下一步（iOS 13+ 需授权） |

## 架构

```
index.html         外壳 + 全部 CSS（无框架）
js/data.js         内容唯一来源：METHODS/GLASSES/KINDS/TAGS/ingredients/cocktails
js/engine.js       纯函数引擎（无 DOM/无存储/无 Date.now）：canMake makeable filter abvOf pickRandom countShakes fmtAmount
js/ui.js           渲染层：读 state 出 HTML 字符串（含全部交互标记 data-*）
js/main.js         装配层（唯一副作用）：状态/事件委托/localStorage/传感器/计时器
test/engine.test.js node:test 11 项（数据不变量 + 引擎行为 + ABV 区间）
scripts/build-web.js 复制 5 文件到 www/（缺一即失败）
```

- **新增一款酒**：在 `data.js` 的 `cocktails` 加一条记录；材料必须引用 `ingredients` 已有 id；步骤加 `time` 即有倒计时，`action: 'shake'` 即有摇动计数。核心循环零改动。
- **新增一种输入**：main.js 加传感器监听 → 调引擎/状态，UI 不动。

## 命令

```bash
npm test                  # 引擎测试（11 项）
npm run build             # 复制到 www/
npx cap sync android      # 同步到安卓工程
cd android && JAVA_HOME=/opt/homebrew/Cellar/openjdk@21/21.0.12.1/libexec/openjdk.jdk/Contents/Home ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

## 验收记录（2026-11-29）

- `npm test` 11/11 通过（exit 0）
- 真实浏览器（Chromium, 390×844 / 280×300）：首页/配方/制作/酒柜/可调清单 6 屏几何断言全通过（无横向溢出、无按钮越界、无文本截断）
- 流程实测：勾选 gin+dry_vermouth+campari → 可调 1（干马天尼）、差一种 1（尼格罗尼缺甜味美思）、其余 30 缺更多；30s 搅拌计时 2.2s 后显示 28s；暂停/继续/自动步进/完成页正常
- APK：3.77 MB，`com.smart.bartender`，minSdk 22 / target 34，包内 assets 为本应用文件

## 已知限制

- 传感器功能需要真实移动设备（桌面无加速度计/方向事件）；桌面可用 🎲 代替摇一摇
- iOS 13+ 方向权限在「开始制作」时请求（用户手势内）
