"""Scènes des 8 jeux des lots 2 et 3 (même style que render.py, dont on réutilise les outils de dessin).

Les exemples montrés respectent les règles de src/games/<jeu>/rules.ts : si une règle change, revoir la scène.
Aperçu d'une image : python3 scenes_suite.py still <jeu> <seconde> <fichier.png>
"""
import json, os, re, sys
import render
from render import *

WHITE=(0.95,0.91,0.93); WHITE_EDGE=(0.78,0.72,0.75); STONE=(0.76,0.13,0.18); STONE_EDGE=(1,0.48,0.53)
UNKNOWN=(0x8f/255,0x7f/255,0x88/255); DARK=(0.1,0.07,0)
GREEN_BG=(0.12,0.35,0.24); GREEN_TEXT=(0x9b/255,0xe6/255,0xbd/255)

# ---------------- Outils communs ----------------
def caption(c,t,steps,alpha=1):
    """Sous-titre avec espaces insécables (guillemets, ponctuation double, nombres)."""
    nb=lambda s: re.sub(r'(?<=[«\d+]) | (?=[»:!?+])','\u00a0',s)
    render.caption(c,t,[(s,nb(x)) for s,x in steps],alpha)

def last_step(t,times):
    """Indice du dernier moment atteint (-1 si aucun)."""
    return max([i for i,s in enumerate(times) if t>=s],default=-1)

def disc(c,x,y,r,player,a=1,edge=None,width=4):
    c.new_path(); c.arc(x,y,r,0,2*math.pi)
    c.set_source_rgba(*{0:UNKNOWN,1:WHITE,2:STONE}[player],a); c.fill_preserve()
    c.set_source_rgba(*(edge or {0:LINE,1:WHITE_EDGE,2:STONE_EDGE}[player]),a); c.set_line_width(width); c.stroke()

def box(c,x,y,w,h,r,fill,edge=LINE,a=1,width=3):
    rrect(c,x,y,w,h,r); c.set_source_rgba(*fill,a); c.fill_preserve()
    c.set_source_rgba(*edge,a); c.set_line_width(width); c.stroke()

def line(c,x1,y1,x2,y2,col,width,a=1):
    c.new_path(); c.set_source_rgba(*col,a); c.set_line_width(width); c.move_to(x1,y1); c.line_to(x2,y2); c.stroke()

def cross(c,x,y,r,a=1,col=RED2,width=12):
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    line(c,x-r,y-r,x+r,y+r,col,width,a); line(c,x-r,y+r,x+r,y-r,col,width,a)
    c.set_line_cap(cairo.LINE_CAP_BUTT)

def card(c,x,y,w,h,s,size,a=1,fill=PANEL2,edge=LINE,col=TEXT):
    if a<=0: return
    box(c,x,y,w,h,14,fill,edge,a); text(c,s,x+w/2,y+h/2+size*0.35,size,col,alpha=a)

# ---------------- Bagh-Chal ----------------
def baghchal(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 2 · FINALE','Bagh-Chal',a)
    S=205; ox=(W-4*S)/2; oy=530
    pt=lambda i: (ox+(i%5)*S, oy+(i//5)*S)
    # (moment, départ ou None pour une pose, arrivée, chèvre capturée)
    moves=[(4.6,None,7,None),(5.8,0,6,None),(7.0,None,12,None),(9.4,6,8,7)]
    LATE=13.0                    # on passe à la fin de partie : les 20 chèvres sont posées
    k_late=prog(t,LATE,LATE+0.6); LAST=14.6; BLOCK=19.8
    for i in range(25):
        r,q=divmod(i,5)
        for dr,dq in [(0,1),(1,0)]+([(1,1),(1,-1)] if (r+q)%2==0 else []):
            if r+dr<5 and 0<=q+dq<5: line(c,*pt(i),*pt((r+dr)*5+q+dq),BOARD,5,a)
    for i in range(25):
        c.new_path(); c.arc(*pt(i),10,0,2*math.pi); c.set_source_rgba(*BOARD,a); c.fill()
    def tiger(x,y,al):
        disc(c,x,y,62,2,al); text(c,'T',x,y+23,66,(1,1,1),alpha=al)
    # début de partie
    al=a*(1-k_late)
    if al>0:
        goats={}; tigers={i:pt(i) for i in (0,4,20,24)}
        for (tm,src,dst,over) in moves:
            if t<tm: continue
            k=prog(t,tm,tm+0.7)
            if src is None: goats[dst]=prog(t,tm,tm+0.3)
            else:
                (x1,y1),(x2,y2)=tigers.pop(src),pt(dst)
                tigers[dst]=(x1+(x2-x1)*k,y1+(y2-y1)*k-(50*math.sin(math.pi*k) if over is not None else 0))
                if over is not None: goats[over]=1-prog(t,tm+0.25,tm+0.7)
        for i,g in goats.items():
            if g>0: disc(c,*pt(i),50*(0.6+0.4*g),1,al*g)
        if 8.2<t<9.8:                            # la chèvre menacée
            c.new_path(); c.arc(*pt(7),68,0,2*math.pi); c.set_source_rgba(*YEL,al*(0.5+0.5*math.sin((t-8.2)*8)))
            c.set_line_width(7); c.set_dash([16,10]); c.stroke(); c.set_dash([])
        for i,(x,y) in enumerate(tigers.values()): tiger(x,y,al*prog(t,0.4+i*0.15,0.8+i*0.15))
    # fin de partie : une chèvre va de 11 à 12 et bloque les quatre tigres
    if k_late>0:
        al=a*k_late; m=prog(t,LAST+0.6,LAST+1.4)
        for i in range(25):
            if i in (0,4,20,24,7,12): continue
            x,y=pt(i)
            if i==11: x+=S*m
            disc(c,x,y,50,1,al,edge=YEL if i==11 and t>LAST else None,width=8 if i==11 and t>LAST else 4)
        for i in (0,4,20,24):
            tiger(*pt(i),al); kb=prog(t,BLOCK+0.1,BLOCK+0.6)
            if kb>0: cross(c,*pt(i),58,al*kb,YEL)
    # compteurs
    placed=sum(1 for m in moves if m[1] is None and t>=m[0]); left=20-placed if t<LATE else 0
    text(c,f'Chèvres à poser : {left}',W/2-380,430,42,TEXT if left else MUTED,align='l',alpha=a)
    text(c,f'Captures : {1 if t>=9.9 else 0} / 5',W/2+380,430,42,RED2,align='r',alpha=a)
    caption(c,t,[(0,'4 tigres partent des coins. 20 chèvres arrivent une par une.'),
                 (4.4,'Une chèvre est posée, puis un tigre avance d’un point.'),
                 (8.4,'Un tigre capture une chèvre en sautant par-dessus.'),
                 (12.8,'Une fois toutes posées, les chèvres se déplacent aussi.'),
                 (17.2,'5 captures : les tigres gagnent. Tigres bloqués : victoire des chèvres.')],a)

# ---------------- Hit, Stay ----------------
def hitstay(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 3 · DEMI-FINALE','Hit, Stay',a)
    # dé et limite
    k=prog(t,1.6,2.0); face=5 if t>=1.6 else int(t*12)*3%8+1
    box(c,190,370,170,170,30,mix(PANEL2,RED,k),LINE,a); text(c,str(face),275,490,100,TEXT,alpha=a)
    text(c,'dé à 8 faces',275,590,34,MUTED,False,alpha=a)
    kl=prog(t,2.6,3.1)*a
    text(c,'15 + 5 =',560,480,64,TEXT,alpha=kl); text(c,'20',780,495,130,RED2,alpha=kl)
    text(c,'limite de la manche',W/2+140,590,34,MUTED,False,alpha=kl)
    ANTE=5.0; BET=[7.6,8.1,8.6]; END=18.4
    # (moment, joueur, carte ou None pour Stay)
    acts=[(11.2,0,6),(11.8,1,5),(12.4,2,8),(13.0,0,6),(16.0,1,10),(16.6,2,6),(17.2,0,None),(17.8,2,None)]
    names=['Toi','Méphisto','Lilith']; first=[7,9,4]; bets=[2,1,0]
    pot=(3 if t>=ANTE else 0)+sum(b for b,tb in zip(bets,BET) if t>=tb)
    for i,name in enumerate(names):
        y=690+i*225; ap=prog(t,0.4+i*0.2,0.8+i*0.2)*a
        mine=[x for x in acts if x[1]==i and t>=x[0]]
        cards=([(ANTE+0.3+i*0.2,first[i])] if t>=ANTE+0.3+i*0.2 else [])+[(tm,v) for tm,_,v in mine if v is not None]
        tot=sum(v for _,v in cards); bust=tot>20; stay=any(v is None for *_,v in mine)
        win=i==0 and t>=END; kw=prog(t,END,END+0.5) if win else 0
        edge=mix(LINE,GREEN,kw) if win else (RED if bust else LINE)
        box(c,70,y,W-140,200,28,mix(PANEL,GREEN_BG,kw),edge,ap*(0.55 if bust else 1),5)
        ab=ap*(0.6 if bust else 1)
        text(c,name,110,y+62,44,TEXT,align='l',alpha=ab)
        chips=20-(1 if t>=ANTE else 0)-(bets[i] if t>=BET[i] else 0)+(6 if win else 0)
        text(c,f'{chips} jetons',110,y+112,34,MUTED,False,'l',ab)
        if t>=BET[i] and bets[i]: text(c,f'mise {bets[i]}',110,y+160,34,YEL,False,'l',ab*prog(t,BET[i],BET[i]+0.3))
        for j,(tm,v) in enumerate(cards):
            kk=prog(t,tm,tm+0.3); card(c,375+j*122,y+42+(1-kk)*30,106,122,str(v),62,ab*kk)
        if cards: text(c,str(tot),W-120,y+110,82,RED2 if bust else mix(TEXT,GREEN_TEXT,kw),align='r',alpha=ab)
        tag,col=('Dépassé',RED2) if bust else (('Stay',YEL) if stay else (('Hit',MUTED) if mine else ('',TEXT)))
        if tag: text(c,tag,W-120,y+166,36,col,align='r',alpha=ap*prog(t,mine[-1][0],mine[-1][0]+0.3))
    pa=prog(t,ANTE,ANTE+0.4)*a
    text(c,f'Tu remportes le pot : +{pot}' if t>=END else f'Pot : {pot} jetons',W/2,1430,52,GREEN if t>=END else YEL,alpha=pa)
    caption(c,t,[(0,'Le dé fixe la limite de la manche : 15 + le dé.'),
                 (4.6,'Chacun paie 1 jeton, reçoit une carte de 1 à 10, puis peut miser jusqu’à 3 jetons de plus.'),
                 (10.8,'À ton tour : « Hit », une carte de plus. « Stay », tu t’arrêtes.'),
                 (15.6,'Au-dessus de la limite, la manche est perdue.'),
                 (18.6,'Le plus proche prend le pot. Après 8 manches, le plus riche gagne.')],a)

# ---------------- Enchère de temps ----------------
def enchere(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 2 · PRISON','Enchère de temps',a)
    HOLD=5.0; SPEED=3.0; REVEAL=14.6
    held=[14.2,9.6,17.4]; names=['Toi','Méphisto','Lilith']      # secondes tenues
    # la manche est montrée en accéléré
    clock=max(0,(t-HOLD)*SPEED); mine=min(clock,held[0]); down=HOLD-0.6<=t and clock<held[0]
    # réserve du joueur
    bank=180-mine; m,s=int(bank//60),bank%60
    text(c,'Ta réserve secrète',W/2,390,38,MUTED,False,alpha=a)
    text(c,f'{m} min {s:04.1f} s'.replace('.',','),W/2,480,80,TEXT,alpha=a)
    box(c,150,520,W-300,24,12,PANEL2,PANEL2,a)
    rrect(c,150,520,(W-300)*bank/180,24,12); c.set_source_rgba(*RED,a); c.fill()
    # zone à tenir
    cy=790; pulse=12*math.sin(t*6) if down else 0
    c.new_path(); c.arc(W/2,cy,185+pulse,0,2*math.pi); c.set_source_rgba(*(mix(PANEL2,RED,0.45) if down else PANEL),a); c.fill_preserve()
    c.set_source_rgba(*(RED if down else LINE),a); c.set_line_width(8); c.stroke()
    text(c,f'{mine:.1f} s'.replace('.',',') if t>=HOLD else ('Prêt' if down else 'Appuie ici'),W/2,cy+28,84 if t>=HOLD-0.6 else 56,TEXT,alpha=a)
    if t>=HOLD: text(c,'Tu tiens…' if down else 'Lâché',W/2,cy+95,38,MUTED,False,alpha=a)
    # les trois joueurs
    for i,name in enumerate(names):
        x=70+i*320; y=1060; k=prog(t,REVEAL+i*0.25,REVEAL+0.4+i*0.25); win=i==2; kw=prog(t,17.6,18.1) if win else 0
        box(c,x,y,300,300,28,mix(PANEL,GREEN_BG,kw),mix(LINE,GREEN,kw),a,5)
        text(c,name,x+150,y+65,44,TEXT,alpha=a)
        text(c,f'{held[i]:.1f} s'.replace('.',','),x+150,y+150,62,mix(TEXT,GREEN_TEXT,kw),alpha=a*k)
        if k<1: text(c,'? ? ?',x+150,y+150,62,MUTED,alpha=a*(1-k))
        n=1 if win and t>=17.6 else 0
        text(c,f'{n} jeton',x+150,y+240,40,YEL if n else MUTED,n>0,alpha=a)
    if t>=REVEAL+0.8 and t<17.6:
        k=prog(t,REVEAL+0.8,REVEAL+1.2)*(1-prog(t,17.2,17.6))
        text(c,'Temps retiré à tous les trois',W/2,1430,44,RED2,alpha=a*k)
    if t>=17.6: text(c,'Lilith gagne la manche',W/2,1430,48,GREEN,alpha=a*prog(t,17.6,18.1))
    caption(c,t,[(0,'Chacun a une réserve secrète de 3 minutes.'),
                 (4.2,'À chaque manche, tout le monde garde le doigt appuyé, puis lâche quand il veut.'),
                 (10.0,'Le temps tenu est retiré de la réserve, même si on perd.'),
                 (14.4,'Celui qui a tenu le plus longtemps gagne un jeton.'),
                 (18.6,'Après 9 manches, le plus de jetons gagne.')],a)

# ---------------- Gomoku à l'aveugle ----------------
def gomoku(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 1 · ÉPREUVE DE PRISON',"Gomoku à l'aveugle",a)
    S=88; ox=(W-10*S)/2; oy=400; X=lambda q: ox+q*S; Y=lambda r: oy+r*S
    for k in range(11):
        line(c,X(0),Y(k),X(10),Y(k),BOARD,4,a); line(c,X(k),Y(0),X(k),Y(10),BOARD,4,a)
    # pierres dans l'ordre de pose : une pour toi, une pour l'adversaire
    order=[(5,5,1),(4,5,2),(4,4,1),(5,4,2),(6,6,1),(6,4,2),(3,3,1),(7,4,2),(7,7,1),(3,6,2)]
    good=[(3,3),(4,4),(5,5),(6,6),(7,7)]
    # second exemple : même grille, mais la pierre du centre est à l'adversaire
    bad={(5,5):2,(4,5):1}
    T0=1.2; STEP=0.72; CLAIM=10.4; REVEAL=13.0; SECOND=15.8; FAIL=17.8
    second=t>=SECOND
    # fondu très court entre les deux exemples
    sw=1-prog(t,SECOND-0.35,SECOND)*(1-prog(t,SECOND,SECOND+0.35)) if abs(t-SECOND)<0.35 else 1
    rev=prog(t,FAIL,FAIL+0.4) if second else prog(t,REVEAL,REVEAL+0.4)
    for i,(r,q,p) in enumerate(order):
        tm=T0+i*STEP
        if t<tm: continue
        if second: p=bad.get((r,q),p)
        k=prog(t,tm,tm+0.25); al=a*k*sw
        disc(c,X(q),Y(r),38*(0.6+0.4*k),0,al)
        if rev>0: disc(c,X(q),Y(r),38,p,al*rev)
        # rappel bref : à qui est la pierre qu'on vient de poser
        flash=(1-prog(t,tm+0.45,tm+0.7))*(0 if second else 1)
        if flash>0: disc(c,X(q),Y(r),38,p,al*flash)
        if (r,q) in good:
            j=good.index((r,q)); ts=(SECOND+0.4 if second else CLAIM)+j*0.25; ks=prog(t,ts,ts+0.2)
            wrong=second and p==2 and rev>0.5
            if ks>0:
                c.new_path(); c.arc(X(q),Y(r),41,0,2*math.pi); c.set_source_rgba(*YEL,al*ks); c.set_line_width(9); c.stroke()
            if wrong: cross(c,X(q),Y(r),24,al,(1,1,1),9)
    if t<T0+10*STEP:
        text(c,'Toi',W/2-190,1390,42,TEXT,align='l',alpha=a); disc(c,W/2-230,1376,20,1,a)
        text(c,'Adversaire',W/2+60,1390,42,TEXT,align='l',alpha=a); disc(c,W/2+20,1376,20,2,a)
    elif second and t>=FAIL: text(c,'Annonce fausse : défaite',W/2,1400,60,RED2,alpha=a*rev)
    elif not second and t>=REVEAL: text(c,'Victoire !',W/2,1400,72,GREEN,alpha=a*rev*sw)
    elif t>=CLAIM: text(c,'« Gomoku ! »',W/2,1400,68,YEL,alpha=a*sw*prog(t,CLAIM,CLAIM+0.3))
    caption(c,t,[(0,'Chacun pose une pierre à son tour sur une grille de 11 sur 11.'),
                 (4.6,'Mais toutes ont la même couleur : retiens bien les tiennes !'),
                 (9.2,'5 pierres alignées à toi ? Annonce « Gomoku » et désigne-les.'),
                 (13.4,'Annonce juste : victoire.'),
                 (15.8,'Une seule pierre adverse dans la ligne : défaite immédiate.')],a)

# ---------------- Wall Go ----------------
WG=7
# (moment, joueur, départ, étape, arrivée, côté du mur) ; cases (ligne, colonne)
WALLGO=[(4.8,1,(1,1),(1,2),(1,3),'E'),(9.6,2,(1,5),(1,4),(2,4),'O'),
        (12.6,1,(5,5),(5,4),(5,3),'E'),(13.2,2,(5,1),(4,1),(4,2),'S'),(13.8,1,(1,3),(0,3),(0,3),'E'),
        (14.4,2,(4,2),(4,3),(4,3),'S'),(15.0,1,(5,3),(6,3),(6,3),'E'),(15.6,2,(4,3),(4,3),(4,3),'O'),
        (16.2,1,(0,3),(1,3),(2,3),'S'),(16.8,2,(4,3),(3,3),(3,3),'O')]
def wallgo(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISONS 2 ET 3','Wall Go',a)
    S=136; ox=(W-WG*S)/2; oy=400; mid=lambda p: (ox+(p[1]+0.5)*S, oy+(p[0]+0.5)*S)
    FIN=17.6; kf=prog(t,FIN,FIN+0.7); border=[4,4,4,3,3,4,4]      # territoire blanc : colonnes < border[ligne]
    for r in range(WG):
        for q in range(WG):
            col=mix(PANEL2,WHITE,0.22*kf) if q<border[r] else mix(PANEL2,RED,0.38*kf)
            box(c,ox+q*S+5,oy+r*S+5,S-10,S-10,14,col,col,a)
    pawns=[[1,(1,1)],[1,(5,5)],[2,(1,5)],[2,(5,1)]]; walls=[]; active=None
    for i,(tm,pl,src,via,dst,side) in enumerate(WALLGO):
        slow=i<2; dur=1.4 if slow else 0.35; tw=(tm+2.7 if i==0 else tm+1.6) if slow else tm+0.35
        if t>=tm-(0.8 if slow else 0) and t<tw+0.3: active=(pl,src,dst,t<tm)
        if t<tm: continue
        k=clamp((t-tm)/dur)*2; p,q=(src,via) if k<1 else (via,dst); e=ease(k if k<1 else k-1)
        for pw in pawns:
            if pw[0]==pl and pw[1]==src: pw[1]=dst; pw[2:]=[(mid(p)[0]+(mid(q)[0]-mid(p)[0])*e,mid(p)[1]+(mid(q)[1]-mid(p)[1])*e)]
        if t>=tw: walls.append((dst,side,prog(t,tw,tw+0.35)))
    if active and active[3]:                                  # cases possibles avant le premier déplacement
        for r in range(WG):
            for q in range(WG):
                d=abs(r-active[1][0])+abs(q-active[1][1])
                if 0<d<=2 and (r,q) not in [p[1] for p in pawns] and active[0]==1:
                    c.new_path(); c.arc(*mid((r,q)),14,0,2*math.pi); c.set_source_rgba(*RED2,a*prog(t,4.0,4.4)); c.fill()
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    for (r,q),side,k in walls:
        x1,y1,x2,y2={'E':(q+1,r,q+1,r+1),'O':(q,r,q,r+1),'S':(q,r+1,q+1,r+1),'N':(q,r,q+1,r)}[side]
        mx,my=(x1+x2)/2,(y1+y2)/2
        line(c,ox+(mx+(x1-mx)*k)*S,oy+(my+(y1-my)*k)*S,ox+(mx+(x2-mx)*k)*S,oy+(my+(y2-my)*k)*S,YEL,16,a*k)
    c.set_line_cap(cairo.LINE_CAP_BUTT)
    for pw in pawns:
        x,y=pw[2] if len(pw)>2 else mid(pw[1]); sel=active and active[0]==pw[0] and pw[1] in active[1:3]
        disc(c,x,y,44,pw[0],a,edge=YEL if sel else None,width=8 if sel else 4)
    if kf>0:
        text(c,'26 cases',W/2-240,1430,64,WHITE,alpha=a*kf); text(c,'23 cases',W/2+240,1430,64,RED2,alpha=a*kf)
    caption(c,t,[(0,'Un plateau de 7 sur 7 et 2 pions chacun.'),
                 (3.8,'Déplace un pion de 0 à 2 cases…'),
                 (7.0,'… puis pose un mur sur un côté de sa case.'),
                 (10.6,'On ne traverse ni les murs, ni les pions.'),
                 (14.0,'La partie s’arrête quand les deux couleurs sont séparées.'),
                 (18.2,'Le plus grand territoire gagne.')],a)

# ---------------- Pelouse ----------------
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'partie_pelouse.json'),encoding='utf-8') as f: PARTIE=json.load(f)
PELOUSE_COL={1:(0xe9/255,0xdd/255,0xe3/255),2:STONE,9:(0x5c/255,0x4a/255,0x54/255)}
def pelouse_times():
    """Moment de chaque coup : les premiers lentement, une pause pour le coup refusé, puis en accéléré."""
    out=[]; t=2.6
    for i in range(len(PARTIE['coups'])):
        if i==PARTIE['refus']['apres']: t=11.2
        out.append(t); t+=1.0 if i<2 else (0.32 if i<PARTIE['refus']['apres'] else 0.42)
    return out
PELOUSE_T=pelouse_times()
def icon_swap(c,x,y,s,a,col=YEL):
    for d in (-1,1):
        yy=y+d*s*0.22; line(c,x-s*0.42,yy,x+s*0.42,yy,col,s*0.1,a)
        tip=x+d*s*0.45; c.new_path(); c.move_to(tip,yy); c.line_to(tip-d*s*0.24,yy-s*0.17); c.line_to(tip-d*s*0.24,yy+s*0.17); c.close_path()
        c.set_source_rgba(*col,a); c.fill()
def icon_stone(c,x,y,s,a,col=YEL):
    rrect(c,x-s*0.36,y-s*0.36,s*0.72,s*0.72,s*0.1); c.set_source_rgba(*col,a); c.set_line_width(s*0.1); c.stroke()
    c.rectangle(x-s*0.18,y-s*0.18,s*0.36,s*0.36); c.fill()
def pelouse(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 1','Pelouse',a)
    N=14; S=64; ox=(W-N*S)/2; oy=540; cell=lambda i: (ox+(i%N)*S,oy+(i//N)*S)
    coups=PARTIE['coups']; done=last_step(t,PELOUSE_T); grid={2*N+2:(1,1),11*N+11:(2,1)}
    for i in range(done+1):
        m=coups[i]; k=prog(t,PELOUSE_T[i],PELOUSE_T[i]+0.25)
        for x in ([m['pierre']] if 'pierre' in m else m['cases']): grid[x]=(9 if 'pierre' in m else m['j'],k)
    BONUS=14.0; glow=prog(t,BONUS,BONUS+0.4)*(1-prog(t,17.4,17.8))
    for i in range(N*N):
        x,y=cell(i); rrect(c,x+2,y+2,S-4,S-4,8); c.set_source_rgba(*PANEL2,a); c.fill()
        if i in grid:
            v,k=grid[i]; z=(S-4)*(0.5+0.5*k); rrect(c,x+S/2-z/2,y+S/2-z/2,z,z,8); c.set_source_rgba(*PELOUSE_COL[v],a*k); c.fill()
            if v==9: icon_stone(c,x+S/2,y+S/2,34,a*k,MUTED)
    for i,b in PARTIE['bonus']:
        if i in grid: continue
        x,y=cell(i); (icon_swap if b=='echange' else icon_stone)(c,x+S/2,y+S/2,40,a)
    # file commune
    nxt=next((i for i in range(done+1,len(coups)) if 'file' in coups[i]),None)
    qa=a*(1-glow)*(1-prog(t,18.0,18.4))
    if nxt is not None and qa>0:
        text(c,'File commune',ox,390,34,MUTED,False,'l',qa)
        for j,shape in enumerate(coups[nxt]['file']):
            u=24; x0=ox+j*182; hot=j==coups[nxt]['choix']
            for r,q in shape:
                rrect(c,x0+q*u,418+r*u,u-3,u-3,4); c.set_source_rgba(*(RED2 if hot else MUTED),qa); c.fill()
    if glow>0:
        icon_swap(c,150,440,70,a*glow); text(c,'choisir plus loin',210,425,38,TEXT,False,'l',a*glow); text(c,'dans la file',210,472,38,TEXT,False,'l',a*glow)
        icon_stone(c,610,440,70,a*glow); text(c,'poser une pierre',670,425,38,TEXT,False,'l',a*glow); text(c,'qui bloque',670,472,38,TEXT,False,'l',a*glow)
    # coup refusé : la pièce touche l'adversaire
    kr=prog(t,8.8,9.1)*(1-prog(t,10.8,11.1))
    if kr>0:
        pts=[cell(i) for i in PARTIE['refus']['cases']]
        for x,y in pts: rrect(c,x+2,y+2,S-4,S-4,8); c.set_source_rgba(*RED2,a*kr*0.75); c.fill()
        cross(c,sum(p[0] for p in pts)/len(pts)+S/2,sum(p[1] for p in pts)/len(pts)+S/2,50,a*kr*prog(t,9.3,9.6),(1,1,1),14)
    q=PARTIE['carre']; ks=prog(t,19.4,20.0)
    if ks>0:
        rrect(c,ox+q['colonne']*S,oy+q['ligne']*S,q['cote']*S,q['cote']*S,10); c.set_source_rgba(*YEL,a*ks); c.set_line_width(12); c.stroke()
        text(c,'Carré de 5 : gagné !',W/2,460,64,GREEN,alpha=a*ks)
    caption(c,t,[(0,'Chacun son tour, on pose la pièce suivante de la file, tournée comme on veut.'),
                 (5.6,'Elle doit toucher ton territoire, mais jamais celui de l’adversaire.'),
                 (11.0,'Les bonus permettent de choisir une autre pièce, ou de bloquer une case avec une pierre.'),
                 (17.6,'Après 12 pièces chacun, le plus grand carré plein gagne.')],a)

# ---------------- Équation Haut-Bas ----------------
def equation(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 1 · ÉLIMINATION','Équation Haut-Bas',a)
    nums=['6','3','4','2']; ops=['+','−','×']
    TN=[2.4,2.7,3.0,7.6]; TO=[3.6,3.9,4.2]; UP=12.4; DOWN=15.4; SHOW=18.4; WIN=22.0
    # jetons du pot : mise de départ, 1re mise, 2e mise
    pot=3*(t>=1.2)+4*(t>=6.4)+5*(t>=9.0)
    text(c,f'Pot : {pot} jetons',W/2,400,48,YEL,alpha=a*prog(t,1.2,1.6))
    cw=118; gap=18; xs=[(W-(7*cw+6*gap))/2+i*(cw+gap) for i in range(7)]
    for i,n in enumerate(nums):
        k=prog(t,TN[i],TN[i]+0.35); hot=i==3 and t<9.4
        card(c,xs[i],460+(1-k)*40,cw,150,n,76,a*k,edge=YEL if hot else LINE)
    for i,o in enumerate(ops):
        k=prog(t,TO[i],TO[i]+0.35); card(c,xs[4+i],460+(1-k)*40,cw,150,o,76,a*k,col=RED2)
    text(c,'Tes cartes',W/2,665,36,MUTED,False,alpha=a*prog(t,2.4,2.8))
    # les deux équations, écrites carte par carte
    for (t0,eq,val,lab,y) in [(UP,['6','×','3','+','4','−','2'],'20','HAUT · viser 20',720),(DOWN,['6','+','3','−','4','×','2'],'1','BAS · viser 1',930)]:
        ka=prog(t,t0-1.8 if t0==UP else t0-0.4,t0-1.4 if t0==UP else t0)*a
        if ka<=0: continue
        kw=prog(t,WIN,WIN+0.5)
        box(c,70,y,W-140,185,28,mix(PANEL,GREEN_BG,kw),mix(LINE,GREEN,kw),ka,5)
        text(c,lab,110,y+50,34,MUTED,align='l',alpha=ka)
        for i,s in enumerate(eq):
            text(c,s,165+i*84,y+140,70,RED2 if i%2 else TEXT,alpha=ka*prog(t,t0+i*0.18,t0+i*0.18+0.2))
        text(c,f'= {val}',W-110,y+140,84,mix(GREEN,GREEN_TEXT,kw),align='r',alpha=ka*prog(t,t0+1.4,t0+1.7))
    # les adversaires
    for i,(name,ann,eq) in enumerate([('Méphisto','Haut','10 + 9 − 2 ÷ 4 = 18,5'),('Lilith','Bas','7 − 8 + 5 ÷ 2 = 1,5')]):
        k=prog(t,SHOW+i*0.4,SHOW+0.4+i*0.4)*a; y=1145+i*100
        box(c,70,y,W-140,84,20,PANEL,LINE,k)
        text(c,f'{name} · {ann}',105,y+55,38,TEXT,align='l',alpha=k); text(c,eq,W-105,y+55,38,MUTED,False,'r',k)
    if t>=WIN: text(c,'Tu annonçais « Les deux » : tout le pot !',W/2,1430,48,GREEN,alpha=a*prog(t,WIN,WIN+0.5))
    caption(c,t,[(0,'Chacun paie 1 jeton, puis reçoit 3 chiffres et 3 opérations.'),
                 (5.4,'On mise, un 4e chiffre arrive, et on mise encore.'),
                 (10.2,'Utilise toutes tes cartes. « Haut » vise 20, « Bas » vise 1.'),
                 (16.6,'Les plus proches de 20 et de 1 se partagent le pot.'),
                 (20.8,'« Les deux » : il faut gagner des deux côtés, sinon rien.')],a)

# ---------------- Gradation ----------------
SHADE=[(0xe8/255,0xc9/255,0xd2/255),(0xb0/255,0x60/255,0x7a/255),(0x5a/255,0x14/255,0x26/255)]
shade_of=lambda v: SHADE[0 if v<=3 else 1 if v==4 else 2]
def cube(c,cx,cy,s,v,face=1,a=1,edge=LINE,width=5):
    """face : 0 = valeur cachée, 1 = valeur visible (la teinte se voit toujours)."""
    if a<=0: return
    col=shade_of(v); box(c,cx-s/2,cy-s/2,s,s,s*0.16,col,edge,a,width)
    tc=(0.11,0.05,0.07) if v<=3 else (1,1,1)
    if face<1: text(c,'?',cx,cy+s*0.2,s*0.56,tc,alpha=a*(1-face))
    if face>0: text(c,str(v),cx,cy+s*0.2,s*0.56,tc,alpha=a*face)
def gradation(c,t,D):
    background(c); a=fade(t,D)
    header(c,'SAISON 3 · DEMI-FINALE','Gradation',a)
    # manches montrées : (début, réponse, révélation, fin, ton cube, cube adverse, qui commence)
    rounds=[(5.6,8.4,11.0,13.4,6,5,2),(13.8,14.8,16.0,99,1,7,1)]
    used=set(); score=0
    xs=[W/2+(v-4)*132 for v in range(1,8)]
    for (t0,t1,t2,t3,me,foe,first) in rounds:
        tm,tf=(t1,t0) if first==2 else (t0,t1)
        if t>=tm: used.add(me)
        if t>=t2+0.4: score+=1
        out=1-prog(t,t3-0.4,t3)
        if t<t0 or out<=0: continue
        rev=prog(t,t2,t2+0.4); won=prog(t,t2+0.4,t2+0.8)
        for (tp,x,v,win) in [(tm,W/2-200,me,True),(tf,W/2+200,foe,False)]:
            if t<tp: continue
            k=prog(t,tp,tp+0.4); al=a*k*out*(1 if win else 1-0.5*won)
            face=1 if win else rev
            cube(c,x,740+(1-k)*(90 if win else -90),260,v,face,al,mix(LINE,GREEN,won) if win else LINE,5+7*(won if win else 0))
        text(c,'bat' if won>0.5 else 'contre',W/2,752,46 if won>0.5 else 36,GREEN if won>0.5 else MUTED,alpha=a*out*prog(t,max(tm,tf),max(tm,tf)+0.3))
    text(c,'Toi',W/2-200,560,46,TEXT,alpha=a*prog(t,5.2,5.6)); text(c,'Adversaire',W/2+200,560,46,TEXT,alpha=a*prog(t,5.2,5.6))
    text(c,f'Manches gagnées : {score}',W/2,420,44,GREEN if score else MUTED,alpha=a*prog(t,5.2,5.6))
    # tes cubes et leurs teintes
    text(c,'Tes 7 cubes',W/2,1050,40,MUTED,False,alpha=a)
    for v in range(1,8): cube(c,xs[v-1],1140,112,v,1,a*prog(t,0.3+v*0.12,0.6+v*0.12)*(0.18 if v in used else 1),width=3)
    for (v1,v2,lab,t0) in [(1,3,'clair',2.4),(4,4,'moyen',2.9),(5,7,'foncé',3.4)]:
        k=prog(t,t0,t0+0.4)*a; x1,x2=xs[v1-1]-52,xs[v2-1]+52
        line(c,x1,1225,x2,1225,shade_of(v1) if v1<5 else (0.55,0.16,0.27),8,k); text(c,lab,(x1+x2)/2,1285,40,TEXT,False,alpha=k)
    if t>=18.6: text(c,'2 parties gagnées = match gagné',W/2,1400,48,YEL,alpha=a*prog(t,18.6,19.1))
    caption(c,t,[(0,'Chacun a 7 cubes, de 1 à 7. Leur teinte est visible : clair, moyen ou foncé.'),
                 (5.8,'Le premier pose un cube caché. L’autre voit sa teinte, et répond.'),
                 (10.8,'Le plus grand gagne la manche…'),
                 (13.6,'… sauf le 1, qui bat le 7 !'),
                 (16.8,'On joue 7 manches par partie. Il faut gagner 2 parties.')],a)

SCENES=[('baghchal',baghchal,23.0),('hitstay',hitstay,23.5),('enchere',enchere,22.0),('gomoku',gomoku,20.5),
        ('wallgo',wallgo,21.0),('pelouse',pelouse,22.0),('equation',equation,25.5),('gradation',gradation,21.5)]

if __name__=='__main__':
    if len(sys.argv)!=5 or sys.argv[1]!='still': sys.exit(__doc__)
    render.SCENES=SCENES; render.still(sys.argv[2],float(sys.argv[3]),sys.argv[4])
