# blender-cloud-render

云端渲染仓库：用 GitHub Actions 免费算力渲染竖屏动画，产物在 Actions 运行页下载。

包含两条渲染线：

1. **方块人（Roblox 风）动画**：`skill/bang-animation-roblox/` 是导入的动画 Skill（three.js 代码动画，含 LICENSE/README、渲染脚本、starter 示例场景）。
2. **Blender 动画**：原来的立方体旋转示例，参数已升级。

## 怎么启动渲染

仓库页 → **Actions** → 左侧选 workflow → **Run workflow**：

- **Roblox Animation Render（方块人动画渲染）**：`project_path` 默认是 Skill 示例场景（验证链路用），选画风 `flat`（快）/`cinematic`（质感好、明显更慢），点 Run。
- **Blender Cloud Render**：直接点 Run，无参数。

渲染进度在运行日志里实时输出（方块人每 3 秒报帧数/每帧耗时/预计剩余）。

### 渲染新一集

把新集项目放进 `episodes/<name>/`，结构如下，然后启动 workflow 时把
`project_path` 填为 `episodes/<name>` 即可，不用改 workflow：

```
episodes/<name>/
  three/            场景代码（copy of skill starter + 本集 scene.js）
  captions.json     字幕配置（小字号 size 105、一次 2 词）
  audio/soundtrack.wav   旁白+音效音轨
```

没有 `captions.json` / `audio/soundtrack.wav` 时渲染脚本自动跳过字幕/音频。

## 产物下载

运行结束后进该次运行页，底部 **Artifacts** 下载 zip：

- 方块人：`roblox-720x1280-24fps`（内含 MP4 + 渲染日志 JSON + render.log），保留 30 天。
- Blender：`Blender-Video-720x1280-24fps`（内含 render.mp4）。

## 参数（已升级）

| 项目 | 方块人动画 | Blender |
|---|---|---|
| 分辨率 | 720×1280 | 720×1280 |
| 帧率 | 24fps | 24fps（24 帧 = 1 秒） |
| 渲染 | three.js + headless Chrome，SwiftShader CPU | Cycles 64 samples + denoising |
| 字幕 | 英文字幕烧录（项目 captions.json 决定字号） | 无 |
| 音频 | 音轨合入，AAC 192kbps / 48kHz | 无 |
| 视频编码 | libx264 `-preset slow -crf 18 -profile:v high -level 4.1 -pix_fmt yuv420p -movflags +faststart` | 同左 |

### 720×1280 / 24fps 实现方式

原引擎是 1080×1920、30fps 的帧号时间轴。workflow 调用渲染时传
`--query "look=flat&scale=0.6666667&outfps=24"`：

- `scale=0.6666667`：引擎画布直接按 720×1280 渲染，不是渲染后缩小/放大；
- `outfps=24`：引擎把 30fps 时间轴均匀重采样为 24fps 输出帧（第 i 帧取
  时间轴 `1 + (i-1) × 30/24`），成片时长不变、旁白和字幕时间不变、音画同步。

## 预计耗时

GitHub Actions 没有 GPU，方块人走 SwiftShader CPU 渲染。示例场景约 98 帧
（4.1 秒）预计数分钟；30 秒全集（720 帧）flat 画风预计约 40–90 分钟
（视 runner 性能浮动，日志有实时 ETA）；cinematic 画风可能数小时，
workflow 超时上限设为 350 分钟。Blender 24 帧 64 samples 预计约 5–20 分钟。

## 目录

```
skill/bang-animation-roblox/   动画 Skill（SKILL.md、references、assets/scripts 渲染脚本、starter 引擎+示例场景）
.github/workflows/roblox-render.yml   方块人渲染（手动触发，project_path/画风）
.github/workflows/render.yml          Blender 渲染（手动触发）
```
