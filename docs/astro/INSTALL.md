# Astrolennium 0.1.0-alpha.1 · Windows x64

[English](#english) · [Русский](#русский)

## English

**Unsigned experimental software.** Use a local NTFS Steam installation with hard-link support. The previous build was tested on Windows 10 x64. No Windows 7 verification. Leave Windows and Steam security enabled. Stop if security software blocks a file.

1. Obtain the ZIP and SHA256SUMS.txt from the same Astro Project build. Run the PowerShell check below in the download folder. Compare with the SHA256 in the release notes as well. A digest checks integrity and does not authenticate a publisher.
2. Exit Steam via its menu. Wait for Steam, Steam Client WebHelper and plugin hosts to exit. Locate the folder containing Steam.exe. In that folder, inspect the five paths in the table and both CEF paths below. Stop on any unknown DLL, junction or conflicting mod. Never write into Windows or System32.
3. Before any change, copy the **entire** existing `millennium` folder, local `wsock32.dll` and both existing CEF links to a dated backup **outside Steam**. Keep the directory layout, record missing files and check backup hashes against originals. Test restoring a file to a separate empty directory. Do not proceed without a verified backup.
4. For a clean install or build #3 upgrade, extract the ZIP to an empty staging directory outside Steam. Verify its contents with the second PowerShell block. Copy just the five files in the table to their matching paths, creating parent directories as needed. For an upgrade, move only verified previous modules to the backup area first. Never replace the entire folder. Keep the staged docs for recovery. Repeat the inner check against the Steam folder for the five binaries.
5. Start Steam once. Check Steam → Astrolennium → About for the product version. Check the theme, plugins, and Performance → Legacy Mode. Build #3 uses the same `millennium/config/config.json`, including `general.legacyMode`. It must be upgraded manually because its updater targets upstream. The new build defaults to notifications on fresh installs. Existing preferences are preserved.
6. On the first failure stop, save logs and the Windows application event, then follow rollback below before another launch.

**Remove or roll back.** Exit Steam fully. Save any newer user changes separately. Move only the five verified alpha files and the CEF links that belong to this build out of Steam. If an unknown file or hash is present, stop. For a clean removal keep config, themes, plugins and unrelated files. For rollback restore the prior modules, any changed configuration from backup and the recorded link layout. Check hashes again. For a previous Astrolennium installation, the client can recreate its two links on startup if they were absent. Do not delete `millennium`, `steamapps` or `userdata`.

## Русский

**Экспериментальная сборка без цифровой подписи.** Нужна локальная установка Steam на NTFS с поддержкой жёстких ссылок. Предыдущую сборку проверяли в Windows 10 x64. Windows 7 не проверяли. Оставьте защиту Windows и Steam включённой. При блокировке файла остановитесь.

1. Скачайте ZIP и SHA256SUMS.txt из одной сборки Astro Project. Выполните первый блок PowerShell в папке загрузки. Дополнительно сверьте хеш с текстом релиза. SHA256 проверяет целостность, но не удостоверяет издателя.
2. Выйдите из Steam через меню. Дождитесь завершения Steam, Steam Client WebHelper и процессов плагинов. Найдите каталог с Steam.exe. Проверьте пять путей из таблицы и оба пути CEF ниже. Если там чужая DLL, точка соединения каталогов или другой мод, остановитесь. Ничего не копируйте в Windows или System32.
3. Сохраните **весь** существующий каталог `millennium`, локальный `wsock32.dll` и обе имеющиеся ссылки CEF в папку с датой **вне Steam**. Сохраните структуру путей, отметьте отсутствующие файлы. Сверьте хеши копий и оригиналов, пробно восстановите файл в пустой каталог. До проверки копии установку не продолжайте.
4. Для новой установки или обновления с № 3 распакуйте ZIP в пустой каталог вне Steam. Проверьте файлы вторым блоком PowerShell. Перенесите только пять файлов из таблицы по тем же относительным путям, при необходимости создайте папки. При обновлении сначала переместите подтверждённые старые модули в отдельное место рядом с копией. Сохраните документацию для отката. Повторите проверку пяти модулей в Steam.
5. Один раз запустите клиент. Проверьте версию в Steam → Astrolennium → О программе, затем темы, плагины и «Производительность» → Legacy Mode. Путь `millennium/config/config.json` и ключ `general.legacyMode` сохранены. Обновляйте № 3 вручную, поскольку её обновлятор обращается к исходному проекту. На новой установке включены уведомления об обновлениях. Заданные ранее параметры сохраняются.
6. При первом сбое остановитесь, сохраните журналы и событие из журнала приложений Windows. До следующего запуска выполните откат.

**Удаление и откат.** Полностью закройте Steam. Отдельно сохраните новые пользовательские изменения. Вынесите из Steam только пять проверенных файлов альфы и принадлежащие ей ссылки CEF. При неизвестном файле или хеше остановитесь. Для удаления сохраните конфигурацию, темы, плагины и посторонние файлы. Для отката верните прежние модули, изменившуюся конфигурацию из копии и исходные ссылки. Снова сверьте хеши. Если ссылки отсутствовали, предыдущая версия Astrolennium сможет создать их при старте. Не удаляйте `millennium`, `steamapps` или `userdata`.

## Files / Файлы

| Path from Steam.exe / Путь от Steam.exe | Role / Назначение |
|---|---|
| `wsock32.dll` | Bootstrap / Загрузчик |
| `millennium/lib/millennium.dll` | Core / Ядро |
| `millennium/lib/millennium.hhx64.dll` | WebHelper |
| `millennium/bin/millennium.luavm64.exe` | Lua |
| `millennium/bin/millennium.crashhandler64.exe` | Crash reports / Отчёты о сбоях |

CEF links / Ссылки CEF — `bin/cef/cef.win64/version.dll`, `bin/cef/cef.win7x64/version.dll`. Steam-local links to `millennium/lib/millennium.hhx64.dll` are managed on startup. Проверяйте принадлежность ссылок модулю WebHelper перед заменой или удалением.

```powershell
$zip = 'astrolennium-0.1.0-alpha.1-windows-x86_64.zip'
$hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
if ((Get-Content -LiteralPath .\SHA256SUMS.txt -Raw).Trim() -ne "$hash  $zip") { throw 'ZIP mismatch' }
$hash
```

Open PowerShell at the extracted ZIP root. Для проверки после копирования замените значение `$target` на путь к папке с Steam.exe. To verify after copying, set `$target` to the Steam folder.

```powershell
$target = (Get-Location).Path
$files = Get-Content -LiteralPath .\millennium\docs\astrolennium\SHA256SUMS.txt
$checked = 0
foreach ($line in $files) {
    if ($line -notmatch '^([a-f0-9]{64})  (wsock32\.dll|millennium/(lib|bin)/[a-z0-9.]+)$') { continue }
    $path = Join-Path $target $Matches[2]
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256 -ErrorAction Stop).Hash -ne $Matches[1]) { throw $path }
    $checked++
}
if ($checked -ne 5) { throw 'Incomplete package' }
'OK'
```

Run in Steam before changing links / Выполните в папке Steam перед изменением ссылок.

```powershell
fsutil hardlink list .\millennium\lib\millennium.hhx64.dll
```
