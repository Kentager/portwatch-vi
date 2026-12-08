## PowerShell 安装流程

在开始菜单搜索 **PowerShell**。Windows PowerShell 5.1 或 PowerShell 7 都可以执行下面的命令。命令中的 `curl.exe` 明确调用 Windows 自带的下载程序。

### 1. 下载、校验并解压发行包

逐行执行。校验一致后再解压，已有目录会提示改名。系统盘空间紧张时，可以把 `$archive` 和 `$release` 指向其他盘上已经准备好的文件或文件夹路径。

```powershell
$archive = Join-Path $HOME 'Downloads\larp-amd-4.6.zip'
$release = Join-Path $HOME 'Games\larp-amd-4.6'
$expected = 'a8f9c2b57d41147a440cc2aa4217c815f78dd9d48d56d27da0259304f5351a1b'

curl.exe --fail --location --retry 2 --output $archive 'https://github.com/iceboerg00/larp-amd/releases/download/amd-4.6/larp-amd-4.6.zip'
if ($LASTEXITCODE -ne 0) { throw '下载失败。请先检查终端里的错误。' }
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256 -ErrorAction Stop).Hash -ne $expected) { throw 'SHA-256 不一致。' }
if (Test-Path -LiteralPath $release) { throw "目录已存在，请换一个新目录：$release" }
Expand-Archive -LiteralPath $archive -DestinationPath $release
```

### 2. 打开启动器

命令会查找解压目录中的 `launcher.cmd`，再切到启动器所在目录运行。

```powershell
$launcher = Get-ChildItem -LiteralPath $release -Filter 'launcher.cmd' -File -Recurse | Select-Object -First 1
if (-not $launcher) { throw '找不到 launcher.cmd，请确认下载并解压了完整发行包。' }
Set-Location -LiteralPath $launcher.DirectoryName
& $launcher.FullName
```

在启动器里依次点 **Start → Browse… → Use the recommended settings for this PC → Start game**。选的是已解压的游戏文件夹。首次着色器编译约 **10–30 分钟**，窗口顶部会显示进度。**F9** 看帧率和内存，**F10** 调整图形设置。

如果提示缺少 Visual C++ DLL，安装 x64 运行库后重开启动器。

```powershell
winget install --exact --id Microsoft.VCRedist.2015+.x64 --source winget
```

### 3. 可选：安装源码编译工具

先用 `winget --version` 确认 WinGet 可用。没有 WinGet 时，可从 Microsoft Store 安装 [应用安装程序](https://apps.microsoft.com/detail/9NBLGGH4NNS1)，或直接用上方的安装器链接。

```powershell
winget install --exact --id Git.Git --source winget
winget install --exact --id Rustlang.Rustup --source winget
winget install --exact --id Microsoft.VisualStudio.2022.BuildTools --source winget --override '--wait --passive --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended --add Microsoft.VisualStudio.Component.Windows11SDK.26100'
```

如果 Build Tools 已装过，用 **Visual Studio Installer → 修改** 补齐 C++ 工作负载和 Windows SDK。装好后关闭旧终端，从开始菜单打开 **Developer PowerShell for VS 2022**。

```powershell
git --version
rustup --version
Get-Command link.exe
Get-ChildItem -Path "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\dxc.exe" -File
```

### 4. 可选：编译并替换兼容层

以下命令把源码放到单独目录，并使用仓库指定的 Rust 工具链编译。

```powershell
$workspace = Join-Path $HOME 'Games'
New-Item -ItemType Directory -Path $workspace -Force | Out-Null
Set-Location -LiteralPath $workspace
git clone --depth 1 --branch amd-4.6 https://github.com/iceboerg00/larp-amd.git 'larp-amd-4.6-src'
if ($LASTEXITCODE -ne 0) { throw '克隆失败。请检查网络或源码目录是否已存在。' }
Set-Location -LiteralPath (Join-Path $workspace 'larp-amd-4.6-src')
cargo --version
cargo build --release -p larp
if ($LASTEXITCODE -ne 0) { throw '编译失败。请先查看 Cargo 的报错。' }
Get-Item -LiteralPath '.\target\release\larp.exe'
```

关闭启动器，把发行包里原来的 `bin\larp.exe` 改名为 `larp-release.exe`，再把 `target\release\larp.exe` 复制到同一个 `bin` 目录。之后仍从发行包启动 `launcher.cmd`。如果新编译的版本启动失败，可以换回备份。

### 常见问题

- **找不到 `link.exe`**：先确认终端是 VS 的开发者 PowerShell，再到 Visual Studio Installer 查看 MSVC x64/x86 工具是否装好。
- **报 `dxc.exe` 缺失**：装好 Windows SDK 后，用 `$env:DXC = 'C:\实际路径\x64\dxc.exe'` 指定查询出来的路径，再执行编译。
- **笔记本选错显卡**：在 **设置 → 系统 → 显示 → 图形** 里为发行包的 `bin\larp.exe` 选 **高性能**。
- **内存分配失败**：按 README 将 Windows 页面文件设为 **系统管理的大小**。更新时把新版解压到新目录，再复制旧版的 `data\` 保留存档和设置。
