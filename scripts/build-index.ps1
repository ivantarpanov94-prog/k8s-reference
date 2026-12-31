[CmdletBinding()]
param(
    [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot),
    [switch]$Check
)

$ErrorActionPreference = "Stop"
Set-Location $ProjectRoot

$indexPath = Join-Path $ProjectRoot "content\index.json"
$contentPath = Join-Path $ProjectRoot "content"

if (-not (Test-Path -LiteralPath $indexPath)) {
    throw "Missing registry: $indexPath"
}

function ConvertFrom-MarkdownFrontmatter {
    param([string]$Text)

    $result = @{
        title = $null
        category = $null
        description = $null
        tags = @()
    }

    $normalized = $Text -replace "`r`n", "`n"
    if ($normalized -notmatch "^---\n") {
        return $result
    }

    $closingIndex = $normalized.IndexOf("`n---`n", 4)
    if ($closingIndex -lt 0) {
        return $result
    }

    $frontmatter = $normalized.Substring(4, $closingIndex - 4)
    foreach ($line in ($frontmatter -split "`n")) {
        if ($line -match '^\s*title:\s*["'']?(.*?)["'']?\s*$') {
            $result.title = $Matches[1]
        }
        elseif ($line -match '^\s*category:\s*["'']?(.*?)["'']?\s*$') {
            $result.category = $Matches[1]
        }
        elseif ($line -match '^\s*description:\s*["'']?(.*?)["'']?\s*$') {
            $result.description = $Matches[1]
        }
        elseif ($line -match '^\s*tags:\s*\[(.*)\]\s*$') {
            $result.tags = @($Matches[1] -split "," |
                ForEach-Object { $_.Trim().Trim('"').Trim("'") } |
                Where-Object { $_ })
        }
    }
    return $result
}

function Get-TitleFromHtml {
    param([string]$Text, [string]$Fallback)

    if ($Text -match '<h1[^>]*>(.*?)</h1>') {
        $title = $Matches[1] -replace '<[^>]+>', ""
        return ([System.Net.WebUtility]::HtmlDecode($title)).Trim()
    }
    if ($Text -match '<h2[^>]*>(.*?)</h2>') {
        $title = $Matches[1] -replace '<[^>]+>', ""
        return ([System.Net.WebUtility]::HtmlDecode($title)).Trim()
    }
    if ($Text -match '<h3[^>]*>(.*?)</h3>') {
        $title = $Matches[1] -replace '<[^>]+>', ""
        return ([System.Net.WebUtility]::HtmlDecode($title)).Trim()
    }
    if ($Text -match '<title[^>]*>(.*?)</title>') {
        $title = $Matches[1] -replace '<[^>]+>', ""
        return ([System.Net.WebUtility]::HtmlDecode($title)).Trim()
    }
    return $Fallback
}

function Get-PlainTextPreview {
    param([string]$Text)

    $plain = $Text -replace '(?s)<!--.*?-->', ""
    $plain = $plain -replace '(?s)<(script|style).*?>.*?</\1>', ""
    $plain = $plain -replace '<[^>]+>', " "
    $plain = [System.Net.WebUtility]::HtmlDecode($plain)
    $plain = $plain -replace '\s+', " "
    if ($plain.Length -gt 160) {
        return $plain.Substring(0, 160).Trim() + "..."
    }
    return $plain.Trim()
}

function ConvertTo-Slug {
    param([string]$Text)

    $slug = $Text.ToLowerInvariant()
    $slug = $slug -replace "[^a-z0-9\s-]", ""
    $slug = $slug -replace "[\s-]+", "-"
    return $slug.Trim("-")
}

function ConvertFrom-CultureName {
    param([string]$Text)

    $textInfo = (Get-Culture).TextInfo
    return $textInfo.ToTitleCase(($Text -replace "[-_]+", " "))
}

$registry = Get-Content -LiteralPath $indexPath -Raw | ConvertFrom-Json
if (-not $registry.categories) {
    $registry | Add-Member -NotePropertyName categories -NotePropertyValue @() -Force
}
if (-not $registry.modules) {
    $registry | Add-Member -NotePropertyName modules -NotePropertyValue @() -Force
}

$categories = @($registry.categories)
$modules = @($registry.modules)
$knownPaths = @{}

foreach ($module in $modules) {
    if ($module.path) {
        $knownPaths[$module.path.Replace('\', '/').TrimStart('./')] = $module
    }
}

$discovered = Get-ChildItem -LiteralPath $contentPath -Recurse -File |
    Where-Object { $_.Extension -in ".html", ".md" }

$existingCategoryIds = @($categories | ForEach-Object { $_.id })
$usedModuleIds = @($modules | ForEach-Object { $_.id })
$updatedModules = @()

foreach ($module in $modules) {
    if ($module.path) {
        $normalizedPath = $module.path.Replace('\', '/').TrimStart('./')
        $absolutePath = Join-Path $ProjectRoot ($normalizedPath -replace '/', '\')
        if (-not (Test-Path -LiteralPath $absolutePath)) {
            continue
        }
    }
    $updatedModules += $module
}

foreach ($file in $discovered) {
    $relativePath = $file.FullName.Substring($ProjectRoot.Length).TrimStart('\') -replace '\\', '/'
    $relativePath = $relativePath
    $normalizedPath = $relativePath

    if ($knownPaths.ContainsKey($normalizedPath)) {
        continue
    }

    $text = Get-Content -LiteralPath $file.FullName -Raw
    $folderName = ($relativePath -split '/')[1]
    $categoryId = if ($folderName -and $folderName -notin @("index.json", "notes")) {
        $folderName
    } elseif ($folderName -eq "notes") {
        "personal"
    } else {
        "personal"
    }

    if ($existingCategoryIds -notcontains $categoryId) {
        $categoryName = (ConvertFrom-CultureName $categoryId)
        $categoryDescription = "Knowledge notes for $categoryName"
        $categories += [pscustomobject]@{
            id = $categoryId
            name = $categoryName
            description = $categoryDescription
        }
        $existingCategoryIds += $categoryId
    }

    $fallbackName = [IO.Path]::GetFileNameWithoutExtension($file.Name)
    $fallbackTitle = ($fallbackName -replace '[-_]+', ' ')
    $fallbackTitle = (Get-Culture).TextInfo.ToTitleCase($fallbackTitle)

    if ($file.Extension -eq ".md") {
        $frontmatter = ConvertFrom-MarkdownFrontmatter -Text $text
        $title = if ($frontmatter.title) { $frontmatter.title } else { $fallbackTitle }
        $categoryId = if ($frontmatter.category) { $frontmatter.category } else { $categoryId }
        $description = if ($frontmatter.description) {
            $frontmatter.description
        } else {
            Get-PlainTextPreview -Text ($text -replace '(?s)^---.*?---\s*', "")
        }
        $tags = if (@($frontmatter.tags).Count) { @($frontmatter.tags) } else { @($categoryId, "note") }
    }
    else {
        $title = Get-TitleFromHtml -Text $text -Fallback $fallbackTitle
        $description = Get-PlainTextPreview -Text $text
        $tags = @($categoryId, "reference")
    }

    if ($existingCategoryIds -notcontains $categoryId) {
        $categoryName = (ConvertFrom-CultureName $categoryId)
        $categories += [pscustomobject]@{
            id = $categoryId
            name = $categoryName
            description = "Knowledge notes for $categoryName"
        }
        $existingCategoryIds += $categoryId
    }

    $moduleId = ConvertTo-Slug -Text $title
    $suffix = 2
    while ($usedModuleIds -contains $moduleId) {
        $moduleId = "$(ConvertTo-Slug -Text $title)-$suffix"
        $suffix++
    }
    $usedModuleIds += $moduleId

    $updatedModules += [pscustomobject]@{
        id = $moduleId
        title = $title
        description = $description
        category = $categoryId
        path = $normalizedPath
        tags = $tags
    }
}

$registry.categories = @($categories)
$registry.modules = @($updatedModules)

$json = $registry | ConvertTo-Json -Depth 10
if ($Check) {
    $current = Get-Content -LiteralPath $indexPath -Raw
    $currentCanonical = (($current | ConvertFrom-Json) | ConvertTo-Json -Depth 10).TrimEnd()
    $predictedCanonical = (($json | ConvertFrom-Json) | ConvertTo-Json -Depth 10).TrimEnd()
    if ($currentCanonical -ne $predictedCanonical) {
        Write-Error "content/index.json is out of date. Run scripts/build-index.ps1."
        exit 1
    }
    Write-Host "Knowledge registry is up to date."
    exit 0
}

[IO.File]::WriteAllText($indexPath, $json + "`n", [Text.UTF8Encoding]::new($false))
Write-Host "Updated $indexPath"
