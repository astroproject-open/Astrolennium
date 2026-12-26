$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted') {
    throw 'Only run on a hosted Actions runner'
}
$vs = & "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if (!$vs) { throw 'MSVC not found' }
Import-Module "$vs\Common7\Tools\Microsoft.VisualStudio.DevShell.dll"
Enter-VsDevShell -VsInstallPath $vs -SkipAutomaticLocation -DevCmdArguments '-arch=x64 -host_arch=x64'
$env:CL = $null
$env:_CL_ = $null
$env:LINK = $null
$env:_LINK_ = $null
python "$PSScriptRoot/test_isa.py" -v
if ($LASTEXITCODE) { throw 'ISA scanner regression tests failed' }
$root = (Get-Location).Path
foreach ($variant in 'baseline','candidate') {
    $out = New-Item -ItemType Directory -Force "$root/diagnostics/$variant"
    Push-Location "$root/$variant"
    try {
        git rev-parse HEAD > "$out/revision.txt"
        "MSVC $env:VCToolsVersion" >> "$out/revision.txt"
        bun --version >> "$out/revision.txt"
        cmake --version >> "$out/revision.txt"
        cmake --preset windows-release '-DGITHUB_ACTION_BUILD=ON' '-DMILLENNIUM_BUILD_TO_STEAM_PATH=OFF' '-DMILLENNIUM_BUILD_TESTS=ON' '-DMILLENNIUM_RUN_TESTS_ON_BUILD=OFF' 2>&1 | Tee-Object "$out/configure.log"
        if ($LASTEXITCODE) { throw "$variant configure failed" }
        if (!(Select-String '^MILLENNIUM_BUILD_TO_STEAM_PATH:BOOL=OFF$' build/CMakeCache.txt)) { throw 'Unsafe output directory' }
        if ($variant -eq 'candidate') {
            $commands = Get-Content build/compile_commands.json -Raw | ConvertFrom-Json
            $vfs = @($commands | Where-Object { $_.file -match '[\\/]vfs_access\.cc$' })
            if (!$vfs.Count) { throw 'No VFS translation units' }
            foreach ($unit in $vfs) {
                if ($unit.command -notmatch '/arch:SSE2' -or $unit.command -notmatch '/GL-') {
                    throw 'Missing baseline compiler options'
                }
            }
            foreach ($unit in $commands) {
                if ($unit.command -match '[/\-]arch:(AVX|SSE4)|-march=native|-m(avx|ssse3|sse4)') {
                    throw "Unexpected ISA option in $($unit.file)"
                }
            }
        }
        cmake --build build --parallel 3 --verbose 2>&1 | Tee-Object "$out/build.log"
        if ($LASTEXITCODE) { throw "$variant build failed" }
        $bin = New-Item -ItemType Directory -Force "$out/bin"
        foreach ($name in 'millennium.dll','millennium.bootstrap64.dll','millennium.hhx64.dll','millennium.luavm64.exe','millennium.crashhandler64.exe') {
            Copy-Item "build/$name" $bin
            $headers = dumpbin /headers "build/$name"
            $headers | Set-Content "$out/$name.headers"
            $rsds = $headers | Select-String 'Format: RSDS, \{([^}]+)\},\s*(\d+),\s*(.+?\.pdb)' | Select-Object -First 1
            if (!$rsds) { throw "No CodeView record for $name" }
            $fields = $rsds.Matches[0].Groups
            $pdb = Join-Path 'build' (Split-Path $fields[3].Value -Leaf)
            Copy-Item $pdb $bin
            $info = & "$env:ProgramFiles\LLVM\bin\llvm-pdbutil.exe" dump -summary $pdb
            $info | Set-Content "$out/$name.symbols"
            if ($LASTEXITCODE -or !($info -match [regex]::Escape($fields[1].Value)) -or !($info -match "Age:\s*$($fields[2].Value)\s*$")) { throw "Wrong PDB for $name" }
        }
        Get-ChildItem $bin -File | Get-FileHash | Format-List > "$out/SHA256.txt"
        python "$PSScriptRoot/isa.py" $bin > "$out/isa.txt"
        if ($LASTEXITCODE) { throw 'PE audit failed' }
        if ($variant -eq 'candidate') {
            python "$PSScriptRoot/isa.py" build --vfs > "$out/vfs.txt"
            if ($LASTEXITCODE) { throw 'Inspect VFS instructions' }

            # Reuse the DLL's own object, not the copy compiled for millennium_cpp_tests.
            # Keep this standalone diagnostic separate from the five release binaries.
            $vfsDir = New-Item -ItemType Directory -Force "$out/vfs"
            $production = 'build/src/CMakeFiles/Millennium.dir/engine/vfs_access.cc.obj'
            $test = 'build/tests/cpp/CMakeFiles/millennium_cpp_tests.dir/test_vfs_access.cc.obj'
            $catch = 'build/_deps/catch2-build/src'
            $exe = "$vfsDir/vfs-tests.exe"
            & "$env:VCToolsInstallDir\bin\Hostx64\x64\link.exe" /NOLOGO /MACHINE:X64 /SUBSYSTEM:CONSOLE "/OUT:$exe" `
                $production $test "$catch/Catch2Main.lib" "$catch/Catch2.lib" kernel32.lib user32.lib advapi32.lib
            if ($LASTEXITCODE) { throw 'Standalone VFS link failed' }
            Copy-Item $production $vfsDir
            Get-ChildItem $vfsDir -File | Get-FileHash | Format-List > "$out/vfs-SHA256.txt"
            & $exe --reporter console --durations yes 2>&1 | Tee-Object "$out/vfs-tests.log"
            if ($LASTEXITCODE) { throw 'Standalone VFS tests failed' }
        }
        ctest --test-dir build --output-on-failure '--no-tests=error' --timeout 120 2>&1 | Tee-Object "$out/tests.log"
        $tests = $LASTEXITCODE
        if ($variant -eq 'candidate') {
            if ($tests) { throw 'Candidate tests failed' }
        } elseif ($tests) { Write-Warning 'Baseline tests failed, see tests.log' }
    } finally {
        foreach ($file in 'build/CMakeCache.txt','build/compile_commands.json','build/build.ninja') {
            if (Test-Path $file) { Copy-Item $file $out }
        }
        Pop-Location
    }
}
