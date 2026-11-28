"""Build web/ from src/: index.html (shell + core) and modules. Run: python3 tools/build.py"""
import os, shutil
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = lambda *p: os.path.join(R, 'src', *p)
rd = lambda p: open(p, encoding='utf-8').read()
MODULES = ['events','giving','people','religious','facility','education','volunteers','funeral','finance','dawah','family','board','staff','vendors','projects']
MODULES += ['fax']  # Files team: optional Fax module
head = rd(src('core','head.html')).replace('</style>', '\n' + rd(src('core','core.css')) + '</style>', 1)
js = '(function(){\n' + rd(src('core','pattern.js')) + "document.documentElement.style.setProperty('--pattern', PATTERN);\n" \
     + rd(src('core','strings.js')) + '\n' + rd(src('core','session.js')) + '\n' + rd(src('core','core.js')) + '\n})();\n'
# Core services that extend MH after core.js (Files team: documents service, scanner, Documents library)
for extra in ['files.js']:
    if os.path.exists(src('core', extra)):
        js = js[:-len('})();\n')] + rd(src('core', extra)) + '\n})();\n'
cut = head.index('<div class="app"')
RESET = ('<style>*,*::before,*::after{box-sizing:border-box}:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
         'body{margin:0;font-size:14px}img{max-width:100%}[hidden]{display:none!important}</style>\n')
html = ('<!doctype html>\n<html lang="en" dir="ltr">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<meta name="color-scheme" content="light dark">\n<meta name="robots" content="noindex,nofollow">\n'
        + RESET + head[:cut] + '\n</head>\n<body>\n' + head[cut:]
        + '\n<script src="vendor/firebase.js"></script>\n<script>\n' + js + '</script>\n'
        + ''.join(f'<script src="modules/{k}.js"></script>\n' for k in MODULES if os.path.exists(src('modules', k + '.js'))) + '</body>\n</html>\n')
web = os.path.join(R, 'web'); os.makedirs(web, exist_ok=True)
open(os.path.join(web, 'index.html'), 'w', encoding='utf-8').write(html)
out = os.path.join(web, 'modules')
if os.path.isdir(out): shutil.rmtree(out)
shutil.copytree(src('modules'), out)
print('built web/index.html +', len(os.listdir(out)), 'module entries')
