"""Regression tests for the Windows VFS instruction check. No code is executed."""
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
import struct
from tempfile import TemporaryDirectory
import unittest

from isa import scan


def coff(code, *, bigobj=False):
    """One x64 code section, with the header layout used by cl or cl /bigobj."""
    if bigobj:
        header = struct.pack("<HHHHI16s16xI8x", 0, 0xffff, 2, 0x8664, 0,
                             bytes.fromhex("c7a1bad1eebaa94baf20faf66aa4dcb8"), 1)
    else:
        header = struct.pack("<HH16x", 0x8664, 1)
    section = struct.pack("<8s8xII12xI", b".text", len(code), len(header) + 40, 0x60000020)
    return header + section + code


class VfsIsaTests(unittest.TestCase):
    def check_object(self, data):
        with TemporaryDirectory() as directory, redirect_stdout(StringIO()) as log:
            path = Path(directory) / "vfs_access.cc.obj"
            path.write_bytes(data)
            return scan(path), log.getvalue()

    def test_sse2_zeroing(self):
        for bigobj in (False, True):
            with self.subTest(bigobj=bigobj):
                hits, _ = self.check_object(coff(bytes.fromhex("66 0f ef c0 c3"), bigobj=bigobj))
                self.assertFalse(hits)

    def test_release_vpxor(self):
        for bigobj in (False, True):
            with self.subTest(bigobj=bigobj):
                hits, log = self.check_object(coff(bytes.fromhex("c5 f9 ef c0 c3"), bigobj=bigobj))
                self.assertTrue(hits)
                self.assertIn("AVX vpxor", log)

    def test_truncated_section(self):
        with self.assertRaisesRegex(ValueError, "Invalid code section"):
            self.check_object(coff(b"\xc3")[:-1])

    def test_no_instructions(self):
        with self.assertRaisesRegex(ValueError, "No instructions"):
            self.check_object(coff(b""))


if __name__ == "__main__":
    unittest.main()
