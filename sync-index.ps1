# 把上级目录的 baidu-browser.html 同步成 index.html（改完代码后运行一次）
$src = Join-Path $PSScriptRoot '..\baidu-browser.html'
$dst = Join-Path $PSScriptRoot 'index.html'
Copy-Item $src $dst -Force
Write-Host "已同步 index.html" -ForegroundColor Green
