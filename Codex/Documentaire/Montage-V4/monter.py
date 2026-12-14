"""Montage V4. Lancer avec Python et Pillow, ffmpeg et ffprobe dans PATH."""
import json, shutil, subprocess, tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
from visuels import ROOT, SRC, ASSETS, make_cards, label
from sous_titres import phrases

OUT=ROOT.parent
BUILD=Path(tempfile.mkdtemp(prefix='.rendu-',dir=ROOT))
FPS=24
V3=OUT/'creer-l-intangible-pola-ia-v3-1080p.mp4'
TARGET=OUT/'creer-l-intangible-pola-ia-v4-1080p.mp4'
def load(name):return json.loads((SRC/name).read_text(encoding='utf-8-sig'))
timing=load('timing.json')['scenes']
voices=load('audio_meta.json')['voices']
def ff(args):
    subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y',*map(str,args)],check=True,cwd=BUILD)
def probe(path):
    return float(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=duration','-of','csv=p=0',str(path)]))
def frames(t):return int(round(t*FPS))
def tc(t):
    n=round(t*1000);return f'{n//3600000:02}:{n//60000%60:02}:{n//1000%60:02},{n%1000:03}'

# Chaque coupe est exprimée par sa fin locale, en secondes. None atteint la fin du chapitre.
def cut(end,media,start=0,title=None,crop=None):
    return end,media,start,title,crop
plan=[
 [cut(4.8,'s01a',0,('Cameroun','Les origines d’une vocation')),cut(10,'s01b',0,('Fabrice Tachago Pola','18 ans · Terminale C')),cut(None,'s01b',5.2,None,(.62,.02,.08))],
 [cut(6.7,'s02a',0,('Chez son cousin développeur','Que peut-on créer en informatique ?')),cut(9.8,'s02a',4.8,None,(.67,.23,.02)),cut(None,'code')],
 [cut(3.7,'s03a',0,('Université de Yaoundé I','Études en informatique')),cut(5.8,'s03b',.3),cut(10.5,'graph'),cut(12.7,'s03c',.1,('Master en informatique','2015')),cut(None,'steg')],
 [cut(7.4,'v3',46.35),cut(None,'s04b',0,('MATRIIX','Logiciel de gestion pour les PME'))],
 [cut(3.4,'s05a',.2),cut(9.3,'stock'),cut(None,'s05b',.1)],
 [cut(6.3,'v3',75.7),cut(9.3,'s06a',.6,('Interface SA','Douala · 2019–2021')),cut(None,'input')],
 [cut(5.7,'s07a',0,('Personne-ressource technique','Accompagnement du client')),cut(12.5,'pipeline'),cut(None,'s07b',.2)],
 [cut(None,'v3',109.92)],
 [cut(5.4,'s09a',0),cut(11.7,'systems'),cut(17.2,'s09b',.5),cut(None,'coverage')],
 [cut(4.85,'v3',144.88),cut(8.3,'s10b',.1,('Fujitsu Consulting Canada','Québec · Depuis 2023')),cut(None,'cv')],
 [cut(5.2,'v3',157.05),cut(12.95,'land'),cut(17.8,'s11a',0,('Conseil technique','Propositions aux architectes')),cut(None,'s11a',4.9,None,(.83,.12,.06))],
 [cut(7.3,'s12a',0,('Consultation indépendante','Québec · Mandat parallèle à Fujitsu')),cut(None,'finance')],
 [cut(5.8,'speed'),cut(10.5,'bugs'),cut(12.2,'v3',203.5),cut(None,'s13a',.3)],
 [cut(2.9,'s14a',0),cut(None,'cert')],
 [cut(5.9,'ask'),cut(11.1,'process'),cut(None,'result')],
 [cut(7.0,'s16a',.1,('Automne 2026','Formation en intelligence artificielle')),cut(None,'s16b',0,('Apprentissage automatique','Grands modèles de langage'))],
 [cut(6.4,'s17a',0,('Construire sa propre entreprise','Une ambition de Fabrice'),(.58,.40,.02)),cut(11.6,'s17a',2.7,('Petites, moyennes et grandes entreprises','Développement logiciel et intelligence artificielle'),(.58,.40,.02)),cut(None,'vision')],
 [cut(4.3,'s01b',3.4,None,(.68,.01,.18)),cut(8.4,'s05a',1),cut(12.4,'stock'),cut(16,'s05b',2.2),cut(20.8,'s18a',1),cut(None,'end')]
]
extra={4:2.2,9:2.2,14:3.0}
counts=[frames(s['dur']+extra.get(i,0)) if i<17 else frames(29.85) for i,s in enumerate(timing)]
origins=[sum(counts[:i])/FPS for i in range(18)]
total=sum(counts)/FPS
gfx=make_cards()
for key,im in gfx.items():im.save(BUILD/(key+'.png'))
jobs=[]
for i, cuts in enumerate(plan):
    prev=0
    for end,media,src_start,title,crop in cuts:
        stop=counts[i] if end is None else frames(end)
        jobs.append((i,media,src_start,title,crop,stop-prev))
        prev=stop
    assert prev==counts[i]

def render(index_job):
    index,(chapter,media,start,title,crop,n)=index_job
    dur=n/FPS
    args=['-threads','2']
    if media in gfx:
        args+=['-loop','1','-framerate','24','-i',BUILD/(media+'.png')]
        filters='setsar=1'
        # Dévoiler les étapes à la lecture, puis conserver la composition complète.
        if media in ('input','vision','process','pipeline'):
            bg='0xf4f0e6' if media in ('input','vision') else '0x101f32'
            filters+=f",drawbox=x=0:y=503:w=iw:h=150:c={bg}:t=fill:enable='lt(t,1.45)'"
            filters+=f",drawbox=x=0:y=653:w=iw:h=198:c={bg}:t=fill:enable='lt(t,2.9)'"
        if media=='code':
            filters+=",drawbox=x=1080:y=529:w=670:h=140:c=0x20374a:t=fill:enable='lt(t,1.75)'"
        if media=='steg':
            filters+=",drawbox=x=958:y=550:w=825:h=150:c=0xf4f0e6:t=fill:enable='lt(t,1.05)'"
    else:
        path=V3 if media=='v3' else ASSETS/'shots'/(media+'.mp4')
        available=probe(path)-start
        args+=['-ss',start,'-i',path]
        filters='setpts=PTS-STARTPTS'
        if available<dur:
            filters+=f',setpts={dur/max(available-.05,.1):.8f}*PTS'
        if crop:
            size,x,y=crop
            filters+=f',crop=trunc(iw*{size}/2)*2:trunc(ih*{size}/2)*2:iw*{x}:ih*{y}'
        filters+=',fps=24,scale=1920:1080:flags=bicubic,setsar=1,tpad=stop_mode=clone:stop_duration=0.2'
    if title:
        p=BUILD/f'label{index}.png';label(*title).save(p)
        args+=['-i',p]
        filters='[0:v]'+filters+'[foot];[foot][1:v]overlay=0:0:format=auto'
    if media=='end':
        filters+=f',fade=t=out:st={dur-.85:.6f}:d=0.85'
    filters+=',scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
    dest=BUILD/f'v{index:03}.mp4'
    ff([*args,'-filter_complex_threads','2','-filter_threads','2','-filter_complex' if title else '-vf',filters,'-map_metadata','-1','-map_chapters','-1','-an','-frames:v',n,'-c:v','libx264','-threads','4','-preset','veryfast','-crf','17','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','24000',dest])
    if frames(probe(dest))!=n:raise ValueError(f'Durée du plan {index}')
    print(f'Plan {index+1}/{len(jobs)}  {media}',flush=True)
    return dest

def sound():
    args=[]; filters=[];labels=[]; cues=[]
    def layer(path,chain):
        i=len(labels);args.extend(['-i',path]);filters.append(f'[{i}:a]{chain}[a{i}]');labels.append(f'[a{i}]')
    last={'s18a':.45,'s18b':20.85,'s18c':22.28,'s18d':26.65}
    for v in voices:
        key=v['id'];i=int(key[1:3])-1
        at=origins[i]+(last[key] if key in last else timing[i]['voiceAt'])
        layer(ASSETS/'voice'/(key+'.wav'),f'aresample=48000,aformat=channel_layouts=stereo,adelay={round(at*1000)}:all=1')
        for a,b,s in phrases(key,v['words']):
            cues.append([at+a,at+b+.085,s])
    for i in range(len(cues)-1):cues[i][1]=min(cues[i][1],cues[i+1][0]-.001)
    (BUILD/'fr.srt').write_text('\n\n'.join(f'{i+1}\n{tc(a)} --> {tc(b)}\n{s}' for i,(a,b,s) in enumerate(cues)),encoding='utf-8')
    tracks=[('m1-origines',0,origins[3]+.8,0),('m2-premieres',origins[3]-.7,origins[7]+.8,0),('m3-international',origins[7]-.7,origins[10]+.8,0),('m4-technologie',origins[10]-.7,origins[14]+.7,0),('m4-technologie',origins[14]-.7,origins[16]+.7,21),('m5-vision',origins[16]-.7,total,54)]
    for key,a,b,offset in tracks:
        d=b-a
        layer(ASSETS/'music'/(key+'.mp3'),f'aloop=loop=2:size=10000000,atrim=start={offset}:duration={d},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,volume=0.16,afade=t=in:d=1.45,afade=t=out:st={d-1.45}:d=1.45,adelay={round(1000*a)}:all=1')
    filters+=[''.join(labels)+f'amix=inputs={len(labels)}:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=8,aresample=48000,apad,atrim=duration={total}[mix]']
    ff([*args,'-filter_complex_threads','2','-filter_complex',';'.join(filters),'-map','[mix]','-c:a','aac','-b:a','224k',BUILD/'mix.m4a'])

def main():
    print(BUILD,flush=True)
    sound()
    with ThreadPoolExecutor(max_workers=2) as pool:segments=list(pool.map(render,enumerate(jobs)))
    (BUILD/'list.txt').write_text(''.join(f"file '{p.name}'\nduration {job[-1]/FPS:.9f}\n" for p,job in zip(segments,jobs)))
    names=['Le débat familial','La réponse du cousin','Université de Yaoundé I','Expert3Dev à Yaoundé','MATRIIX chez le client','Interface SA à Douala','Personne-ressource technique','Accenture à Maurice','Qualité logicielle','CV Québec','Registre foncier du Québec','Consultation indépendante','Performance en production','Certifications Microsoft','Une demande en langage naturel','Formation en IA','Le projet entrepreneurial','La réponse de Fabrice']
    meta=';FFMETADATA1\ntitle=Créer l’intangible — POLA IA\n'
    for i,name in enumerate(names):
        meta+=f'[CHAPTER]\nTIMEBASE=1/24000\nSTART={sum(counts[:i])*1000}\nEND={sum(counts[:i+1])*1000}\ntitle={name}\n'
    (BUILD/'chapters.txt').write_text(meta,encoding='utf-8')
    ff(['-f','concat','-safe','0','-i',BUILD/'list.txt','-i',BUILD/'mix.m4a','-i',BUILD/'fr.srt','-f','ffmetadata','-i',BUILD/'chapters.txt','-map','0:v','-map','1:a','-map','2:s','-map_metadata','3','-map_chapters','3','-c:v','copy','-c:a','copy','-c:s','mov_text','-metadata:s:a:0','language=fra','-metadata:s:s:0','language=fra','-metadata:s:s:0','handler_name=Français','-disposition:s:0','0','-movflags','+faststart',TARGET])
    print([(names[i],tc(t)) for i,t in enumerate(origins)],flush=True)
    print('Durée',tc(total),flush=True)
    if BUILD.parent == ROOT and BUILD.name.startswith('.rendu-'):
        shutil.rmtree(BUILD)
if __name__=='__main__':main()

