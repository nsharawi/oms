import re,glob,os
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'src')
code='\n'.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob(S+'/[0-9]*.js')))
lit=set(re.findall(r"\b(?:tt|et)\('([A-Za-z0-9_]+)'",code))
dyn=set(re.findall(r"\b(?:tt|et)\('([A-Za-z0-9_]+_)'\+",code))
try:
  i18=''.join(open(f,encoding='utf-8').read() for f in glob.glob(S+'/i18n-*.js'));have=set(re.findall(r"(?:^|[{,\s])([A-Za-z0-9_]+):\[",i18))
except FileNotFoundError: have=set()
print('missing literal:',sorted(lit-have))
print('dynamic prefixes:',sorted(dyn))
for p in sorted(dyn):print(' ',p,' '.join(sorted(k[len(p):] for k in have if k.startswith(p))))
