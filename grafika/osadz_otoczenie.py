#!/usr/bin/env python3
"""Wbudowuje grafikę otoczenia (otoczenie.png, otoczenie-tla.png, otoczenie.json) w grę:
zapisuje ../zrodla-gry/src/16-otoczenie.js. Potem trzeba złożyć grę: sh ../zrodla-gry/build.sh"""
import base64, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def url(name): return 'data:image/png;base64,' + base64.b64encode(open(os.path.join(HERE, name), 'rb').read()).decode()
meta = json.load(open(os.path.join(HERE, 'otoczenie.json')))
out = os.path.join(HERE, '..', 'zrodla-gry', 'src', '16-otoczenie.js')
with open(out, 'w') as f:
    f.write('// =====================================================================\n'
            '//  GRAFIKA OTOCZENIA – wygenerowana przez grafika/generuj_otoczenie.py,\n'
            '//  wbudowana przez grafika/osadz_otoczenie.py (nie edytuj ręcznie)\n'
            '// =====================================================================\n')
    f.write('const OT = ' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n')
    f.write("OT.img = new Image(); OT.img.src = '" + url('otoczenie.png') + "';\n")
    f.write("OT.bgImg = new Image(); OT.bgImg.src = '" + url('otoczenie-tla.png') + "';\n")
    f.write("OT.ready = Promise.all([OT.img, OT.bgImg].map(i => new Promise(r => { if (i.complete) r(); else { i.onload = r; i.onerror = r; } })));\n")
print('zapisano', out, os.path.getsize(out), 'bajtów')
