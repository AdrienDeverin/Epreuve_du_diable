"""Fabrique les vidéos des règles dans clips/ : images, musique et voix off.

Tout refaire : python3 make_clips.py
Quelques jeux : python3 make_clips.py pelouse wallgo
Vérifier seulement que chaque phrase tient avant la suivante : python3 make_clips.py --minutage [jeux]
"""
import numpy as np, wave, subprocess, os, sys, inspect, re
import render as r, scenes_suite
r.SHOW_DOTS=False
SR=44100

def write_wav(path,x):
    x=np.clip(x,-1,1); d=(x*32767).astype(np.int16)
    with wave.open(path,'wb') as w: w.setnchannels(2 if d.ndim==2 else 1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())

def music(D, seed):
    """Ambiance sombre : nappe en mineur, battement de cœur grave, petites notes de cloche."""
    rng=np.random.default_rng(seed); n=int(D*SR); t=np.arange(n)/SR
    out=np.zeros(n)
    hz=lambda m: 440*2**((m-69)/12)
    chords=[[45,48,52],[41,45,48],[38,41,45],[40,44,47]]   # Lam, Fa, Rém, Mi
    seg=4.0
    for k in range(int(np.ceil(D/seg))+1):
        ch=chords[k%4]; a=int(k*seg*SR); b=min(n,int((k+1)*seg*SR+SR))
        if a>=n: break
        tt=np.arange(b-a)/SR
        env=np.minimum(1,tt/1.2)*np.minimum(1,np.maximum(0,(seg+1-tt))/1.0)
        for m in ch:
            f=hz(m); v=sum(np.sin(2*np.pi*f*h*tt+rng.random()*6)/h**1.6 for h in (1,2,3,4))
            v+=0.5*np.sin(2*np.pi*f*1.003*tt)
            out[a:b]+=0.06*env*v*(0.8+0.2*np.sin(2*np.pi*0.25*tt))
    # battement de cœur (80 bpm, double coup)
    beat=60/80
    for k in range(int(D/beat)+1):
        for off,amp in ((0,1),(0.22,0.6)):
            a=int((k*beat+off)*SR)
            if a>=n: continue
            L=min(n-a,int(0.35*SR)); tt=np.arange(L)/SR
            out[a:a+L]+=0.22*amp*np.sin(2*np.pi*(55+25*np.exp(-tt*30))*tt)*np.exp(-tt*9)
    # cloches
    for k in range(int(D/1.5)):
        if rng.random()<0.45: continue
        a=int((k*1.5+0.75)*SR); 
        if a>=n: continue
        m=chords[int(k*1.5/seg)%4][rng.integers(0,3)]+24
        L=min(n-a,int(2*SR)); tt=np.arange(L)/SR; f=hz(m)
        out[a:a+L]+=0.05*(np.sin(2*np.pi*f*tt)+0.3*np.sin(2*np.pi*f*2.76*tt))*np.exp(-tt*2.5)
    fade=np.minimum(1,t/0.8)*np.minimum(1,(D-t)/1.0)
    out*=fade; out/=max(1e-9,np.abs(out).max()); out*=0.9
    return out

# ---------- Voix off : Supertonic 3 (voix neuronale), lancée hors ligne avec sherpa-onnx ----------
MODEL=os.environ.get('VOIX_DIR',os.path.join(os.path.dirname(os.path.abspath(__file__)),'voix'))
SPEAKER,SPEED,STEPS=2,1.08,16      # voix de femme, posée ; plus de STEPS = plus soigné et plus lent
SAY=[('de 1 à 7','du 1 au 7'),('−1','moins 1'),('+1','plus 1'),('15 + le dé','15, plus le dé'),('« Hit »','hitte'),('« Stay »','Staï'),('Gomoku','gomokou'),('Deux « 1 »','Deux fois le 1'),('de 20 et de 1 se','de 20, et de 1, se'),('4e ','quatrième '),
     ('« ',''),(' »',''),('’',"'"),(' : ',', '),('!','.')]
NUM={0:'zéro',1:'un',2:'deux',3:'trois',4:'quatre',5:'cinq',6:'six',7:'sept',8:'huit',9:'neuf',10:'dix',11:'onze',12:'douze',
     13:'treize',14:'quatorze',15:'quinze',16:'seize',19:'dix-neuf',20:'vingt',60:'soixante'}
def say_text(s):
    for a,b in SAY: s=s.replace(a,b)
    s=re.sub(r'^…\s*','',s); s=re.sub(r'…$','.',s)
    return re.sub(r'\d+',lambda m: NUM[int(m.group())],s)

_tts=None
def synth(txt):
    """Phrase dite par la voix de synthèse : échantillons entre -1 et 1, et leur fréquence."""
    global _tts
    import sherpa_onnx as so
    if _tts is None:
        f=lambda n: os.path.join(MODEL,n)
        if not os.path.exists(f('voice.bin')): sys.exit(f'voix introuvable dans {MODEL} : voir LISEZMOI.md')
        m=so.OfflineTtsModelConfig(num_threads=2)
        m.supertonic=so.OfflineTtsSupertonicModelConfig(f('duration_predictor.int8.onnx'),f('text_encoder.int8.onnx'),
            f('vector_estimator.int8.onnx'),f('vocoder.int8.onnx'),f('tts.json'),f('unicode_indexer.bin'),f('voice.bin'))
        _tts=so.OfflineTts(so.OfflineTtsConfig(model=m))
    g=so.GenerationConfig(); g.sid,g.speed,g.num_steps,g.extra=SPEAKER,SPEED,STEPS,{'lang':'fr'}
    a=_tts.generate(txt,g); y=np.array(a.samples)
    loud=np.flatnonzero(np.abs(y)>0.01); y=y[max(0,loud[0]-1000):loud[-1]+4000]   # silences du début et de la fin
    y=y*0.11/np.sqrt(np.mean(y[np.abs(y)>0.01]**2))                                # même niveau pour toutes les phrases
    return np.clip(y,-0.95,0.95),a.sample_rate

def steps_of(fn):
    m=re.search(r'caption\(c,t,\[(.*?)\],a\)',inspect.getsource(fn),re.S); return eval('['+m.group(1)+']')

def voice(name,k,txt):
    """Écrit la phrase k de la voix off ; renvoie le fichier et sa durée en secondes."""
    p=f'clips/{name}_vo{k}.wav'; y,sr=synth(say_text(txt))
    with wave.open(p,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((y*32767).astype(np.int16).tobytes())
    with wave.open(p) as w: return p,w.getnframes()/w.getframerate()

def delay(s,k): return s+(0.5 if k==0 else 0.15)

def check_timing(name,st,D):
    """Une phrase ne doit pas déborder sur la suivante (ni sur la fin de la vidéo)."""
    ok=True; files=[]
    for k,(s,txt) in enumerate(st):
        p,length=voice(name,k,txt); files.append(p); end=delay(s,k)+length; limit=st[k+1][0]+0.15 if k+1<len(st) else D-0.3
        if end>limit: ok=False; print(f'ATTENTION {name} : « {txt} » finit à {end:.1f} s, limite {limit:.1f} s')
    return ok,files

os.makedirs('clips',exist_ok=True)
args=sys.argv[1:]; only_check='--minutage' in args; wanted=[x for x in args if x!='--minutage']
ALL=r.SCENES+scenes_suite.SCENES
unknown=set(wanted)-{n for n,*_ in ALL}
if unknown: sys.exit('jeu inconnu : '+', '.join(sorted(unknown)))
for i,(name,fn,D) in enumerate(ALL):
    if name in ('intro','outro') or (wanted and name not in wanted): continue
    ok,files=check_timing(name,steps_of(fn),D)
    if only_check: print('minutage',name,'ok' if ok else 'à revoir'); continue
    silent=f'clips/{name}_silent.mp4'; r.render_scene(name,fn,D,silent)
    write_wav(f'clips/{name}_music.wav',music(D,i))
    st=steps_of(fn); inputs=['-i',silent,'-i',f'clips/{name}_music.wav']; parts=[]; labels=[]
    for k,(s,txt) in enumerate(st):
        inputs+=['-i',files[k]]; ms=int(delay(s,k)*1000)
        parts.append(f'[{k+2}:a]aresample=44100,adelay={ms}|{ms},apad[v{k}]'); labels.append(f'[v{k}]')
    fc=';'.join(parts)+f';{"".join(labels)}amix=inputs={len(labels)}:normalize=0,volume=1.5,asplit=2[vo][sc];'
    fc+='[1:a]volume=0.33[mu];[mu][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[duck];'
    fc+=f'[duck][vo]amix=inputs=2:normalize=0,alimiter=limit=0.95,atrim=0:{D}[aout]'
    tmp=f'clips/{name}.tmp.mp4'
    subprocess.run(['ffmpeg','-y','-loglevel','error',*inputs,'-filter_complex',fc,'-map','0:v','-map','[aout]',
                    '-vf','scale=720:1280','-c:v','libx264','-preset','veryfast','-crf','26','-pix_fmt','yuv420p',
                    '-c:a','aac','-b:a','96k','-movflags','+faststart','-shortest',tmp],check=True)
    os.replace(tmp,f'clips/regles-{name}.mp4'); print('ok',name)
