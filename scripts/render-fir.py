"""Render the evergreen artwork locally. Requires Pillow and NumPy."""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

random.seed(27)
scale = 4
image = Image.new("RGBA", (400*scale, 520*scale))
draw = ImageDraw.Draw(image)

def xy(p):
    return (round(p[0]*scale), round(p[1]*scale))

def line(a, b, color, width=.55):
    draw.line([xy(a), xy(b)], fill=color, width=max(1, round(width*scale)))

def mix(a, b, t):
    return (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)

def needle(a, b, color, width):
    dx, dy = b[0]-a[0], b[1]-a[1]
    length = math.hypot(dx, dy) or 1
    nx, ny = -dy/length*width, dx/length*width
    m = mix(a,b,.34)
    draw.polygon([xy(a), xy((m[0]+nx,m[1]+ny)), xy(b),
                  xy((m[0]-nx*.55,m[1]-ny*.55))], fill=color)

palette = [(20,49,34),(27,62,42),(36,76,48),(48,88,55),
           (61,101,63),(77,115,73),(96,133,88),(119,149,102)]

def spray(a, b, light):
    dx, dy = b[0]-a[0], b[1]-a[1]
    angle = math.atan2(dy, dx)
    length = math.hypot(dx,dy)
    line(a,b,(72,72,42),.65)
    count = max(5, int(length*1.45))
    for n in range(count):
        t = (n+random.random()*.65)/count
        p = mix(a,b,t)
        for side in (-1,1):
            ang = angle+side*random.uniform(.48,1.27)
            size = random.uniform(2.1,5.8)*(1-.38*t)
            shade = max(0,min(7,round(random.gauss(light,1.05))))
            needle(p,(p[0]+math.cos(ang)*size,p[1]+math.sin(ang)*size),
                   palette[shade],random.uniform(.22,.5))
    needle(b,(b[0]+math.cos(angle)*3,b[1]+math.sin(angle)*3),palette[min(7,round(light+1))],.4)

# Tapered trunk, mostly hidden behind the lower branches.
draw.polygon([xy(p) for p in [(195,414),(205,414),(211,490),(189,490)]],fill=(79,57,36))
for i in range(45):
    x=random.uniform(191,208)
    line((x,random.uniform(443,465)),(x+random.uniform(-2,2),random.uniform(468,489)),
         random.choice([(88,66,40),(108,78,47),(57,44,29)]),.6)

# Each whorl has radial branches. Back branches are painted first.
for row in range(23):
    y=470-row*17.6
    radius=min(169,(y-54)*.405)
    if radius<=0:
        continue
    branches=[]
    count=max(5,round(radius/12)+5)
    phase=random.uniform(0,math.tau)
    for j in range(count):
        theta=phase+j*math.tau/count
        r=radius*random.uniform(.87,1.06)
        branches.append((math.sin(theta)*r,math.cos(theta)*r))
    for depth, horizontal in sorted(branches):
        root=(200+random.uniform(-2,2),y-random.uniform(12,23))
        end=(200+horizontal,y+depth*.18-random.uniform(0,8))
        mid=mix(root,end,.53)
        mid=(mid[0],mid[1]+random.uniform(3,9))
        line(root,mid,(66,67,38),1.3)
        line(mid,end,(71,74,42),.85)
        light=3.3+(depth/max(radius,1))*.65-horizontal/350
        for k in range(max(5,int(radius/5)),0,-1):
            t=k/max(5,int(radius/5))
            p=mix(root,end,t)
            p=(p[0],p[1]+math.sin(t*math.pi)*5)
            angle=math.atan2(end[1]-root[1],end[0]-root[0])
            for side in (-1,1):
                ang=angle+side*random.uniform(.45,1.05)
                length=random.uniform(7,17)*(1-.38*t)*min(1,radius/45)
                tip=(p[0]+math.cos(ang)*length,p[1]+math.sin(ang)*length*.72-2)
                spray(p,tip,light+random.uniform(-.6,.7))
        spray(mid,end,light+.4)
spray((200,75),(200,54),4.8)

out=Path(__file__).resolve().parents[1]/"public"/"images"
out.mkdir(parents=True,exist_ok=True)
image=image.resize((1200,1560),Image.Resampling.LANCZOS)
import numpy as np
pixels=np.array(image)
yy,xx=np.mgrid[0:image.height,0:image.width].astype(float)/3
radius=np.maximum(8,(yy-52)*.42)
side=np.clip((xx-200)/radius,-1,1)
# Shade the spaces between boughs and the far side of the canopy.
phase=(yy + np.abs(xx-200)*.11 + 3*np.sin(xx/19) + 2*np.sin(xx/9))*math.tau/18
layer=(.5+.5*np.cos(phase))**1.7
shade=np.clip(.72+.29*layer-.12*side,.55,1.12)
pixels[:,:,:3]=np.clip(pixels[:,:,:3]*shade[:,:,None],0,255).astype("uint8")
image=Image.fromarray(pixels)
image.save(out/"fir-classic.webp",quality=92,method=6)
alpha=image.getchannel("A")
from PIL import ImageEnhance, ImageOps
gray=ImageOps.grayscale(image)
for name,low,high in [
    ("frosted",(21,48,39),(173,199,171)),
    ("blue",(13,40,49),(104,154,162))
]:
    tinted=ImageOps.colorize(gray,low,high).convert("RGBA")
    tinted.putalpha(alpha)
    tinted.save(out/f"fir-{name}.webp",quality=92,method=6)
