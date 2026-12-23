import numpy as np, wave, subprocess, os, importlib.util, inspect, re
spec=importlib.util.spec_from_file_location('r','render.py'); r=importlib.util.module_from_spec(spec); spec.loader.exec_module(r)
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

SAY=[('−1','moins un'),('+1','plus un'),('« 1 »','un'),('1 à 8','un à huit'),("l'équation","l'équation"),(' : ',', '),('…',''),('!','.')]
def say_text(s):
    for a,b in SAY: s=s.replace(a,b)
    return s

def steps_of(fn):
    m=re.search(r'caption\(c,t,\[(.*?)\],a\)',inspect.getsource(fn),re.S); return eval('['+m.group(1)+']')

os.makedirs('clips',exist_ok=True)
for i,(name,fn,D) in enumerate(r.SCENES):
    if name in ('intro','outro'): continue
    silent=f'clips/{name}_silent.mp4'; r.render_scene(name,fn,D,silent)
    write_wav(f'clips/{name}_music.wav',music(D,i))
    st=steps_of(fn); inputs=['-i',silent,'-i',f'clips/{name}_music.wav']; parts=[]; labels=[]
    for k,(s,txt) in enumerate(st):
        p=f'clips/{name}_vo{k}.wav'
        subprocess.run(['espeak-ng','-v','mb-fr1','-s','158','-p','42','-w',p,say_text(txt)],check=True,capture_output=True)
        inputs+=['-i',p]; ms=int((s+(0.5 if k==0 else 0.15))*1000)
        parts.append(f'[{k+2}:a]aresample=44100,adelay={ms}|{ms},apad[v{k}]'); labels.append(f'[v{k}]')
    fc=';'.join(parts)+f';{"".join(labels)}amix=inputs={len(labels)}:normalize=0,volume=1.5,asplit=2[vo][sc];'
    fc+='[1:a]volume=0.33[mu];[mu][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[duck];'
    fc+=f'[duck][vo]amix=inputs=2:normalize=0,alimiter=limit=0.95,atrim=0:{D}[aout]'
    tmp=f'clips/{name}.tmp.mp4'
    subprocess.run(['ffmpeg','-y','-loglevel','error',*inputs,'-filter_complex',fc,'-map','0:v','-map','[aout]',
                    '-vf','scale=720:1280','-c:v','libx264','-preset','veryfast','-crf','26','-pix_fmt','yuv420p',
                    '-c:a','aac','-b:a','96k','-movflags','+faststart','-shortest',tmp],check=True)
    os.replace(tmp,f'clips/regles-{name}.mp4'); print('ok',name)
