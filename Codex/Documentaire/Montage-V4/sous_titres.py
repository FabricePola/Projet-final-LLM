"""Fins de groupes relues sur le texte de la voix source. Horloge mot à mot du projet."""
import re
from textwrap import wrap

ENDS = {
's01': 'Cameroun.|18 ans,|terminale C,|son grand frère|enseignement général|technique.',
's02': 'son cousin,|informatique.|ce métier ?|nouvelle perspective :|choses concrètes,|du doigt.',
's03': 'baccalauréat,|informatique|Yaoundé 1.|projets personnels,|de créer.|en informatique,|stéganographie.',
's04': '2015,|à Yaoundé.|bases de données|intégrateur,|de Matrix,|moyennes entreprises.',
's05': 'de fabrication,|rapports personnalisés :|aux utilisateurs|leurs activités.|des clients,|son travail|leur quotidien.',
's06': 'défis,|à Douala.|développement web|digitalisation|de transmission|réglementaires|zone CIMA.',
's07': 'il évolue|personne-ressource technique|du client.|nouvelles pratiques :|par les tests,|intégration continue|des déploiements.|ambition grandit :|marché international|emploi.',
's08': '2021,|île Maurice,|chez Accenture.|AXA France,|au développement|destinée au règlement|assurance vie.',
's09': 'informatique complexe,|applications interconnectées.|être maîtrisée|de l’ensemble.|multiculturelles,|en dotnet,|qualité logicielle.|il développe|90 %.',
's10': 'nouvelle opportunité|au Canada.|Fujitsu Consulting Canada,|au développement|curriculum vitae.',
's11': 'système d’information|du Québec.|lignes de code refactorisées.|anomalies corrigées.|évolue également :|aux architectes,|de concept|réflexions techniques.|du développement,|permet désormais|les décisions.',
's12': '2024,|pour l’autonomie,|consultation indépendante.|des Affaires municipales|du Québec,|suivi financier.',
's13': 'dix secondes|seulement deux.|à réduire|en production,|des applications|technologies cloud.|expérience indépendante|entrepreneuriat.',
's14': 'son parcours,|d’apprendre.|2024,|certifications Microsoft|du DevOps.',
's15': 'évolution technologique|son attention :|artificielle.|niveau supplémentaire|d’automatisation,|systèmes informatiques|langage naturel.',
's16': '2026,|formation approfondie|artificielle,|grands modèles de langage.|Pour lui,|de remplacer|programmation traditionnelle,|les possibilités.',
's17': 'prend forme.|propre entreprise.|petites, moyennes|grandes entreprises|besoins technologiques,|développement logiciel|intelligence artificielle.|la consultation,|du terrain,|propres produits.',
's18a': 'il se demandait|véritablement|de concret.|île Maurice,|au Canada,|la réponse.|une création|la possibilité|la toucher,|qu’elle produit.|cette conviction|projet entrepreneurial.',
's18b':'I.A.', 's18c':'le réel.', 's18d':'s’écrire.'
}

def norm(s):return s.lower().replace('’',"'")
def spell(s):
    return s.replace('Expert 3 Dev','Expert3Dev').replace('Matrix','MATRIIX').replace('Yaoundé 1','Yaoundé I').replace('Pola I.A.','POLA IA.').replace('dotnet','.NET').replace('Machine Learning','machine learning')

def phrases(key,words):
    groups=[];i=0
    for end in ENDS[key].split('|'):
        group=[]
        while i<len(words):
            group.append(words[i]);i+=1
            if norm(' '.join(w['text'] for w in group)).endswith(norm(end)):break
        else: raise ValueError((key,end,group))
        groups.append(group)
    if i!=len(words):raise ValueError((key,words[i:]))
    # Les pauses courtes font partie de la même pensée à l'écran.
    merged=[]
    for idx,g in enumerate(groups):
        if merged and (len(g)<=3 or len(merged[-1])<=3):
            joined=merged[-1]+g
            s=spell(' '.join(w['text'] for w in joined))
            if len(s)<72 and joined[-1]['end']-joined[0]['start']<4.8 and len(wrap(s,41))<=2:
                merged[-1]=joined;continue
        merged.append(g)
    for g in merged:
        s=spell(' '.join(w['text'] for w in g))
        if len(s)>42:
            ws=s.split();options=[]
            for j in range(1,len(ws)):
                a,b=' '.join(ws[:j]),' '.join(ws[j:])
                if max(len(a),len(b))<=43:
                    penalty=12 if a.split()[-1].lower() in ('la','le','de','du','au','en','aux','un','une','et','son','les','ses','à') else 0
                    options.append((abs(len(a)-len(b))+penalty,a+'\n'+b))
            s=min(options)[1] if options else '\n'.join(wrap(s,43))
        yield g[0]['start'],g[-1]['end'],s

