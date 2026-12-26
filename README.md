# 晴海商店街

一条通往海湾的可步行街区。默认晴天，右上角可以切到日落、调整画质，或从本机选择角色。车辆和自行车是静态场景道具。

| 操作 | 键鼠 | 触屏 |
| --- | --- | --- |
| 移动 | WASD | 左下摇杆，推得越远跑得越快 |
| 转动 / 拉近镜头 | 拖动 / 滚轮 | 空白处滑动 / 双指缩放 |
| 跳跃 / 冲刺 | 空格 / 按住 Shift | 跳跃 / 按住冲刺 |
| 喷气升空 | 按住 E | 按住喷气 |
| 恢复跟拍视角 | R | 准星按钮 |

左下方是喷气余量。松开喷气后恢复，落地恢复更快。用默认角色体验完整动作和尾焰。本地导入接口支持自包含的 VRM、GLB（含 Meshopt），播放模型自带的首段动画，不把默认角色的动作绑定到外部骨架。

## 本地开发

使用 Node.js 22 和 npm。浏览器需支持 WebGL 2。

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

## 提交前验证

```sh
npm run typecheck
glslangValidator -l src/shaders/sky.vert src/shaders/sky.frag
npx playwright-core install chromium
npm run verify
npm run build
```

已有可用的 Chromium 时，可跳过安装，设置 `CHROMIUM_PATH` 指向浏览器可执行文件。验收脚本将单独构建的逐帧版本与截图存入 `verify-output/`，出现页面异常、控制台错误或 HTTP 错误时失败。逐张检查跟拍、正脸、横竖屏、菜单和日落高空图，确认没有黑白屏、穿模或界面遮挡。

生产构建默认使用相对路径；现有 Pages 工作流推送到 `main` 后注入 `VITE_BASE`，仅部署 `dist/`。
