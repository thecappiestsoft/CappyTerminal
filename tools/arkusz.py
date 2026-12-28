# Skleja zrzuty z tools/out w jeden arkusz: python tools/arkusz.py wynik.png kolumny szerokosc plik...
import sys
from PIL import Image
w,k,s=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[Image.open('tools/out/'+f+'.png').convert('RGB') for f in sys.argv[4:]]
I=[i.resize((s,round(i.height*s/i.width)),Image.LANCZOS) for i in I];R=[I[a:a+k] for a in range(0,len(I),k)]
o=Image.new('RGB',(k*(s+8),sum(max(i.height for i in r)+8 for r in R)),'#f0f');y=0
for r in R:
    for j,i in enumerate(r): o.paste(i,(j*(s+8),y))
    y+=max(i.height for i in r)+8
o.save('tools/out/'+w)
