from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageOps
import math

ROOT = Path(__file__).resolve().parent
SRC = ROOT.parents[2] / 'MotionDesign/pola-ia-documentaire'
ASSETS = SRC / 'assets'
NAVY, INK, WHITE, PAPER = '#101f32', '#172c42', '#f7f5ee', '#f4f0e6'
GOLD, TEAL, MUTE = '#f3bf70', '#93dbd0', '#a9bbca'
W, H = 1920, 1080

@lru_cache(None)
def font(size, style='sans'):
    name = {'sans':'segoeui', 'bold':'segoeuib','serif':'georgia','mono':'consola'}[style]
    return ImageFont.truetype('C:/Windows/Fonts/'+name+'.ttf',size)

def put(im, x, y, s, size, color, style='sans', maxw=1650):
    d = ImageDraw.Draw(im)
    f = font(size,style)
    while d.textlength(s,font=f)>maxw and size>23:
        size-=1
        f=font(size,style)
    d.text((x,y),s,font=f,fill=color,anchor='lt')

def base(section, title, light=False):
    im=Image.new('RGB',(W,H),PAPER if light else NAVY)
    d=ImageDraw.Draw(im)
    ink=INK if light else WHITE
    d.line((124,146,1796,146),fill='#99aaa9' if light else '#405568',width=2)
    put(im,124,79,section.upper(),39,'#47666b' if light else GOLD,'bold')
    put(im,121,194,title,90,ink,'serif')
    return im

def row(im,y,label,value,light=False):
    d=ImageDraw.Draw(im)
    ink=INK if light else WHITE
    d.line((124,y-29,1796,y-29),fill='#a4b4b1' if light else '#3a5062',width=2)
    put(im,124,y,label,53,ink,'bold',690)
    put(im,880,y,value,54,ink,'sans',920)

def story(section,title,lines,light=False):
    im=base(section,title,light)
    for i,(a,b) in enumerate(lines):
        row(im,392+150*i,a,b,light)
    return im

def stock():
    im=base('MATRIIX   /   État des stocks','Produit fini Y',True)
    put(im,125,368,'128',162,INK,'bold')
    put(im,134,560,'unités en stock',58,INK)
    put(im,957,368,'150',162,INK,'bold')
    put(im,963,560,'seuil d’alerte',58,INK)
    d=ImageDraw.Draw(im)
    d.line((750,385,750,640),fill='#a0b3ae',width=3)
    d.rounded_rectangle((126,710,1785,842),22,fill='#f2d7a0')
    put(im,168,746,'Sous le seuil de 22 unités',62,INK,'bold')
    return im

def graph():
    im=base('Université de Yaoundé I   /   Pascal','GRAPHE.PAS')
    put(im,125,400,'f(x) =',74,WHITE,'mono')
    put(im,125,515,'(x² − 1)',82,GOLD,'mono')
    d=ImageDraw.Draw(im)
    d.line((129,622,534,622),fill=GOLD,width=4)
    put(im,125,651,'(x − 2)',82,GOLD,'mono')
    x0,y0,x1,y1=745,200,1790,847
    def xy(x,y): return (x0+(x+6)/14*(x1-x0),y1-(y+11)/26*(y1-y0))
    d.rectangle((x0,y0,x1,y1),fill='#0b1829')
    for x in range(-6,9,2):
        a,b=xy(x,0);d.line((a,y0,a,y1),fill='#263c50',width=2)
    for y in range(-10,16,5):
        a,b=xy(0,y);d.line((x0,b,x1,b),fill='#263c50',width=2)
    zx,zy=xy(0,0)
    d.line((x0,zy,x1,zy),fill=MUTE,width=3);d.line((zx,y0,zx,y1),fill=MUTE,width=3)
    ax=xy(2,0)[0]
    for y in range(y0,y1,24):d.line((ax,y,ax,min(y+12,y1)),fill=GOLD,width=3)
    for i in range(0,140,3):
        x=-6+i/10
        d.line([xy(x,x+2),xy(x+.14,x+2.14)],fill=MUTE,width=3)
    for low,high in [(-6,1.999),(2.001,8)]:
        pts=[]
        for i in range(2600):
            x=low+(high-low)*i/2599;y=(x*x-1)/(x-2)
            if -11<=y<=15:pts.append(xy(x,y))
        d.line(pts, fill=TEAL,width=7)
    for x,y in [(-1,0),(1,0),(0,.5)]:
        a,b=xy(x,y);d.ellipse((a-7,b-7,a+7,b+7),fill=WHITE)
    put(im,ax+10,y0+12,'x = 2',36,GOLD,'mono')
    put(im,1490,825,'y = x + 2',36,MUTE,'mono')
    return im

def steg():
    im=base('Mémoire   /   Démonstration','Un message dans les pixels',True)
    pic=ImageOps.fit(Image.open(ASSETS/'shots/s03c.png').convert('RGB'),(770,430))
    bits=''.join(f'{b:08b}' for b in b'BONJOUR')
    for i,b in enumerate(bits):
        r,g,v=pic.getpixel((i,0));pic.putpixel((i,0),(r,g,v&254|int(b)))
    out=bytes(int(''.join(str(pic.getpixel((i+j,0))[2]&1) for j in range(8)),2) for i in range(0,len(bits),8)).decode()
    im.paste(pic,(125,360))
    put(im,125,814,'Image porteuse',45,INK)
    put(im,974,447,'Message extrait',53,INK)
    put(im,968,569,out,99,'#28685e','mono',810)
    return im

def large(section,context,value,detail):
    im=base(section,context)
    put(im,114,380,value,158,GOLD,'bold')
    put(im,126,669,detail,62,WHITE)
    return im

def label(top,bottom):
    im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im)
    width=min(1690,max(int(d.textlength(top,font=font(48,'bold'))),int(d.textlength(bottom,font=font(38))))+83)
    d.rounded_rectangle((94,688,94+width,855),radius=14,fill=(11,26,40,235))
    d.rectangle((94,710,100,830),fill=GOLD)
    put(im,129,712,top,48,WHITE,'bold',width-63)
    put(im,130,786,bottom,38,'#dce4e9',maxw=width-63)
    return im

def cover():
    im=Image.new('RGB',(W,H),NAVY)
    logo=Image.open(ASSETS/'brand/pola-ia-logo.png').convert('RGBA')
    logo=ImageOps.contain(logo,(236,236))
    d=ImageDraw.Draw(im)
    d.rounded_rectangle((818,127,1102,411),52,fill=WHITE)
    im.paste(logo,((W-logo.width)//2,152),logo)
    def center(y,s,size,col,style):
        put(im,(W-d.textlength(s,font=font(size,style)))/2,y,s,size,col,style)
    wordmark=font(132,'bold')
    start=(W-d.textlength('POLA IA',font=wordmark))/2
    put(im,start,442,'POLA',132,WHITE,'bold')
    put(im,start+d.textlength('POLA ',font=wordmark),442,'IA',132,'#e9c674','bold')
    d.line((845,645,1075,645),fill=GOLD,width=4)
    center(717,'Créer l’intangible. Transformer le réel.',68,WHITE,'serif')
    return im

def code():
    im=base('Chez son cousin   /   Exemple en Pascal','De l’instruction au résultat')
    put(im,128,397,'begin',63,TEAL,'mono')
    put(im,165,501,"writeln('Bonjour');",65,WHITE,'mono',835)
    put(im,128,613,'end.',63,TEAL,'mono')
    d=ImageDraw.Draw(im);d.rounded_rectangle((1060,365,1786,764),22,fill='#20374a')
    put(im,1111,419,'Écran',46,GOLD,'bold')
    put(im,1110,547,'Bonjour',89,WHITE,'mono')
    return im

def make_cards():
    question=base('Intelligence artificielle   /   Démonstration','Une demande en langage naturel')
    put(question,122,411,'« Quels articles sont sous',93,GOLD,'serif')
    put(question,122,546,'leur seuil de stock ? »',93,GOLD,'serif')
    return {
    'code':code(), 'graph':graph(), 'steg':steg(), 'stock':stock(), 'end':cover(),
    'input':story('Interface SA   /   Assurances','Du tableur au rapport',[('Fichier reçu','rapport_trimestriel.xlsx'),('Traitement','Convertir les données'),('Sortie','État réglementaire au format PFN')],True),
    'pipeline':story('Pratiques de développement','Avant la mise en production',[('1   Intégrer','Rassembler les modifications'),('2   Tester','Exécuter les tests automatisés'),('3   Déployer','Livrer la version validée')]),
    'systems':story('Accenture   /   AXA France','Une prestation, plusieurs systèmes',[('Dossier client','Salesforce'),('Accès','Gestion des identités'),('Traitement','Règlement des prestations')],True),
    'coverage':large('Accenture   /   Qualité logicielle','Couverture de tests','90 %','sur les modules développés par Fabrice'),
    'cv':story('CV Québec   /   Profils fictifs','Critère : maîtriser SQL',[('Profil A   •   SQL','Critère rempli'),('Profil B   •   HTML seul','Critère non démontré')],True),
    'land':story('Registre foncier du Québec','Intervention sur le code',[('Près de 25 000','lignes de code refactorisées'),('20','anomalies corrigées'),('Effet documenté','Code plus facile à maintenir')]),
    'finance':story('Suivi financier   /   Données fictives','Montants suivis par programme',[('Programme A','1 240 000 $'),('Programme B','860 500 $'),('Programme C','415 200 $')],True),
    'speed':large('Suivi financier   /   Performance','Durée d’une opération','10 s → 2 s','soit 80 % de temps en moins'),
    'bugs':large('Suivi financier   /   Production','Taux d’anomalies','−10 %','Variation du taux de bugs en production'),
    'cert':story('Rétrospective   /   Microsoft','Quatre certifications',[('2022     AZ-900','Azure Fundamentals'),('2022     AZ-204','Azure Developer Associate'),('01.2024     AZ-104','Azure Administrator Associate'),('04.2024     AZ-400','DevOps Engineer Expert')],True),
    'ask':question,
    'process':story('Intelligence artificielle   /   Démonstration','Interroger la table des stocks',[('Source','Table des stocks'),('Règle extraite','Quantité < seuil'),('Destination','Liste des articles à signaler')]),
    'result':large('Intelligence artificielle   /   Résultat de la démo','Article à signaler','Produit fini Y','128 unités en stock pour un seuil de 150'),
    'vision':story('POLA IA   /   Projet envisagé','Du besoin au produit',[('Consultation','Observer le travail en entrepôt'),('Besoin du terrain','Détecter un stock sous le seuil'),('Piste de produit','Assistant de suivi des stocks')],True)
    }

