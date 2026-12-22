# 梭子离案后，线的另一端在哪里？

![三个相同时刻的修复前后画面](shuttles/editions.jpg)

左列为旧版，右列为修改版。从上到下依次为 00:38.52、01:44.76、01:45.28。暂停时沿朱线从梭芯往外找。

## 先找两个端点

作坊里的梭子会侧转，原先的外线只跟随梭身平移，侧转后便指向木壳。[作坊场景](../work/zhishan/src/04-workshop.js)里搜索 `outlet(pose)`。用梭身相同的缩放与旋转把孔心转换到场景坐标，保留孔轴方向。梭内的线从线圈末端沿切线进入铜眼，外线先沿孔轴离开。对照[木梭模型](../work/zhishan/src/07-packing.js)里的 `boat`。

离开木盘时，梭外原来只有一截短尾。现在另一端落在织边上一道已经织紧的朱纬。余线先下垂再回绕，随梭子前进逐渐拉紧。[回梭](../work/zhishan/src/06-return.js)中的 `looseCurve` 定义回弯，`selvedge` 和 `lead` 共用接缝。[机位](../work/zhishan/src/link-shuttle.js)稍退，让两端同时入画。

## 再把时间倒过来

梭眼在去程对齐，转身后仍可能碰到铜边。把落线点放在行进方向后方，再查红梭、青梭两次转身。先运行 `python tools/qa.py shuttle-eye gauge fibre`。对比[孔心检查](shuttles/eye.json)里的 `inOut` 和 `minClearance`。前者很小只说明两段接上了，后者还要大于零。

最后看[剪口](../work/zhishan/src/10-finish.js)。剪前两段必须共用最后落线的位置，刃口合拢后才分离。查[剪线记录](continuous/selvedge.json)里的 `rootError` 和 `unbroken`。

![剪口连续抽帧](print/trim.jpg)
