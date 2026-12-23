"""Ads built from the founders' own clips. Usage: vids2.py <clip folder> <name prefixes>"""
import sys,subprocess
from engine import *
from vids import count,end,say
D=sys.argv[1]
def clip(name,box,size,ss=0,dur=6,flip=False):
    """frames of a clip, cropped to box (x,y,w,h) in 1024x576 or 576x1024 source pixels"""
    vf=f"crop={box[2]}:{box[3]}:{box[0]}:{box[1]},scale={size[0]}:{size[1]}:flags=lanczos,fps=30,eq=gamma=1.15"+(',hflip' if flip else '')
    b=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(ss),'-t',str(dur),'-i',f'{D}/WhatsApp Video 2026-12-23 at {name}.mp4','-an','-vf',vf,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    n=size[0]*size[1]*3;fr=[Image.frombuffer('RGB',size,b[i:i+n],'raw','RGB',0,1) for i in range(0,len(b)-n+1,n)];assert fr,name
    return lambda t:fr[(lambda k:k if k<len(fr) else max(0,2*len(fr)-2-k))(int(max(0,t)*30)%(2*len(fr)-1))]
def show(im,c,t,y,zoom=.08,d=5):return place(im,c(t),t,y,zoom=zoom,dur=d,pop=False)
def cards(items,title,s=84,hl=()):
    def f(im,t,T,d):
        y=headline(im,t,title,s=s,hl=hl)+10;dr=ImageDraw.Draw(im)
        for i,(a,b) in enumerate(items):
            e=back((t-.3-.45*i)/.3)
            if e>0:
                yy=y+i*225+(1-e)*60;rr(dr,(90,yy,990,yy+195),34,fill=CARD,outline=OR,width=4);dr.text((135,yy+38),a,font=F('InterDisplay-Bold',52),fill=CREAM);dr.text((135,yy+112),b,font=F('Inter-Regular',36),fill=MUT)
    return (4.2,f,[(.3+.45*i,'tick') for i in range(len(items))])
THREE=[('Face images','An AI check that runs in your browser'),('Signed files','See if a copy still matches'),('Security logs','Alerts you confirm or dismiss')]
def y1():
    face=clip('7.43.06 AM (1)',(250,20,520,520),(900,900));lens=clip('7.43.06 AM (1)',(385,190,250,140),(900,504),ss=1,flip=True)
    def q(im,t,T,d):
        y=headline(im,t,'Read the code in my glasses. 5 seconds.',first=True,s=88,hl=('code','5'));show(im,face,t,y,.35,5.5)
        if t>.5:ring(im,max(.001,5.5-t),5,y=y+1010)
    def a(im,t,T,d):
        y=headline(im,t,"It's 7942. Backwards.",first=True,s=100,hl=('7942',));show(im,lens,t,y+40,.05,3);stamp(im,t-.25,'7942',GRN,y=y+760);return flash(shake(im,t),t)
    return [(5.5,q,count(5,.5)),(3.2,a,[(0,'hit')]),cards(THREE,"Solus can't read reflections. It checks these:",hl=("can't",)),end('Did you get it? Comment your time.')]
def y2():
    ph=clip('7.43.06 AM',(610,60,414,414),(900,900),dur=1.0);scr=clip('7.43.06 AM',(330,40,694,520),(900,674),ss=3.9,dur=1.3);O=['K8W3','K8M3','X8M3','K3M8']
    def q(im,t,T,d):
        y=headline(im,t,'Read this backwards. Which code is it?',first=True,s=88,hl=('backwards',));p=ph(t).resize((720,720),Image.BILINEAR);place(im,p,t,y,zoom=.08,dur=5,w=720,pop=False)
        buttons(im,t+.3,O[:2],y+745,T=T,h=105);buttons(im,t+.2,O[2:],y+865,T=T,h=105)
        if t>.8:ring(im,max(.001,4.8-t),4,x=870,y=y+90)
    def a(im,t,T,d):
        y=headline(im,t,'K8M3. One wrong character changes everything.',first=True,s=84,hl=('K8M3',));show(im,scr,t,y+10,.05,3);return flash(shake(im,t),t)
    return [(4.8,q,count(4,.8)),(3,a,[(0,'hit')]),say('Files work the same way. Solus shows when a signed one no longer matches.','p/q_bad.png',3.8,st=('NO MATCH',RED,1290),s=72),end('What did you read? Comment it.')]
def y3():
    ty=clip('7.43.08 AM',(0,260,576,576),(900,900));O=['Uploaded to a server','Shared with advertisers','It stays on my device']
    def q(im,t,T,d):
        y=headline(im,t,'I check a file in Solus. Where does it go?',first=True,s=84,hl=('Where',));p=ty(t).resize((640,640),Image.BILINEAR);place(im,p,t,y,zoom=.1,dur=5,w=640,pop=False);buttons(im,t+.1,O,y+665,T=T,h=110)
        if t>.8:ring(im,max(.001,4.8-t),4,x=860,y=y+90)
    def a(im,t,T,d):
        y=headline(im,t,'C. The check runs right in your browser.',first=True,s=88,hl=('C',));buttons(im,1,O,y+20,ans=2);stamp(im,t-.2,'NO UPLOAD',GRN,y=y+640);return flash(shake(im,t),t)
    return [(4.8,q,count(4,.8)),(2.8,a,[(0,'hit')]),cards(THREE,'Three checks. All on your device.',hl=('device',)),end('Did you guess C? Be honest.')]
N={'y1-glasses-code':y1,'y2-read-backwards':y2,'y3-where-files-go':y3}
if __name__=='__main__':
    for i,(k,f) in enumerate(N.items()):
        if any(k.startswith(a) for a in sys.argv[2:]):render(k,f(),seed=i+11)
