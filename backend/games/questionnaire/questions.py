from dataclasses import dataclass
from typing import Literal

from games.models import Difficulty

AnswerType = Literal["number", "choice", "text", "names_list", "date"]


@dataclass(frozen=True)
class Question:
    key: str
    category: str
    text_fr: str
    answer_type: AnswerType
    profile_field: str | None
    difficulty: str
    hint_fr: str
    options: tuple[str, ...] = ()


QUESTIONS: tuple[Question, ...] = (
    Question("first_name", "identite", "Quel est votre prénom ?", "text", "first_name", Difficulty.MEDIUM, "Prenez votre temps."),
    Question("last_name", "identite", "Quel est votre nom de famille ?", "text", "last_name", Difficulty.HARD, ""),
    Question("age", "identite", "Quel âge avez-vous ?", "number", "age", Difficulty.MEDIUM, "Vous pouvez entrer un nombre."),
    Question("birth_date", "identite", "Quelle est votre date de naissance ?", "date", "birth_date", Difficulty.HARD, ""),
    Question("birth_city", "identite", "Dans quelle ville êtes-vous né(e) ?", "text", "birth_city", Difficulty.HARD, ""),
    Question("marital_status", "famille", "Êtes-vous marié(e) ?", "choice", "marital_status", Difficulty.EASY, "Choisissez la réponse qui vous convient.", ("Oui", "Non")),
    Question("spouse_name", "famille", "Quel est le prénom de votre conjoint(e) ?", "text", "spouse_name", Difficulty.MEDIUM, "Un prénom suffit."),
    Question("children_count", "famille", "Combien avez-vous d’enfants ?", "number", "children_count", Difficulty.MEDIUM, "Vous pouvez entrer un nombre."),
    Question("children_names", "famille", "Quels sont les prénoms de vos enfants ?", "names_list", "children_names", Difficulty.HARD, ""),
    Question("grandchildren_count", "famille", "Combien avez-vous de petits-enfants ?", "number", "grandchildren_count", Difficulty.MEDIUM, "Vous pouvez entrer un nombre."),
    Question("sibling_name", "famille", "Quel est le prénom d’un frère ou d’une sœur ?", "text", "sibling_name", Difficulty.HARD, ""),
    Question("current_city", "lieu", "Dans quelle ville habitez-vous ?", "text", "current_city", Difficulty.MEDIUM, "Le nom de la ville suffit."),
    Question("housing_type", "lieu", "Quel type de logement habitez-vous ?", "choice", "housing_type", Difficulty.EASY, "Choisissez la réponse qui vous convient.", ("Maison", "Appartement", "Autre")),
    Question("country", "lieu", "Dans quel pays habitez-vous ?", "text", "country", Difficulty.MEDIUM, "Le nom du pays suffit."),
    Question("former_occupation", "passe", "Quel métier avez-vous exercé ?", "text", "former_occupation", Difficulty.MEDIUM, "Quelques mots suffisent."),
    Question("notable_school", "passe", "Quelle école ou ville vous a marqué(e) ?", "text", "notable_school", Difficulty.HARD, ""),
    Question("favorite_dish", "gouts", "Quel est votre plat préféré ?", "text", "favorite_dish", Difficulty.MEDIUM, "Quelques mots suffisent."),
    Question("favorite_hobby", "gouts", "Quel est votre loisir préféré ?", "text", "favorite_hobby", Difficulty.MEDIUM, "Quelques mots suffisent."),
    Question("current_year", "temps", "En quelle année sommes-nous ?", "choice", None, Difficulty.EASY, "Pensez à l’année en cours."),
    Question("current_season", "temps", "Quelle saison sommes-nous ?", "choice", None, Difficulty.EASY, "Regardez la saison actuelle.", ("Printemps", "Été", "Automne", "Hiver")),
    Question("current_month", "temps", "Quel mois sommes-nous ?", "choice", None, Difficulty.EASY, "Pensez au calendrier.", ("janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre")),
    Question("current_weekday", "temps", "Quel jour de la semaine sommes-nous ?", "choice", None, Difficulty.EASY, "Pensez au jour d’aujourd’hui.", ("lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche")),
    Question("current_day_number", "temps", "Quel est le numéro du jour aujourd’hui ?", "choice", None, Difficulty.EASY, "Regardez la date du jour."),
    Question("current_date", "temps", "Quelle est la date d’aujourd’hui ?", "choice", None, Difficulty.EASY, "Pensez au calendrier."),
    Question("current_month_number", "temps", "Quel est le numéro du mois en cours ?", "choice", None, Difficulty.EASY, "Janvier est le premier mois."),
    Question("tomorrow_weekday", "temps", "Quel jour sera demain ?", "choice", None, Difficulty.EASY, "Pensez au jour qui suit aujourd’hui.", ("lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche")),
    Question("month_part", "temps", "Sommes-nous au début, au milieu ou à la fin du mois ?", "choice", None, Difficulty.EASY, "Pensez à la date du jour.", ("début", "milieu", "fin")),
    Question("current_quarter", "temps", "Dans quel trimestre de l’année sommes-nous ?", "choice", None, Difficulty.EASY, "Chaque année compte quatre trimestres.", ("1er trimestre", "2e trimestre", "3e trimestre", "4e trimestre")),
    Question("current_half_year", "temps", "Sommes-nous dans la première ou la seconde moitié de l’année ?", "choice", None, Difficulty.EASY, "Une année compte deux moitiés.", ("Première moitié", "Seconde moitié")),
    Question("days_in_current_month", "temps", "Combien de jours compte le mois en cours ?", "choice", None, Difficulty.EASY, "Les mois comptent 28, 29, 30 ou 31 jours.", ("28", "29", "30", "31")),
    Question("current_decade", "temps", "Dans quelle décennie sommes-nous ?", "choice", None, Difficulty.EASY, "Une décennie compte dix années."),
)
