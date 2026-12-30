"""Assemble the Windows overlay and rehearse a v3 upgrade in an isolated tree."""
import hashlib
import json
from pathlib import Path
import re
import shutil
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
VERSION = '0.1.0-alpha.1'
NAME = f'astrolennium-{VERSION}-windows-x86_64.zip'
MODULES = {
    'wsock32.dll': 'millennium.bootstrap64.dll',
    'millennium/lib/millennium.dll': 'millennium.dll',
    'millennium/lib/millennium.hhx64.dll': 'millennium.hhx64.dll',
    'millennium/bin/millennium.luavm64.exe': 'millennium.luavm64.exe',
    'millennium/bin/millennium.crashhandler64.exe': 'millennium.crashhandler64.exe',
}
DOCS = 'millennium/docs/astrolennium/'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, error):
    if not condition:
        raise ValueError(error)


def manifest(files):
    return ''.join(f'{sha(data)}  {name}\n' for name, data in sorted(files.items()))


def overlay(base, files):
    for name, data in files.items():
        dest = base / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)


def snapshot(base):
    return {p.relative_to(base).as_posix(): sha(p.read_bytes()) for p in base.rglob('*') if p.is_file()}


def rehearse(baseline, archive, files):
    for enabled in (False, True):
        config = {'general': {'legacyMode': enabled, 'injectCSS': True, 'onMillenniumUpdate': 1},
                  'themes': {'activeTheme': 'Example'}, 'extra': {'unknown': 1}}
        user = {'millennium/config/config.json': json.dumps(config).encode(),
                'millennium/config/quick.css': b'/* quick */',
                'millennium/themes/Example/theme.css': b':root{}',
                'millennium/plugins/Example/plugin.json': b'{}',
                'userdata/example': b'user', 'steamapps/example': b'game'}
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / 'Steam'
            backup = Path(tmp) / 'backup'
            overlay(root, {name: (baseline / source).read_bytes() for name, source in MODULES.items()})
            overlay(root, user)
            before = snapshot(root)
            shutil.copytree(root, backup)
            require(snapshot(backup) == before, 'backup mismatch')
            # Only the exact, already verified entries produced by this script.
            archive.extractall(root)
            expected = {p: sha(b) for p, b in (user | files).items()}
            require(snapshot(root) == expected, 'unexpected upgrade writes')
            overlay(root, {name: (backup / name).read_bytes() for name in MODULES})
            for name in files.keys() - MODULES.keys():
                (root / name).unlink()
            require(snapshot(root) == before, 'rollback mismatch')
    print('Upgrade and rollback passed with Legacy Mode off and on')


def build(diagnostics, out):
    import pefile
    candidate = diagnostics / 'candidate'
    baseline = diagnostics / 'baseline'
    require((baseline / 'revision.txt').read_text().splitlines()[0] ==
            '637281dd39d27abb97e3fc42e9e71d8239497502', 'wrong baseline')
    for variant in (baseline, candidate):
        log = (variant / 'tests.log').read_text(encoding='utf-8', errors='replace')
        require(re.search(r'100% tests passed, 0 tests failed out of (\d+)', log) and
                int(re.search(r'0 tests failed out of (\d+)', log)[1]) >= 96, 'CTest regression')
    files = {}
    for dest, name in MODULES.items():
        data = (candidate / 'bin' / name).read_bytes()
        pe = pefile.PE(data=data, fast_load=True)
        require(pe.FILE_HEADER.Machine == 0x8664, f'not x64: {name}')
        pe.parse_data_directories(directories=[pefile.DIRECTORY_ENTRY['IMAGE_DIRECTORY_ENTRY_RESOURCE']])
        strings = [t.entries for group in pe.FileInfo for e in group for t in getattr(e, 'StringTable', [])]
        require(any(info.get(b'ProductName', b'').startswith(b'Astrolennium') and
                    info.get(b'ProductVersion') == VERSION.encode() and
                    info.get(b'FileVersion') == VERSION.encode() and
                    info.get(b'CompanyName') == b'Astro Project' for info in strings), f'wrong version: {name}')
        files[dest] = data
    files[DOCS + 'LICENSE.md'] = (ROOT / 'LICENSE.md').read_bytes()
    files[DOCS + 'INSTALL.md'] = (ROOT / 'docs/astro/INSTALL.md').read_bytes()
    files[DOCS + 'SHA256SUMS.txt'] = manifest(files).encode()
    out.mkdir(parents=True, exist_ok=True)
    package = out / NAME
    with zipfile.ZipFile(package, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=7) as archive:
        for path, data in files.items():
            archive.writestr(path, data)
    with zipfile.ZipFile(package) as archive:
        require(archive.namelist() == list(files) and not archive.testzip(), 'bad ZIP')
        for name, data in files.items():
            require(archive.read(name) == data, name)
        rehearse(baseline / 'bin', archive, files)
    sums = manifest({NAME: package.read_bytes()})
    (out / 'SHA256SUMS.txt').write_bytes(sums.encode())
    shutil.copyfile(ROOT / 'docs/astro/RELEASE.md', out / 'RELEASE.md')
    for variant in (baseline, candidate):
        for name in ['revision.txt', 'tests.log', 'isa.txt', 'SHA256.txt']:
            shutil.copyfile(variant / name, out / (variant.name + '-' + name))
    for name in ['vfs.txt', 'vfs-tests.log']:
        shutil.copyfile(candidate / name, out / name)
    for symbol in candidate.glob('*.symbols'):
        shutil.copyfile(symbol, out / symbol.name)
    print(sums)


if __name__ == '__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]))
