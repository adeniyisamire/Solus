from vids import *
def still(name,fn,i,t):
    sc=fn()[i];im=bg(1.0);im=sc[1](im,t,1.0,sc[0]) or im;d=ImageDraw.Draw(im);d.rectangle((90,192,110,212),fill=OR);d.text((124,183),'Solus',font=F('Inter-SemiBold',32),fill=CREAM);d.text((990,186),'adeniyisamire.github.io/Solus',font=F('Inter-Medium',26),fill=MUT,anchor='ra')
    im.crop((0,150,1080,1500)).save(f'out2/{name}.jpg',quality=92)
for n,f,i,t in(('q1',v1,0,.55),('q1a',v1,1,.6),('q2',v2,0,.45),('q2a',v2,1,.6),('q3',v3,0,.95),('q4',v4,0,.55),('q4a',v4,1,.9),('q5',v5,0,.95),('q8',v8,0,.95),('qend',lambda:[end('How many did you get? Comment your score.')],0,1)):still(n,f,i,t)
