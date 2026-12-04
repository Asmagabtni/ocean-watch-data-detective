🌊 Ocean Watch × Data Detective

Nuit de l'Info 2026 · Équipe Powerpuff girls Défi « Data Detective : peut-on faire confiance à ce résultat ? » proposé par BGH Experts & Conseils, intégré à notre application du sujet national (surf et protection de l'océan avec la Surfrider Foundation).

	Lien
🌐 Application (aucun compte, aucune installation)	https://asmagabtni.github.io/ocean-watch-data-detective/
💻 Code source	https://github.com/Asmagabtni/ocean-watch-data-detective
1. Le résultat contrôlé

Ocean Watch affiche pour chaque spot de surf un indicateur de pollution (section Surf Spots), calculé uniquement à partir des signalements envoyés par les surfeurs.

Règle de calcul (fichier unique src/services/pollutionIndex.js, utilisé à la fois par la carte et par Data Detective) : signalements situés à moins de 5 km du spot, sur les 90 derniers jours.

Niveau	Condition
Low	1 signalement isolé, gravité faible
Moderate	2 signalements ou plus, ou gravité moyenne ≥ 1,5
High	5 signalements ou plus, ou gravité moyenne ≥ 2,5
2. Le contrôle : les signalements en double

Une surfeuse voit des bouteilles en plastique à Lacanau et envoie un signalement. Elle le renvoie 15 minutes plus tard, sans savoir que le premier est bien parti.

Data Detective repère deux signalements qui décrivent la même observation : même type de pollution, à moins de 500 m et à moins de 30 minutes d'écart.

	Signalements	Indicateur affiché
Avant correction (doublon compté)	2	Moderate — signalements répétés
Après correction (estimé)	1	Low — signalement isolé

👉 Une seule erreur de saisie change l'information vue par tous les surfeurs.

3. Les 3 exigences du jury : où les trouver
Exigence BGH	Dans l'application
1. Consulter les données sources ou la règle de calcul	Surf Spots → Lacanau → Pollution indicators → « Why this level? » → onglet 1 · Evidence : règle, calcul détaillé (2 reports · avg severity 1.0 → Moderate), liste des signalements comptés.
2. Rejouer un cas d'incohérence et comparer	Onglet 2 · Anomaly : les deux signalements côte à côte (type, heure, gravité, position) et le résultat avant → après correction estimée.
3. Accepter ou laisser à vérifier, choix et motif consultables	Onglet 3 · Decision : « Accept the correction » ou « Leave it to check », nom et motif obligatoires. Chaque décision est conservée dans le Decision log (menu Data Detective).
4. Comment rejouer le cas
Ouvrir l'application, menu Data Detective (bouton ☰ sur petit écran).
Cliquer sur « Load / replay the case » : le cas de démonstration se charge et la fenêtre d'enquête s'ouvre.
Après une décision, le bouton « Replay the case » (onglet 2 · Anomaly) rouvre l'anomalie. Le rejeu est lui aussi tracé dans le journal.
Cas réel : envoyer deux fois le même signalement dans la section Report. Il est détecté automatiquement.

Les données de démonstration sont marquées [Demo] et peuvent être retirées avec « Remove demo data ».

5. Traçabilité des décisions

Le Decision log (section Data Detective) enregistre pour chaque décision : la date, l'auteur, l'anomalie, le résultat avant → après, la décision et le motif.

Journal en ajout seul : une décision n'est jamais modifiée ni effacée, on en ajoute une nouvelle.
Chaîne d'empreintes SHA-256 : chaque décision contient l'empreinte de la précédente.
« Verify integrity » vérifie que rien n'a été modifié.
« Test tampering » modifie un motif en cachette : la vérification détecte la falsification.
Export CSV du journal.
Les décisions sont stockées sur l'appareil (IndexedDB), comme toutes les données de l'application.
6. Démo en 90 secondes
Data Detective → Load / replay the case.
Surf Spots → Lacanau : Moderate, badge « 1 anomaly to check ».
Why this level? → 1 · Evidence : la règle et les 2 signalements.
2 · Anomaly : même pollution, 123 m et 15 min d'écart → 2 · Moderate → 1 · Low.
3 · Decision : accepter, avec un motif → Lacanau passe à Low · Corrected.
Decision log → Verify integrity ✓, puis Test tampering : falsification détectée.
7. Nos principes
Rien n'est supprimé. Le doublon reste enregistré et visible (barré). Il est seulement exclu de l'indicateur et des graphiques du tableau de bord après une décision humaine. Les exports bruts gardent tout.
Rien n'est inventé. Les indicateurs viennent uniquement des données saisies dans l'application. Le cas de démo n'est chargé qu'à la demande, et il est étiqueté.
La machine propose, l'humain décide et justifie sa décision.
Règles explicables, sans IA : signalement en double, photo réutilisée, session trop longue, sessions qui se chevauchent.
Lancer le projet en local
bash
npm install
npm run dev        # http://localhost:5173

Node 18 ou plus. Aucune clé d'API n'est nécessaire.

Recompiler la version en ligne (dossier docs/, publiée par GitHub Pages depuis main / /docs) :

bash
npx vite build --base=/ocean-watch-data-detective/ --outDir docs --emptyOutDir
Fichiers du défi Data Detective

Ajoutés

src/detective/rules.js : les règles de détection
src/detective/DetectiveContext.jsx : état du contrôle, décisions, journal chaîné SHA-256
src/detective/Investigation.jsx : la fenêtre d'enquête (Evidence, Anomaly, Decision)
src/detective/TrustBadge.jsx : le badge de confiance
src/sections/DataDetective.jsx : la section Data Detective
src/services/pollutionIndex.js : la règle de l'indicateur, partagée par la carte et le contrôle
src/styles/detective.css : les styles (palette de l'équipe uniquement)

Modifiés : App.jsx, main.jsx, Navbar.jsx, Spots.jsx, Dashboard.jsx, Report.jsx, DataContext.jsx, Surfer.jsx.

L'application Ocean Watch (sujet national)

Plateforme 3D immersive qui aide les surfeurs à préparer leurs sessions tout en collectant des données environnementales pour suivre la pollution de l'océan.

Conditions de surf en direct (Open-Meteo) : vagues, houle, vent, température de l'eau, marée.
Spots de surf : carte interactive, indicateurs de pollution issus des signalements.
Suivi des sessions : durée, lieu, conditions, historique.
Signalement de pollution : type, gravité, photos, position, date, description.
Tableau de bord : indicateurs, graphiques et export JSON / CSV pour les analystes de Surfrider.
Domaine	Technologie
Interface	React 19 + Vite 6
Océan 3D	Three.js via @react-three/fiber
Animations	Framer Motion, Lenis
Carte	Leaflet + OpenStreetMap
Graphiques	Recharts
Stockage	IndexedDB (secours : localStorage)