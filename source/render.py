import subprocess,sys,wave,math
import numpy as np
from PIL import Image,ImageDraw,ImageFont
I='/usr/share/fonts/opentype/inter/'
F=lambda n,s:ImageFont.truetype(I+n+'.otf',s)
BG=(7,8,11);CREAM=(246,241,232);OR=(255,121,67);MUT=(160,160,165)
W=1080;FPS=30
def wrap(d,t,f,w):
    out=[]
    for para in t.split('\n'):
        l=''
        for x in para.split():
            if d.textlength((l+' '+x).strip(),font=f)<=w:l=(l+' '+x).strip()
            else:out.append(l);l=x
        out.append(l)
    return out
def orbit(d,cx,cy,s=1):
    for r,c,n in((150,(134,170,255),44),(205,(255,190,120),60),(260,(130,225,175),76)):
        for k in range(n):
            a=2*math.pi*k/n;q=(3.2 if k%3 else 5)*s;x=cx+r*s*math.cos(a);y=cy+r*s*math.sin(a);d.ellipse((x-q,y-q,x+q,y+q),fill=c)
    q=20*s;d.ellipse((cx-q,cy-q,cx+q,cy+q),fill=OR)
def base(H,cap,top,capsize=74,foot=True,fy=None):
    im=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(im)
    d.rectangle((90,top,110,top+20),fill=OR);d.text((126,top-9),'Solus',font=F('Inter-SemiBold',34),fill=CREAM)
    d.text((230,top-3),'free public beta',font=F('Inter-Regular',27),fill=MUT)
    f=F('InterDisplay-Bold',capsize);y=top+58
    for l in wrap(d,cap,f,880):d.text((90,y),l,font=f,fill=CREAM);y+=int(capsize*1.14)
    if foot:d.text((90,fy or H-70),'adeniyisamire.github.io/Solus',font=F('Inter-Medium',32),fill=OR)
    return im,y+34
def panel(src,w):
    p=(src if isinstance(src,Image.Image) else Image.open(src)).convert('RGB');return p.resize((w,round(p.height*w/p.width)),Image.LANCZOS)
def mask(w,h):
    m=Image.new('L',(w,h),0);ImageDraw.Draw(m).rounded_rectangle((0,0,w-1,h-1),28,fill=255);return m
def end(H,line='Try it free in your browser.'):
    im=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(im);orbit(d,W//2,int(H*.29))
    y=int(H*.29)+330
    for t,f,c,g in((line,F('InterDisplay-Bold',72),CREAM,110),('adeniyisamire.github.io/Solus',F('Inter-SemiBold',50),OR,100),('No account. Files stay on your device.',F('Inter-Regular',38),CREAM,70),('Public beta. Created by Samuel Adeniyi.',F('Inter-Regular',34),MUT,60)):
        for l in wrap(d,t,f,900):d.text((W/2,y),l,font=f,fill=c,anchor='ma');y+=int(f.size*1.15)
        y+=g-int(f.size*1.15)+10
    return im
def doc(amount,hl=False):
    im=Image.new('RGB',(900,760),(244,240,232));d=ImageDraw.Draw(im);k=(30,30,34)
    d.text((70,70),'SAMPLE INVOICE 1042',font=F('Inter-Bold',50),fill=k);d.text((70,170),'Website design work',font=F('Inter-Regular',40),fill=k)
    d.line((70,260,830,260),fill=(180,175,165),width=3);d.text((70,330),'Amount due',font=F('Inter-Regular',40),fill=k)
    if hl:d.rounded_rectangle((60,395,575,535),18,fill=(255,205,180))
    d.text((70,400),amount,font=F('InterDisplay-Bold',110),fill=k);d.text((70,610),'Pay to: Sample Studio',font=F('Inter-Regular',40),fill=k);return im
def logs():
    im=Image.new('RGB',(900,980),(13,15,20));d=ImageDraw.Draw(im);import json
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',25);y=36
    for l in list(open('/home/user/solus/data/logs_sample.jsonl'))[:23]:
        j=json.loads(l);d.text((30,y),f"{j['timestamp'][5:16]}  {j['event_type'][:14]:<14}  {j['user']:<7} {j.get('ip','')}",font=f,fill=(150,205,175));y+=40
    return im
def video(name,scenes,H=1920):
    n0=[];ims=[]
    for s in scenes:
        if s[0]=='end':ims.append((end(H),None,None,None));n0.append(int(s[1]*FPS));continue
        cap,src,dur,pan=s;b,y=base(H,cap,190,fy=1575);p=panel(src,900);h=min(p.height,1540-y);ims.append((b,p,(y,h),pan));n0.append(int(dur*FPS))
    def fr(i,k):
        b,p,g,pan=ims[i]
        if p is None:return b
        y,h=g;im=b.copy();t=min(1,max(0,(k/n0[i]-.22)/.6));t=t*t*(3-2*t);o=int(min(pan,p.height-h)*t) if pan else 0
        im.paste(p.crop((0,o,900,o+h)),(90,y),mask(900,h));return im
    T=sum(n0)/FPS;sr=44100;t=np.arange(int(T*sr))/sr;a=np.zeros_like(t)
    ch=[(110,220,277.18,329.63),(92.5,185,220,277.18),(73.42,146.83,220,293.66),(82.41,164.81,246.94,329.63)]
    for q in range(int(T/4)+1):
        m=(t>=q*4)&(t<q*4+4);u=t[m]-q*4;e=np.minimum(1,u/.8)*np.minimum(1,(4-u)/.8)
        a[m]+=sum(np.sin(2*np.pi*f*u)*(.5 if f<120 else .22) for f in ch[q%4])*e
    b=0
    while b<T:
        m=(t>=b)&(t<b+.35);u=t[m]-b;a[m]+=.55*np.sin(2*np.pi*(50*u+4*(1-np.exp(-u*30))))*np.exp(-u*11)
        c=b+.33;m=(t>=c)&(t<c+.25);u=t[m]-c;nn=[659.25,554.37,440,493.88][int(b/.667)%4];a[m]+=.2*np.sin(2*np.pi*nn*u)*np.exp(-u*14);b+=.6667
    a*=np.minimum(1,(T-t)/1.2);a=a/np.abs(a).max()*.6
    with wave.open('/tmp/a.wav','wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((a*32767).astype('<i2').tobytes())
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-i','/tmp/a.wav','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-ac','2','-shortest','-movflags','+faststart',f'out/{name}.mp4'],stdin=subprocess.PIPE)
    for i in range(len(ims)):
        last=None
        for k in range(n0[i]):
            im=fr(i,k)
            if i and k<7:im=Image.blend(fr(i-1,n0[i-1]-1),im,(k+1)/8)
            ff.stdin.write(im.tobytes())
    ff.stdin.close();ff.wait();print(name,T)
def card(name,cap,src,H=1350,size=72,off=0):
    b,y=base(H,cap,80,size);p=panel(src,900);h=min(p.height-off,H-110-y);b.paste(p.crop((0,off,900,off+h)),(90,y),mask(900,h));b.save(f'out/{name}.jpg',quality=92)
face='/home/user/solus/assets/samples/demo_synthetic_face.jpg'
if __name__=='__main__':
    video('v1-face',[("This person doesn't exist.",face,2.6,0),("AI generated this face. We checked it in Solus.",face,2.8,0),("The AI check runs in your browser. Nothing is uploaded.",'p/a_ui.png',3.2,400),("The AI model flagged it.",'p/a_verdict.png',3.2,0),("But four separate signal checks found nothing unusual.",'p/a_sig.png',3.8,300),("So Solus shows both. A result is a reason to look closer, not proof.",'p/a_verdict.png',3.4,0),('end',3.2)])
    video('v2-invoice',[("Watch one character change in this file.",doc('$100.00'),2.6,0),("First, we signed the original in Solus.",'p/b_create.png',3.2,700),("The original checks out.",'p/b_ok.png',2.8,0),("Then $100 became $900.",doc('$900.00',True),2.8,0),("Same file name. Solus caught the change.",'p/b_bad.png',4.0,250),('end',3.2)])
    video('v3-refuse',[("This app is built to say no.",'p/d_score.png',2.4,0),("We asked for one overall trust score. Refused.",'p/d_score.png',3.8,0),("We asked who did it. Refused.",'p/d_who.png',3.6,0),("We asked \"is this real?\" Also refused.",'p/d_real.png',3.8,0),("It only tells you what the evidence shows.",'p/c_alert1.png',3.2,0),('end',3.2)])
    video('v4-logs',[("Something in these logs needs a closer look.",logs(),3.2,0),("67 events. Two alerts.",'p/c_verdict.png',2.8,0),("Someone was given admin rights.",'p/c_alert1.png',3.4,0),("Five accounts failed to log in from one address.",'p/c_alert2.png',3.6,0),("A person makes the final call.",'p/c_conf.png',3.0,0),("Practice on sample logs. They're synthetic and free.",logs(),2.6,0),('end',3.2)])
    card('c1',"This person doesn't exist. Could you tell?",face)
    card('c2',"Check a face image without uploading it.",'p/a_verdict.png')
    card('c3',"See if a file changed after it was signed.",'p/b_bad.png')
    card('c4',"Practice spotting trouble in sample logs.",'p/c_alert2.png')
    card('c5',"Ask for one trust score. Solus says no.",'p/d_score.png')
    end(1350).save('out/c6.jpg',quality=92)
    # text cards
    def text(name,cap,items):
        b,y=base(1350,cap,80,84);d=ImageDraw.Draw(b);y+=20
        for n,(h,s) in enumerate(items):
            d.rounded_rectangle((90,y,990,y+215),28,fill=(15,18,25),outline=(45,48,58),width=2);d.text((130,y+34),h,font=F('InterDisplay-Bold',48),fill=CREAM)
            yy=y+104
            for l in wrap(d,s,F('Inter-Regular',35),820):d.text((130,yy),l,font=F('Inter-Regular',35),fill=MUT);yy+=44
            y+=240
        b.save(f'out/{name}.jpg',quality=92)
    text('s-offline','Turn on airplane mode. It still works.',[('1. Open Solus once','Use your phone or computer browser while online.'),('2. Save the AI pack','Tap one button on the Dashboard. About 38 MB.'),('3. Go offline','Media checks, Trust Cards and log review keep working.')])
    text('s-three','Three things to try in five minutes.',[('1. Check a demo face','Load the sample and run the on-device AI.'),('2. Sign a file, then change it','Solus shows that it no longer matches.'),('3. Review sample logs','Open the alerts and decide what matters.')])
