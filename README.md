# AI 影像与交互作品集

静态网站，由 GitHub Pages 从 `main` 分支根目录发布。本地预览时，在仓库根目录运行 `python3 -m http.server 4410`。

## 视频

《达成成就：天空即为极限》使用 B 站官方嵌入式播放器。其他壁纸和短视频目前提供封面。

取得对应的 BV 号后，在 `index.html` 中给壁纸的 `article.wall-panel` 或短视频的 `button.short-media` 加上 `data-bvid` 属性。点击后会加载 B 站播放器。
