
# 🧠 AlzheimerCare AI

### Plateforme intelligente d'aide au diagnostic et de suivi de la maladie d'Alzheimer

![React](https://img.shields.io/badge/Frontend-React-61DAFB)
![Django](https://img.shields.io/badge/Backend-Django-092E20)
![Python](https://img.shields.io/badge/Python-3776AB)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1)
![Docker](https://img.shields.io/badge/DevOps-Docker-2496ED)
![AI](https://img.shields.io/badge/Artificial_Intelligence-Deep_Learning-purple)
![Status](https://img.shields.io/badge/Status-Academic_Project-success)

## 📌 Présentation du projet

AlzheimerCare AI est une application web intelligente d'aide au diagnostic et de suivi de la maladie d'Alzheimer.

Elle combine le développement web, l'intelligence artificielle, le Deep Learning et les pratiques DevOps/MLOps afin d'améliorer le suivi cognitif des patients et d'assister les professionnels de santé.

Ce projet a été réalisé dans le cadre du module Projet de Développement à TEK-UP.

## 🎯 Objectifs

- Faciliter le suivi cognitif des patients.
- Contribuer à la détection précoce des signes de la maladie d'Alzheimer.
- Automatiser l'analyse des IRM cérébrales.
- Faciliter la communication entre les patients et les médecins.
- Réduire le temps de rédaction des comptes rendus médicaux.
- Assurer la supervision et la sécurité de la plateforme.

## 🚀 Fonctionnalités principales

### 👤 Espace Patient

- Inscription et authentification sécurisée.
- Gestion du profil personnel.
- Tests cognitifs et questionnaires.
- Jeux de mémoire, Sudoku et jeux de cartes.
- Envoi des images IRM cérébrales.
- Consultation de l'évolution des résultats.
- Réservation des rendez-vous médicaux.
- Visioconsultation avec le médecin.
- Réception des notifications et rappels.

### 👨‍⚕️ Espace Médecin

- Gestion et suivi des patients.
- Consultation des dossiers médicaux.
- Analyse des IRM par Deep Learning.
- Consultation des scores de risque.
- Réception des alertes automatiques.
- Gestion des rendez-vous.
- Visioconsultation assistée par IA.
- Consultation, modification et validation des comptes rendus médicaux.

### ⚙️ Espace Administrateur

- Gestion des utilisateurs et des accès.
- Supervision des services.
- Suivi des performances de la plateforme.
- Gestion des versions du modèle d'intelligence artificielle.

## 🤖 Intelligence artificielle

### Analyse des IRM cérébrales

L'application utilise un modèle de Deep Learning basé sur ResNet18 pour analyser les images IRM cérébrales et estimer le risque associé à la maladie d'Alzheimer.

- ResNet18 : classification des images IRM.
- ADNI : données d'entraînement.
- OASIS : données d'évaluation indépendante.
- HD-BET : extraction du cerveau et prétraitement des images.
- Grad-CAM : interprétation des prédictions du modèle.
- FastAPI : exposition du service d'inférence.

### Assistant IA de visioconsultation

Un assistant intelligent accompagne le médecin pendant la consultation, avec le consentement du patient.

1. Enregistrement des échanges audio.
2. Transcription de l'audio en dialecte tunisien avec Whisper Large V3.
3. Traduction des échanges en français avec le LLM Aya.
4. Génération automatique d'un compte rendu médical structuré.
5. Modification et validation du compte rendu par le médecin.

## 🛠️ Technologies utilisées

| Domaine | Technologies |
|---|---|
| Frontend | React, JavaScript |
| Backend | Python, Django, Django REST Framework |
| Base de données | PostgreSQL |
| Authentification | Keycloak, JWT |
| Deep Learning | ResNet18 |
| Prétraitement et interprétation | HD-BET, Grad-CAM |
| Transcription audio | Whisper Large V3 |
| Modèle de langage | Aya |
| Service d'inférence | FastAPI |
| Entraînement | Google Colab |
| Conteneurisation | Docker, Docker Compose |
| Automatisation | n8n |
| MLOps | MLflow |
| Monitoring | Prometheus, Grafana |
| Documentation API | Swagger |
| Versionnement | Git, GitHub |
| Gestion de projet | Scrum, UML |

## 🏗️ Architecture technique

La plateforme repose sur une architecture modulaire permettant la séparation des différents services :

- Frontend React.
- Backend Django REST API.
- Base de données PostgreSQL.
- Service d'authentification Keycloak.
- Service d'analyse IRM avec FastAPI.
- Service de transcription audio avec Whisper.
- Service de génération des comptes rendus avec Aya.
- Services DevOps et MLOps.

Les différents services sont conteneurisés avec Docker.

## 📊 DevOps et MLOps

La plateforme intègre une chaîne DevOps/MLOps pour faciliter le déploiement, l'automatisation et la supervision.

| Outil | Rôle |
|---|---|
| Docker | Conteneurisation des services |
| Docker Compose | Orchestration des conteneurs |
| Git | Versionnement du code source |
| MLflow | Suivi des versions du modèle IA |
| n8n | Automatisation des workflows et rappels |
| Prometheus | Collecte des métriques |
| Grafana | Visualisation et supervision |

## 🔐 Sécurité

- Authentification centralisée avec Keycloak.
- Gestion des accès basée sur les rôles.
- Protection des API avec les tokens JWT.
- Confidentialité des données médicales.
- Protection des communications entre les services.
- Consentement du patient avant l'enregistrement audio.
- Validation médicale des comptes rendus générés par l'IA.

## 📅 Méthodologie de travail

Le projet a été réalisé selon la méthodologie Agile Scrum, organisée en trois releases et six sprints.

| Sprint | Objectif |
|---|---|
| Sprint 1 | Authentification et gestion des utilisateurs |
| Sprint 2 | Suivi cognitif du patient |
| Sprint 3 | Analyse IRM par Deep Learning |
| Sprint 4 | Alertes et visioconsultation |
| Sprint 5 | Consultation assistée par IA |
| Sprint 6 | MLOps, automatisation et supervision |

## 💻 Installation

### Prérequis

- Git
- Docker
- Docker Compose
- Python
- Node.js

### Configuration

1. Cloner le dépôt GitHub.
2. Configurer les variables d'environnement.
3. Configurer PostgreSQL et Keycloak.
4. Ajouter les modèles d'intelligence artificielle nécessaires.
5. Démarrer les services avec Docker Compose.

## 📈 Perspectives d'amélioration

- Développement d'une application mobile.
- Amélioration des performances du modèle de Deep Learning.
- Enrichissement des données d'entraînement.
- Intégration de nouvelles données cliniques.
- Amélioration de la transcription du dialecte tunisien.
- Validation clinique avec des professionnels de santé.

## 👥 Équipe de développement

- Maïla KDOUS
- Souheil MOUSSA
- Intisar OUKHAI
- Mohamed Salah Aziz OUESLATI

## 👨‍🏫 Encadrement académique

Monsieur Oussema MANSOURI

## 🎓 Cadre académique

- Établissement : TEK-UP
- Module : Projet de Développement
- Année universitaire : 2026–2027

## 📚 Documentation

- [React](https://react.dev/)
- [Django](https://www.djangoproject.com/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [Keycloak](https://www.keycloak.org/)
- [Docker](https://docs.docker.com/)
- [Whisper](https://github.com/openai/whisper)
- [MLflow](https://mlflow.org/)
- [n8n](https://n8n.io/)
- [Grafana](https://grafana.com/)
- [Prometheus](https://prometheus.io/)

## ⚠️ Avertissement

AlzheimerCare AI est un projet académique d'aide à la décision médicale. Il ne remplace pas le diagnostic d'un professionnel de santé et nécessite une validation clinique avant toute utilisation médicale réelle.

---

⭐ AlzheimerCare AI — L'intelligence artificielle au service de la santé.

© 2026–2027 | TEK-UP
