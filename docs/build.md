# 制作手册

## 第一次修改

在项目根目录运行 `python build.py --check`。它用打包好的素材构建网页，再验证原版内容的指纹和新增的许可注释。公开版 HTML 末尾多了许可说明，完整文件指纹与历史审片记录不同。改过内容后运行 `python build.py` 即可。

练习：在 `work/zhishan/src/story.js` 找到“一茧藏丝”，改为“茧中藏丝”。运行构建，在浏览器刷新，按 C 选寻丝检查标题。用到新字时需按下节重建字体子集。

## 制作环境

除特别说明，下列命令从 `work/zhishan` 执行。原制作环境为 Windows、Python 3.12、Node 24、pnpm 11、Chrome 和 Blender 5.2。网页构建无须这些额外工具。安装制作依赖需要联网。

```powershell
python -m pip install -r requirements-art.txt
pnpm install --frozen-lockfile
$env:FFMPEG = python -c "import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())"
python tools/build.py --type
python tools/qa.py shuttle-eye through fibre gauge selvedge mechanics reversible audio
```

缺少系统 Chrome 时可设置 `BROWSER` 为已有的 Chromium 浏览器程序路径。全套公开检查用 `python tools/qa.py`，包含实际时间的正反放映，结果写入 `review`。公开版去掉了依赖旧工程快照的四项对照任务。原片的成片检查记录在 [verify.json](print/verify.json)。

## 重新生成素材

这些步骤会更新工作副本中的资源，推荐在单独分支做。先生成背景、光照和深度，再更新手绘素材。只改讲解时不必执行。

```powershell
blender -b --factory-startup --disable-autoexec --python-exit-code 11 --python art/atelier.py -- studio cocoon studioP floor garden
$env:DEPTH = "1"
$env:UPRIGHT = "0"
blender -b --factory-startup --disable-autoexec --python-exit-code 11 --python art/cocoon.py
blender -b --factory-startup --disable-autoexec --python-exit-code 11 --python art/workshop.py
$env:UPRIGHT = "1"
blender -b --factory-startup --disable-autoexec --python-exit-code 11 --python art/workshop.py
python art/plates.py cocoon studio studioP
python art/room.py
python art/mountain.py
python art/pattern.py
python art/title.py
python art/seal.py
python art/shade.py
python art/sericin.py
node tools/stills.cjs
node tools/strip.cjs
```

`pattern.py` 还会更新勾线轨迹。换了图案后需重新检查最后一梭和剪口。`stills` 与 `strips` 用于无 WebGL 的降级画面。

## 无字版与有字版

先生成无损配乐和事件表，再重新构建网页。渲染器按每秒 50 帧独立绘制，音轨为 44.1 kHz 立体声。中间文件写入 `work/rushes`，成片放在仓库根目录的 `outputs`。视频编码、字体渲染和显卡差异都可能影响重制结果。

```powershell
python art/score.py
python tools/build.py
node tools/reel.cjs
python tools/master.py
python tools/verify.py
node lettered/cards.cjs
cd lettered
python render.py
python proof.py
```

`lettered/check.py` 的时间区间适配原片 157 秒。改片长要同步调整字幕、音轨、导出帧数和测试预期。

## 两种封面

回到仓库根目录。先构建网页以创建输出目录，再用原工程的木梭模型生成带透明背景的前景，最后由浏览器排版。字体和山水来自项目自身。

```sh
python build.py
node work/zhishan/cover/boat.cjs
node work/zhishan/cover/export.cjs
```
