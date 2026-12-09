#!/usr/bin/env bash
# Format everything in place.
source "$(dirname "$0")/lib.sh"
need cargo
cargo fmt --all
say "Formatted"
