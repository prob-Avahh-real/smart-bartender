# 智能调酒师

经典鸡尾酒谱、酒柜匹配和分步制作。摇酒步骤用加速度计计数，制作页可用戒指倾斜切步。

## 用途与 Target 判定

| 平台 | 需要? | 方式 |
|------|-------|------|
| 移动端 | 需要 | Capacitor Android |
| 智能硬件 | 需要 | DeviceMotion 计摇次，DeviceOrientation 切步骤 |

## 命令

```bash
npm test
```

## Harness / Loop（助手）

- 遵循根 `/Users/skat/AGENTS.md` Harness + Loop
- Guide = 本文件；Sensor = `npm test`
- 同类失误第二次 → 规则或测试（棘轮）

## 验证环 / Done

```bash
npm test
```

**Done 示例**：上面的验证命令通过。目标表里标成可选或未实现的壳可以搁置。
