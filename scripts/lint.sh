#!/bin/sh
# Checks that need no build output from a TV: repository rules, shell scripts, the phone's JavaScript and
# Android Lint. A tool that is not installed is skipped with a note; with LINT_STRICT=1 (CI) that is an error.
# Run scripts/build.sh first for Android Lint.
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TC="${TOOLCHAIN:-$ROOT/.toolchain}"
[ -d "${ANDROID_HOME:-}/platforms/android-36" ] || ANDROID_HOME="$TC/android-sdk"
cd "$ROOT"
failed=0
run() { echo "== $1"; shift; "$@" || failed=1; }
missing() {
  echo "== $1: not installed, skipped"
  [ "${LINT_STRICT:-0}" = 0 ] || failed=1
}

run "repository rules" python3 tests/static_checks.py

if command -v shellcheck >/dev/null; then run "ShellCheck" shellcheck scripts/*.sh
else missing "ShellCheck"; fi

# ESLINT: how to call it. Not a dependency of the project; CI uses a pinned npx.
ESLINT="${ESLINT:-eslint}"
if command -v "${ESLINT%% *}" >/dev/null; then
  # shellcheck disable=SC2086  # a command with arguments
  run "ESLint" $ESLINT -c tests/eslint.config.mjs app/web/app.js app/web/crypto.js
else missing "ESLint"; fi

LINT="$ANDROID_HOME/cmdline-tools/latest/bin/lint"
if [ -x "$LINT" ] && [ -d build/classes ]; then
  {
    echo "<project><sdk dir=\"$ANDROID_HOME\"/><module name=\"app\" android=\"true\" library=\"false\" compile-sdk-version=\"36\">"
    echo "<manifest file=\"$ROOT/app/AndroidManifest.xml\"/><resource file=\"$ROOT/app/res\"/>"
    find "$ROOT/app/src" "$ROOT/build/gen" -name '*.java' | sed 's|.*|<src file="&"/>|'
    echo "<classpath file=\"$ROOT/build/classes\"/></module></project>"
  } > build/lint-project.xml
  # -Wall is left out on purpose: it adds checks for Gradle and Play Store projects.
  run "Android Lint" "$LINT" --project build/lint-project.xml --config tests/lint.xml --exitcode -Werror --quiet
else missing "Android Lint (or build/classes)"; fi

if [ "$failed" != 0 ]; then echo "lint: problems found" >&2; exit 1; fi
echo "lint: all good"
