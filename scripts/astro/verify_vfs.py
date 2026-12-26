"""Build and run the project's Windows VFS tests without building or loading Steam."""
import ctypes
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile

from isa import scan


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "build64-vfs"


def describe_host():
    # IsProcessorFeaturePresent constants from the Windows SDK (winnt.h).
    features = {"SSE2": 10, "SSE3": 13, "SSSE3": 36, "SSE4.1": 37,
                "SSE4.2": 38, "AVX": 39, "AVX2": 40}
    present = ctypes.windll.kernel32.IsProcessorFeaturePresent
    print("Windows build", sys.getwindowsversion().build)
    print("Reported by Windows:", {k: bool(present(v)) for k, v in features.items()})


def prepare_catch():
    # Use the same vendored Catch2 release as tests/CMakeLists.txt.
    include = OUT / "catch2"
    include.mkdir(parents=True, exist_ok=True)
    with tarfile.open(ROOT / "thirdparty/catch2-v3.5.3.tar.gz") as archive:
        for name in ("catch_amalgamated.cpp", "catch_amalgamated.hpp"):
            with archive.extractfile("Catch2-3.5.3/extras/" + name) as source:
                (include / name).write_bytes(source.read())
    (include / "catch_test_macros.hpp").write_text(
        '#include "catch_amalgamated.hpp"\n', encoding="ascii"
    )


def run(*args):
    print(subprocess.list2cmdline(args), flush=True)
    result = subprocess.run(args, cwd=OUT)
    if result.returncode:
        sys.exit(f"{Path(args[0]).name} failed (0x{result.returncode & 0xffffffff:08X})")


def main():
    if sys.platform != "win32" or sys.maxsize <= 2**32:
        sys.exit("Run this check on 64-bit Windows with 64-bit Python.")
    describe_host()
    zig = shutil.which("zig")
    if not zig:
        try:
            import ziglang
        except ModuleNotFoundError:
            sys.exit("Zig not found. Use Zig 0.14.1 on PATH or install ziglang==0.14.1.")
        zig = Path(ziglang.__file__).with_name("zig.exe")

    prepare_catch()
    os.environ["ZIG_GLOBAL_CACHE_DIR"] = str(OUT / "zig-cache")
    run(zig, "version")
    cxx = (zig, "c++", "-target", "x86_64-windows-gnu", "-mcpu=baseline",
           "-std=c++23", "-DNDEBUG", "-I", ROOT / "src/include", "-I", OUT)
    obj = OUT / "vfs_access.cc.obj"
    run(*cxx, "-O1", "-c", ROOT / "src/engine/vfs_access.cc", "-o", obj)
    if scan(obj):
        sys.exit("Unexpected VFS instructions. Stopping before linking or running tests.")

    exe = OUT / "vfs-tests.exe"
    run(*cxx, "-O0", obj, ROOT / "tests/cpp/test_vfs_access.cc",
        OUT / "catch2/catch_amalgamated.cpp", "-o", exe)
    for path in (obj, exe):
        with path.open("rb") as binary:
            print("SHA256", path.name, hashlib.file_digest(binary, "sha256").hexdigest())
    run(exe, "--reporter", "console", "--durations", "yes")


if __name__ == "__main__":
    main()
