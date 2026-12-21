param(
  [string]$OutputDirectory = (Join-Path $PSScriptRoot '..\build'),
  [int]$Scale = 3
)

Add-Type -AssemblyName System.Drawing

$outputPath = [System.IO.Path]::GetFullPath($OutputDirectory)
[System.IO.Directory]::CreateDirectory($outputPath) | Out-Null

$blue = [System.Drawing.ColorTranslator]::FromHtml('#3257F7')
$ink = [System.Drawing.ColorTranslator]::FromHtml('#111827')
$body = [System.Drawing.ColorTranslator]::FromHtml('#4B5563')
$line = [System.Drawing.ColorTranslator]::FromHtml('#E5E7EB')
$white = [System.Drawing.Color]::White

function New-Canvas {
  param(
    [int]$PixelWidth,
    [int]$PixelHeight,
    [double]$DesignWidth,
    [double]$DesignHeight
  )
  $bitmap = New-Object System.Drawing.Bitmap($PixelWidth, $PixelHeight, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.Clear($white)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $graphics.ScaleTransform(($PixelWidth / $DesignWidth), ($PixelHeight / $DesignHeight))
  return @{ Bitmap = $bitmap; Graphics = $graphics }
}

function Draw-Text {
  param(
    [System.Drawing.Graphics]$Graphics,
    [string]$Text,
    [float]$Size,
    [System.Drawing.FontStyle]$Style,
    [System.Drawing.Color]$Color,
    [float]$X,
    [float]$Y
  )
  $font = New-Object System.Drawing.Font('Microsoft YaHei UI', $Size, $Style, [System.Drawing.GraphicsUnit]::Pixel)
  $brush = New-Object System.Drawing.SolidBrush($Color)
  $Graphics.DrawString($Text, $font, $brush, $X, $Y, [System.Drawing.StringFormat]::GenericTypographic)
  $brush.Dispose()
  $font.Dispose()
}

function UnicodeText {
  param([string]$Escaped)
  return [regex]::Unescape($Escaped)
}

function Save-Canvas {
  param(
    [hashtable]$Canvas,
    [string]$FilePath
  )
  $Canvas.Graphics.Dispose()
  $Canvas.Bitmap.Save($FilePath, [System.Drawing.Imaging.ImageFormat]::Bmp)
  $Canvas.Bitmap.Dispose()
  Write-Output $FilePath
}

function Draw-Sidebar {
  param([hashtable]$Canvas)

  $g = $Canvas.Graphics
  $blueBrush = New-Object System.Drawing.SolidBrush($blue)
  $inkBrush = New-Object System.Drawing.SolidBrush($ink)
  $linePen = New-Object System.Drawing.Pen($line, 1)
  $g.FillRectangle($blueBrush, 18, 28, 3, 88)
  Draw-Text -Graphics $g -Text 'MINERADIO' -Size 11 -Style ([System.Drawing.FontStyle]::Bold) -Color $blue -X 38 -Y 26
  Draw-Text -Graphics $g -Text (UnicodeText '\u97f3\u4e50') -Size 32 -Style ([System.Drawing.FontStyle]::Bold) -Color $ink -X 34 -Y 47
  Draw-Text -Graphics $g -Text (UnicodeText '\u6b4c\u8bcd\u4e0e\u89c6\u89c9') -Size 12 -Style ([System.Drawing.FontStyle]::Regular) -Color $body -X 38 -Y 98
  $g.DrawLine($linePen, 36, 150, 128, 150)
  $g.FillRectangle($blueBrush, 36, 174, 34, 4)
  $g.FillRectangle($inkBrush, 36, 186, 66, 3)
  Draw-Text -Graphics $g -Text ('Windows ' + (UnicodeText '\u5b89\u88c5')) -Size 11 -Style ([System.Drawing.FontStyle]::Bold) -Color $ink -X 36 -Y 236
  Draw-Text -Graphics $g -Text (UnicodeText '\u6781\u7b80\u97f3\u4e50\u64ad\u653e\u5668') -Size 11 -Style ([System.Drawing.FontStyle]::Regular) -Color $body -X 36 -Y 254
  $linePen.Dispose()
  $inkBrush.Dispose()
  $blueBrush.Dispose()
}

$header = New-Canvas -PixelWidth (150 * $Scale) -PixelHeight (57 * $Scale) -DesignWidth 150 -DesignHeight 57
$g = $header.Graphics
$blueBrush = New-Object System.Drawing.SolidBrush($blue)
$g.FillRectangle($blueBrush, 14, 13, 3, 31)
Draw-Text -Graphics $g -Text 'Mineradio' -Size 18 -Style ([System.Drawing.FontStyle]::Bold) -Color $ink -X 25 -Y 8
Draw-Text -Graphics $g -Text (UnicodeText '\u5b89\u88c5\u5411\u5bfc') -Size 12 -Style ([System.Drawing.FontStyle]::Regular) -Color $body -X 26 -Y 32
$g.FillEllipse($blueBrush, 131, 25, 7, 7)
$blueBrush.Dispose()
Save-Canvas -Canvas $header -FilePath (Join-Path $outputPath 'installerHeader.bmp') | Out-Null

$sidebar = New-Canvas -PixelWidth (164 * $Scale) -PixelHeight (314 * $Scale) -DesignWidth 164 -DesignHeight 314
Draw-Sidebar -Canvas $sidebar
Save-Canvas -Canvas $sidebar -FilePath (Join-Path $outputPath 'installerSidebar.bmp') | Out-Null

$finishOutputDirectory = Join-Path $outputPath 'installer-finish'
[System.IO.Directory]::CreateDirectory($finishOutputDirectory) | Out-Null

$finishSidebarSizes = @(
  @{ Name = 'installerSidebar100.bmp'; Width = 157; Height = 309 },
  @{ Name = 'installerSidebar125.bmp'; Width = 196; Height = 386 },
  @{ Name = 'installerSidebar150.bmp'; Width = 235; Height = 463 },
  @{ Name = 'installerSidebar175.bmp'; Width = 274; Height = 540 },
  @{ Name = 'installerSidebar200.bmp'; Width = 314; Height = 618 },
  @{ Name = 'installerSidebar225.bmp'; Width = 353; Height = 695 },
  @{ Name = 'installerSidebar250.bmp'; Width = 392; Height = 772 },
  @{ Name = 'installerSidebar300.bmp'; Width = 470; Height = 926 }
)

foreach ($size in $finishSidebarSizes) {
  $finishSidebar = New-Canvas -PixelWidth $size.Width -PixelHeight $size.Height -DesignWidth 164 -DesignHeight 314
  Draw-Sidebar -Canvas $finishSidebar
  Save-Canvas -Canvas $finishSidebar -FilePath (Join-Path $finishOutputDirectory $size.Name) | Out-Null
}
