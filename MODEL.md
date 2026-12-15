# 人体图谱模型许可

[src/atlas.bin](./src/atlas.bin) 以及离线 HTML 内嵌的同一模型采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，与应用代码的 ISC 许可分开。再分发改编模型请保留署名、注明修改并按相同许可共享。模型仅供营养教育，未作临床验证。

- [Marrow contributors](https://marrow.akhan.me/credits/) 将 Z-Anatomy 和 BodyParts3D 的结构分组、简化并转换为 glTF，采用 CC BY-SA 4.0。
- [Z-Anatomy](https://github.com/LluisV/Z-Anatomy)，Gauthier Kervyn 及贡献者，CC BY-SA 4.0。上游还列有 University of Washington 的 Brainder、White matter 和 University of Dundee, CAHID 的 Cranial Nerves and Foramina（CC BY 4.0）。
- [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/)，© The Database Center for Life Science (DBCLS), Japan，[CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/)。

方舟计划选取肌肉、骨骼、循环系统及内脏，优先保留头、胸、腹部分区高精度网格，重新分组、量化、压缩和着色。未收录模型不代表人体缺少该结构。骨骼透视、器官高亮和单器官观察用于定位。

需要重建时，从 [下载页](https://marrow.akhan.me/downloads/) 获取 [脚本](./scripts/anatomy.mjs) 中 files 列出的各个名称加 `.glb` 后缀的文件，在仓库根目录运行 `node scripts/anatomy.mjs /path/to/models`。脚本核对文件名中的 SHA-256 前缀。应用运行和日常构建不需要下载。
