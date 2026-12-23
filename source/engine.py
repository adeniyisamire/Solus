import subprocess,math,sys,wave,random
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from functools import lru_cache
import json
I='/usr/share/fonts/opentype/inter/';W,H,FPS,SR=1080,1920,30,44100
F=lru_cache(None)(lambda n,s:ImageFont.truetype(I+n+'.otf',s))
MONO=lru_cache(None)(lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf',s))
BG=(7,8,11);CREAM=(248,243,234);OR=(255,121,67);MUT=(165,165,172);GRN=(92,220,150);RED=(255,96,96);CARD=(20,23,32);INK=(28,28,32)
clamp=lambda x:max(0.,min(1.,x));ease=lambda x:1-(1-clamp(x))**3
def back(x):
    x=clamp(x);return 1+2.2*(x-1)**3+1.2*(x-1)**2
def wrap(t,f,w):
    out=[]
    for para in t.split('\n'):
        l=''
        for x in para.split():
            if f.getlength((l+' '+x).strip())<=w:l=(l+' '+x).strip()
            else:out.append(l);l=x
        out.append(l)
    return out
def rr(d,b,r,**k):d.rounded_rectangle(b,r,**k)
@lru_cache(None)
def word(t,s,c):
    f=F('InterDisplay-ExtraBold',s);im=Image.new('RGBA',(int(f.getlength(t))+12,int(s*1.35)),(0,0,0,0));ImageDraw.Draw(im).text((4,2),t,font=f,fill=c);return im
def headline(im,t,text,y=250,s=88,first=False,hl=()):
    """words pop in one after another; returns bottom y"""
    f=F('InterDisplay-ExtraBold',s);sp=f.getlength(' ');k=0
    for l in wrap(text,f,900):
        x=90
        for w in l.split():
            a=1 if first else ease((t-.05*k)/.22);c=OR if w.strip('.,?!:"') in hl else CREAM;g=word(w,s,c)
            if a>0:
                if a<1:g=g.copy();g.putalpha(g.getchannel('A').point(lambda v:int(v*a)))
                im.paste(g,(int(x),int(y+(1-a)*46)),g)
            x+=f.getlength(w)+sp;k+=1
        y+=int(s*1.14)
    return y+26
@lru_cache(None)
def pan(src,w):
    p=Image.open(src).convert('RGB');return p.resize((w,round(p.height*w/p.width)),Image.LANCZOS)
@lru_cache(None)
def mask(w,h,r=34):
    m=Image.new('L',(w,h),0);ImageDraw.Draw(m).rounded_rectangle((0,0,w-1,h-1),r,fill=255);return m
def place(im,src,t,y,h=None,off=0,zoom=.05,dur=4,w=900,pop=True):
    p=src if isinstance(src,Image.Image) else pan(src,w);h=min(h or p.height,p.height-off);z=1+zoom*clamp(t/dur)
    cw,ch=w/z,h/z;c=p.resize((w,h),Image.BILINEAR,box=((w-cw)/2,off+(h-ch)/2,(w+cw)/2,off+(h+ch)/2))
    s=.86+.14*back(t/.3) if pop else 1
    if abs(s-1)>.004:c=c.resize((int(w*s),int(h*s)),Image.BILINEAR)
    im.paste(c,(W//2-c.width//2,int(y+h/2-c.height/2)),mask(*c.size));return y+h
def bg(T):
    im=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(im)
    for r,c,n,sp in((560,(26,34,58),40,.10),(720,(52,38,22),52,-.07),(880,(20,46,36),64,.05)):
        for k in range(n):
            a=2*math.pi*k/n+T*sp;x=W/2+r*math.cos(a);y=960+r*math.sin(a);d.ellipse((x-5,y-5,x+5,y+5),fill=c)
    return im
def chrome(im,p):
    d=ImageDraw.Draw(im);rr(d,(90,150,990,160),5,fill=(44,47,56));rr(d,(90,150,90+max(10,900*p),160),5,fill=OR)
    d.rectangle((90,192,110,212),fill=OR);d.text((124,183),'Solus',font=F('Inter-SemiBold',32),fill=CREAM);d.text((990,186),'adeniyisamire.github.io/Solus',font=F('Inter-Medium',26),fill=MUT,anchor='ra')
def ring(im,left,total,x=540,y=1440,r=74):
    d=ImageDraw.Draw(im);k=max(1,math.ceil(left));fr=left%1 or 1;R=r+int(10*(fr>.85))
    d.ellipse((x-R,y-R,x+R,y+R),fill=CARD);d.arc((x-R,y-R,x+R,y+R),-90,-90+360*left/total,fill=OR,width=14);d.text((x,y),str(k),font=F('InterDisplay-ExtraBold',int(82+18*max(0,fr-.7))),fill=CREAM,anchor='mm')
def buttons(im,t,opts,y,ans=None,T=0,h=118):
    """opts list; ans index once revealed. two short options sit side by side"""
    d=ImageDraw.Draw(im);two=len(opts)==2
    for i,o in enumerate(opts):
        a=back((t-.1-.08*i)/.3) if ans is None else 1
        if a<=0:continue
        if two:x0,x1,yy=90+i*460,530+i*460,y
        else:x0,x1,yy=90,990,y+i*(h+18)
        g=0 if ans is not None else 4*math.sin(T*5+i*1.6);cx=(x0+x1)/2;hw=(x1-x0)/2*a+g;hh=h/2*a+g/2
        good=ans==i;fill=CARD;ol=(84,90,108);tc=CREAM
        if ans is not None:
            fill,ol,tc=((24,84,54),GRN,CREAM) if good else ((13,14,18),(38,40,48),(105,105,112))
        rr(d,(cx-hw,yy+h/2-hh,cx+hw,yy+h/2+hh),30,fill=fill,outline=ol,width=4)
        if a>.6:
            f=F('Inter-Bold',50 if two else 42)
            if two:d.text((cx,yy+h/2),o,font=f,fill=tc,anchor='mm')
            else:
                d.text((x0+36,yy+h/2),'ABCD'[i],font=f,fill=OR if ans is None else tc,anchor='lm');d.text((x0+96,yy+h/2),o,font=f,fill=tc,anchor='lm')
def stamp(im,t,text,col,y=900,rot=-7):
    if t<0:return
    f=F('InterDisplay-ExtraBold',118);w=int(f.getlength(text))+90;s=Image.new('RGBA',(w,190),(0,0,0,0));d=ImageDraw.Draw(s);rr(d,(4,4,w-5,185),26,fill=BG+(235,),outline=col,width=10);d.text((w/2,95),text,font=f,fill=col,anchor='mm')
    k=1+1.1*(1-ease(t/.16));s=s.resize((int(w*k),int(190*k)),Image.BILINEAR).rotate(rot,expand=True,resample=Image.BILINEAR);im.paste(s,(540-s.width//2,y-s.height//2),s)
def flash(im,t):
    if 0<=t<.16:return Image.blend(im,Image.new('RGB',(W,H),(255,236,220)),.75*(1-t/.16))
    return im
def shake(im,t,a=16):
    if 0<=t<.3:
        k=a*(1-t/.3);n=Image.new('RGB',(W,H),BG);n.paste(im,(int(k*math.sin(t*90)),int(k*math.cos(t*70))));return n
    return im
def endcard(im,t,q):
    d=ImageDraw.Draw(im)
    for r,c,n,sp in((120,(134,170,255),40,1.1),(165,(255,190,120),54,-.8),(210,(130,225,175),68,.6)):
        for k in range(n):
            a=2*math.pi*k/n+t*sp;x=540+r*ease(t/.5)*math.cos(a);y=480+r*ease(t/.5)*math.sin(a);z=5 if k%3==0 else 3;d.ellipse((x-z,y-z,x+z,y+z),fill=c)
    d.ellipse((518,458,562,502),fill=OR);y=770
    f=F('InterDisplay-ExtraBold',80)
    for l in wrap(q,f,900):d.text((540,y),l,font=f,fill=CREAM,anchor='ma');y+=92
    y+=36;p=8*math.sin(t*6);rr(d,(110-p,y-p/2,970+p,y+122+p/2),61,fill=OR);d.text((540,y+61),'adeniyisamire.github.io/Solus',font=F('Inter-Bold',50),fill=(20,12,8),anchor='mm')
    d.text((540,y+165),'Free. No account. Runs on your device.',font=F('Inter-Medium',38),fill=CREAM,anchor='ma');d.text((540,y+228),'Public beta. Created by Samuel Adeniyi.',font=F('Inter-Regular',33),fill=MUT,anchor='ma')
def audio(T,cues,path,seed=1):
    n=int(T*SR);a=np.zeros(n);R=np.random.default_rng(seed);t=np.arange(n)/SR;bpm=112;b=60/bpm;roots=[55,65.41,49,58.27] if seed%2 else [58.27,49,55,43.65]
    def add(at,s,g):
        i=int(at*SR)
        if i<n:s=s[:n-i];a[i:i+len(s)]+=g*s
    u=np.arange(int(.3*SR))/SR;kick=np.sin(2*np.pi*(48*u+5*(1-np.exp(-u*32))))*np.exp(-u*12)
    v=np.arange(int(.05*SR))/SR;hat=np.diff(R.normal(size=len(v)+1))*np.exp(-v*90)
    c=np.arange(int(.16*SR))/SR;clap=R.normal(size=len(c))*np.exp(-c*28)
    k=0;q=b/2
    while k*q<T:
        x=k*q;r=roots[int(x/(b*4))%4];w=np.arange(int(q*.92*SR))/SR;bass=np.tanh(2*np.sin(2*np.pi*r*w))*np.exp(-w*5)
        add(x,bass,.26);add(x,hat,.05)
        if k%2==0:add(x,kick,.6)
        if k%4==2:add(x,clap,.10)
        if k%8 in(0,3,6):
            m=np.arange(int(.35*SR))/SR;add(x,(np.sin(2*np.pi*r*8*m)+.5*np.sin(2*np.pi*r*12*m))*np.exp(-m*10),.10)
        k+=1
    for at,ty in cues:
        if ty=='tick':m=np.arange(int(.09*SR))/SR;add(at,np.sin(2*np.pi*1250*m)*np.exp(-m*50),.45)
        if ty=='hit':
            m=np.arange(int(.9*SR))/SR;add(at,np.sin(2*np.pi*(38*m+9*(1-np.exp(-m*14))))*np.exp(-m*4),.95);add(at,R.normal(size=len(m))*np.exp(-m*16),.22)
            for j,fq in enumerate((659.25,830.6,987.8)):add(at+.05+j*.07,np.sin(2*np.pi*fq*m)*np.exp(-m*6),.2)
        if ty=='whoosh':
            m=np.arange(int(.32*SR))/SR;z=np.convolve(R.normal(size=len(m)),np.ones(9)/9,'same');add(at-.12 if at>.12 else 0,z*np.sin(np.pi*m/.32)**2,.32)
    a*=np.minimum(1,(T-t)/.7);a=np.tanh(a*1.15);a=a/np.abs(a).max()*.8
    with wave.open(path,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((a*32767).astype('<i2').tobytes())
def render(name,scenes,seed=1,out='out2'):
    """scenes: (dur, fn(im,t,T,dur)->im|None, cues[(t,type)])"""
    T=sum(s[0] for s in scenes);cues=[];x=0
    for i,(d,f,c) in enumerate(scenes):
        if i:cues.append((x,'whoosh'))
        cues+=[(x+a,b) for a,b in c];x+=d
    audio(T,cues,f'/tmp/{name}.wav',seed)
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-i',f'/tmp/{name}.wav','-c:v','libx264','-threads','1','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ac','2','-shortest','-movflags','+faststart',f'{out}/{name}.mp4'],stdin=subprocess.PIPE)
    x=0;N=round(T*FPS);i=0
    for k in range(N):
        g=k/FPS
        while i<len(scenes)-1 and g>=x+scenes[i][0]-1e-6:x+=scenes[i][0];i+=1
        im=bg(g);r=scenes[i][1](im,g-x,g,scenes[i][0]);im=r or im;chrome(im,(k+1)/N);ff.stdin.write(im.tobytes())
    ff.stdin.close();ff.wait();print(name,round(T,1),flush=True)
