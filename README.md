# 爆走仓鼠 · Hamster Dash

控制一只比车还快的仓鼠，在三条车道间穿行。撞车就重来，看看能跑多远。

**[网页开玩](https://lsong.org/hamster-run/)**

- 手机左右拖动；桌面用方向键、A/D 或鼠标拖动。
- 越跑越快，轿车、卡车和巴士会逐渐变密。擦边超车会显示提示并播放呼啸声。
- 低机位、仓鼠表情小窗、昼夜变化、撞车翻滚和暂停。右上角声音按钮在「背景音乐 + 音效」「仅车速音效」「静音」之间切换。
- 成绩榜仅保存在这台设备；支持分享成绩。首页可「添加到主屏幕」；iPhone 用 Safari 的「分享 → 添加到主屏幕」并开启「作为网页 App 打开」（若有此选项）。已缓存的游戏可离线打开。

## 本地开发

```sh
python3 -m http.server 8000
# http://localhost:8000/
node --test
```

原生 ES 模块，不需要打包。GitHub Pages 从 `main` 根目录发布。Three.js 固定使用 [scripts/three 0.160.1](https://lsong.org/scripts/three/0.160.1/three.module.min.js)，通过 import map 加载并由 Service Worker 缓存；[MIT 许可证](https://github.com/lsongdev/scripts/blob/master/three/0.160.1/LICENSE) 随共享模块发布。更新离线资源时同步更新入口和模块的版本参数，以及 `sw.js` 的缓存版本和资源列表。

## 实现

- `src/run.mjs`：固定步长运行状态、连续横移、车流调度、扫掠碰撞。
- `src/world.mjs`：仓鼠与交通车辆的几何建模、无限道路、相机与光照。
- `src/audio.mjs`：Web Audio 风声、擦车和撞车音效。
- `src/music.mjs`：原创 168 BPM、4/4 拍 Trance（Am–F–C–G），20 小节循环：4 小节推进、4 小节抬升、4 小节无底鼓间奏与渐密鼓花、8 小节副歌。滚动低音、锯齿波合成器、琶音与立体声回声均由 Web Audio 实时生成，不下载音频。
- `src/main.mjs`：输入、HUD、暂停、结算与本地纪录。

玩法灵感来自 [走り屋ハム](https://keifurukawafunnych.com/games/bakusou-hamster/)。本项目独立编写，未使用原作代码、图片、模型或音频；不是原作官方版本。
