#!/usr/bin/env bash
# Runs every automated check from brief/05-the-check.md.
set -e
cd "$(dirname "$0")/.."
npx playwright test "$@"
