$ErrorActionPreference = 'Stop'
$packageArgs = @{
  packageName    = 'fluidlibrary'
  fileType       = 'exe'
  url64bit       = 'https://github.com/Lin8x/FluidLibrary/releases/download/v@VERSION@/FluidLibrary-windows-x64-setup.exe'
  checksum64     = '@SHA256:FluidLibrary-windows-x64-setup.exe@'
  checksumType64 = 'sha256'
  silentArgs     = '/S'
  validExitCodes = @(0)
}
Install-ChocolateyPackage @packageArgs
