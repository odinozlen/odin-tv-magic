#!/bin/sh
# Tests that need no TV: the Java classes on this computer's JVM and the phone's code in Node (20+).
# Run scripts/build.sh first; the tests use the classes it compiled.
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TC="${TOOLCHAIN:-$ROOT/.toolchain}"
if [ -n "${JAVA_HOME:-}" ] && [ -x "$JAVA_HOME/bin/javac" ]; then :;
elif [ -x "$TC/jdk/Contents/Home/bin/javac" ]; then JAVA_HOME="$TC/jdk/Contents/Home";
else JAVA_HOME="$TC/jdk"; fi
[ -d "${ANDROID_HOME:-}/platforms/android-36" ] || ANDROID_HOME="$TC/android-sdk"
JAR="$ANDROID_HOME/platforms/android-36/android.jar"
[ -d "$ROOT/build/classes/com" ] || { echo "Run scripts/build.sh first." >&2; exit 1; }

OUT="$ROOT/build/test"
rm -rf "$OUT"
mkdir -p "$OUT"
# The tests bring their own small org.json: android.jar only has stubs that throw. It must come first.
find "$ROOT/tests/unit" -name '*.java' > "$OUT/sources.txt"
"$JAVA_HOME/bin/javac" -encoding UTF-8 -Xlint:all -Werror -d "$OUT" -cp "$ROOT/build/classes:$JAR" @"$OUT/sources.txt"
CP="$OUT:$ROOT/build/classes:$JAR"
"$JAVA_HOME/bin/java" -cp "$CP" com.odin.tvpanel.UnitTests
TV_JAVA="$JAVA_HOME/bin/java" TV_CLASSPATH="$CP" node --test "$ROOT/tests/web.test.mjs"
