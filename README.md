# 问君 · AI 视频制作作品集

GitHub Pages 从 `main` 分支根目录发布。在仓库根目录运行 `python3 -m http.server 4410` 即可预览，无需构建。

- 首页 `index.html` 保留菲比飞行的静音循环。宽屏精细指针设备按需加载 Three.js 粒子，手机和减少动态效果模式跳过该资源。
- 应用入口链接到 `passport.html` 和 `ink.html`。掌机页面在宽屏上随滚动切换场景，在窄屏上改用横滑。墨水屏图集支持滑动、拖动、键盘和放大查看。
- 四条短视频按单平台最高播放量排序。内嵌播放器来自 B 站，卡片的「制作详情」中有分工和工具。汽车案例仅展示原片截图。
- 所有页面共用 `assets/fonts` 中的自托管字体。新增中文文案后，请检查 Noto Sans SC 字形覆盖范围。

## 设备展示

[AI Passport](https://ai-passport.folotoy.cn/product/) 与[阅星曈 S4](https://www.xteink.cn/preview/model-viewer-360) 的机身为参考官方外观生成的示意图。屏幕内容独立叠放，定位样式在 `assets/css/midila.css`。

[米迪拉陪伴养成](https://ai-passport.folotoy.cn/plays/1020/) 的静音演示由[官方模拟器](https://apsimulator.folotoy.cn/?play=1020) 分段录制、剪辑并加速，包含黄兴路、岳麓山、外滩和秋叶原。[米迪拉工作伴侣](https://xtapp-ai.xteink.cn/443-mi-di-la-gong-zuo-ban-lv) 轮换应用截图展示天气时钟、番茄钟与公园聊天。

## 开源组件

- 动态壁纸的播放器画框改编自 [Rillmark](https://github.com/empeeryal/freeframe-templates/tree/main/rillmark)。
- 短视频的双列网格改编自 [Video Portfolio Template](https://github.com/highbread/Video-Portfolio-Template)。
- [Three.js](https://github.com/mrdoob/three.js) r180 的渲染依赖打包为本地经典脚本 `assets/vendor/three-flight.min.js`。着色器及加载逻辑在 `assets/js/flight.js`。
- 组件许可保存在 `assets/vendor/licenses/`。字体许可保存在 `assets/fonts/`。
