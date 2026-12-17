---
name: photos-sans-gps
description: Retirer la localisation GPS (et en option le nom et les numéros de série) des photos et vidéos avant de les publier ou de les partager, pour protéger la vie privée. À utiliser quand on demande d'enlever le GPS, la position, la géolocalisation ou les données personnelles d'une photo, ou de préparer des images pour un site ou un réseau social.
---

# Photos sans GPS

Protège la vie privée de l'utilisateur : une photo prise au téléphone contient souvent la position exacte où elle a été prise (domicile, école des enfants…).

## Ce que fait le script

`scripts/nettoyer-photos.sh` retire des **copies** :
- toujours : coordonnées GPS (photos et vidéos) et lieux écrits en clair (ville, pays, lieu) ;
- avec `--perso` : nom de l'auteur ou du propriétaire, numéros de série de l'appareil et de l'objectif.

Il conserve tout le reste : date, réglages, modèle d'appareil, droits d'auteur, et les informations de provenance (C2PA). Les originaux ne sont jamais modifiés.

Formats : jpg, jpeg, heic, heif, png, tif, tiff, webp, dng, mp4, mov.

## Marche à suivre

1. Vérifie qu'ExifTool est installé (`exiftool -ver`). Sinon, propose la commande d'installation pour le système de l'utilisateur et attends son accord : `brew install exiftool` (Mac), `sudo apt install libimage-exiftool-perl` (Linux), téléchargement sur https://exiftool.org (Windows, puis lancer le script depuis Git Bash).
2. Demande, si ce n'est pas clair, s'il faut aussi retirer le nom et les numéros de série (`--perso`). Par défaut pour une publication publique : propose `--perso`.
3. Lance : `scripts/nettoyer-photos.sh [--perso] [-o DOSSIER_SORTIE] FICHIERS_OU_DOSSIERS`. Sortie par défaut : `photos-nettoyees/`.
4. Rapporte le résultat du script : nombre de fichiers, vérification, fichiers non traités s'il y en a.

## Limites à signaler si c'est pertinent

- Le contenu de l'image peut lui-même révéler un lieu (plaque de rue, vue depuis une fenêtre, enseigne) : le script ne touche pas à l'image.
- La plupart des grands réseaux sociaux retirent déjà le GPS à la publication. Le nettoyage reste utile pour un site, un e-mail, une messagerie ou un envoi de fichier.
- Sur une image signée C2PA, la signature ne sera plus valide après nettoyage (la provenance reste lisible mais marquée comme modifiée).

## Ce que ce skill ne fait pas

Il ne retire jamais les informations de provenance (C2PA, filigranes IA) : leur rôle est d'indiquer l'origine d'un contenu, pas de protéger la vie privée.
