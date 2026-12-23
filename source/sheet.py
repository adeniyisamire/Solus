import subprocess,glob,sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
v=sorted(sys.argv[2:]);C=8
def g(a):
    r,c,n=a;D=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',n]));x=0.0 if c==0 else D*(c)/C+.35;o=f'/tmp/f{r}_{c}.png'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(min(x,D-.2)),'-i',n,'-frames:v','1','-vf','scale=248:-1',o]);return r,c,o
s=Image.new('RGB',(C*250,len(v)*444))
with ThreadPoolExecutor(4) as p:
    for r,c,o in p.map(g,[(r,c,n) for r,n in enumerate(v) for c in range(C)]):s.paste(Image.open(o),(c*250,r*444))
s.save(sys.argv[1])
