param([int]$Port=8095)
$root=$PSScriptRoot
$l=New-Object System.Net.HttpListener;$l.Prefixes.Add("http://localhost:$Port/");$l.Start()
$types=@{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.css'='text/css; charset=utf-8';'.png'='image/png';'.svg'='image/svg+xml';'.apk'='application/vnd.android.package-archive';'.webmanifest'='application/manifest+json; charset=utf-8'}
Write-Output "http://localhost:$Port/"
while($l.IsListening){$c=$l.GetContext();try{$p=$c.Request.Url.AbsolutePath.TrimStart('/');if(!$p -or $p.EndsWith('/')){$p+='index.html'}
$f=[IO.Path]::GetFullPath((Join-Path $root $p));$e=[IO.Path]::GetExtension($f)
if($f.StartsWith($root+'\') -and $types.ContainsKey($e) -and (Test-Path -LiteralPath $f -PathType Leaf)){$b=[IO.File]::ReadAllBytes($f);$c.Response.ContentType=$types[$e];$c.Response.Headers.Add('Cache-Control','no-cache');$c.Response.OutputStream.Write($b,0,$b.Length)}else{$c.Response.StatusCode=404}}catch{}finally{$c.Response.Close()}}
