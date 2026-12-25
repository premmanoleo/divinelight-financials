# Puts each scenario through a COPY of the tracker workbook in Excel and saves Excel's own answers.
# powershell -File tools/excel-expected.ps1 -Workbook <xlsx> -Out tests/excel-expected.json [-Scenarios <json>] [-AsSupplied]
param([string]$Workbook, [string]$Scenarios, [string]$Out, [switch]$AsSupplied)
$ErrorActionPreference = 'Stop'
$copy = Join-Path $env:TEMP ("tracker-" + [guid]::NewGuid() + ".xlsx")
Copy-Item -LiteralPath $Workbook $copy
$outputs = @{
  'Cash Flow Tracker' = 'B10','E10','H10','J10','J14','B27','B28','E28','H28','N2','N3','N4','N5','N6','N7','O2','O3','O4','O5','O6'
  'Non-recurring expenses' = @('B25') + (('B','C','D','E','F','G','H','I','J','K','L','M') | ForEach-Object { "$($_)21"; "$($_)22"; "$($_)23" })
  'Assets' = 'C11','F11','I11','M11'
}
$inputs = @{ 'Cash Flow Tracker' = 'B3:B9','E5:E9','B14:B26','E14:E27','H14:H27'; 'Non-recurring expenses' = ,'B2:M20'; 'Assets' = 'C2:C10','F2:F10','I2:I10','M2:M10' }
$xl = New-Object -ComObject Excel.Application
try {
  $xl.Visible = $false; $xl.DisplayAlerts = $false; $xl.AutomationSecurity = 3
  $wb = $xl.Workbooks.Open($copy, 0, $false)
  $list = if ($AsSupplied) { @([pscustomobject]@{ name = 'Workbook as supplied'; cells = $null }) } else { Get-Content -Raw -Encoding UTF8 $Scenarios | ConvertFrom-Json }
  $result = foreach ($s in $list) {
    if ($s.cells) {
      foreach ($sheet in $inputs.Keys) {
        foreach ($r in $inputs[$sheet]) { [void]$wb.Worksheets.Item($sheet).Range($r).ClearContents() }
        foreach ($p in $s.cells.$sheet.PSObject.Properties) { $wb.Worksheets.Item($sheet).Range($p.Name).Value2 = [double]$p.Value }
      }
      $cells = $s.cells
    } else {
      $cells = @{}
      foreach ($sheet in $inputs.Keys) { $cells[$sheet] = @{}
        foreach ($r in $inputs[$sheet]) { foreach ($c in $wb.Worksheets.Item($sheet).Range($r).Cells) { if ($null -ne $c.Value2) { $cells[$sheet][$c.Address($false,$false)] = $c.Value2 } } } }
    }
    $xl.CalculateFull()
    $exp = @{}
    foreach ($sheet in $outputs.Keys) { $exp[$sheet] = [ordered]@{}
      foreach ($a in $outputs[$sheet]) { $c = $wb.Worksheets.Item($sheet).Range($a); $exp[$sheet][$a] = if ($c.Text -like '#DIV*') { '#DIV/0!' } else { $c.Value2 } } }
    [ordered]@{ name = $s.name; cells = $cells; expected = $exp }
  }
  $json = ConvertTo-Json @($result) -Depth 6 -Compress
  [IO.File]::WriteAllText([IO.Path]::GetFullPath($Out), $json)
  $wb.Close($false)
} finally { $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl); [GC]::Collect(); Remove-Item -LiteralPath $copy }
