# 风景与窗口操作

登录页和总览的日报封面共用同一套风景选择器。点击地点名可以换景或选择「跟随外观」「日间」「夜景」。选择只保存在当前浏览器。风景的日夜选项控制光照，不会切换正文配色。

## 三处地形

| 取景 | 默认视点 | 主要地貌 | 场景预览 |
|---|---|---|---|
| 日本富士山 | 35.52235° N，138.7677° E | 从[河口湖](https://www.japan.travel/en/spot/1329/)向南眺望雪峰和湖岸 | [日间](../radar/static/scenery/fuji.webp) · [夜景](../radar/static/scenery/fuji-night.webp) |
| 美国优胜美地 | 37.7165° N，119.6805° W | [山谷西端](https://www.nps.gov/yose/learn/nature/scenic-vistas.htm)的花岗岩壁与远山 | [日间](../radar/static/scenery/valley.webp) · [夜景](../radar/static/scenery/valley-night.webp) |
| 新西兰米尔福德峡湾 | 44.6684° S，167.9212° E | [Piopiotahi](https://www.doc.govt.nz/parks-and-recreation/places-to-go/fiordland/places/fiordland-national-park/places-to-go/milford-sound-piopiotahi-area/)水道两侧的冰川地貌 | [日间](../radar/static/scenery/sound.webp) · [夜景](../radar/static/scenery/sound-night.webp) |

点击地点名旁的展开按钮进入浏览器内的全屏风景。三处实景可拖动、按方向键调整视角，用滚轮或加减键缩放，双击或按 `0` 复位，按 `Esc` 退出。视角范围限于已构建的取景区。点击暂停可以冻结水面与云层。暂停时仍然能手动改变视角。

地形起伏来自公开卫星测绘的地表高程。树木、岩石材质、雪线、灯光、星空、云层和水面由渲染器模拟，相机位置和光线为艺术取景。画面不反映当地实时天气或精确月相，不用于导航或测量。

## 数据与绘制

数据取自 [Copernicus DEM GLO-30 Public 的 AWS 开放数据目录](https://registry.opendata.aws/copernicus-dem/)，使用 2021 版的局部取景区。原始地表模型标称分辨率约 30 米，包含部分植被和建筑的高程。本站按相机视锥重新取样。近处网格较密，远处网格较疏。分发衍生网格和渲染图时请保留[数据来源与许可说明](../radar/static/scenery/NOTICE.txt)。

构建器按视点的经纬度计算局部地面距离，将高程、坡度和预计算的日照强度写入 609 × 337 的网格。浏览器在本机重建有效三角面片，用第二个镜像视角计算河口湖和峡湾的反射。视角不变时复用山体和倒影，更新云与水面。支持 OffscreenCanvas 的设备可将绘制交给工作线程。静止、轻量与省流量模式默认只显示本地静帧，可手动展开。缺少 WebGL 2 或流式解压支持时仍能选景和阅读。

部署只需要仓库内的 `radar/static/scenery/` 资源。浏览器不会把阅读内容发给地图服务。常规安装无需下载原始 GeoTIFF、配置地图密钥或安装建模工具。

### 重建模型和静帧

以下命令从项目根目录运行。下载使用三个公开的 [Cloud Optimized GeoTIFF](https://copernicus-dem-30m.s3.amazonaws.com/readme.html) 文件，构建阶段使用独立的 Python 环境。渲染静帧还需要可执行的 FFmpeg，且其包含 libwebp 编码器。

```bash
mkdir -p .work/dem
for tile in N35_00_E138 N37_00_W120 S45_00_E167; do
  name="Copernicus_DSM_COG_10_${tile}_00_DEM"
  curl --fail --location --continue-at - --retry 3 \
    "https://copernicus-dem-30m.s3.amazonaws.com/$name/$name.tif" \
    --output ".work/dem/$name.tif"
done
python3 -m venv .work/terrain-tools
.work/terrain-tools/bin/python -m pip install numpy scipy rasterio -r requirements-dev.txt
.work/terrain-tools/bin/python scripts/build_terrain.py .work/dem
.work/terrain-tools/bin/python -m playwright install chromium
.work/terrain-tools/bin/python scripts/render_scenery.py
```

[网格构建器](../scripts/build_terrain.py) 也接受单个地点标识，例如 `fuji`。两个脚本都可用 `--output` 指定另一个输出目录。静帧脚本读取仓库内的网格，在隔离浏览器中使用与网站相同的渲染器，画面细节可能随浏览器或 GPU 略有不同。

## 桌面阅读窗口

左上角的三个窗口按钮依次关闭阅读窗口、最小化、放大或还原。这些操作只影响当前网页，保留登录状态。若要结束会话，点击侧栏账号选择「退出本机登录」。使用侧栏按钮或 `⌘ / Ctrl + \` 隐藏或显示侧栏。前进、后退只在当前文档的浏览记录内生效。按 `⌘ / Ctrl + K` 搜索。手机使用底部快捷导航。

## 原创插画与生成提示词

选项「山湖晨光」和桌面外层壁纸使用 [daybreak.webp](../radar/static/scenery/daybreak.webp)。这是用内置 imagegen 工具生成的虚构景观，转为 WebP 后随站点提供。三个地理场景使用前述高程数据和本地代码。插画的完整生成提示词如下。

```text
Create a brand-new original premium desktop wallpaper. Extra-wide panoramic 2.5:1 landscape. A serene, pristine alpine lake at first light high in a fictional Pacific mountain range. Seen from a high overlook. Cool, layered cobalt and periwinkle mountains with small intricate snow veins and bands of pine forest sweeping in from both sides, rising higher on the right. A dramatic curving headland with dark blue evergreen silhouettes coming in from the left. The calm lake reflects deep saturated sapphire, azure sky and a narrow ribbon of pale peach morning light curving toward the distant pass on the right at x=68%, y=53%. Fine wisps of pink clouds in a smooth sky grading from clear cornflower blue at the top to pale apricot at the horizon. Pale warm alpenglow touches the crags. Strong sense of depth with translucent blue atmospheric perspective. A luminous, finely detailed graphic landscape illustration with sculpted, precise, gently simplified shapes, interlocking layers, softly airbrushed gradients, the visual sophistication of a premium Mac desktop wallpaper. Quiet and polished, no grunge, no black outlines. The left third of the central band is continuous darker blue shadowed mountains for legibility. Strongest focal point and warm light toward the right two-thirds. Keep the most beautiful scene readable in a very wide horizontal crop through the middle 42% of the frame. Edge-to-edge landscape only. No letters, no text, no brand marks, no UI, no windows, no buildings, no humans, no boats, no logos.
```
