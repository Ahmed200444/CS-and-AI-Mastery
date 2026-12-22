"""Run every script in python/snippets/ and save its real output to python/outputs/<name>.txt.

Usage (from anywhere):  python python/run_all.py
Exit code is non-zero if any snippet fails. Needs numpy, pandas, scikit-learn, matplotlib.
"""
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SNIPPETS = HERE / "snippets"
OUTPUTS = HERE / "outputs"


def run_one(script):
    env = dict(os.environ, MPLBACKEND="Agg", PYTHONIOENCODING="utf-8", PYTHONHASHSEED="0")
    return subprocess.run([sys.executable, str(script)], capture_output=True, text=True,
                          encoding="utf-8", env=env, cwd=str(HERE.parent), timeout=300)


def main():
    OUTPUTS.mkdir(exist_ok=True)
    scripts = sorted(SNIPPETS.glob("*.py")) + [HERE / "mini_project.py"]
    failed = []
    for script in scripts:
        if not script.exists():
            continue
        result = run_one(script)
        if result.returncode != 0:
            failed.append(script.name)
            print(f"FAIL {script.name}\n{result.stderr}")
            continue
        text = result.stdout.replace("\r\n", "\n").rstrip("\n") + "\n"
        (OUTPUTS / f"{script.stem}.txt").write_text(text, encoding="utf-8", newline="\n")
        print(f"ok   {script.name} -> outputs/{script.stem}.txt ({len(text.splitlines())} lines)")
    if failed:
        print("FAILED:", ", ".join(failed))
        return 1
    print(f"all {len(scripts)} scripts ran")
    return 0


if __name__ == "__main__":
    sys.exit(main())
