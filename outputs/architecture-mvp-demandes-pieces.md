# Architecture fonctionnelle — MVP demandes de pièces

## Décision de cadrage

Construire une application web mobile-first, utilisable depuis un téléphone. Le MVP gère les demandes de pièces, leur routage vers des vendeurs spécialisés et les réponses. Les paiements, la synchronisation de stock et la livraison restent hors du premier périmètre.

Le routage est automatique pour les cas clairs. L’administration intervient pour les demandes incomplètes, ambiguës ou sans vendeur correspondant.

## Architecture logique

Garage → application web → contrôle de complétude → moteur de routage → vendeurs correspondants  
　　　　　　　　　　　　　　　　　　　　　　　　　　　　↘ file admin si exception  
Vendeur → proposition → application web → garage  
Application web → base de données, photos et journal des événements

Pendant le pilote, une notification peut être déclenchée manuellement depuis l’application. La demande, les vendeurs sollicités et le résultat restent enregistrés.

## Rôles et accès

- **Garage** : crée ses demandes, consulte les réponses et indique le résultat.
- **Vendeur** : gère son profil de spécialités, consulte les demandes qui lui sont adressées et répond.
- **Administrateur** : traite les exceptions, gère les profils et consulte toutes les demandes.

Un garage ne voit que ses demandes. Un vendeur ne voit que les demandes qui lui sont adressées. L’administrateur voit l’ensemble.

## Données principales

### Utilisateur et organisation

- Utilisateur : nom, téléphone, rôle, statut actif.
- Organisation : nom commercial, type garage ou vendeur, quartier, ville, coordonnées.
- Profil vendeur : marques ou origines de véhicules, familles de pièces, zones desservies, statut de réception des demandes.

Un vendeur peut avoir plusieurs marques et catégories. Il peut également signaler qu’il recherche une pièce auprès de son réseau.

### Demande de pièce

- Identifiant lisible, par exemple DEM-0031.
- Garage demandeur.
- Véhicule : marque, modèle, année, motorisation facultative.
- Pièce recherchée et catégorie.
- Référence facultative.
- Origine ou état souhaité : originale, OEM, occasion, équivalent ou ouvert.
- Quartier, urgence et contact.
- Photos associées.
- Statut, date de création et historique des changements.

### Sollicitation vendeur

Une ligne est créée pour chaque vendeur choisi par le moteur de routage :

- demande et vendeur ;
- raison de correspondance : marque, catégorie, zone ;
- statut : envoyée, vue, recherche en cours, réponse reçue, déclinée ou expirée ;
- heures d’envoi et de réponse.

Cette séparation permet de savoir quels vendeurs ont été sollicités sans dupliquer la demande du garage.

### Proposition du vendeur

- demande et vendeur ;
- résultat : en stock, demandé à un collègue, à rechercher ou introuvable ;
- pièce proposée, référence et photos facultatives ;
- origine et état ;
- prix fixe ou négociable ;
- délai et lieu ;
- garantie ou conditions de retour ;
- vérification de compatibilité : référence comparée, comparaison visuelle, autre ou non confirmée.

Le vendeur doit pouvoir envoyer « recherche en cours » sans inventer un prix ni promettre la compatibilité.

### Historique

Enregistrer chaque changement utile : demande créée, informations complétées, vendeurs sollicités, proposition reçue, garage ayant choisi une pièce, demande clôturée. Cet historique permet de mesurer les délais et les résultats.

## Règles du routage automatique

### 1. Contrôle de complétude

La demande peut être routée si elle contient au minimum :

- un contact garage ;
- une marque et un modèle, ou une description permettant de préciser le véhicule ;
- une pièce recherchée ;
- un quartier ou une zone.

La photo, la référence et la motorisation améliorent la recherche, mais ne sont pas obligatoires.

Si un champ indispensable manque, la demande passe à « À compléter » et le garage reçoit une demande de précision.

### 2. Recherche des vendeurs

Le système cherche les vendeurs actifs selon :

1. la marque du véhicule ou son origine déclarée ;
2. la famille de pièce ;
3. la zone desservie.

La proximité peut classer les vendeurs, sans exclure ceux qui peuvent expédier ou faire rechercher la pièce.

### 3. Envoi et exceptions

- Si des vendeurs correspondent, créer une sollicitation pour chacun et les notifier.
- Limiter le premier envoi à un nombre configurable de vendeurs pertinents, par exemple cinq, pour éviter les demandes massives.
- Si aucun vendeur ne correspond, envoyer la demande dans la file admin pour élargissement manuel ou recherche par réseau.
- Si le véhicule ou la pièce est rare ou mal identifié, suspendre le routage jusqu’à clarification.

Le système ne conclut jamais automatiquement que la pièce est compatible. Il indique seulement pourquoi un vendeur a reçu la demande.

## Parcours fonctionnels

### Garage

1. Remplir le formulaire.
2. Voir si la demande est complète ou si une précision est nécessaire.
3. Consulter le statut et les réponses.
4. Indiquer : proposition retenue, pièce achetée, recherche infructueuse ou demande annulée.

### Vendeur

1. Renseigner et modifier ses spécialités.
2. Recevoir une notification ciblée.
3. Ouvrir la demande.
4. Répondre avec une proposition ou décliner.
5. Mettre à jour sa réponse si la disponibilité change.

### Administration

1. Voir les demandes à compléter et sans correspondance.
2. Modifier les informations après validation avec le garage.
3. Ajouter ou retirer des vendeurs sollicités.
4. Consulter les délais, réponses et résultats.

## États

- Demande : Brouillon, À compléter, Qualifiée, Routée, Réponses reçues, Choix du garage, Clôturée, Annulée.
- Sollicitation : Envoyée, Vue, Recherche en cours, Réponse reçue, Déclinée, Expirée.
- Résultat : Pièce trouvée, Aucun résultat, Prix, Délai, Compatibilité, Annulée, Inconnu.

## Notifications

Prévoir une couche de notification séparée du routage :

- nouvelle demande adressée au vendeur ;
- précision demandée au garage ;
- nouvelle proposition disponible pour le garage ;
- rappel d’une sollicitation sans réponse.

Pour le premier pilote, l’administrateur peut envoyer ou relancer par WhatsApp manuellement. L’application conserve l’état de la notification et son horodatage. Une intégration automatique pourra être ajoutée ensuite sans réécrire les règles de routage.

## Critères de mise en œuvre

Le MVP est prêt à être essayé quand :

1. un garage peut créer une demande avec une ou plusieurs photos ;
2. les demandes complètes sont associées automatiquement aux vendeurs selon leurs profils ;
3. les demandes sans correspondance ou ambiguës apparaissent dans une file admin ;
4. un vendeur peut répondre, décliner ou signaler qu’il consulte un collègue ;
5. le garage peut consulter les propositions et déclarer le résultat ;
6. les statuts, réponses et délais sont conservés pour analyser le pilote ;
7. chaque rôle n’accède qu’aux demandes autorisées.

## Ordre de construction recommandé

1. Comptes, organisations et profils vendeurs.
2. Formulaire garage et gestion des photos.
3. Contrôle de complétude et correspondance vendeur.
4. Boîte de demandes vendeur et formulaire de réponse.
5. Vue garage des réponses et clôture.
6. File admin des exceptions et historique.
7. Notifications automatisées, après validation du circuit pilote.

