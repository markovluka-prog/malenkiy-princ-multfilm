# План озвучки (голоса и эффекты)

Статус: только подбор. Ничего не скачано, не сгенерировано и не запускалось. Тайминги взяты из `timeline.js`.

## 1. Голоса

Сейчас реплики идут только субтитрами (`SUBS`), а в `audio.py` озвучена одна колыбельная розы. Синтез выбираем по языку и лицензии.

| Вариант | Голоса (рус.) | Лицензия | Подходит для |
|---|---|---|---|
| [Kokoro-ru](https://huggingface.co/zaakirio/kokoro-ru) | sveta, masha (жен.), dima (муж.) | Apache-2.0 код, OpenRAIL веса | Лётчик (dima), Учительница (sveta), Девочки (masha) |
| [Piper ru](https://tts.ai/voices/piper/?lang=ru) | irina, denis и др. | у каждого голоса своя, denis только для некоммерческого использования | запасной вариант |
| Тембр Принца, Змеи, Розы | нет готового детского голоса | | обработка (см. ниже) |

Принц, Змея и Роза: берём masha или sveta и поднимаем высоту тона на +3–4 полутона через `rubberband` или `sox pitch`. Для Змеи добавляем шипение и низкие частоты по краям. Для Розы нужен вокал, поэтому оставляем текущий `voice_note` из `audio.py` и добавляем к нему тихий дубль.

### Реплики по героям

| Сцена, время (с) | Герой | Реплика | Голос | Обработка |
|---|---|---|---|---|
| p1 4.5–6.4 | Змея | Ну что, ты готов? | masha, −3 полутона | шипение, лёгкая реверберация пустыни |
| p1 7.0–9.2 | Принц | Нет, я передумал. | masha +3 | тихо, без реверберации |
| s1 12.4–14.6 | Принц | На моей планете звуки были мягче. | masha +3 | приглушить на фоне звонка |
| s1 14.8–16.5 | Лётчик | Привыкнешь. Это просто звонок. | dima | реверберация холла |
| s2 7.8–9.8 | Принц | Зачем считать яблоки, которых нет? | masha +3 | вопросительная интонация |
| s2 9.9–13.2 | Принц | Лучше посчитать, сколько смеётся одна роза, когда ей хорошо. | masha +3 | реверберация класса |
| s2 15.3–16.7 | Девочка | А правда, сколько? | sveta | шёпот: шум в диапазоне 2–7 кГц |
| s2 17.0–18.8 | Учительница | Давайте… вернёмся к яблокам. | sveta, медленнее | пауза после «Давайте…» |
| s3 6.3–9.7 | Принц | Зорко одно лишь сердце. Самого главного глазами не увидишь. | masha +3, темп 0.9 | музыка в этот момент уже приглушена |
| s4 8.3–9.7 | Девочка с косичками | Ему же пить хочется. | masha +1 | |
| s4 10.3–12.0 | Принц | Спасибо. Ты умеешь видеть. | masha +3 | тёплый тон |
| s5 3.6–6.1 | Принц | Они странные… Считают то, чего нельзя потрогать. | masha +3 | тише, без реверберации |
| s5 6.9–8.8 | Принц | Зато умеют делиться водой и слушать. | masha +3 | |
| s5 9.2–12.2 | Принц | И ещё там есть девочка. Она тоже смотрит в окно, когда скучает. | masha +3 | |
| s5 12.4–15.4 | Принц | Я показал ей твою звезду. Она пообещала беречь её для меня. | masha +3 | |
| s6 3.6–8.0 | Лётчик (закадровый голос) | Кажется, этот город мог стать чьей-то новой планетой. Если смотреть на него правильно. | dima, медленно | реверберация, голос «в голове» |
| s7 6.4–36 | Роза (песня) | Спи, мой принц, засыпай… | текущий `voice_note` | хор-дубль + реверберация (уже есть) |

Правка в микшере: музыкальный ducking уже есть (`dk`), громкость голоса подбираем после первого прослушивания.

## 2. Эффекты по действиям

Столбец «Сейчас» показывает, чем звук синтезируется в `audio.py`. «Заменить на» показывает, какой реальной записью его можно заменить.

| Сцена, время | Действие | Сейчас | Заменить на |
|---|---|---|---|
| p1 0–10 | Ветер в пустыне | `wind` | запись ветра |
| p1 0.5–3.7, 6.3 | Змея шипит | `hiss` | шипение змеи |
| p2 0.3–3 | Стук инструмента по самолёту | `clink` ×5 | металлический лязг |
| p2 4.2–16 | Двигатель, полёт | `engine`, `wind` | мотор винтового самолёта |
| title 0.2 | Название | `sparkle` | колокольчики |
| s1 0.3 | Тяжёлая дверь | `door` | скрип и стук двери |
| s1 0.2–11.6 | Шаги Лётчика и Принца | `step` | шаги по плитке; сапожки Принца глуше |
| s1 5–11.5 | Гомон холла | `crowd` | детский гомон в холле |
| s1 7.5–10.5 | Топот толпы | `run` | топот бегущих детей |
| s1 10.0 | Звонок | `bell` + `pop` | школьный звонок |
| s2 0 | Шорох в классе | `murmur` | тихий гул класса |
| s2 2.3, s3 0.3, 10.0 | Стул | `chair` | скрип стула |
| s2 3.6 | Мел по доске | `chalk` | мел |
| s2 14.3 | Класс хихикает | `giggle` | детский смех |
| s2 15.3 | Шёпот девочки | `whisper` | шёпот |
| s2 18.3 | Мел кладут | `tap` | стук мела |
| s2 19.0, s3 2.6, 4.7 | Страницы | `page` | шелест бумаги |
| s3 0.9–2.4 | Принц идёт к доске | `step` | шаги в сапожках |
| s4 0, 4.7 | Перемена, мяч | `crowd` | детская площадка |
| s4 10.3 | Девочка льёт воду | `water` | вода в горшок |
| s4 12.0 | Звонок | `bell` | школьный звонок, тише |
| s5 0.1 | Дверь квартиры | `door` | тихая дверь |
| s5 2.0, 2.4 | Сапожки ставят у двери | `thud` ×2 | глухой стук |
| s5 0–16 | Часы | `TICKS` | тиканье настенных часов |
| s5, s6 | Город за окном | `CITY` | далёкий городской шум |
| s5 13.0, s7 4.9 | Звезда, магия | `sparkle` | колокольчики |
| s6 0.3 | Чайник | `kettle` | свист чайника |
| s6 0.8 | Наливают чай | `pour` | чай в чашку |
| s6 2.4 | Чашки | `clink` | фарфор |
| s6 7.8 | Финал | `chime` | мягкий колокол |

## 3. Где искать записи

| Источник | Лицензия | Что взять |
|---|---|---|
| [OpenGameArt: 100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx) | CC0 | двери, колокольчики, посуда |
| [OpenGameArt: various sound effects](https://opengameart.org/content/various-sound-effects) | CC0 | двери, страницы |
| [Mixkit: school](https://mixkit.co/free-sound-effects/school/) | Mixkit License, не CC0, условия надо проверить | мел, бумага, звонок |
| [Bigsoundbank](https://bigsoundbank.com/search?page=50) | бесплатно, условия надо проверить | мел, двери |
| [ElevenLabs: школьный звонок](https://elevenlabs.io/sound-effects/school-bell) | бесплатно с указанием elevenlabs.io | звонок |

Чайник и чай в CC0-паках найти сложно. Для них лучше проверить Freesound с фильтром CC0 и записать вручную, если не найдётся. Поиск в Freesound и Pixabay в этот раз ничего не вернул.

## 4. Как подключить (когда разрешишь запуск)

1. Положить записи в `film/sfx/`, имена по типам из таблицы (`door.wav`, `bell.wav` …).
2. Положить реплики в `film/voice/` (`p1_snake.wav`, `s1_prince.wav` …) и сделать из них дорожку по `SUBS`.
3. В `audio.py` словарь `SFX` дополнить загрузкой файла: если файл есть, берём его, иначе синтез.
4. Собрать звук и видео, прослушать, подправить громкости.

Пока этого не делаю, как ты и просил.

## 5. Кандидаты для сцены на кухне (s6)

Лицензию каждого файла надо проверить на его странице Freesound (нужен CC0 или CC-BY с указанием автора).

| Что | Кандидат |
|---|---|
| Чайник закипает и свистит (s6 0.3) | [Freesound 232975](https://freesound.org/s/232975/), около 58 с, есть фон кухни |
| Электрочайник от холодной воды до выключения | [Freesound 186695](https://freesound.org/s/186695) и [186694](https://freesound.org/people/DrZoom/sounds/186694/) |
| Щелчки чайника | [Freesound 242876](https://freesound.org/people/harrybates01/sounds/242876/flag/) |
| Свистящий чайник | [Bigsoundbank](https://bigsoundbank.com/whistling-kettle-2-s1352.html) |
| Чай наливают (s6 0.8) | [Freesound 469701](https://freesound.org/people/florianreichelt/sounds/469701), [Freesound 612244](https://freesound.org/people/minimumlabyrinth/sounds/612244/) |
| Чашка и блюдце (s6 2.4) | [Freesound 206171](https://freesound.org/s/206171) |

## 6. Кандидаты для остальных эффектов

Лицензии на Freesound в поиске не видны. Перед скачиванием открыть страницу и проверить поле License. Подтверждённый CC0 помечен «CC0 ✓».

| Эффект (тип в audio.py) | Кандидаты |
|---|---|
| Звонок (`bell`, s1 10.0, s4 12.0) | [Freesound 217486](https://freesound.org/s/217486) (~20 с), [148609](https://freesound.org/s/148609) (~9 с), [61056](https://freesound.org/s/61056), [706989](https://freesound.org/s/706989), [486088](https://freesound.org/people/SamsterBirdies/sounds/486088/) |
| Дверь (`door`, s1 0.3, s5 0.1) | OpenGameArt [Door Open, Door Close Set](https://opengameart.org/content/door-open-door-close-set) (CC0 ✓), [creaky door hinge](https://opengameart.org/content/creaky-door-hinge-spooky) (CC0 ✓), Freesound [181458](https://freesound.org/s/181458), [483357](https://freesound.org/people/craigsmith/sounds/483357) |
| Шаги, топот (`step`, `run`) | Freesound [342241](https://freesound.org/people/InspectorJ/sounds/342241) (шаги по лестнице, тяжёлые), нужен отдельный поиск по тегу footsteps с фильтром CC0 |
| Мел (`chalk`, s2 3.6) | OpenGameArt [drawing with chalk](https://opengameart.org/content/drawing-with-chalk) (CC0 ✓), Freesound [233049](https://freesound.org/s/233049/), [264944](https://freesound.org/people/fattirewhitey/sounds/264944) |
| Детский смех, класс (`giggle`, `murmur`) | Freesound [480708](https://freesound.org/people/craigsmith/sounds/480708) (смех и разговор детей, CC0 ✓), [258094](https://freesound.org/s/258094), [417041](https://freesound.org/people/okieactor/sounds/417041/?page=2); [115386](https://freesound.org/s/115386) не подходит (NonCommercial) |
| Перемена, мяч (`crowd` в s4) | [BigSoundBank: школьный двор](https://bigsoundbank.com/school-playground-football-s1072.html), Freesound [264045](https://www.freesound.org/people/clgood/sounds/264045/), [638413](https://freesound.org/people/kevp888/sounds/638413); klankbeeld требует указать автора |
| Часы (`TICKS`, s5) | OpenGameArt [ticking clock](https://opengameart.org/content/ticking-clock) (CC0 ✓, есть петля), Freesound [254316](https://freesound.org/s/254316), [321582](https://freesound.org/s/321582) |
| Пустыня, ветер (`wind`, p1) | Freesound [697217](https://freesound.org/s/697217), OpenGameArt [wind loop](https://opengameart.org/content/wind-loop), [Mixkit: пустыня](https://mixkit.co/free-sound-effects/desert/) |
| Самолёт, мотор (`engine`, p2) | Freesound [440163](https://freesound.org/s/440163); OpenGameArt [airplane prop loop](https://opengameart.org/content/airplane-prop-loop) только CC-BY 3.0, нужно указать автора |
| Змея шипит (`hiss`, p1) | Freesound [45580](https://freesound.org/s/45580), лицензия не подтверждена |
| Вода в горшок (`water`, s4 10.3) | Freesound [derjuli 467227](https://freesound.org/people/derjuli/sounds/467227) (полив цветов), [353194](https://freesound.org/s/353194)* |
| Волшебство, звёздочки (`sparkle`, `chime`) | Freesound [353194](https://freesound.org/s/353194) (теги chime, sparkle, magic, ~26 с), [nlux 620967](https://freesound.org/people/nlux/sounds/620967) (стеклянные колокольчики), OpenGameArt [water harp](https://opengameart.org/content/water-harp) |
| Шорох города (`CITY`, s5, s6) | CC0-записи ночного города не нашлись, искать в Freesound с фильтром CC0 |
| Лязг металла (`clink`, p2) | подходящей записи не нашлось, искать «metal tool clank» |
| Не искал | стул (`chair`), шёпот (`whisper`), стук мела (`tap`), глухой стук сапожек (`thud`), страницы (`page`): ни одного кандидата не нашлось, искать «chair scrape», «page turn», «wooden thud» |

\* 353194 в поиске по воде показался как результат InspectorJ, а теги chime/sparkle относятся к тому же номеру. Номер лучше проверить на странице.

## 7. Шаги, стул, страницы, шёпот

Лицензии на Freesound в поиске не видны, перед скачиванием проверить.

| Эффект | Кандидаты |
|---|---|
| Шаги Принца (`step`, детские, по дереву и плитке) | [Freesound 207638](https://freesound.org/s/207638/): детские шаги в кроссовках по дереву, 37 с, по описанию CC0. [Freesound 543685](https://freesound.org/s/543685): шаги по дереву ×21, разная обувь, в том числе ботинки. Пак [craigsmith 27187](https://freesound.org/people/craigsmith/packs/27187): плитка и дерево, в основном взрослые шаги. OpenGameArt: [walking in a wood floor](https://opengameart.org/node/83765), CC0. |
| Стул (`chair`) | [533960](https://freesound.org/s/533960): стул выдвигают из-за стола, 1.2 с, самый короткий и подходящий. [35033](https://freesound.org/s/35033), [565719](https://freesound.org/s/565719), [25931](https://freesound.org/s/25931), пак [craigsmith 27310](https://freesound.org/people/craigsmith/packs/27310). [BudgetPixel: Wooden Chair Scrape](https://budgetpixel.com/sfx/wooden-chair-scrape-46415177) под CC BY 4.0, нужно указать автора. |
| Страницы (`page`) | [181774](https://freesound.org/s/181774): шорох бумаги. [416179](https://freesound.org/s/416179): перелистывание книги, автор InspectorJ, возможно с указанием автора. [340060](https://freesound.org/s/340060): листание библиотечной книги. [519102](https://freesound.org/people/Mateusz_Chenc/sounds/519102). |
| Шёпот девочки (`whisper`, s2 15.3) | Подходящей записи нет. Найденные клипы не детские и без подтверждённой CC0. Лучше сделать из реплики «А правда, сколько?»: озвучить её голосом sveta и добавить шум в диапазоне 2–7 кГц, как в `sfx_whisper`. |

## 8. Стук мела, ночной город, лязг металла

Лицензии на Freesound в поиске не видны, проверять на странице файла.

| Эффект | Кандидаты |
|---|---|
| Стук мела (`tap`, s2 18.3) | Чистого одиночного стука мела в CC0 не нашлось. Ближайшее: [Freesound 233049](https://freesound.org/s/233049/) (мел по доске), [318929](https://freesound.org/s/318929), [318926](https://freesound.org/s/318926), [268822](https://freesound.org/s/268822), [256513](https://freesound.org/s/256513) (одиночный стук в дверь, «без указания автора»). Запасной вариант: вырезать один удар из записи письма мелом. |
| Ночной город (`CITY`, s5, s6) | Из окна квартиры: [Freesound 129679](https://freesound.org/people/jmbphilmes/sounds/129679) и [219812](https://freesound.org/s/219812), [535760](https://freesound.org/s/535760), [393336](https://freesound.org/s/393336), [376833](https://freesound.org/s/376833), [381677](https://freesound.org/people/hisoul/sounds/381677). Записи klankbeeld ([815527](https://freesound.org/people/klankbeeld/sounds/815527), [771212](https://freesound.org/people/klankbeeld/sounds/771212/), [781515](https://freesound.org/people/klankbeeld/sounds/781515)) идут под CC BY 4.0, нужно указать автора. |
| Лязг металла (`clink`, p2 0.3–3) | OpenGameArt: [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx), CC0, в наборе молоток и инструменты. [Набор с гаечным ключом и дрелью](https://opengameart.org/node/85875), CC0. [BigSoundBank: наковальня](https://bigsoundbank.com/anvil-1-s3589.html). Freesound: [103630](https://freesound.org/s/103630), [395860](https://freesound.org/s/395860), [258329](https://freesound.org/s/258329). |

## 9. Стул, шёпот, свечение звезды

| Эффект | Кандидаты |
|---|---|
| Стул (`chair`, s2 2.3, s3 0.3 и 10.0) | [Freesound 35033](https://freesound.org/s/35033): стул двигают по деревянному полу, страница показывает CC0. Без подтверждённой лицензии: [153098](https://freesound.org/people/Albaaa3/sounds/153098/downloaders/) (записано в классе университета), [533960](https://freesound.org/s/533960), [565719](https://freesound.org/s/565719). OpenGameArt: [scrapes](https://opengameart.org/content/scrapes), CC0. |
| Шёпот (`whisper`, s2 15.3) | [Freesound LozKaye 640786](https://freesound.org/people/LozKaye/sounds/640786): «Whispers Mix», 3:46, CC0, смесь шепчущих голосов. Одной девочки нет. [193817](https://freesound.org/s/193817): четыре шепчущих голоса, лицензия не показана. Основной план остаётся прежним: озвучить реплику голосом sveta шёпотом. |
| Свечение звезды (`sparkle`, s5 13.0, s7 4.9) | CC0-записи не нашлись. Есть бесплатные нейрозвуки [ElevenLabs: twinkle](https://elevenlabs.io/sound-effects/twinkle), [glowing](https://elevenlabs.io/sound-effects/glowing), [shimmer](https://elevenlabs.io/sound-effects/shimmer) (нужно указать elevenlabs.io), [Morphic: twinkle](https://morphic.com/resources/sounds/twinkle-sound-effects). Запасной вариант: оставить `sparkle` из audio.py (колокольчики) или взять [Freesound 353194](https://freesound.org/s/353194) / [620967](https://freesound.org/people/nlux/sounds/620967), оба теги sparkle и magic. |

## 10. Лязг металла и шаги в сапожках

| Эффект | Кандидаты |
|---|---|
| Лязг металла (`clink`, p2 0.3–3) | OpenGameArt, CC0: [metal impact sounds](https://opengameart.org/content/metal-impact-sounds) (небольшие удары по металлу), [33 лязга чугунных сковородок](https://opengameart.org/node/5249), если нужен звон помягче. Freesound: [198115](https://freesound.org/s/198115) (труба по перилам), пак [craigsmith 27466](https://freesound.org/people/craigsmith/packs/27466), пак [designerschoice 43619](https://freesound.org/people/designerschoice/packs/43619), [628491](https://freesound.org/people/The_Sample_Workshop/sounds/628491). Лицензии проверять. |
| Шаги в сапожках (`step`, boot=True) | [Freesound 480431](https://freesound.org/people/craigsmith/sounds/480431/downloaders/): несколько человек в ботинках по дереву. [349865](https://freesound.org/s/349865/): тяжёлые ботинки по плитке. [543685](https://freesound.org/s/543685): шаги по дереву в разной обуви. OpenGameArt [walking in a wood floor](https://opengameart.org/node/83765), CC0. |

## 11. Шёпот и свечение звезды (повторный поиск)

| Эффект | Кандидаты |
|---|---|
| Свечение звезды (`sparkle`, s5 13.0, s7 4.9) | OpenGameArt: [Magic Words + Healing Sound Effect](https://opengameart.org/content/magic-words-healing-sound-effect) (CC0, тег chime, звук как арфа), [sparkling cosmic dust](https://opengameart.org/content/sparkling-cosmic-dust) (CC0, но это музыка с тегами sparkly и dreamy), [fantasy magic spell](https://opengameart.org/content/fantasy-magic-spell) (CC0), [elemental spell](https://opengameart.org/content/elemental-spell). [shimmer glitter magic](https://opengameart.org/content/shimmer-glitter-magic): теги chime и shimmer, но CC-BY 3.0, нужно указать автора. Freesound [qubodup 211624](https://freesound.org/people/qubodup/sounds/211624) (волшебная палочка) под CC-BY 3.0. |
| Шёпот девочки (`whisper`, s2 15.3) | CC0-записи женского или детского шёпота нет. Остаётся: озвучить реплику голосом sveta шёпотом и подмешать [Freesound 640786](https://freesound.org/people/LozKaye/sounds/640786) (CC0, смесь шепчущих голосов). |

## 12. Шёпот: третий поиск

| Источник | Что |
|---|---|
| [Freesound 489463](https://freesound.org/s/489463/) | женский голос шепчет «Wake Up», CC0 (по странице). Первый подтверждённый женский шёпот, но фраза не наша. |
| [Freesound 405210](https://freesound.org/people/drotzruhn/sounds/405210/) | женщина шепчет по-шведски, теги girl и whisper, CC BY 4.0, нужно указать автора. |
| [Pixabay: whispering](https://pixabay.com/sound-effects/search/whispering/) | есть клип «Whispering Whisper Girl», лицензия Pixabay, указывать автора не нужно. Условия проверить. |
| [Uppbeat: whisper](https://uppbeat.io/sfx/category/voice-clips/whisper) | женские «Psst» и «Shhh», условия не проверены. |
