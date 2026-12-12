# Glossary (BG / EN / FR)

Use these terms in every lesson and interface translation. Bulgarian is the source language.
On its first use in a lesson, explain a term in the lesson's language; the Python name (`int`, `str`, …)
may follow in code format.

Python keywords, function names, error names and error messages are never translated
(`print`, `input()`, `SyntaxError: '(' was never closed`).

## French typography

French texts follow the Quebec rules of the Office québécois de la langue française (OQLF):

- a non-breaking space (U+00A0) before `:` → `Affiche : le texte`;
- non-breaking spaces inside guillemets → `« oui »`;
- no space before `;`, `?` and `!` → `Tu bloques? Regarde un indice.`

Only prose follows these rules. Code, Python's output and i18next placeholders (`{{name}}`) stay as they
are. `npm run validate` checks every `content/i18n/fr` file and fails on a break of any of these rules
(`scripts/frenchTypography.mjs`); `fixTypography()` in the same file applies them.

## Course terms

| BG | EN | FR | Note |
|---|---|---|---|
| програма | program | programme | |
| инструкция | instruction | instruction | |
| код | code | code | |
| ред (код) | line | ligne | |
| изпълнявам / пускам | run | exécuter / lancer | |
| отпечатвам / показвам | print / show | afficher | `print` "prints to the screen" |
| извиквам функция, извикване | call a function, function call | appeler une fonction, appel de fonction | |
| функция | function | fonction | |
| стойност | value | valeur | |
| подавам (стойност на функция) | pass (a value to a function) | passer (une valeur à une fonction) | |
| връщам (стойност), `return` | return (a value) | renvoyer (une valeur) | |
| коментар | comment | commentaire | |
| изключвам ред с коментар | comment a line out | mettre une ligne en commentaire | |
| текст, низ (`string`) | text, string | texte, chaîne de caractères | FR: "chaîne" after the first use |
| кавички | quotes | guillemets | |
| единични / двойни кавички | single / double quotes | guillemets simples / doubles | |
| апостроф | apostrophe | apostrophe | |
| залепвам, конкатенация (`concatenation`) | join, concatenation | coller, concaténation | |
| скоби | brackets (code: parentheses) | parenthèses | EN uses "brackets" in plain text |
| число | number | nombre | |
| цяло число (`int`) | integer (`int`), whole number | entier (`int`), nombre entier | |
| дробно число (`float`) | decimal number (`float`) | nombre décimal (`float`) | FR prose writes `10,5`; code and output stay `10.5` |
| десетична точка | decimal point | point décimal | Python always uses a point |
| събиране, изваждане, умножение, деление | addition, subtraction, multiplication, division | addition, soustraction, multiplication, division | |
| ред на действията | order of operations | ordre des opérations | FR also "priorité des opérations" |
| сметка | calculation | calcul | |
| променлива | variable | variable | |
| присвояване (`assignment`) | assignment | affectation | |
| присвоявам нова стойност | assign a new value | affecter une nouvelle valeur | |
| кратък запис (`+=`) | shorthand | écriture raccourcie | |
| брояч, сбор | counter, running total | compteur, total | |
| тип (данни) | (data) type | type (de données) | |
| булева стойност (`bool`) | boolean (`bool`) | booléen (`bool`) | |
| сравнение | comparison | comparaison | |
| преобразувам, преобразуване | convert, conversion | convertir, conversion | |
| въвеждам, вход (`input()`) | enter, input | saisir, entrée | |
| потребител | user | utilisateur | |
| грешка | error | erreur | |
| съобщение за грешка | error message | message d'erreur | |
| синтактична грешка (`SyntaxError`) | syntax error | erreur de syntaxe | |
| грешка по време на изпълнение | runtime error | erreur d'exécution | |
| отстъп | indentation | indentation | |
| израз | expression | expression | |
| квадрат (на число) | square | carré | |
| запетая | comma | virgule | |
| размяна, разменям | swap | échange, échanger | |
| временна променлива | temporary variable | variable temporaire | |
| f-низ, форматиран низ | f-string, formatted string | f-string, chaîne formatée | |
| фигурни скоби | curly braces | accolades | |
| закръглям | round | arrondir | |
| отрязвам (дробната част) | cut off (the fraction) | tronquer | |
| знаци след десетичната точка | decimal places | chiffres après le point | |
| оператор | operator | opérateur | |
| целочислено деление (`//`) | floor division | division entière | |
| остатък (`%`) | remainder | reste | not "percent" |
| степенуване (`**`), степен | exponentiation, power | puissance | |
| логически оператор | logical operator | opérateur logique | `and`, `or`, `not` stay in code |
| условие | condition | condition | |
| подкана (на `input()`) | prompt | invite | |
| средна стойност | average | moyenne | |
| `NameError`, `TypeError` | name error, type error | erreur de nom, erreur de type | error names stay in English in code format |
| знак (в низ) | character | caractère | |
| дължина (`len()`) | length | longueur | |
| повтарям (низ с `*`) | repeat | répéter | |
| индекс (позиция) | index | index | FR: not *indice*, which is the hint |
| срез | slice | tranche | |
| метод | method | méthode | |
| главни / малки букви | uppercase / lowercase | majuscules / minuscules | |
| `IndexError` | index error | erreur d'index | error name stays in English in code format |
| блок (код) | block | bloc | the indented lines under `if`, `else`, `elif` |
| двоеточие | colon | deux-points | |
| иначе (`else`), иначе ако (`elif`) | else, else if | sinon, sinon si | keywords stay in code |
| вложено условие | nested condition | condition imbriquée | |
| `IndentationError` | indentation error | erreur d'indentation | error name stays in English in code format |
| цикъл | loop | boucle | `for`, `while` stay in code |
| повторение (на цикъл) | iteration, repetition | itération, tour (de boucle) | |
| обхождам (текст, буква по буква) | loop over | parcourir | |
| безкраен цикъл | infinite loop | boucle infinie | |
| горна граница (на `range`) | upper bound, stop value | borne supérieure | not included in `range` |
| гласна (буква) | vowel | voyelle | |
| списък (`list`) | list | liste | |
| елемент (на списък) | item, element | élément | |
| празен списък | empty list | liste vide | `[]` |
| добавям (`.append()`) | append, add | ajouter | |
| разделям (текст, `.split()`) | split | découper | |
| вградена функция | built-in function | fonction intégrée | `min()`, `max()`, `sum()`, `sorted()` |
| подреждам, подреден | sort, sorted | trier, trié | |
| речник (`dict`) | dictionary | dictionnaire | |
| ключ / стойност (в речник) | key / value | clé / valeur | |
| `KeyError` | key error | erreur de clé | error name stays in English in code format |
| множество (`set`) | set | ensemble | |
| повторение (на стойност), дубликат | duplicate | doublon | not the loop sense of *повторение* |
| дефинирам (създавам) функция, `def` | define a function | définir une fonction | |
| тяло (на функция) | body (of a function) | corps (d'une fonction) | the indented lines under `def` |
| параметър | parameter | paramètre | the name in the brackets of `def` |
| аргумент | argument | argument | the value given in a call |
| `None` | `None` | `None` | "nothing"; a function without `return` returns it |
| стойност по подразбиране | default value | valeur par défaut | `percent=15` in `def` |
| аргумент по име | keyword argument | argument nommé | `greeting="Hi"` in a call |
| кортеж (`tuple`) | tuple | tuple | |
| разопаковам (кортеж) | unpack (a tuple) | décompresser (un tuple) | `first, last = ...` |
| локална / глобална променлива | local / global variable | variable locale / globale | |
| `UnboundLocalError` | unbound local error | erreur de variable locale non liée | error name stays in English in code format |
| клас (`class`) | class | classe | |
| обект | object | objet | one thing made from a class |
| метод | method | méthode | a function inside a class |
| `self` | `self` | `self` | the object itself, first parameter of a method |
| атрибут | attribute | attribut | data stored on the object, `self.name` |
| `__init__` | `__init__` | `__init__` | runs when an object is created; not translated |
| `__str__` | `__str__` | `__str__` | how `print` shows an object; not translated |
| наследявам, наследяване | inherit, inheritance | hériter, héritage | |
| родителски / дъщерен клас | parent / child class | classe parente / classe enfant | |
| заменям (метод) | override (a method) | redéfinir (une méthode) | |
| изключение (грешка по време на изпълнение) | exception | exception | |
| прихващам (грешка), `try` / `except` | catch (an error) | attraper (une erreur) | |
| `else` / `finally` в `try` | `else` / `finally` in a `try` | `else` / `finally` dans un `try` | |
| файл | file | fichier | |
| запис / четене / добавяне (режим на `open`) | write / read / append (mode of `open`) | écriture / lecture / ajout (mode de `open`) | `"w"`, `"r"`, `"a"` |
| папка | folder | dossier | |
| път (до файл) | path | chemin | |
| виртуална папка в паметта | virtual folder in memory | dossier virtuel en mémoire | Pyodide's file system; gone after a reload |

## Interface terms

| BG | EN | FR |
|---|---|---|
| урок | lesson | leçon |
| модул | module | module |
| задача | task | exercice |
| пример | example | exemple |
| подсказка | hint | indice |
| решение | solution | solution |
| проверка, Провери | check, Check | vérification, Vérifier |
| Изпълни | Run | Exécuter |
| Отначало | Reset | Réinitialiser |
| тест (случай) | test | test |
| скрит тест | hidden test | test caché |
| очаквано / получено | expected / actual | attendu / obtenu |
| изход | output | sortie |
| чернова (свободна практика) | scratchpad | bac à sable (not *brouillon*, which could be mistaken for saved drafts) |
| не е започнат / в процес / решен | not started / in progress / solved | pas commencée / en cours / réussie |
