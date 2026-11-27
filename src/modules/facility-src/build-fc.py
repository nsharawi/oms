"""Build src/modules/facility.js and src/modules/facility-parts/i18n.js from src/modules/facility-src. Run: python3 src/modules/facility-src/build-fc.py. Non-ASCII is \\u-escaped so any server charset works."""
import os,re,glob,sys
H=os.path.dirname(os.path.abspath(__file__));S=H;M=os.path.dirname(H)
def esc(s):return ''.join(c if ord(c)<128 else '\\u%04x'%ord(c) for c in s)
parts=sorted(f for f in glob.glob(os.path.join(S,'[0-9][0-9]-*.js')))
body='\n'.join(open(f,encoding='utf-8').read() for f in parts)
main="/* Facility module v2 (facility management system). Built from src/modules/facility-src by build-fc.py */\n(function(){\n'use strict';\n"+body+"\nloadParts();\n})();\n"
os.makedirs(os.path.join(M,'facility-parts'),exist_ok=True)
for name,txt in [('facility.js',main),('facility-parts/i18n.js',"/* Facility module strings (en/ar). Loaded by modules/facility.js. */\nwindow.MH_FC_I18N=(function(){const W={};const w=o=>Object.assign(W,o);\n"+''.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(S,'i18n-*.js'))))+"return W})();\n")]:
    out=esc(txt);open(os.path.join(M,name),'w').write(out);print(name,len(out.encode()))
