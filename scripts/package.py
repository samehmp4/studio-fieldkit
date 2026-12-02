"""Build versioned source and standalone browser archives from the public package."""
import argparse
import hashlib
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
STANDALONE = ("orbit-workbench", "release-desk", "playtest-trace")
SOURCE_FILES = {".css", ".html", ".js", ".json", ".md", ".mjs", ".py", ".txt", ".webp"}


def selected_files(directory):
    for file in sorted(directory.rglob("*")):
        parts = file.relative_to(directory).parts
        if any(part.startswith(".") or part == "__pycache__" for part in parts):
            continue
        if file.is_symlink():
            raise ValueError("Unexpected symlink: " + str(file.relative_to(directory)))
        if file.is_file() and (file.name == "LICENSE" or file.suffix in SOURCE_FILES):
            yield file


def write_archive(output, directory, slug, version):
    name = f"{slug}-{version}"
    filename = output / (name + ".zip")
    with ZipFile(filename, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for file in selected_files(directory):
            entry = name + "/" + file.relative_to(directory).as_posix()
            archive.writestr(ZipInfo(entry, (2020, 1, 1, 0, 0, 0)), file.read_bytes(), compress_type=ZIP_DEFLATED)
        if not (directory / "LICENSE").is_file():
            entry = ZipInfo(name + "/LICENSE", (2020, 1, 1, 0, 0, 0))
            archive.writestr(entry, (ROOT / "LICENSE").read_bytes(), compress_type=ZIP_DEFLATED)
        archive.writestr(ZipInfo(name + "/VERSION.txt", (2020, 1, 1, 0, 0, 0)), version + "\n")
    with ZipFile(filename) as archive:
        if archive.testzip() or not archive.namelist():
            raise RuntimeError(f"Archive verification failed: {filename.name}")
    return filename


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("version", help="release version such as 1.0.0")
    parser.add_argument("output", type=Path, help="an output directory outside this repository")
    args = parser.parse_args()
    if not re.fullmatch(r"(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)", args.version):
        parser.error("Use a numeric major.minor.patch release version.")
    output = args.output.resolve()
    if output == ROOT or ROOT in output.parents:
        parser.error("Use an output directory outside the package source.")
    output.mkdir(parents=True, exist_ok=True)
    archives = [write_archive(output, ROOT, "studio-fieldkit", args.version)]
    for slug in STANDALONE:
        archives.append(write_archive(output, ROOT / "projects" / slug, slug, args.version))
    manifest = "".join(hashlib.sha256(path.read_bytes()).hexdigest() + "  " + path.name + "\n" for path in archives)
    (output / "SHA256SUMS.txt").write_text(manifest, encoding="utf-8")
    print(manifest, end="")


if __name__ == "__main__":
    main()
