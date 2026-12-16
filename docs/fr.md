# EET SolMate

Batterie solaire de balcon : niveau de charge, production solaire et puissance injectée, via le cloud EET.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **EET SolMate** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez le **numéro de série** de votre SolMate et votre **mot de passe utilisateur** (celui de l'application SolMate). Cliquez sur **Tester la connexion**, puis enregistrez. L'intégration lit votre SolMate via le cloud EET (accès internet requis, pas de connexion locale). Facultatif : le seuil de batterie faible (20 % par défaut) et l'intervalle de rafraîchissement (5 minutes par défaut).

## Utilisation

Ouvrez l'onglet **Découverte** et ajoutez l'appareil **EET SolMate**. Il publie le niveau de batterie (%), la production solaire (W) et la puissance injectée dans la maison (W), avec historique.

## Scènes et tableaux de bord

**Déclencheurs** : _Batterie faible_ (le niveau descend au seuil configuré, variable `battery`), _SolMate hors ligne_ et _SolMate de nouveau en ligne_.

**Actions** : _Actualiser le SolMate_, _Régler l'injection maximale_ (0 à 800 W), _Régler le niveau minimal de batterie_ (0 à 100 %), _Booster l'injection_ (puissance et durée en minutes, 0 l'arrête).

**Widget** : _État du SolMate_ affiche la batterie, la production solaire, la puissance injectée, l'état du cloud, les réglages et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-eet-solmate/issues).
