# 薄荷星光 · 白底板绘延时

**制作模型**　GPT 6.3 Astra High

## 一句话提示词

> 首先，请生成一张日式动漫风格的可爱女孩图片。然后，制作一段视频，完整、正确地按顺序展示手绘这张图片的过程，做成延时摄影视频，在视频过程中要模仿人类画手的一些操作，比如说旋转、放大等动作

[白底成片](./out/Mint-Timelapse-White.mp4) · [原图](./Mint.png) · [白底版提示词和制作过程](../mint-timelapse.md) · [imagegen 绘图提示词](./Mint-prompt.txt)

![八帧过程预览](./preview.jpg)

## 本地运行

在本目录执行以下命令。制作环境使用 Node.js 24、npm 和带有 libx264、AAC 编码器的 FFmpeg 7.1。请确保命令行可以直接调用 ffmpeg。

```sh
npm ci
npm run preview
npm run render
```

- `npm run preview` 生成八帧拼图 `test.png`。
- `npm run render` 从原图重建图层、时间表和笔触声，输出 `rebuilt.mp4`，保留 `out/` 中的定稿。可以跳过预览直接渲染。

## 修改工程

| 文件 | 用途 |
| --- | --- |
| `Mint.png`、`layers.cjs` | 读取 1122 × 1402 的原图，按颜色和区域生成线稿、平涂、阴影等图层 |
| `lines.txt`、`paint.txt` | 定义起稿、勾线和上色路径，坐标与原图对应 |
| `timeline.cjs` | 设置落笔顺序、时长、画布中心、倍率与角度 |
| `maps.cjs` | 按笔迹和笔刷半径安排各区域出现的帧 |
| `render.cjs` | 绘制白色背景、画布和笔刷光标，调用 FFmpeg 编码视频 |
| `sound.cjs` | 根据每次落笔的时间和位置合成笔触声 |

这是根据成图重建的动画。换用其他插画时，需要重新设置区域、路径和取景位置。
