"""Inventory executable PE sections. Strict mode checks the project's VFS COFF objects."""
from collections import Counter
from pathlib import Path
import struct
import sys
import pefile
from iced_x86 import CpuidFeature, Decoder

names = {v: k for k, v in vars(CpuidFeature).items() if k.isupper()}
watch = ("AVX", "SSE3", "SSSE3", "SSE4", "FMA", "BMI", "POPCNT", "AES",
         "PCLMUL", "F16C", "LZCNT", "MOVBE", "XOP", "SHA", "ADX", "GFNI")


def sections(path):
    if path.suffix.lower() == ".obj":
        raw = path.read_bytes()
        machine, count = struct.unpack_from("<HH", raw)
        if (machine, count) == (0, 65535):  # bigobj
            machine = struct.unpack_from("<H", raw, 6)[0]
            count = struct.unpack_from("<I", raw, 44)[0]
            start = 56
        else:
            start = 20 + struct.unpack_from("<H", raw, 16)[0]
        if machine != 0x8664:
            raise ValueError(f"Expected x64 COFF in {path}")
        for i in range(count):
            size, offset, flags = struct.unpack_from("<II12xI", raw, start + i*40 + 16)
            if flags & 0x20000000 and size:
                if not offset or offset + size > len(raw):
                    raise ValueError("Invalid code section")
                yield i+1, 0, raw[offset:offset+size]
    else:
        with pefile.PE(str(path), fast_load=True) as pe:
            if pe.FILE_HEADER.Machine != 0x8664:
                raise ValueError(f"Expected x64 PE in {path}")
            for i, sec in enumerate(pe.sections):
                if sec.Characteristics & 0x20000000:
                    yield i+1, sec.VirtualAddress, sec.get_data()[:sec.Misc_VirtualSize]


def scan(path):
    hits = Counter()
    total = 0
    print(path)
    for index, base, data in sections(path):
        for ins in Decoder(64, data, ip=base):
            total += 1
            features = [names[f] for f in ins.cpuid_features() if names[f].startswith(watch)]
            if ins.is_invalid:
                features.append("INVALID")
            if features:
                hits.update(features)
                print(f"{index}:{ins.ip:08x} {','.join(features)} {ins}")
    if not total:
        raise ValueError(f"No instructions in {path}")
    print("Summary", total, dict(hits))
    return bool(hits)


if __name__ == "__main__":
    root = Path(sys.argv[1])
    strict = "--vfs" in sys.argv
    files = sorted(root.rglob("*vfs_access.cc.obj")) if strict else sorted(
        p for p in root.rglob("*") if p.suffix.lower() in (".dll", ".exe"))
    if not files or (strict and not any(p.name == "vfs_access.cc.obj" for p in files)):
        sys.exit("Missing input binaries or VFS objects")
    findings = [scan(p) for p in files]
    sys.exit(int(strict and any(findings)))
