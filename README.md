# 问君 · AI 视频制作作品集

GitHub Pages 从 `main` 分支根目录发布。在仓库根目录运行 `python3 -m http.server 4410` 即可预览，无需构建。

- 首页 `index.html` 保留菲比飞行的静音循环。滚动离开后暂停。开启「减少动态效果」时，首页改用静态封面。
- 应用入口链接到 `passport.html` 和 `ink.html`。掌机页面默认播放连续实录，可按六个章节跳转，也可以切换到四张玩法图集。墨水屏图集每 4.8 秒轮播一张。两个页面都支持点选、暂停、左右滑动、方向键和放大查看。
- 短视频先列竖屏，再列横屏，各组按单平台最高播放量排序。内嵌播放器来自 B 站，卡片的「制作详情」中有分工和工具。汽车案例仅展示原片截图。
- 所有页面共用 `assets/fonts` 中的自托管字体。新增中文文案后，请检查 Noto Sans SC 字形覆盖范围。

## 设备展示

[AI Passport](https://ai-passport.folotoy.cn/product/) 与[阅星曈 S4](https://www.xteink.cn/preview/model-viewer-360) 的机身为参考官方外观生成的示意图。屏幕内容独立叠放，定位样式在 `assets/css/midila.css`。

[米迪拉陪伴养成](https://ai-passport.folotoy.cn/plays/1020/) 的静音演示由[官方模拟器](https://apsimulator.folotoy.cn/?play=1020) 一次连续录制，约 2 分 10 秒，保留原速。内容包括聊天、喂食、梳头、道具、书房阅读、黄兴路夜游、状态、跑酷和咖啡店打工。预览图取自对应时间段，联机仅在另选的图集中展示。[米迪拉工作伴侣](https://xtapp-ai.xteink.cn/443-mi-di-la-gong-zuo-ban-lv) 轮换应用截图展示天气时钟、番茄钟与公园聊天。

## 开源组件

- 动态壁纸的播放器画框改编自 [Rillmark](https://github.com/empeeryal/freeframe-templates/tree/main/rillmark)。
- 短视频的双列网格改编自 [Video Portfolio Template](https://github.com/highbread/Video-Portfolio-Template)。
- 组件许可保存在 `assets/vendor/licenses/`。字体许可保存在 `assets/fonts/`。
