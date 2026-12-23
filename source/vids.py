import sys,hashlib
from engine import *
FACE='/home/user/solus/assets/samples/demo_synthetic_face.jpg'
def count(n,at=.6):return [(at+i,'tick') for i in range(n)]
def end(q):return (3.4,lambda im,t,T,d:endcard(im,t,q),[(0,'hit')])
def say(text,src,dur=3,off=0,h=1010,hl=(),st=None,s=84):
    def f(im,t,T,d):
        y=headline(im,t,text,s=s,hl=hl);place(im,src,t-.05,y,min(h,1500-y),off=off,dur=d)
        if st:stamp(im,t-.5,st[0],st[1],y=st[2])
        return shake(im,t-.5,9) if st else None
    return (dur,f,[(.5,'hit')] if st else [])
# ---------- 1 real or AI
def v1():
    def q(im,t,T,d):
        y=headline(im,t,'Real person or AI?',first=True,s=100,hl=('AI',));place(im,FACE,t+.3,y,860,zoom=.12,dur=d,pop=False);buttons(im,t+.4,['REAL','AI'],1290,T=T)
        if t>.6:ring(im,max(.001,3.6-t),3,y=1270-90,x=880)
    def a(im,t,T,d):
        y=headline(im,t,"AI. This person doesn't exist.",first=True,s=92,hl=('AI',));place(im,FACE,1,y,800,zoom=0,pop=False);buttons(im,1,['REAL','AI'],1330,ans=1);stamp(im,t,'AI MADE',RED,y=1080);return flash(shake(im,t),t)
    return [(3.6,q,count(3)),(2.4,a,[(0,'hit')]),say('Here is how you can check a face like this.','p/a_ui.png',2.8,off=420),say('The AI model flagged it.','p/a_verdict.png',2.8,st=('FLAGGED',RED,1130)),say('Four other checks saw nothing odd. You get both answers.','p/a_sig.png',3.4,off=0,s=76),end('Did it fool you? Comment REAL or AI.')]
# ---------- 2 spot the change
def inv(acct,mark=None,t=0):
    im=Image.new('RGB',(900,470),(246,242,234));d=ImageDraw.Draw(im);f=F('Inter-Regular',36)
    for i,l in enumerate(['SAMPLE INVOICE 1042','Website design work','Amount due: $100.00',None,'Due: January 15']):
        yy=40+i*80
        if l:d.text((50,yy),l,font=F('Inter-Bold',42) if i==0 else f,fill=INK);continue
        d.text((50,yy),'Pay to account: ',font=f,fill=INK);x=50+f.getlength('Pay to account: ');m=MONO(38)
        if mark is not None:
            x0=x+m.getlength(acct[:mark]);r=6+6*math.sin(t*9);rr(d,(x0-3-r*.4,yy-8-r,x0+m.getlength("0")+3+r*.4,yy+50+r),12,outline=(225,50,40),width=7)
        d.text((x,yy-2),acct,font=m,fill=INK)
    return im
A1,A2='4471 0928 8830','4471 0926 8830'
def v2():
    def two(im,t,y,mk=None):
        d=ImageDraw.Draw(im)
        for i,(l,a) in enumerate((('ORIGINAL',A1),('COPY',A2))):
            yy=y+i*530;d.text((90,yy),l,font=F('Inter-Bold',30),fill=OR if i else MUT);place(im,inv(a,mk,t),9,yy+44,zoom=0,pop=False)
    def q(im,t,T,d):
        y=headline(im,t,'Spot the difference. 5 seconds.',first=True,s=92,hl=('5',));two(im,t,y)
        if t>.5:ring(im,max(.001,5.5-t),5,x=880,y=y+500)
    def a(im,t,T,d):
        y=headline(im,t,'One digit. The money goes somewhere else.',first=True,s=80,hl=('digit',));two(im,t,y,8);return flash(shake(im,t),t)
    return [(5.5,q,count(5,.5)),(3,a,[(0,'hit')]),say('The original was signed in Solus, so it checks out.','p/q_ok.png',2.8,s=78),say('The copy? Caught.','p/q_bad.png',3.4,st=('NO MATCH',RED,1230),s=96),end('How fast did you spot it? Be honest.')]
# ---------- 3 which will it answer
def v3():
    O=['One overall trust score','Who made this?','Is this video real?','Why was this flagged?']
    def q(im,t,T,d):
        y=headline(im,t,'This app refuses 3 of these questions. Which one gets an answer?',first=True,s=78,hl=('refuses',));buttons(im,t+.35,O,y+20,T=T)
        if t>1:ring(im,max(.001,5-t),4,y=1370)
    def no(n,src,txt):return (1.7,lambda im,t,T,d:(lambda y:(place(im,src,t+.2,y,1000),stamp(im,t-.3,'REFUSED',RED,y=1200),shake(im,t-.3,9))[-1])(headline(im,t,txt,s=88)),[(.3,'hit')])
    def a(im,t,T,d):
        y=headline(im,t,'It answers D. Why was this flagged?',first=True,s=88,hl=('D',));buttons(im,1,O,y+20,ans=3);return flash(shake(im,t),t)
    return [(5,q,count(4,1)),no('A','p/d_score.png','A. One trust score?'),no('B','p/d_who.png','B. Who made this?'),no('C','p/d_real.png','C. Is this real?'),(2,a,[(0,'hit')]),say('Because that one, the evidence can answer.','p/d_why.png',3.2,s=84),end('What would you ask it? Comment below.')]
# ---------- 4 find the pattern
LL=sorted((json.loads(l) for l in open('/home/user/solus/data/logs_sample.jsonl')),key=lambda j:j['timestamp']);k0=[k for k,j in enumerate(LL) if j['event_id']=='EVT-000829'][0];LL=LL[k0-4:k0+9]
def logimg(hl=False,t=0):
    im=Image.new('RGB',(900,900),(13,15,20));d=ImageDraw.Draw(im);f=MONO(27)
    for i,j in enumerate(LL):
        y=32+i*66;hit=j.get('ip')=='192.0.2.80';on=hl and hit and t>i*.05
        if on:rr(d,(16,y-10,884,y+44),10,fill=(92,26,30))
        c=(255,205,205) if on else ((80,86,92) if hl else (160,212,184))
        d.text((32,y),f"{j['timestamp'][11:19]}  {j['event_type'].replace('auth_',''):<8} {j['user']}  {j.get('ip','')}",font=f,fill=c)
    return im
def v4():
    def q(im,t,T,d):
        y=headline(im,t,'Something is wrong in this login log. Find it.',first=True,s=84,hl=('wrong',));place(im,logimg(),9,y,zoom=0,pop=False)
        if t>.6:ring(im,max(.001,5.6-t),5,x=880,y=y+900)
    def a(im,t,T,d):
        y=headline(im,t,'Six failed logins. One address.',first=True,s=92,hl=('One',));place(im,logimg(True,t),9,y,zoom=0,pop=False);return flash(shake(im,t),t)
    return [(5.6,q,count(5)),(3,a,[(0,'hit')]),say('Solus raised an alert at the fifth one.','p/c_alert2.png',3.2,st=('ALERT',RED,1290),s=86),say('It never calls it an attack. A person decides.','p/c_conf.png',3,s=84),end('Did you find it in time?')]
# ---------- 5 airplane mode
def v5():
    def phone(im,t,y,on):
        d=ImageDraw.Draw(im);rr(d,(230,y,850,y+720),70,fill=CARD,outline=(70,76,92),width=6);d.text((540,y+130),'Airplane mode',font=F('Inter-Bold',56),fill=CREAM,anchor='mm')
        c=OR if on>.5 else (70,74,86);rr(d,(400,y+230,680,y+360),65,fill=c);x=465+150*on;d.ellipse((x-52,y+243,x+52,y+347),fill=CREAM)
        for i in range(4):
            h=30+i*30;col=(52,56,66) if on>.5 else GRN;rr(d,(420+i*66,y+590-h,462+i*66,y+590),8,fill=col)
        if on>.5:d.line((400,y+610,700,y+450),fill=RED,width=12);
        d.text((540,y+655),'No connection' if on>.5 else 'Connected',font=F('Inter-Medium',36),fill=MUT,anchor='mm')
    def q(im,t,T,d):
        y=headline(im,t,'Internet off. Can an AI check still run?',first=True,s=90,hl=('off',));phone(im,t,y,ease((t-.5)/.25));buttons(im,t-.4,['YES','NO'],1370,T=T)
        if t>1:ring(im,max(.001,4-t),3,x=880,y=y+90)
    def a(im,t,T,d):
        y=headline(im,t,'Yes. We cut the connection and ran it.',first=True,s=88,hl=('Yes',));place(im,'p/o_verdict.png',9,y,zoom=0,pop=False);stamp(im,t,'OFFLINE',GRN,y=1130);return flash(shake(im,t),t)
    def how(im,t,T,d):
        y=headline(im,t,'Set it up once:',s=96)+10;dr=ImageDraw.Draw(im)
        for i,(x,s) in enumerate((('Open Solus','in your browser, while online'),('Save the AI pack','one button, about 38 MB'),('Go offline','the AI runs on your device'))):
            e=back((t-.25-.45*i)/.3)
            if e<=0:continue
            yy=y+i*250+(1-e)*60;rr(dr,(90,yy,990,yy+215),34,fill=CARD,outline=(70,76,92),width=3);dr.ellipse((125,yy+58,225,yy+158),fill=OR);dr.text((175,yy+108),str(i+1),font=F('InterDisplay-ExtraBold',62),fill=INK,anchor='mm');dr.text((260,yy+48),x,font=F('InterDisplay-Bold',56),fill=CREAM);dr.text((260,yy+126),s,font=F('Inter-Regular',38),fill=MUT)
    return [(4,q,[(.5,'tick')]+count(3,1)),(3,a,[(0,'hit')]),(3.6,how,[(.25,'tick'),(.7,'tick'),(1.15,'tick')]),end('Try it on your next flight.')]
# ---------- 6 fingerprint
def v6():
    h=[hashlib.sha256(x.encode()).hexdigest() for x in('Meet me at 7','Meet me at 8')];n=sum(a!=b for a,b in zip(*h));O=['1 character','About half','Almost all of it']
    def msg(im,y,x,hx,cmpx=None,p=1):
        d=ImageDraw.Draw(im);rr(d,(90,y,990,y+390),34,fill=CARD,outline=(70,76,92),width=3);d.text((130,y+34),x[:-1],font=F('InterDisplay-Bold',58),fill=CREAM);d.text((130+F('InterDisplay-Bold',58).getlength(x[:-1]),y+34),x[-1],font=F('InterDisplay-Bold',58),fill=OR)
        for i,c in enumerate(hx):
            if i/64>p:break
            col=MUT if cmpx is None else (RED if c!=cmpx[i] else GRN);d.text((130+(i%16)*51,y+136+(i//16)*58),c,font=MONO(44),fill=col)
    def q(im,t,T,d):
        y=headline(im,t,'Every file has a fingerprint. Change 7 to 8. How much of it changes?',first=True,s=74,hl=('7','8'));msg(im,y,'Meet me at 7',h[0],p=ease(t/.9)+.02);buttons(im,t-.5,O,y+420,T=T)
        if t>1.4:ring(im,max(.001,5.4-t),4,x=880,y=y+65,r=54)
    def a(im,t,T,d):
        y=headline(im,t,f'{n} of 64 characters changed.',first=True,s=92,hl=(str(n),));msg(im,y,'Meet me at 7',h[0]);msg(im,y+420,'Meet me at 8',h[1],h[0],p=ease(t/.8)+.02);return flash(shake(im,t),t)
    return [(5.4,q,count(4,1.4)),(3.6,a,[(0,'hit')]),say('So even a tiny edit shows up right away.','p/q_bad.png',3.2,st=('NO MATCH',RED,1230),s=88),end('Did you guess right?')]
# ---------- 7 you decide
def v7():
    def q(im,t,T,d):
        y=headline(im,t,"You're on duty. This alert just came in.",first=True,s=88,hl=('alert',));place(im,'p/c_alert1.png',t+.1,y,1010,zoom=.06,dur=d);return shake(im,t,10)
    def c(im,t,T,d):
        y=headline(im,t,'Someone got admin rights at 2:22 PM. Your call?',s=84,hl=('admin',));buttons(im,t,['CONFIRM','DISMISS'],y+10,T=T);place(im,'p/c_alert1.png',9,y+170,690,zoom=0,pop=False)
        if t>.8:ring(im,max(.001,4.8-t),4,y=1470)
    def tip(im,t,T,d):
        y=headline(im,t,'Trick question. First, ask:',s=94,hl=('Trick',))+10;dr=ImageDraw.Draw(im)
        for i,x in enumerate(('Was this change approved?','Who owns this system?','Is the log saved?')):
            e=back((t-.3-.5*i)/.3)
            if e>0:
                yy=y+i*200+(1-e)*60;rr(dr,(90,yy,990,yy+165),34,fill=CARD,outline=OR,width=4);dr.text((540,yy+82),x,font=F('InterDisplay-Bold',56),fill=CREAM,anchor='mm')
    return [(2.6,q,[(0,'hit')]),(4.8,c,count(4,.8)),(3.6,tip,[(.3,'tick'),(.8,'tick'),(1.3,'tick')]),say('Solus shows the evidence. The decision stays with you.','p/c_conf.png',3,s=80),end('Confirm or dismiss? Comment your call.')]
# ---------- 8 valid = true?
def v8():
    def q(im,t,T,d):
        y=headline(im,t,'This file has a valid signature. So is it true?',first=True,s=90,hl=('true',));place(im,'p/q_ok.png',t+.2,y,790,zoom=.06,dur=d);buttons(im,t-.2,['YES','NO'],1370,T=T)
        if t>1:ring(im,max(.001,4-t),3,x=880,y=y+20)
    def a(im,t,T,d):
        y=headline(im,t,'No. And most people get this wrong.' if 0 else "No. A signed lie is still a lie.",first=True,s=96,hl=('No',));buttons(im,1,['YES','NO'],y+20,ans=1);stamp(im,t,'NOT PROOF',RED,y=y+420);return flash(shake(im,t),t)
    def m(im,t,T,d):
        y=headline(im,t,'What a valid signature tells you:',s=88)+10;dr=ImageDraw.Draw(im)
        for i,(x,ok) in enumerate((("The file hasn't changed",1),('Which key signed it',1),("Who that person is",0),("That it's true",0))):
            e=back((t-.3-.4*i)/.3)
            if e>0:
                yy=y+i*180+(1-e)*60;rr(dr,(90,yy,990,yy+150),34,fill=CARD,outline=GRN if ok else RED,width=4);dr.text((130,yy+75),'YES' if ok else 'NO',font=F('InterDisplay-ExtraBold',50),fill=GRN if ok else RED,anchor='lm');dr.text((280,yy+75),x,font=F('InterDisplay-Bold',50),fill=CREAM,anchor='lm')
    return [(4,q,count(3,1)),(2.2,a,[(0,'hit')]),(4.2,m,[(.3,'tick'),(.7,'tick'),(1.1,'tick'),(1.5,'tick')]),end('What did you guess? Yes or no?')]
N=dict(zip(['x1-real-or-ai','x2-spot-the-change','x3-which-question','x4-find-the-pattern','x5-airplane','x6-fingerprint','x7-your-call','x8-signed-lie'],[v1,v2,v3,v4,v5,v6,v7,v8]))
if __name__=='__main__':
    for i,(k,f) in enumerate(N.items()):
        if any(k.startswith(a) for a in sys.argv[1:]):render(k,f(),seed=i+1)
