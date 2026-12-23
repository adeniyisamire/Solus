"""Research-topic ads from the founders' clips. Usage: vids3.py <clip folder> <name prefixes>"""
from vids2 import *
def note(name,vf,size,ss,dur):
    b=subprocess.run(['ffmpeg','-loglevel','error','-i',f'{D}/WhatsApp Video 2026-12-23 at {name}.mp4','-an','-vf',f'fps=30,trim=start_frame={ss}:end_frame={ss+dur},transpose=2,{vf},scale={size[0]}:{size[1]}:flags=lanczos,eq=gamma=1.15','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    n=size[0]*size[1]*3;fr=[Image.frombuffer('RGB',size,b[i:i+n],'raw','RGB',0,1) for i in range(0,len(b)-n+1,n)];assert fr
    return lambda t:fr[int(max(0,t)*30)%len(fr)]
LAB=lambda title,hl:cards(THREE,title,s=80,hl=hl)
def z1():
    talk=clip('7.43.15 AM',(300,40,420,420),(900,900));lips=clip('7.43.15 AM',(425,115,180,120),(900,600))
    lens=clip('7.43.06 AM (1)',(385,190,250,140),(900,504),ss=1);nt=note('7.43.04 AM (1)','crop=700:470:120:50',(900,604),22,10)
    def q(im,t,T,d):
        y=headline(im,t,'Mic off. Screen out of shot. What can this video still give away?',first=True,s=78,hl=('still',));show(im,talk,t,y,.12,5);stamp(im,t-.7,'MUTED',RED,y=y+800)
        if t>1.2:ring(im,max(.001,4.2-t),3,x=870,y=y+90)
    def way(txt,c,h,hl):return (2.6,lambda im,t,T,d:(show(im,c,t,headline(im,t,txt,s=90,hl=hl)+20,.1,2.6),flash(im,t))[1],[(0,'hit')])
    return [(4.2,q,[(.7,'hit')]+count(3,1.2)),way('1. A code in your glasses.',lens,504,('1','code')),way('2. A note in the room.',nt,604,('2','note')),way('3. Your lips. AI can guess some of the words.',lips,600,('3','lips')),LAB("That's our research. The beta checks these today:",('research',)),end('Which one surprised you? 1, 2 or 3?')]
def z2():
    blur=note('7.43.03 AM (2)','crop=900:576:0:0',(900,576),23,5);last=note('7.43.04 AM (1)','crop=700:470:120:50',(900,604),26,1)
    def q(im,t,T,d):
        y=headline(im,t,'What does this note say? 4 seconds.',first=True,s=92,hl=('note','4'));k=t*12%8;place(im,blur((k if k<=4 else 8-k)/30+.001),t,y,zoom=.05,dur=5,pop=False)
        if t>.6:ring(im,max(.001,4.6-t),4,y=y+720)
    def a(im,t,T,d):
        y=headline(im,t,'X4Q7. One sharp frame gave it away.',first=True,s=92,hl=('X4Q7',));show(im,last,0,y+10,0,3);return flash(shake(im,t),t)
    def tip(im,t,T,d):
        y=headline(im,t,'Before you post a video, pause it and check:',s=84,hl=('pause',))+10;dr=ImageDraw.Draw(im)
        for i,x in enumerate(('Notes and whiteboards','Screens and glasses','Mail and ID cards')):
            e=back((t-.3-.45*i)/.3)
            if e>0:
                yy=y+i*200+(1-e)*60;rr(dr,(90,yy,990,yy+165),34,fill=CARD,outline=OR,width=4);dr.text((540,yy+82),x,font=F('InterDisplay-Bold',56),fill=CREAM,anchor='mm')
    return [(4.6,q,count(4,.6)),(2.8,a,[(0,'hit')]),(3.6,tip,[(.3,'tick'),(.75,'tick'),(1.2,'tick')]),LAB("Solus doesn't check video for this. It checks these:",("doesn't",)),end('Did you read it in time?')]
if __name__=='__main__':
    for i,(k,f) in enumerate({'z1-three-ways':z1,'z2-sticky-note':z2}.items()):
        if any(k.startswith(a) for a in sys.argv[2:]):render(k,f(),seed=i+21)
