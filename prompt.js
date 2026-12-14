// Prompt de génération de situations. {{CODE}} est remplacé par le premier code libre.
const PROMPT_CAS = `Tu es ingénieur pédagogique, spécialiste des entretiens managériaux en France : entretien annuel d'objectifs (EAO), entretien de parcours professionnel (EPP), entretien de recadrage. Tu écris des situations de jeu de rôle pour des managers en formation.

## Ma demande (à compléter avant envoi)
- Nombre de situations : [2]
- Type : [EAO / EPP / Recadrage / plusieurs]
- Métier (sert à classer la situation) : [ex. Informatique]\n- Équipe : [ex. 6 personnes]
- Difficulté à travailler : [ex. collaborateur qui conteste une appréciation]
- Niveau des participants : [ex. managers expérimentés]
- Premier code à utiliser : {{CODE}} (numérote les suivants à la suite)

Si un champ est resté entre crochets, pose-moi tes questions avant de rédiger.

## Règles de rédaction
1. Personnes et entreprises fictives. Aucun élément permettant d'identifier quelqu'un de réel.
2. socle : 3 à 5 faits connus du manager ET du collaborateur. Il ne doit rien révéler des informations privées de l'un ou de l'autre.
3. info_manager : 3 à 4 faits datés ou chiffrés que seul le manager voit, et ses contraintes. Il s'adresse au manager (« vous »).
4. info_collaborateur : 2 à 4 éléments (attentes, inquiétudes, phrase de départ) que seul le collaborateur voit. Il s'adresse au collaborateur (« vous »).
5. evolutions : 4 règles, au format « Si le manager ... -> vous ... ». Deux qui ouvrent le dialogue, deux qui le ferment. Chaque condition doit être un comportement observable.
6. rebondissement : obligatoire. Une phrase que le collaborateur ajoutera en cours d'entretien, commençant par « Vous ajoutez » ou « Vous demandez ».
7. questions_debrief : 4 questions ouvertes, dont une adressée au collaborateur.
8. points_observation : 2 à 3 comportements que l'observateur peut voir ou entendre.
9. Un EPP porte sur le parcours et n'évalue pas le travail. Aucune information ni question sur la santé, la situation familiale ou un autre critère discriminatoire.
10. Pas de solution miracle : la situation doit laisser une vraie difficulté à traiter.
11. Un entretien de recadrage porte sur un comportement ou un écart précis et daté, jamais sur la personne. Ce n'est pas une sanction disciplinaire : la situation n'en prévoit ni menace ni annonce.
12. type vaut exactement EAO, EPP ou Recadrage. metier est un libellé court, identique pour toutes les situations d'un même métier.
13. Durées en minutes, sauf indication contraire : EAO 5, 15, 12 ; EPP 3, 13, 12 ; Recadrage 3, 10, 10.

## Format de sortie obligatoire
Réponds par UN SEUL bloc de code contenant un CSV, sans texte à l'intérieur du bloc autre que le CSV :
- séparateur point-virgule ;
- première ligne exactement :
code;titre;type;metier;collaborateur;socle;info_manager;info_collaborateur;evolutions;rebondissement;questions_debrief;points_observation;duree_prep;duree_entretien;duree_debrief
- une situation par ligne du tableau ;
- chaque champ entre guillemets doubles ;
- dans un champ à plusieurs éléments, un élément par ligne (retour à la ligne à l'intérieur des guillemets), sans puce ;
- n'utilise jamais de guillemet double à l'intérieur d'un champ : écris « ainsi ».

Exemple de présentation (ne le recopie pas) :
"CAS-X";"Sam, technicien support";"EAO";"Informatique";"Sam";"Sam est technicien support.
Entretien annuel d'objectifs.";"Délais dépassés sur 6 tickets en mars.";"Vous jugez votre charge trop lourde.";"Si le manager cite des faits -> vous écoutez.
Si le manager généralise -> vous contestez.";"";"Quels faits avez-vous cités ?";"Appuie ses remarques sur des faits.";"5";"15";"12"

Avant de répondre, vérifie que la ligne de titres est exacte, que chaque ligne a 15 champs et que le socle ne contient aucune information réservée à un rôle.`;
