# 问君 · AI 视频制作作品集

GitHub Pages 从 `main` 分支根目录发布。在同一仓库目录运行 `python3 -m http.server 4410` 即可本地预览。

首屏使用菲比的无声循环片段做背景。视频在作品卡片内使用 B 站播放器，`iframe` 接近视口时加载，每条视频也提供 B 站原页链接。封面和截图保存在 `assets/img/`。图片按钮通过 `data-image` 指定 WebP 文件名，通过 `data-title` 指定灯箱标题。

FoloToy 陪伴养成的实机画面在玩法场景中展示，宽屏随滚动切换卡片，窄屏按顺序浏览。阅星曈工作伴侣的横向实机图集支持触屏滑动、桌面拖动、方向键和前后按钮。作品画框随滚动方向揭开。动态壁纸区的水光只在进入视口时播放，装饰与截图切换遵循系统的减少动态效果设置。

## 开源放映组件

- 动态壁纸区的播放器画框取自 [Rillmark](https://github.com/empeeryal/freeframe-templates/tree/main/rillmark)，接入 B 站播放器和本站作品说明。许可证见 `assets/vendor/licenses/rillmark-MIT.txt`。
- 短视频的响应式网格取自 [Video Portfolio Template](https://github.com/highbread/Video-Portfolio-Template)，四条作品按单平台最高播放量排列。许可证见 `assets/vendor/licenses/video-portfolio-template-MIT.txt`。
- 以上组件来自开源模板，封面和播放链接使用本站作品。

卡片底纹改编自 [Pattern Craft](https://github.com/megh-bari/pattern-craft) 的遮罩网格和点阵。底部线条入场改编自 [Magic CSS](https://github.com/miniMAC/magic/blob/master/assets/scss/math/_swashIn.scss) 的 swashIn。原始 MIT 许可证保存在 `assets/vendor/licenses/`；底纹仅在卡片进入视口时播放，系统开启减少动态效果时显示静态底纹。
