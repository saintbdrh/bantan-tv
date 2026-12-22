"""Build the original winter village backdrop as a scalable illustration."""
import math
import random
from pathlib import Path

r=random.Random(18)
parts=['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x2=".12" y2="1"><stop stop-color="#123b59"/><stop offset=".42" stop-color="#397e9b"/><stop offset=".72" stop-color="#a2a9cf"/><stop offset="1" stop-color="#c7bedb"/></linearGradient>
  <linearGradient id="mountain" x2=".2" y2="1"><stop stop-color="#b4cfe4"/><stop offset=".42" stop-color="#688eae"/><stop offset="1" stop-color="#335e80"/></linearGradient>
  <linearGradient id="snow" x2=".15" y2="1"><stop stop-color="#d3deef"/><stop offset=".33" stop-color="#aabce0"/><stop offset=".75" stop-color="#a9aaca"/><stop offset="1" stop-color="#778fac"/></linearGradient>
  <linearGradient id="roof" x2=".25" y2="1"><stop stop-color="#edf1fb"/><stop offset=".46" stop-color="#c9d9ea"/><stop offset="1" stop-color="#7897b7"/></linearGradient>
  <linearGradient id="wood" x2="1" y2=".3"><stop stop-color="#75482e"/><stop offset=".52" stop-color="#a96a3d"/><stop offset="1" stop-color="#633b28"/></linearGradient>
  <radialGradient id="glow"><stop stop-color="#fff4b3" stop-opacity=".88"/><stop offset=".22" stop-color="#ffca71" stop-opacity=".52"/><stop offset=".62" stop-color="#ff9e43" stop-opacity=".17"/><stop offset="1" stop-color="#ffad4e" stop-opacity="0"/></radialGradient>
  <linearGradient id="window" x2=".2" y2="1"><stop stop-color="#fff2b4"/><stop offset=".55" stop-color="#ffc369"/><stop offset="1" stop-color="#e58232"/></linearGradient>
  <g id="fir">
    <path d="M-2 0 2 0 4 -74 -3 -74Z" fill="#394e5a"/>
    <path d="M0 -110 -12 -85 -7 -86 -22 -64 -15 -66 -30 -43 -22 -44 -40 -17 -28 -20 -39 -7 Q-18 -11 0 -7 Q19 -12 39 -7 L28 -21 40 -17 22 -44 30 -43 15 -66 22 -64 7 -86 12 -85Z" fill="#244e60"/>
    <path d="M0 -108 -11 -85 0 -90 11 -85 4 -94Z M-6 -87 -21 -65 -6 -71 0 -75 9 -70 20 -65 7 -83 0 -89Z M-14 -67 -29 -44 -13 -51 0 -57 14 -51 29 -44 15 -64 0 -72Z M-22 -45 -39 -18 -17 -28 0 -35 19 -27 39 -18 22 -44 0 -53Z" fill="#94b6c9" opacity=".82"/>
    <path d="M-29 -25 -37 -11 -14 -19 0 -25 16 -19 37 -10 26 -26 0 -37Z" fill="#6d99ac"/>
    <path d="M0 -104 -5 -89 1 -93 8 -88 M-11 -77 -17 -69 0 -78 15 -70 M-21 -56 -26 -48 -2 -58 23 -49 M-29 -35 -35 -24 -4 -37 31 -25" fill="none" stroke="#d3e3e9" stroke-width="2.2" stroke-linecap="round" opacity=".72"/>
  </g>
  <g id="pane">
    <ellipse cx="0" cy="0" rx="47" ry="50" fill="url(#glow)"/>
    <rect x="-16" y="-21" width="32" height="42" rx="2" fill="#573a2c"/>
    <rect x="-12" y="-17" width="24" height="34" rx="1" fill="url(#window)"/>
    <path d="M0 -17v34 M-12 0h24" stroke="#875532" stroke-width="2.5"/>
    <path d="M-9 -14h6 M3 -14h6" stroke="#fff0bb" stroke-width="2" opacity=".8"/>
    <path d="M-19 20h38" stroke="#d4c7b4" stroke-width="4" stroke-linecap="round"/>
  </g>
  <g id="cabin">
    <ellipse cx="157" cy="319" rx="194" ry="18" fill="#55769a" opacity=".45"/>
    <path d="M22 133 153 49 284 131 284 302 22 302Z" fill="url(#wood)"/>
    <path d="M284 131 337 149 337 294 284 302Z" fill="#68402d"/>
    <g stroke="#513725" stroke-width="2" opacity=".4">
      <path d="M24 160h258 M24 178h258 M24 196h258 M24 214h258 M24 232h258 M24 250h258 M24 268h258 M24 286h258"/>
      <path d="m284 160 52 13m-52 7 52 12m-52 7 52 10m-52 9 52 9m-52 11 52 6m-52 13 52 5m-52 14 52 3"/>
    </g>
    <g stroke="#e0a06a" stroke-width="1.2" opacity=".42">
      <path d="M32 151h42m20 0h25m57 0h57m-186 20h33m20 0h56m54 0h54m-236 21h58m36 0h46m49 0h57M32 213h62m29 0h54m37 0h59M32 235h42m22 0h29m56 0h61m-207 21h58m97 0h66M30 277h59m113 0h68"/>
    </g>
    <path d="M34 136 150 66 270 137 M51 139h219 M150 67v64 M72 128l29 10 M230 128l-26 10" fill="none" stroke="#70432c" stroke-width="5"/>
    <path d="M25 218h257v8H25z" fill="#72472d"/>
    <path d="M30 224v68m244-68v68" stroke="#60402c" stroke-width="7"/>
    <path d="M-14 145 149 28 307 142 299 154 149 51 0 159Z" fill="#52382b"/>
    <path d="M-20 138 146 13 Q153 8 162 17 L311 135 Q321 143 307 148 Q299 149 289 141 L153 39 6 149 Q-7 158 -20 148Z" fill="url(#roof)"/>
    <path d="M-15 136 147 18 Q154 14 160 20 L305 136" fill="none" stroke="#f2f3fa" stroke-width="5" stroke-linecap="round" opacity=".75"/>
    <path d="M152 12 213 9 356 125 311 139Z" fill="url(#roof)"/>
    <path d="M214 10 237 30 237 1 216 -5Z" fill="#795039"/>
    <path d="m210 -6 28 6 5 -6 -29 -8Z" fill="#d6ddeb"/>
    <use href="#pane" transform="translate(83 184) scale(1.05)"/>
    <use href="#pane" transform="translate(222 184) scale(1.05)"/>
    <use href="#pane" transform="translate(153 100) scale(.78)"/>
    <path d="M128 300v-64q0-16 23-16t23 16v64Z" fill="#503427" stroke="#ca9359" stroke-width="3"/>
    <path d="M136 240h30v25h-30z" fill="url(#window)"/>
    <path d="M151 240v25m-15-12h30" stroke="#8d5934" stroke-width="2"/>
    <circle cx="166" cy="275" r="2.5" fill="#f5cf77"/>
    <path d="M117 301h67l8 9h-83z" fill="#9e7354"/>
    <path d="M-16 147 149 40 306 146" fill="none" stroke="#f9c77e" stroke-width="1.5" opacity=".8"/>
    <g fill="#ffdc8c">
      <circle cx="4" cy="146" r="2.5"/><circle cx="23" cy="133" r="2.5"/>
      <circle cx="43" cy="120" r="2.5"/><circle cx="63" cy="107" r="2.5"/>
      <circle cx="83" cy="94" r="2.5"/><circle cx="103" cy="81" r="2.5"/>
      <circle cx="123" cy="68" r="2.5"/><circle cx="145" cy="53" r="2.5"/>
      <circle cx="164" cy="61" r="2.5"/><circle cx="185" cy="76" r="2.5"/>
      <circle cx="206" cy="91" r="2.5"/><circle cx="227" cy="106" r="2.5"/>
      <circle cx="248" cy="121" r="2.5"/><circle cx="271" cy="137" r="2.5"/>
    </g>
  </g>
</defs>
<path d="M0 0h1600v900H0z" fill="url(#sky)"/>
<path d="M0 331 118 228 191 262 319 153 405 244 477 197 588 286 704 193 773 242 909 132 1037 252 1164 159 1281 235 1386 166 1600 302V560H0Z" fill="url(#mountain)"/>
<path d="m118 228 73 34 128-109 86 91-67-42-24-26-47 54-53 36-26-5z M704 193l69 49 136-110 128 120-78-49-45-47-39 51-53 29-45 25z M1164 159l117 76 105-69 113 85-80-34-36-29-49 48-62 12z" fill="#c7d7e5" opacity=".7"/>
<path d="M0 360 Q140 294 260 345T505 333T755 338T1010 302T1280 332T1600 295V610H0Z" fill="#48758e"/>
<path d="M0 393 Q150 345 290 382T550 360T790 385T1050 354T1330 366T1600 341V635H0Z" fill="#638b9f"/>
''']

# Snow-laden firs with irregular boughs.
fir_start=parts[0].index('<g id="fir">')
fir_end=parts[0].index('<g id="pane">',fir_start)
symbols=[]
for variant in range(4):
    symbols.append(f'<g id="fir{variant}"><path d="M-2 0H2L1 -106H-1Z" fill="#40515b"/>')
    for row in range(11):
        y=-9-row*8.7
        span=(11-row)*3.25*r.uniform(.9,1.1)
        for side in [-1,1]:
            tip=side*span
            symbols.append(f'<path d="M0 {y-12:.1f} Q{tip*.55:.1f} {y-6:.1f} {tip:.1f} {y:.1f} l{-side*span*.18:.1f} -1.5 Q{tip*.5:.1f} {y+3:.1f} 0 {y-2:.1f}Z" fill="#315d70"/>')
            for k in range(3):
                t=(k+1)/4
                x=tip*t
                yy=y-10+10*t+r.uniform(-1,1)
                symbols.append(f'<path d="M{x*.45:.1f} {yy-2:.1f} Q{x*.8:.1f} {yy-4:.1f} {x:.1f} {yy:.1f}" stroke="{r.choice(["#a2c0d1","#bcd1dd","#789fb3"])}" stroke-width="{r.uniform(1.4,2.8):.1f}" fill="none" stroke-linecap="round"/>')
    symbols.append('</g>')
parts[0]=parts[0][:fir_start]+''.join(symbols)+parts[0][fir_end:]

# Break the mountain ridges into irregular rock and snow faces.
start=parts[0].index('<path d="M0 331')
end=parts[0].index('<path d="M0 360',start)
parts[0]=parts[0][:start]+'<!-- terrain -->'+parts[0][end:]
head,tail=parts[0].split('<!-- terrain -->')
parts=[head]
ridge=[(-40,315),(116,279),(184,281),(319,235),(403,249),(478,230),
       (590,278),(703,247),(774,256),(909,217),(1036,265),(1164,222),
       (1283,244),(1386,214),(1640,282)]
points=[]
for (x0,y0),(x1,y1) in zip(ridge,ridge[1:]):
    steps=max(3,round((x1-x0)/7))
    for j in range(steps):
        t=j/steps
        points.append((x0+(x1-x0)*t,y0+(y1-y0)*t+r.uniform(-3.5,3.5)*math.sin(t*math.pi)))
points.append(ridge[-1])
outline='M'+' '.join(f'{x:.1f} {y:.1f}' for x,y in points)+' L1640 570H-40Z'
parts.append(f'<defs><clipPath id="ridge"><path d="{outline}"/></clipPath></defs>')
parts.append(f'<path d="{outline}" fill="url(#mountain)"/>')
parts.append('<g clip-path="url(#ridge)">')
for x,y in points:
    length=r.uniform(35,130)
    drift=r.uniform(-50,15)
    color=r.choice(['#d7e3ee','#bdd3e4','#6686a2','#426784','#a6bed2'])
    parts.append(f'<path d="M{x:.1f} {y:.1f} q{drift*.45:.1f} {length*.55:.1f} {drift:.1f} {length:.1f} l{r.uniform(2,11):.1f} -8Z" fill="{color}" opacity="{r.uniform(.16,.42):.2f}"/>')
parts.append('</g>')
parts.append(tail)

# Distant trees in overlapping bands.
for base,step,lo,hi,opacity in [(449,13,25,56,.52),(484,18,40,88,.7),(540,26,64,132,.88)]:
    for x in range(-30,1640,step):
        height=r.uniform(lo,hi)
        y=base+math.sin(x/93)*12+r.uniform(-9,9)
        parts.append(f'<use href="#fir{r.randrange(4)}" transform="translate({x} {y:.1f}) scale({height/110*.8:.3f} {height/110:.3f})" opacity="{opacity}"/>')

parts.append('''<path d="M0 525 Q200 492 407 529 Q602 550 809 516 Q1050 483 1252 517 Q1450 488 1600 507 V900H0Z" fill="url(#snow)"/>
<path d="M0 571 Q160 535 349 568 Q520 596 720 558 Q962 531 1155 556 Q1390 531 1600 552V900H0Z" fill="url(#snow)"/>
<use href="#cabin" transform="translate(415 391) scale(.52)"/>
<use href="#cabin" transform="translate(1047 324) scale(.94)"/>
<path d="M0 620 Q169 577 363 610 Q565 640 783 610 Q989 584 1111 641 Q1328 608 1600 616 V900H0Z" fill="url(#snow)"/>
<path d="M0 702 Q194 654 383 683 Q559 710 778 671 Q1018 639 1218 684 Q1430 650 1600 677V900H0Z" fill="#c2cbe2" opacity=".65"/>
<path d="M0 790 Q243 721 488 770 Q750 817 998 743 Q1239 694 1600 750V900H0Z" fill="url(#snow)"/>
<path d="M0 822 Q200 782 416 807 M1043 770 Q1322 717 1600 771" stroke="#e2e3ef" stroke-width="4" fill="none" opacity=".5"/>
''')

# A few nearby snow-covered firs frame the village.
for x,y,h in [(-10,667,190),(35,648,134),(378,606,94),(453,622,155),
              (520,605,115),(980,620,151),(1039,610,111),(1530,665,195),(1600,699,250)]:
    parts.append(f'<use href="#fir{r.randrange(4)}" transform="translate({x} {y}) scale({h/110*.85:.2f} {h/110:.2f})"/>')
parts.append('</svg>')
out=Path(__file__).resolve().parents[1]/"public"/"images"/"winter-village-scene.svg"
out.write_text("".join(parts),encoding="utf-8")
