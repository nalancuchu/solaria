#!/usr/bin/env python3
"""Wbudowuje arkusz solki-sprites.png w grę jako plik zrodla-gry/src/15-sheet.js.

Uruchom z folderu grafika/ po każdej zmianie arkusza, a potem zbuduj grę (zrodla-gry/build.sh):
    python3 osadz_w_grze.py
Wymaga Pillow. Arkusz jest zmniejszany 2× (do pól 64×64), żeby gra była mniejsza.
"""
import base64, io, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'solki-sprites.png')
OUT = os.path.join(HERE, '..', 'zrodla-gry', 'src', '15-sheet.js')

sheet = Image.open(SRC).convert('RGBA')
small = sheet.resize((sheet.width // 2, sheet.height // 2), Image.NEAREST)
buf = io.BytesIO(); small.save(buf, 'PNG', optimize=True)
data = base64.b64encode(buf.getvalue()).decode('ascii')

JS = """// =====================================================================
//  OBRAZKI SOLKÓW Z ARKUSZA
//  Arkusz grafika/solki-sprites.png wbudowany jako dane (plik tworzy
//  grafika/osadz_w_grze.py – nie edytuj ręcznie).
//  Siatka: 15 kolumn × 10 wierszy, pola 64×64, kolejność jak w Albumie
//  (Solek nr n = DEX[n - 1]). Dopóki arkusz się nie wczyta, gra używa
//  starych rysunków 16×16.
// =====================================================================
const SHEET_CELL = 64, SHEET_COLS = 15;
const SOLKI_SHEET_SRC = 'data:image/png;base64,%s';
(function useSolkiSheet() {
  const sheet = new Image();
  sheet.onload = () => {
    DEX.forEach((id, i) => {
      const sp = CREATURES[id];
      const sx = (i %% SHEET_COLS) * SHEET_CELL, sy = Math.floor(i / SHEET_COLS) * SHEET_CELL;
      if (sy + SHEET_CELL > sheet.height) return;   // brak pola w arkuszu: zostaje stary rysunek
      const img = document.createElement('canvas'); img.width = img.height = SHEET_CELL;
      const g = img.getContext('2d'); g.imageSmoothingEnabled = false;
      g.drawImage(sheet, sx, sy, SHEET_CELL, SHEET_CELL, 0, 0, SHEET_CELL, SHEET_CELL);
      const shadow = document.createElement('canvas'); shadow.width = shadow.height = SHEET_CELL;
      const s = shadow.getContext('2d');
      s.drawImage(img, 0, 0);
      s.globalCompositeOperation = 'source-in'; s.fillStyle = '#3a3550'; s.fillRect(0, 0, SHEET_CELL, SHEET_CELL);
      sp.img = img; sp.shadow = shadow;
    });
  };
  sheet.src = SOLKI_SHEET_SRC;
})();
""" % data
open(OUT, 'w', encoding='utf-8').write(JS)
print('zapisano', os.path.normpath(OUT), f'({len(JS)} bajtów)')
