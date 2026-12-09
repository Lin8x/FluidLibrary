$ErrorActionPreference = 'Stop'
[array]$key = Get-UninstallRegistryKey -SoftwareName 'FluidLibrary*'
if ($key.Count -eq 1) {
  Uninstall-ChocolateyPackage -PackageName 'fluidlibrary' -FileType 'exe' -SilentArgs '/S' -File ($key[0].UninstallString -replace '"', '')
}
