# AGENTS.md — Web 3D 二次元开放世界开发铁律与自动化规范

本仓库面向云端 Android + Web 3D 二次元开放世界项目开发（支持加载外部 `.vrm` / `.glb` 角色与场景模型）。所有开发者与 AI Agent 在本仓库内编写或修改代码时，必须严格遵守以下规范。

---

## 1. 技术栈与模块化架构铁律

- **核心技术栈**：`TypeScript`（开启严格模式 `strict: true`）+ `Vite` + `Three.js` + `@pixiv/three-vrm`。
- **外部角色与模型规范**：
  - 角色加载必须支持外部 `.vrm`（通过 `@pixiv/three-vrm` 解析骨骼、表情 BlendShape、SpringBone 物理与 MToon 材质）及 `.glb`（`GLTFLoader` + 按需 `DRACOLoader` / `MeshoptDecoder`）。
  - 外部模型入库或打包前，应使用 `blender --background` 做无头转换/朝向/缩放/骨骼自检，并使用 `gltf-transform`（如 `optimize` / `prune` / `dedup` / `meshopt` / `webp` 或 `ktx2`）进行体积与纹理压缩，避免移动端内存溢出。
  - 必须为外部模型加载提供加载进度、异常回退与显存释放（`dispose`）逻辑，切换角色不得产生 GPU 资源泄漏。
- **模块化目录约束**（禁止将全部渲染/物理/UI 堆入单一巨型文件）：
  - `src/core/`：渲染器初始化、循环调度、画质档位配置、性能统计（FPS / DrawCalls / Triangles）。
  - `src/world/`：地形、天空盒、光照、植被与建筑实例化（`InstancedMesh`）、碰撞与分区加载。
  - `src/character/`：VRM/GLB 模型加载器、角色状态机、动画混合、第三人称相机控制器。
  - `src/shaders/`：独立 GLSL 着色器文件（`.vert` / `.frag` / `.glsl`），便于 `glslangValidator` 离线校验。
  - `src/input/`：桌面端键鼠与移动端虚拟摇杆/触控视角统一输入抽象。
  - `src/ui/`：HUD、画质切换、模型切换与调试面板。
- **GitHub Pages 路径兼容**：`vite.config.ts` 中 `base` 必须支持相对路径或环境变量注入（例如 `base: process.env.VITE_BASE || './'`），确保部署到 `https://<owner>.github.io/<repo>/` 时静态资源、VRM/GLB 模型与纹理路径全部正常。

---

## 2. 提交前强制质量门禁（缺一不可）

每次代码修改在执行 `git commit` / `git push` 前，**必须全部通过以下检查**：

1. **TypeScript 静态类型检查零错误**：
   ```bash
   npx tsc --noEmit
   ```
2. **GLSL 着色器离线语法校验零错误**：
   - 对项目中所有自定义着色器文件执行 `glslangValidator` 校验（例如 `glslangValidator src/shaders/*.vert src/shaders/*.frag`）。
   - 若使用 `#include` 或注入宏，校验脚本需生成完整可编译单元后再交由 `glslangValidator` 验证。
3. **Playwright 无头多机位自动截图 + 浏览器 Console 零报错**：
   - 使用无头 Chromium（启用 `--use-gl=angle --use-angle=swiftshader --enable-webgl --enable-unsafe-swiftshader --ignore-gpu-blocklist`）加载构建产物或本地服务。
   - **必须覆盖多机位自动截图**（至少包含：角色正面近景、第三人称跟拍视角、大世界远景/高空俯瞰视角，以及移动端视口验证）。
   - **每张截图必须确认非黑屏、非白屏、无明显渲染错乱/穿模/UI 遮挡**。
   - **浏览器 `console.error` 与未捕获 `pageerror` 数量必须严格为 `0`**（包含 WebGL shader 编译错误、资源 404、VRM 解析异常等）。
4. **生产构建验证**：
   ```bash
   npm run build
   ```

---

## 3. 移动端性能优化与交互铁律

- **GPU Instancing（实例化渲染）**：
  - 草地、树木、花卉、石块、路灯、围栏等重复场景元素**必须**使用 `THREE.InstancedMesh`（或合并静态几何体 `mergeGeometries`），严禁逐棵/逐个创建独立 `THREE.Mesh`。
- **DrawCall 严格管控**：
  - 合并同类材质与纹理图集，关闭非必要物体的 `castShadow` / `receiveShadow`，合理设置视锥剔除与距离剔除 / LOD。
  - 移动端单帧 DrawCall 参考红线：
    - **低画质（Low）**：`<= 60`
    - **中画质（Medium）**：`<= 100`
    - **高画质（High）**：`<= 150`
- **高 / 中 / 低三档画质预设**：
  - 必须提供可运行时切换的 `high` / `medium` / `low` 三档画质，统一调控：
    - 渲染分辨率比例上限（`devicePixelRatio`：低 `<= 1.0`，中 `<= 1.5`，高 `<= 2.0`）
    - 阴影开关与 ShadowMap 分辨率（如低：关闭或 `512`；中：`1024`；高：`2048`）
    - 抗锯齿（MSAA）与后处理（Bloom/描边）开关
    - 植被/场景 Instancing 密度与渲染视距（`camera.far` / 雾效距离）
  - 检测到移动端设备时默认以中/低画质启动，优先保证稳定帧率与低发热。
- **手机端虚拟摇杆与触控适配**：
  - 必须提供开箱即用的移动端触控操作：
    - **左下角虚拟摇杆**：控制角色 360° 移动与缓走/奔跑力度；
    - **右侧滑屏区域**：控制第三人称镜头水平/俯仰旋转（支持双指缩放视距）；
    - **右下角动作按钮**：跳跃、冲刺、视角重置等常用操作。
  - 画布与触控层必须配置 `touch-action: none` 与禁用长按选中，防止手机浏览器下拉刷新、误滚动或页面缩放；桌面端同步保留 `WASD` + 鼠标拖拽控制。

---

## 4. 环境初始化与自动部署

- **云端环境一键初始化**（新开云端对话由 `.agents/environment.json` 自动触发）：
  ```bash
  bash scripts/setup-android.sh
  ```
  自动就绪：JDK 17、Android SDK (`platform-tools`, `platforms;android-34`, `build-tools;34.0.0`)、`apktool`、`apksigner`、Node.js LTS & npm、Playwright + Chromium（含 WebGL2 无头渲染自检）、`glslangValidator`、无头 `blender` 与 `@gltf-transform/cli`。
- **自动部署到 GitHub Pages**：
  - 每次推送到 `main` 分支后，`.github/workflows/deploy-pages.yml` 会自动执行安装、类型检查、Vite 构建并发布到 GitHub Pages，方便手机浏览器直接打开试玩。
