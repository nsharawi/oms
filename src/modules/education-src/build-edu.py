import os,glob,re
D=os.path.dirname(os.path.abspath(__file__))
parts=sorted(glob.glob(os.path.join(D,'src','*.js')))
code=[];i18n=[]
for p in parts:
    s=open(p,encoding='utf8').read()
    blocks=re.findall(r'^w\(\{.*?\}\);[ \t]*$',s,re.M|re.S)
    for b in blocks: s=s.replace(b,'',1);i18n.append(b)
    code.append(s)
out="/* Education module (school management on Firebase SQL Connect). Built from src/modules/education-src by build-edu.py; edit the sources there. */\n(function(){\n'use strict';\n"+'\n'.join(code)+"\n})();\n"
def ascii_js(t):
    # escape every non-ASCII character so the files decode correctly even when served without a charset
    o=[]
    for ch in t:
        n=ord(ch)
        if n<128:o.append(ch)
        elif n<=0xFFFF:o.append('\\u%04x'%n)
        else:
            n-=0x10000;o.append('\\u%04x\\u%04x'%(0xD800+(n>>10),0xDC00+(n&0x3FF)))
    return ''.join(o)
out=ascii_js(out)
M=os.path.join(D,'..','modules');os.makedirs(os.path.join(M,'education-parts'),exist_ok=True)
open(os.path.join(M,'education.js'),'w',encoding='utf8').write(out)
i=("/* Education module strings (en/ar). Loaded by modules/education.js. */\nwindow.MH_EDU_I18N=(function(){const W={};const w=o=>Object.assign(W,o);\n"+'\n'.join(i18n)+"\nreturn W})();\n")
i=ascii_js(i)
open(os.path.join(M,'education-parts','i18n.js'),'w',encoding='utf8').write(i)
print('education.js',len(out.encode()),'bytes; i18n.js',len(i.encode()),'bytes;',len(i18n),'blocks')
