import cairocffi as cairo, math, subprocess, sys, os

W, H, FPS = 1080, 1920, 30
BG=(0x12/255,0x0b/255,0x10/255); PANEL=(0x1d/255,0x13/255,0x19/255); PANEL2=(0x2a/255,0x1b/255,0x24/255)
LINE=(0x3b/255,0x27/255,0x32/255); TEXT=(0xf3/255,0xe9/255,0xee/255); MUTED=(0xb3/255,0x9a/255,0xa7/255)
RED=(0xd6/255,0x28/255,0x39/255); RED2=(1,0x5d/255,0x6c/255); GREEN=(0x2f/255,0xa8/255,0x6a/255)
YEL=(0xe0/255,0xb2/255,0x3a/255); GREY=(0x4a/255,0x3a/255,0x43/255); BOARD=(0x6f/255,0x55/255,0x62/255)
FONT='Fira Sans'

def clamp(x,a=0,b=1): return max(a,min(b,x))
def ease(x): x=clamp(x); return x*x*(3-2*x)
def prog(t,a,b): return ease((t-a)/(b-a))
def mix(c1,c2,k): return tuple(c1[i]+(c2[i]-c1[i])*k for i in range(3))

def rrect(c,x,y,w,h,r):
    c.new_path(); c.arc(x+w-r,y+r,r,-math.pi/2,0); c.arc(x+w-r,y+h-r,r,0,math.pi/2)
    c.arc(x+r,y+h-r,r,math.pi/2,math.pi); c.arc(x+r,y+r,r,math.pi,1.5*math.pi); c.close_path()

def font(c,size,bold=True):
    c.select_font_face(FONT,cairo.FONT_SLANT_NORMAL,cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL); c.set_font_size(size)

def text(c,s,x,y,size,color=TEXT,bold=True,align='c',alpha=1):
    font(c,size,bold); e=c.text_extents(s)
    dx = -e[4]/2 if align=='c' else (-e[4] if align=='r' else 0)
    c.set_source_rgba(*color,alpha); c.move_to(x+dx,y); c.show_text(s)

def wrap(c,s,size,maxw,bold=False):
    font(c,size,bold); words=s.split(' '); lines=[]; cur=''
    for w in words:
        t=(cur+' '+w).strip()
        if c.text_extents(t)[4]>maxw and cur: lines.append(cur); cur=w
        else: cur=t
    lines.append(cur); return lines

def hexpath(c,cx,cy,r):
    c.new_path()
    for i in range(6):
        a=math.radians(60*i-30); (c.move_to if i==0 else c.line_to)(cx+r*math.cos(a),cy+r*math.sin(a))
    c.close_path()

def background(c):
    c.set_source_rgb(*BG); c.paint()

def header(c,label,title,alpha=1):
    text(c,label,W/2,200,34,RED2,True,alpha=alpha)
    text(c,title,W/2,290,72,TEXT,True,alpha=alpha)

def caption(c,t,steps,alpha=1):
    """steps: [(start, texte)] ; fondu de 0,35 s entre deux textes."""
    idx=max(i for i,(s,_) in enumerate(steps) if t>=s or i==0)
    s0=steps[idx][0]; k=clamp((t-s0)/0.35) if idx>0 or t>0 else 1
    box_y=1500; rrect(c,70,box_y,W-140,300,36); c.set_source_rgba(*PANEL,alpha); c.fill_preserve(); c.set_source_rgba(*LINE,alpha); c.set_line_width(3); c.stroke()
    lines=wrap(c,steps[idx][1],50,W-240)
    y0=box_y+150-(len(lines)-1)*34
    for i,l in enumerate(lines): text(c,l,W/2,y0+i*68+17,50,TEXT,False,alpha=alpha*k)

SHOW_DOTS=True
def dots(c,i,n=4,alpha=1):
    if not SHOW_DOTS: return
    for k in range(n):
        x=W/2+(k-(n-1)/2)*44; c.arc(x,1860,9 if k==i else 7,0,2*math.pi)
        c.set_source_rgba(*(RED if k==i else GREY),alpha); c.fill()

# ---------------- Scènes ----------------
def intro(c,t,D):
    background(c); a=prog(t,0,0.8)*(1-prog(t,D-0.5,D))
    s=0.8+0.2*prog(t,0,1.2)
    c.save(); c.translate(W/2,760); c.scale(s,s)
    hexpath(c,0,0,190); c.set_source_rgba(*RED,a); c.set_line_width(22); c.stroke()
    hexpath(c,0,0,62); c.fill(); c.restore()
    font(c,120,True); w1=c.text_extents('ÉPREU')[4]; w2=c.text_extents('V')[4]; w3=c.text_extents('ES')[4]
    x=W/2-(w1+w2+w3)/2
    text(c,'ÉPREU',x,1150,120,TEXT,align='l',alpha=a); text(c,'V',x+w1,1150,120,RED,align='l',alpha=a); text(c,'ES',x+w1+w2,1150,120,TEXT,align='l',alpha=a)
    text(c,'Les règles des 4 jeux en 1 minute',W/2,1250,48,MUTED,False,alpha=a*prog(t,0.6,1.4))

def outro(c,t,D):
    background(c); a=prog(t,0,0.6)*(1-prog(t,D-0.6,D))
    hexpath(c,W/2,700,130); c.set_source_rgba(*RED,a); c.set_line_width(16); c.stroke()
    hexpath(c,W/2,700,42); c.fill()
    text(c,'À toi de jouer !',W/2,1000,96,TEXT,alpha=a)
    text(c,'3 niveaux : Facile, Normal, Diable',W/2,1100,46,MUTED,False,alpha=a)
    rrect(c,110,1240,W-220,170,30); c.set_source_rgba(*PANEL,a); c.fill()
    text(c,'adriendeverin.github.io',W/2,1312,46,TEXT,alpha=a); text(c,'/Epreuve_du_diable',W/2,1372,46,RED2,alpha=a)

def fade(t,D): return prog(t,0,0.45)*(1-prog(t,D-0.45,D))

def tile(c,x,y,s,ch,col=None,flip=1.0,a=1):
    # flip : 1 = à plat ; écrasement vertical pour l'effet de retournement
    h=s*abs(flip); yy=y+(s-h)/2
    rrect(c,x,yy,s,max(h,1),14)
    fill = col if col else PANEL2
    c.set_source_rgba(*fill,a); c.fill_preserve(); c.set_source_rgba(*(col if col else LINE),a); c.set_line_width(3); c.stroke()
    if ch and abs(flip)>0.3:
        tc=(0.1,0.07,0) if col==YEL else TEXT
        disp={'*':'×','/':'÷'}.get(ch,ch)
        c.save(); c.translate(x+s/2,y+s/2); c.scale(1,abs(flip)); text(c,disp,0,24,64,tc,alpha=a); c.restore()

def feu(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 3 · FINALE',"Feu tricolore d'équations",a)
    guess='12+35=47'; secret='18+29=47'
    cols1=['vert','jaune','vert','rouge','rouge','vert','vert','vert']
    CM={'vert':GREEN,'jaune':YEL,'rouge':GREY}
    s=104; gap=12; x0=(W-(8*s+7*gap))/2
    rows=[(guess,4.2,7.6,cols1),(secret,13.0,14.4,['vert']*8)]
    # ligne vide « ? » au départ
    for r,(g,ty,tf,cols) in enumerate(rows):
        y=520+r*(s+24)
        for i in range(8):
            x=x0+i*(s+gap)
            typed = t>=ty+i*0.18
            ch = g[i] if typed else ('?' if r==0 and t<ty else '')
            if r==1 and t<ty-0.3: ch=''
            ft=tf+i*0.12; col=None; flip=1
            if t>=ft:
                k=clamp((t-ft)/0.3); flip=math.cos(k*math.pi)
                col=CM[cols[i]] if k>=0.5 else None
                flip = flip if k<1 else 1
            tile(c,x,y,s,ch,col,flip,a)
    # légende
    la=prog(t,9,9.6)*a
    for i,(col,lab) in enumerate([(GREEN,'bien placé'),(YEL,'ailleurs'),(GREY,'absent')]):
        y=880+i*110
        rrect(c,250,y,80,80,14); c.set_source_rgba(*col,la); c.fill()
        text(c,lab,370,y+55,52,TEXT,False,'l',la)
    if t>14.8:
        k=prog(t,14.8,15.3); text(c,'Trouvé !',W/2,1300,80,GREEN,alpha=a*k)
    caption(c,t,[(0,'Une équation de 8 caractères est cachée.'),(4.0,'Propose une équation juste…'),
                  (7.4,'… et chaque case prend une couleur.'),(11.2,'Sers-toi des indices pour la suivante.'),
                  (14.6,"En duel, le premier qui trouve l'équation de l'autre gagne.")],a)
    dots(c,0,alpha=a)

CELLS=[(q,r) for r in range(-2,3) for q in range(-2,3) if abs(q+r)<=2]
VALS=[18,9,1, 19,12,5,14, 6,18,9,16,20, 17,8,4,17, 10,4,14]
def hexa(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 1 · FINALE','Hexagone',a)
    R=92; cy0=930
    line=[]  # 12 (idx 4), 9 (idx 9), 16 (idx 10)? doivent être alignés
    # ligne horizontale de la rangée centrale : indices 7..11 -> 6,18,9,16,20 ; on prend 18+9+... non : on choisit 12,9,16 en diagonale
    sel=[]
    pos={}
    for i,(q,r) in enumerate(CELLS):
        pos[(q,r)]=i
    sel=[pos[(0,-1)],pos[(0,0)],pos[(0,1)]]   # verticale (axe r) : 12, 9, 8
    target=sum(VALS[i] for i in sel)
    show_nums = 1-prog(t,4.6,5.4)
    for i,(q,r) in enumerate(CELLS):
        x=W/2+R*math.sqrt(3)*(q+r/2); y=cy0+R*1.5*r
        k_sel=0
        for j,s in enumerate(sel):
            if s==i: k_sel=prog(t,10+j*0.8,10.3+j*0.8)
        hexpath(c,x,y,R-5)
        c.set_source_rgba(*mix(PANEL2,(0.12,0.35,0.24),k_sel),a); c.fill_preserve()
        c.set_source_rgba(*mix(LINE,GREEN,k_sel),a); c.set_line_width(4); c.stroke()
        na=max(show_nums,k_sel)
        if na>0: text(c,str(VALS[i]),x,y+22,60,TEXT,alpha=a*na)
    # minuterie de mémorisation
    if t<4.8:
        w=(W-300)*(1-clamp(t/4.6)); rrect(c,150,1380,W-300,14,7); c.set_source_rgba(*PANEL2,a); c.fill()
        if w>2: rrect(c,150,1380,w,14,7); c.set_source_rgba(*RED,a); c.fill()
    ta=prog(t,6,6.6)*a
    if ta>0:
        text(c,'cible',W/2,400,36,MUTED,False,alpha=ta); text(c,str(target),W/2,500,110,RED2,alpha=ta)
    if t>12.6:
        k=prog(t,12.6,13.2)
        expr=' + '.join(str(VALS[i]) for i in sel)+f' = {target}'
        text(c,expr,W/2,1420,60,GREEN,alpha=a*k)
    caption(c,t,[(0,'19 nombres à mémoriser : 60 secondes dans le jeu.'),(4.6,'Puis ils disparaissent.'),
                  (6.2,'Une cible apparaît : trouve 3 cases voisines et alignées qui font cette somme.'),
                  (12.8,'Bonne réponse : +1. Erreur : −1. On joue 10 manches.')],a)
    dots(c,1,alpha=a)

P=[(0,0),(3,0),(6,0),(1,1),(3,1),(5,1),(2,2),(3,2),(4,2),(0,3),(1,3),(2,3),(4,3),(5,3),(6,3),(2,4),(3,4),(4,4),(1,5),(3,5),(5,5),(0,6),(3,6),(6,6)]
def moulin(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 1 · FINALE','Moulin',a)
    S=132; ox=(W-6*S)/2; oy=480
    X=lambda i: ox+P[i][0]*S; Y=lambda i: oy+P[i][1]*S
    c.set_source_rgba(*BOARD,a); c.set_line_width(6)
    for k in range(3):
        c.rectangle(ox+k*S,oy+k*S,(6-2*k)*S,(6-2*k)*S); c.stroke()
    for (x1,y1,x2,y2) in [(3,0,3,2),(3,4,3,6),(0,3,2,3),(4,3,6,3)]:
        c.move_to(ox+x1*S,oy+y1*S); c.line_to(ox+x2*S,oy+y2*S); c.stroke()
    for i in range(24):
        c.arc(X(i),Y(i),11,0,2*math.pi); c.set_source_rgba(*BOARD,a); c.fill()
    # (moment, point, joueur)
    seq=[(1.2,0,1),(2.0,13,2),(2.8,1,1),(3.6,20,2),(4.4,10,1),(5.2,5,2),(7.2,2,1)]
    removed=13; t_rm=10.8
    moving=(13.8,10,11)  # blanc de 10 vers 11
    for (tm,pt,pl) in seq:
        if t<tm: continue
        k=prog(t,tm,tm+0.3)
        x,y=X(pt),Y(pt)
        if pl==1 and pt==moving[1] and t>moving[0]:
            m=prog(t,moving[0],moving[0]+0.8); x=X(pt)+(X(moving[2])-X(pt))*m; y=Y(pt)+(Y(moving[2])-Y(pt))*m
        alpha=a
        if pt==removed: alpha=a*(1-prog(t,t_rm,t_rm+0.6))
        if alpha<=0.01: continue
        rad=46*(0.6+0.4*k)
        c.arc(x,y,rad,0,2*math.pi)
        c.set_source_rgba(*((0.95,0.91,0.93) if pl==1 else (0.76,0.13,0.18)),alpha*k); c.fill_preserve()
        c.set_source_rgba(*((0.78,0.72,0.75) if pl==1 else (1,0.48,0.53)),alpha*k); c.set_line_width(4); c.stroke()
        if pt==removed and t>9.3 and t<t_rm+0.6:
            pulse=0.5+0.5*math.sin((t-9.3)*8)
            c.arc(x,y,60,0,2*math.pi); c.set_source_rgba(*YEL,alpha*pulse); c.set_line_width(7); c.set_dash([16,10]); c.stroke(); c.set_dash([])
    # surbrillance du moulin 0-1-2
    if t>7.6:
        g=prog(t,7.6,8.0)*(1-prog(t,12.2,12.8))
        if g>0:
            rrect(c,X(0)-66,Y(0)-66,X(2)-X(0)+132,132,66); c.set_source_rgba(*YEL,a*g); c.set_line_width(8); c.stroke()
    if t>13.6:
        k=prog(t,13.6,14.0)
        c.set_source_rgba(*RED2,a*k*(1-prog(t,15.6,16.0))); c.set_line_width(5); c.set_dash([10,10])
        c.move_to(X(10),Y(10)); c.line_to(X(11),Y(11)); c.stroke(); c.set_dash([])
    # réserve de pions
    caption(c,t,[(0,'9 pions chacun, posés à tour de rôle.'),(7.0,'3 pions alignés : un moulin !'),
                  (9.3,'Tu retires alors un pion adverse.'),(12.2,'Ensuite, on déplace ses pions vers un point voisin libre.'),
                  (15.8,"Plus que 2 pions ou plus aucun coup : c'est perdu.")],a)
    dots(c,2,alpha=a)

PLAYERS=[('Toi',2),('Méphisto',1),('Lilith',1),('Belzé',3),('Astaroth',5)]
def unique(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 2 · PRISON','Plus petit nombre unique',a)
    cw,ch=170,240; gap=22; x0=(W-(5*cw+4*gap))/2; y0=640
    for i,(name,val) in enumerate(PLAYERS):
        x=x0+i*(cw+gap)
        appear=prog(t,0.4+i*0.25,0.8+i*0.25)
        ft=4.2+i*0.18; k=clamp((t-ft)/0.35); flip=math.cos(k*math.pi) if k<1 else 1
        face = k>=0.5
        cancel = (val==1) and t>9.1
        win = (name=='Toi') and t>11.6
        col = PANEL2
        if face: col=(0.30,0.12,0.16)
        if cancel: col=mix(col,(0.16,0.1,0.13),prog(t,9.1,9.7))
        if win: col=mix(col,GREEN,prog(t,11.6,12.1))
        w=cw*abs(flip); xx=x+(cw-w)/2
        rrect(c,xx,y0+(1-appear)*60,max(w,2),ch,20)
        c.set_source_rgba(*col,a*appear); c.fill_preserve()
        c.set_source_rgba(*(RED if (face and not cancel and not win) else LINE),a*appear); c.set_line_width(4); c.stroke()
        if abs(flip)>0.3:
            cx=x+cw/2
            if face:
                c.save(); c.translate(cx,y0+ch/2); c.scale(abs(flip),1)
                text(c,str(val),0,36,110,TEXT,alpha=a*appear*(0.35 if cancel else 1)); c.restore()
            else:
                hexpath(c,cx,y0+ch/2,38); c.set_source_rgba(*RED,a*appear*0.8); c.set_line_width(6); c.stroke()
        text(c,name,x+cw/2,y0+ch+60,36,TEXT if name=='Toi' else MUTED,name=='Toi',alpha=a*appear)
        if cancel:
            kk=prog(t,9.1,9.6); c.set_source_rgba(*RED2,a*kk); c.set_line_width(9)
            c.move_to(x+20,y0+20); c.line_to(x+20+(cw-40)*kk,y0+20+(ch-40)*kk); c.stroke()
    if t>11.8:
        k=prog(t,11.8,12.3); text(c,'+1 victoire',x0+cw/2,y0-50,44,GREEN,alpha=a*k)
    # main de cartes
    ha=prog(t,0.5,1)*a
    for v in range(1,9):
        x=W/2+(v-4.5)*112-48; y=1180
        used = v==2 and t>4.2
        rrect(c,x,y,96,130,16); c.set_source_rgba(*PANEL2,ha*(0.25 if used else 1)); c.fill()
        text(c,str(v),x+48,y+88,60,TEXT,alpha=ha*(0.25 if used else 1))
    text(c,'Ta main : chaque carte ne sert qu’une fois avant de revenir',W/2,1370,34,MUTED,False,alpha=ha)
    caption(c,t,[(0,'Chacun pose en secret une carte de 1 à 8.'),(4.2,'On révèle toutes les cartes.'),
                  (6.0,'Le plus petit nombre posé par une seule personne gagne.'),(9.1,'Deux « 1 » : ils s’annulent.'),
                  (11.6,'Le 2 gagne la manche ! Après 16 manches, le moins de victoires est éliminé.')],a)
    dots(c,3,alpha=a)

SCENES=[('intro',intro,4.5),('feu',feu,18.5),('hexa',hexa,18.2),('moulin',moulin,19.5),('unique',unique,17.0),('outro',outro,5.0)]

def render_scene(name,fn,D,out):
    tmp=out.replace('.mp4','.tmp.mp4')
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgra','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p',tmp],stdin=subprocess.PIPE)
    surf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(surf)
    n=int(round(D*FPS))
    for f in range(n):
        fn(c,f/FPS,D); surf.flush(); p.stdin.write(bytes(surf.get_data()))
    p.stdin.close(); p.wait()
    if p.returncode==0: os.replace(tmp,out)
    else: sys.exit('échec '+name)

def still(name,t,path):
    for n,fn,D in SCENES:
        if n==name:
            surf=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(surf); fn(c,t,D); surf.write_to_png(path)

if __name__=='__main__':
    if sys.argv[1]=='still':
        still(sys.argv[2],float(sys.argv[3]),sys.argv[4])
    else:
        for n,fn,D in SCENES:
            if len(sys.argv)>2 and n not in sys.argv[2:]: continue
            render_scene(n,fn,D,f'scene_{n}.mp4'); print('ok',n)
