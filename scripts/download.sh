#!/usr/bin/env bash
set -euo pipefail                     # stop on the first error

BASE="https://data.binance.vision/data/spot/monthly/klines"
SYMBOLS="BTCUSDT ETHUSDT"
MONTHS="2025-11 2025-12 2026-01 2026-02 2026-03 2026-04 2026-05 2026-06 2026-07 2026-08 2026-09 2026-10"
mkdir -p data/raw
cd data/raw
for sym in $SYMBOLS; do
  for m in $MONTHS; do
    f="${sym}-1m-${m}.zip"
    wget -nc "${BASE}/${sym}/1m/${f}"            # -nc: skip files you already have
    wget -nc "${BASE}/${sym}/1m/${f}.CHECKSUM"
    sha256sum -c "${f}.CHECKSUM"                 # prints OK or FAILED
  done
done
