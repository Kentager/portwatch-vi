## 启动器与编译环境

本页以 **larp-amd amd-4.6** 为例，适用于 **Windows 10／11 x64**。先安装显卡厂商提供的 [NVIDIA](https://www.nvidia.com/Download/index.aspx?lang=cn) 或 [AMD](https://www.amd.com/zh-cn/support/download/drivers.html) 驱动。

| 你要做什么 | 下载和安装 |
| --- | --- |
| 直接运行 | 下载 [larp-amd-4.6.zip](https://github.com/iceboerg00/larp-amd/releases/download/amd-4.6/larp-amd-4.6.zip)，解压后打开 `launcher.cmd`。其他版本可到 [Releases](https://github.com/iceboerg00/larp-amd/releases/latest) 的 **Assets** 查看。 |
| 补装运行库 | 如果提示缺少 `VCRUNTIME140.dll` 或 `MSVCP140.dll`，安装 [Microsoft Visual C++ x64 运行库](https://aka.ms/vs/17/release/vc_redist.x64.exe)。 |
| 自行编译 | 安装 [Git for Windows](https://git-scm.com/install/windows)、[Rustup](https://rustup.rs/)、[Visual Studio 2022 Build Tools](https://aka.ms/vs/17/release/vs_BuildTools.exe) 和 Windows SDK。SDK 在 Build Tools 安装器里勾选即可。 |

安装 Build Tools 时勾选 **使用 C++ 的桌面开发**，并确认 **MSVC v143 x64/x86 生成工具**和 **Windows 10／11 SDK** 都已选中。SDK 提供着色器编译器 `dxc.exe`。Rust 版本由项目锁定，`amd-4.6` 使用 **Rust 1.98.1**。

[该版本的 README](https://github.com/iceboerg00/larp-amd/blob/amd-4.6/README.md) · [amd-4.6 发行说明](https://github.com/iceboerg00/larp-amd/releases/tag/amd-4.6) · [Microsoft C++ 安装组件](https://learn.microsoft.com/visualstudio/install/workload-component-id-vs-build-tools?view=vs-2022)
