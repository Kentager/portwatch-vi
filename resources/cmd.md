## CMD 安装流程

在开始菜单搜索 **命令提示符**。下面每个代码块按顺序执行。安装程序如果弹出 Windows 权限确认，确认发布者后继续。路径里的双引号可以保留。

### 1. 下载并校验发行包

这组命令下载固定版本到下载目录，再用 Windows 自带的 `certutil` 计算 SHA-256。如果系统盘空间紧张，可以把下载和解压目录改到其他盘，后续命令也要用同一个新路径。

```bat
cd /d "%USERPROFILE%\Downloads"
curl.exe --fail --location --retry 2 --output "larp-amd-4.6.zip" "https://github.com/iceboerg00/larp-amd/releases/download/amd-4.6/larp-amd-4.6.zip"
certutil -hashfile "larp-amd-4.6.zip" SHA256
```

与 GitHub 发行附件公布的值逐字比对，**一致后再解压**。

```text
a8f9c2b57d41147a440cc2aa4217c815f78dd9d48d56d27da0259304f5351a1b
```

### 2. 解压并运行启动器

下面的解压命令只会在新目录中执行。如果 `larp-amd-4.6` 已存在，选一个新目录名，并把这三行的目录名一起改掉。

```bat
mkdir "%USERPROFILE%\Games\larp-amd-4.6" && tar.exe -xf "larp-amd-4.6.zip" -C "%USERPROFILE%\Games\larp-amd-4.6"
cd /d "%USERPROFILE%\Games\larp-amd-4.6"
dir /s /b launcher.cmd
```

如果 `launcher.cmd` 就在当前位置，执行下一行。如果搜索结果显示它在内层文件夹，先用 `cd /d "文件夹的完整路径"` 进入那一层。

```bat
launcher.cmd
```

进入启动器后，依次点 **Start → Browse… → Use the recommended settings for this PC → Start game**。其中 **Browse…** 用来选择你准备好的游戏目录。README 给出的首次着色器编译时间约为 **10–30 分钟**，可以看窗口顶部计数。进入游戏后用 **F9** 查看帧率和内存，用 **F10** 打开设置。

如果启动时提示 Visual C++ DLL 缺失，可以执行下面这行安装 x64 运行库，再重新打开启动器。

```bat
winget install --exact --id Microsoft.VCRedist.2015+.x64 --source winget
```

### 3. 可选：安装源码编译工具

先用 `winget --version` 确认能用 WinGet。找不到时可从 Microsoft Store 安装 [应用安装程序](https://apps.microsoft.com/detail/9NBLGGH4NNS1)，或用本页上方的安装器链接。

```bat
winget install --exact --id Git.Git --source winget
winget install --exact --id Rustlang.Rustup --source winget
winget install --exact --id Microsoft.VisualStudio.2022.BuildTools --source winget --override "--wait --passive --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended --add Microsoft.VisualStudio.Component.Windows11SDK.26100"
```

如果 Build Tools 已经安装，打开 **Visual Studio Installer → 修改**，确认 C++ 工作负载和 Windows SDK 都在。安装完成后关闭当前窗口，从开始菜单打开 **x64 Native Tools Command Prompt for VS 2022**。

```bat
git --version
rustup --version
where link.exe
where /r "%ProgramFiles(x86)%\Windows Kits\10\bin" dxc.exe
```

### 4. 可选：编译并替换兼容层

源码和解压好的发行包放在两个目录。命令里的 `--branch amd-4.6` 选择与发行包对应的源码版本，进入目录后 Rustup 会按项目配置使用工具链。

```bat
cd /d "%USERPROFILE%\Games"
git clone --depth 1 --branch amd-4.6 https://github.com/iceboerg00/larp-amd.git "larp-amd-4.6-src"
cd /d "%USERPROFILE%\Games\larp-amd-4.6-src"
cargo --version
cargo build --release -p larp
```

看到 `Finished` 后，产物在 `target\release\larp.exe`。关闭启动器，把发行包里原来的 `bin\larp.exe` 改名为 `larp-release.exe` 留作备份，再把编译出的 `larp.exe` 复制进同一个 `bin` 目录。最后从发行包运行 `launcher.cmd`。

### 常见问题

- **找不到 `link.exe`**：用 VS 的 x64 开发者命令提示符重开终端。仍然找不到就用 Visual Studio Installer 补装 C++ 工作负载。
- **报 `dxc.exe` 缺失**：确认 SDK 安装成功。若已经装了，可在同一个终端用 `set "DXC=C:\实际路径\x64\dxc.exe"` 指定上一步查到的文件，再重新编译。
- **笔记本选错显卡**：到 **设置 → 系统 → 显示 → 图形**，把发行包里的 `bin\larp.exe` 设为 **高性能**。
- **提示内存分配失败**：README 建议把 Windows 页面文件设为 **系统管理的大小**。更新发行包时，解压到新目录，再把旧目录的 `data\` 复制过去，保留存档和设置。
