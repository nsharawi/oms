"""Build modules/facility.js and modules/facility-parts/*.js from scratch-facility/src. Non-ASCII is \\u-escaped so any server charset works."""
import os,re,glob,sys
H=os.path.dirname(os.path.abspath(__file__));S=os.path.join(H,'src');M=os.path.join(H,'..','modules')
def esc(s):return ''.join(c if ord(c)<128 else '\\u%04x'%ord(c) for c in s)
parts=sorted(f for f in glob.glob(os.path.join(S,'[0-9][0-9]-*.js')))
body='\n'.join(open(f,encoding='utf-8').read() for f in parts)
main="/* Facility module v2 (facility management system). Built from scratch-facility/src by build-fc.py */\n(function(){\n'use strict';\n"+body+"\nloadParts();\n})();\n"
os.makedirs(os.path.join(M,'facility-parts'),exist_ok=True)
for name,txt in [('facility.js',main),('facility-parts/i18n.js',"/* Facility module strings (en/ar). Loaded by modules/facility.js. */\nwindow.MH_FC_I18N=(function(){const W={};const w=o=>Object.assign(W,o);\n"+''.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(S,'i18n-*.js'))))+"return W})();\n"),('facility-parts/data.js',open(os.path.join(S,'data.js'),encoding='utf-8').read())]:
    out=esc(txt);open(os.path.join(M,name),'w').write(out);print(name,len(out.encode()))
