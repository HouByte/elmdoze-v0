# Elmdoze · 榆树下小憩

> 临时占位首屏，最终站点可能整体替换。仓库名 `elmdoze-v0` 表示“临时的第 0 版”，
> `elmdoze` 与 `elmdoze-www` 这两个名字仍然留空，正式站以后再占用。

极简、轻松的静态首屏示例。配色跟随季节与时段自动变化，不使用绿色系。

## 仓库与部署

- 仓库名：`houbyte/elmdoze-v0`（`品牌-版本` 格式，表示临时版本；正式站以后可用 `elmdoze` 或 `elmdoze-www`）
- 访问地址（最终形态）：
  - `https://www.elmdoze.com` —— 主地址，自定义域名，已强制 HTTPS
  - `https://elmdoze.com` —— 301 跳到 www（apex 由 GitHub 自动跳转到 www 子域；**前提是 apex 配齐 4 条 A 记录**，见下方 DNS）
  - `https://houbyte.github.io/` —— 个人主页用户站（仓库 `houbyte.github.io`），当前同样展示这个占位首屏
  - `https://houbyte.github.io/elmdoze-v0` —— 项目站路径，301 跳到域名，日常不用管
- `CNAME` 文件内容为 `www.elmdoze.com`：子域名签发证书只需几秒，apex 域名反而容易卡在证书签发上；apex 由 GitHub 自动 301 到 www
- DNS（DNSPod）：
  - `www` 一条 CNAME 指向 `houbyte.github.io`
  - `@` 必须配齐 4 条 A 记录（`185.199.108.153`、`185.199.109.153`、`185.199.110.153`、`185.199.111.153`），建议再配 4 条 AAAA（`2606:50c0:8000::153` ~ `2606:50c0:8003::153`）
  - GitHub 只有在 apex 的 A 记录配齐时才自动 301 到 www；只配 1~2 条时 apex 直接返回 404 “Site not found”
- 用户站不放 CNAME：用户站若绑自定义域名会套用到名下所有项目站
- 部署：GitHub Pages → Source 选 **Deploy from a branch**，Branch 选 `main`、目录选 `/ (root)`
- 自定义域名：在仓库根目录新增 `CNAME` 文件，内容写你实际持有的域名（例如 `elmdoze.com`），
  再到 Settings → Pages 填 Custom domain 并勾选 Enforce HTTPS；`www` 用 CNAME 指向 `houbyte.github.io`
- `.nojekyll` 让 Pages 原样发布静态文件；全站使用相对路径，项目子路径与自定义域名根路径都能跑
- 仓库必须保持 **public**：免费 Pages 不支持私有仓库，把 `elmdoze-v0` 改成 private 会立刻下线 Pages 站点、
  自定义域名随即变成 404（2026-12-27 发生过一次，恢复步骤见「故障排查」），注意别把个人隐私写进 README

## 故障排查

站点整体 404、GitHub Pages 返回 “Site not found”，几乎都是**仓库被改成了 private**：Pages 站点会一起下线，
自定义域名随之失效。仓库变 private 后 Pages 配置（自定义域名、CNAME）全部丢失，需要重走一遍：

```bash
# 1. 改回公开
gh api -X PATCH repos/HouByte/elmdoze-v0 -f visibility=public

# 2. 重新启用 Pages（main 分支 / 根目录）；实测会自动读取仓库根目录的 CNAME
gh api -X POST repos/HouByte/elmdoze-v0/pages -f 'source[branch]=main' -f 'source[path]=/'

# 3. 兜底：显式写入自定义域名 + 强制 HTTPS（PUT 返回 204 属正常）
gh api -X PUT repos/HouByte/elmdoze-v0/pages -F cname=www.elmdoze.com -F https_enforced=true

# 4. 确认构建状态与配置
gh api repos/HouByte/elmdoze-v0/pages
gh api repos/HouByte/elmdoze-v0/pages/builds/latest
```

第 2 步之后证书由 Let's Encrypt 自动签发，通常 1~2 分钟内 `https://www.elmdoze.com` 就能访问。

## 预览

```bash
python3 -m http.server 4173
```

打开 <http://127.0.0.1:4173/>。

- `?at=2026-07-15T22:30`：按指定日期和时间预览（同时影响季节/时段配色、右上角标签与文案日期）
- `?day=12`：只预览第 12 条文案，配色仍跟随当前时间
- 页面按 `questions.js` 的 `ELMDOZE_START_DATE` 计算今天对应哪一条；示例起点为 `2026-12-20`，所以 2026-12-26 显示第 7 条文案

## 改文案

文案都在 `questions.js`：

- `ELMDOZE_START_DATE`：起始日期（YYYY-MM-DD）
- `ELMDOZE_QUESTIONS`：按天顺序轮换的文案数组，目前内置前 20 条示例
- 文案里的 `|` 是可选断行点，只在需要换行时生效，不会显示在页面上；建议放在语义停顿处

页面逻辑在 `app.js`，样式在 `styles.css`，没有构建步骤和外部依赖。

## 设计

- Logo：一片叶子 + 一个小写 `z`（elm + doze），没有外框或装饰；颜色跟随季节强调色
- 品牌只展示 `Elmdoze`，中文仅以一句「榆树下，歇一会儿。」出现在问题下方，不在页首中英并排
- 配色：4 个季节 × 4 个时段（清晨 / 白日 / 黄昏 / 夜晚）共 16 套，全部避开绿色系
  - 春：花信粉与暖纸；夏：海盐蓝与落日珊瑚；秋：麦纸与枫橘；冬：霜蓝与雪白
  - 夜晚自动切换为对应的深色版本
- 时段划分（当地时间的近似值）：
  - 春：5 / 8 / 18 / 20 点；夏：4 / 8 / 19 / 21 点；秋：5 / 8 / 18 / 20 点；冬：6 / 8 / 17 / 19 点（清晨 / 白日 / 黄昏 / 夜晚）
- 右上角显示当前「季节 · 时段」；`theme-color` 与 favicon 颜色也会一起更新
- 每天轮换文案，问题下方固定一句中文小字；往期面板按日期回看，支持「回到今日」、Esc 与 `prefers-reduced-motion`

## 效果图

![桌面端 · 冬日白日](shots/desktop.png)
![移动端 · 冬日白日](shots/mobile.png)
