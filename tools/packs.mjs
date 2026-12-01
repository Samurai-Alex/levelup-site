// Сторінки під готові набори звичок (LEVEL UP 1.7.9+): 10 наборів × 3 мови. Склад — як у програмі (app/js, коміт abb2d9f).
// Набори вийшли в 1.7.9 — сторінки зібрані й у sitemap. Новий набір: додати сюди й запустити node tools/pages.mjs.
export const PACKS_LIVE = true;   // увімкнено з релізом 1.7.9 (14.11.2026)

export const PACK_URLS = {
  student: {ru: '/privychki-dlya-studenta.html', uk: '/uk/zvychky-dlya-studenta.html', en: '/en/habits-for-students.html'},
  freelancer: {ru: '/privychki-dlya-frilansera.html', uk: '/uk/zvychky-dlya-frilansera.html', en: '/en/habits-for-freelancers.html'},
  sport: {ru: '/privychki-dlya-sporta.html', uk: '/uk/zvychky-dlya-sportu.html', en: '/en/fitness-habits.html'},
  cushion: {ru: '/finansovaya-podushka.html', uk: '/uk/finansova-podushka.html', en: '/en/emergency-fund.html'},
  morning: {ru: '/utrenniy-ritual.html', uk: '/uk/rankovyi-rytual.html', en: '/en/morning-routine.html'},
  sleep: {ru: '/zdorovyy-son.html', uk: '/uk/zdorovyi-son.html', en: '/en/healthy-sleep-habits.html'},
  weight: {ru: '/privychki-dlya-pohudeniya.html', uk: '/uk/zvychky-dlya-skhudnennya.html', en: '/en/weight-loss-habits.html'},
  quit: {ru: '/bez-vrednyh-privychek.html', uk: '/uk/bez-shkidlyvyh-zvychok.html', en: '/en/quit-bad-habits.html'},
  calm: {ru: '/spokoystvie-i-balans.html', uk: '/uk/spokii-i-balans.html', en: '/en/calm-and-balance.html'},
  focus: {ru: '/privychki-dlya-produktivnosti.html', uk: '/uk/zvychky-dlya-produktyvnosti.html', en: '/en/productivity-habits.html'},
};

// name — як набір підписаний у програмі; h — звички; w — віджети на Головній
export const P = {
  student: {
    ru: {name: 'Студент', h: ['Английский', '5 новых слов', 'Чтение 20 мин', 'Спланировать день', 'Сон 8 часов', 'Пить воду', 'Без телефона перед сном'], w: ['Таймер фокуса', 'Английский', 'Планы на сегодня', 'Лимиты бюджета'],
      t: 'Привычки для студента — готовый набор в трекере | LEVEL UP', h1: 'Привычки для студента',
      lead: 'Готовый набор в LEVEL UP: английский, чтение, план дня и нормальный сон — то, что помогает учиться без авралов. Одно нажатие — и привычки на месте, лишнее можно снять.',
      why: '5 слов, 20 минут чтения и план на день за семестр складываются в результат. А галочки с опытом и уровнями не дают бросить.'},
    uk: {name: 'Студент', h: ['Англійська', '5 нових слів', 'Читання 20 хв', 'Спланувати день', 'Сон 8 годин', 'Пити воду', 'Без телефону перед сном'], w: ['Таймер фокусу', 'Англійська', 'Плани на сьогодні', 'Ліміти бюджету'],
      t: 'Звички для студента — готовий набір у трекері | LEVEL UP', h1: 'Звички для студента',
      lead: 'Готовий набір у LEVEL UP: англійська, читання, план дня й нормальний сон — те, що допомагає вчитися без авралів. Одне натискання — і звички на місці, зайве можна зняти.',
      why: '5 слів, 20 хвилин читання й план на день за семестр складаються в результат. А галочки з досвідом і рівнями не дають кинути.'},
    en: {name: 'Student', h: ['English', '5 new words', 'Read 20 min', 'Plan the day', 'Sleep 8 hours', 'Drink water', 'No phone before bed'], w: ['Focus timer', 'English', 'Today’s plans', 'Budget limits'],
      t: 'Habits for students — a ready set | LEVEL UP', h1: 'Habits for students',
      lead: 'A ready set in LEVEL UP: English, reading, planning the day and proper sleep — what helps you study without last-minute panic. One click and the habits are in; untick anything you don’t need.',
      why: '5 words, 20 minutes of reading and a plan for the day add up over a semester. And ticks with XP and levels keep you from quitting.'},
  },
  freelancer: {
    ru: {name: 'Фрилансер', h: ['Спланировать день', 'Записать мысли', 'Прогулка на улице', 'Растяжка', 'Без телефона перед сном', 'Учёт расходов'], w: ['Таймер фокуса', 'Доходы и расходы', 'Личный капитал', 'Ближайшие платежи'],
      t: 'Привычки для фрилансера — готовый набор в трекере | LEVEL UP', h1: 'Привычки для фрилансера',
      lead: 'Готовый набор в LEVEL UP для тех, кто работает на себя: план дня, записи мыслей, прогулки, растяжка и учёт расходов. Режим без начальника и деньги под контролем.',
      why: 'Когда никто не задаёт режим, его легко потерять. План на день и таймер фокуса держат работу, прогулка и растяжка — спину, а доходы, расходы и ближайшие платежи — нерегулярный заработок.'},
    uk: {name: 'Фрилансер', h: ['Спланувати день', 'Записати думки', 'Прогулянка надворі', 'Розтяжка', 'Без телефону перед сном', 'Облік витрат'], w: ['Таймер фокусу', 'Доходи й витрати', 'Особистий капітал', 'Найближчі платежі'],
      t: 'Звички для фрилансера — готовий набір у трекері | LEVEL UP', h1: 'Звички для фрилансера',
      lead: 'Готовий набір у LEVEL UP для тих, хто працює на себе: план дня, записи думок, прогулянки, розтяжка й облік витрат. Режим без начальника й гроші під контролем.',
      why: 'Коли ніхто не задає режим, його легко втратити. План на день і таймер фокусу тримають роботу, прогулянка й розтяжка — спину, а доходи, витрати й найближчі платежі — нерегулярний заробіток.'},
    en: {name: 'Freelancer', h: ['Plan the day', 'Write down thoughts', 'Walk outside', 'Stretching', 'No phone before bed', 'Track expenses'], w: ['Focus timer', 'Income & expenses', 'Personal capital', 'Upcoming payments'],
      t: 'Habits for freelancers — a ready set | LEVEL UP', h1: 'Habits for freelancers',
      lead: 'A ready set in LEVEL UP for people who work for themselves: plan the day, write down thoughts, walk, stretch and track expenses. A routine without a boss and money under control.',
      why: 'When nobody sets your routine, it’s easy to lose it. A daily plan and a focus timer keep the work going, walks and stretching look after your back, and income, expenses and upcoming payments keep irregular pay in check.'},
  },
  sport: {
    ru: {name: 'Спорт и форма', h: ['Тренировка', 'Пробежка', 'Прогулка на улице', 'Пить воду', 'Сон 8 часов', 'Растяжка', 'Без сахара'], w: ['Спорт', 'Здоровье', 'Прогресс'],
      t: 'Привычки для спорта и формы — готовый набор | LEVEL UP', h1: 'Привычки для спорта и формы',
      lead: 'Готовый набор в LEVEL UP: тренировки, пробежки, прогулки, вода, сон, растяжка и без сахара. Форма строится каждый день понемногу.',
      why: 'Для формы нужны и тренировки, и восстановление, в наборе есть и то, и другое: на Главной видно спорт за неделю, сон и воду, а прогресс уровня подталкивает не пропускать.'},
    uk: {name: 'Спорт і форма', h: ['Тренування', 'Пробіжка', 'Прогулянка надворі', 'Пити воду', 'Сон 8 годин', 'Розтяжка', 'Без цукру'], w: ['Спорт', 'Здоровʼя', 'Прогрес'],
      t: 'Звички для спорту й форми — готовий набір | LEVEL UP', h1: 'Звички для спорту й форми',
      lead: 'Готовий набір у LEVEL UP: тренування, пробіжки, прогулянки, вода, сон, розтяжка й без цукру. Форма будується щодня потроху.',
      why: 'Для форми потрібні й тренування, і відновлення, у наборі є і те, і інше: на Головній видно спорт за тиждень, сон і воду, а прогрес рівня підштовхує не пропускати.'},
    en: {name: 'Sport and fitness', h: ['Workout', 'Run', 'Walk outside', 'Drink water', 'Sleep 8 hours', 'Stretching', 'No sugar'], w: ['Sport', 'Health', 'Progress'],
      t: 'Fitness habits — a ready set in a habit tracker | LEVEL UP', h1: 'Habits for sport and fitness',
      lead: 'A ready set in LEVEL UP: workouts, runs, walks, water, sleep, stretching and no sugar. Fitness is built a little every day.',
      why: 'Fitness needs both training and recovery, and the set has both: Home shows your week of sport, sleep and water, and level progress nudges you not to skip.'},
  },
  cushion: {
    ru: {name: 'Финансовая подушка', h: ['Учёт расходов', 'Без импульсивных покупок', 'Отложить деньги'], w: ['Личный капитал', 'Доходы и расходы', 'Цели накоплений', 'Лимиты бюджета'],
      t: 'Финансовая подушка безопасности — набор привычек | LEVEL UP', h1: 'Финансовая подушка безопасности',
      lead: 'Готовый набор в LEVEL UP: учёт расходов, без импульсивных покупок и отложить деньги — три привычки, из которых складывается подушка. Плюс виджеты капитала, целей накоплений и лимитов.',
      why: 'Подушка безопасности — обычно 3–6 месяцев расходов. Чтобы её собрать, нужно знать, сколько уходит, не тратить на эмоциях и откладывать регулярно. Цель накоплений показывает, сколько осталось, а <a href="{money}">учёт расходов</a> — куда утекают деньги.'},
    uk: {name: 'Фінансова подушка', h: ['Облік витрат', 'Без імпульсивних покупок', 'Відкласти гроші'], w: ['Особистий капітал', 'Доходи й витрати', 'Цілі накопичень', 'Ліміти бюджету'],
      t: 'Фінансова подушка безпеки — готовий набір звичок | LEVEL UP', h1: 'Фінансова подушка безпеки',
      lead: 'Готовий набір у LEVEL UP: облік витрат, без імпульсивних покупок і відкласти гроші — три звички, з яких складається подушка. Плюс віджети капіталу, цілей накопичень і лімітів.',
      why: 'Подушка безпеки — зазвичай 3–6 місяців витрат. Щоб її зібрати, треба знати, скільки йде, не витрачати на емоціях і відкладати регулярно. Ціль накопичень показує, скільки лишилося, а <a href="{money}">облік витрат</a> — куди витікають гроші.'},
    en: {name: 'Emergency fund', h: ['Track expenses', 'No impulse buys', 'Save money'], w: ['Personal capital', 'Income & expenses', 'Savings goals', 'Budget limits'],
      t: 'Emergency fund — a ready set of money habits | LEVEL UP', h1: 'Build an emergency fund',
      lead: 'A ready set in LEVEL UP: track expenses, no impulse buys and save money — the three habits an emergency fund is made of. Plus widgets for capital, savings goals and budget limits.',
      why: 'An emergency fund is usually 3–6 months of expenses. To build it, you need to know where money goes, avoid emotional spending and save regularly. A savings goal shows how much is left, and <a href="{money}">expense tracking</a> shows where the money leaks.'},
  },
  // нові набори (запит власника 14.11.2026), склад і віджети — як у програмі (коміт 2149786)
  morning: {
    ru: {name: 'Утренний ритуал', h: ['Ранний подъём', 'Пить воду', 'Зарядка', 'Без телефона первый час', 'Медитация 10 мин', 'Спланировать день'], w: ['Планы на сегодня','Здоровье','Прогресс'],
      t: 'Утренний ритуал — готовый набор привычек | LEVEL UP', h1: 'Утренний ритуал',
      lead: 'Готовый набор в LEVEL UP: ранний подъём, вода, зарядка, медитация и план на день, а первый час без телефона.',
      why: 'Как прошло утро, так часто проходит и день. Если первый час не уходит в ленту, остаётся время проснуться, размяться и решить, что важно сегодня. Галочки с опытом помогают продержаться первые недели, пока ритуал не станет привычкой.'},
    uk: {name: 'Ранковий ритуал', h: ['Ранній підйом', 'Пити воду', 'Зарядка', 'Без телефону першу годину', 'Медитація 10 хв', 'Спланувати день'], w: ['Плани на сьогодні','Здоровʼя','Прогрес'],
      t: 'Ранковий ритуал — готовий набір звичок | LEVEL UP', h1: 'Ранковий ритуал',
      lead: 'Готовий набір у LEVEL UP: ранній підйом, вода, зарядка, медитація й план на день, а першу годину без телефону.',
      why: 'Який ранок, такий часто й день. Якщо перша година не йде в стрічку, лишається час прокинутися, розім’ятися й вирішити, що важливо сьогодні. Галочки з досвідом допомагають протриматися перші тижні, поки ритуал не стане звичкою.'},
    en: {name: 'Morning routine', h: ['Wake up early', 'Drink water', 'Morning exercise', 'No phone for the first hour', 'Meditate 10 min', 'Plan the day'], w: ['Today’s plans','Health','Progress'],
      t: 'Morning routine — a ready set of habits | LEVEL UP', h1: 'Morning routine',
      lead: 'A ready set in LEVEL UP: wake up early, water, exercise, meditation and a plan for the day, and no phone for the first hour.',
      why: 'The way your morning goes is often the way your day goes. When the first hour doesn’t disappear into a feed, there’s time to wake up, move and decide what matters today. Ticks with XP help you get through the first weeks until the routine sticks.'},
  },
  sleep: {
    ru: {name: 'Здоровый сон', h: ['Лечь до 23:00', 'Сон 8 часов', 'Без телефона перед сном', 'Без кофе после 15:00', 'Прогулка на улице', 'Без энергетиков'], w: ['Здоровье','Настроение','Тренд'],
      t: 'Как наладить сон — готовый набор привычек | LEVEL UP', h1: 'Здоровый сон',
      lead: 'Готовый набор в LEVEL UP: лечь до 23:00, спать 8 часов, без телефона перед сном и без кофе после 15:00. Плюс прогулка днём и без энергетиков.',
      why: 'Сон портят мелочи каждый день: кофе вечером, экран в кровати, энергетик вместо отдыха. В разделе «Здоровье» видно, сколько ты спишь, а программа подсказывает связи — например, как кофе влияет на сон.'},
    uk: {name: 'Здоровий сон', h: ['Лягти до 23:00', 'Сон 8 годин', 'Без телефону перед сном', 'Без кави після 15:00', 'Прогулянка надворі', 'Без енергетиків'], w: ['Здоровʼя','Настрій','Тренд'],
      t: 'Як налагодити сон — готовий набір звичок | LEVEL UP', h1: 'Здоровий сон',
      lead: 'Готовий набір у LEVEL UP: лягти до 23:00, спати 8 годин, без телефону перед сном і без кави після 15:00. Плюс прогулянка вдень і без енергетиків.',
      why: 'Сон псують дрібниці щодня: кава ввечері, екран у ліжку, енергетик замість відпочинку. У розділі «Здоровʼя» видно, скільки ти спиш, а програма підказує зв’язки — наприклад, як кава впливає на сон.'},
    en: {name: 'Healthy sleep', h: ['In bed by 11 pm', 'Sleep 8 hours', 'No phone before bed', 'No coffee after 3 pm', 'Walk outside', 'No energy drinks'], w: ['Health','Mood','Trend'],
      t: 'Healthy sleep habits — a ready set | LEVEL UP', h1: 'Healthy sleep habits',
      lead: 'A ready set in LEVEL UP: in bed by 11 pm, 8 hours of sleep, no phone before bed and no coffee after 3 pm. Plus a walk during the day and no energy drinks.',
      why: 'Sleep is ruined by small things every day: evening coffee, a screen in bed, an energy drink instead of rest. The Health section shows how much you sleep, and the app points out links — for example, how coffee affects your sleep.'},
  },
  weight: {
    ru: {name: 'Похудение', h: ['Без сахара', 'Пить воду', '10 000 шагов', 'Тренировка', 'Не есть после 19:00', 'Без фастфуда', 'Без алкоголя'], w: ['Спорт','Здоровье','Прогресс'],
      t: 'Привычки для похудения — готовый набор в трекере | LEVEL UP', h1: 'Привычки для похудения',
      lead: 'Готовый набор в LEVEL UP: без сахара, вода, 10 000 шагов, тренировки и без еды после 19:00.',
      why: 'Вес уходит от того, что повторяется каждый день. Набор собирает простые правила в один список: отметил — получил опыт, пропустил — видно, где сорвался. Серия дней без сахара мотивирует сильнее, чем обещание «с понедельника».'},
    uk: {name: 'Схуднення', h: ['Без цукру', 'Пити воду', '10 000 кроків', 'Тренування', 'Не їсти після 19:00', 'Без фастфуду', 'Без алкоголю'], w: ['Спорт','Здоровʼя','Прогрес'],
      t: 'Звички для схуднення — готовий набір у трекері | LEVEL UP', h1: 'Звички для схуднення',
      lead: 'Готовий набір у LEVEL UP: без цукру, вода, 10 000 кроків, тренування й без їжі після 19:00.',
      why: 'Вага йде від того, що повторюється щодня. Набір збирає прості правила в один список: відмітив — отримав досвід, пропустив — видно, де зірвався. Серія днів без цукру мотивує сильніше, ніж обіцянка «з понеділка».'},
    en: {name: 'Weight loss', h: ['No sugar', 'Drink water', '10,000 steps', 'Workout', 'No eating after 7 pm', 'No fast food', 'No alcohol'], w: ['Sport','Health','Progress'],
      t: 'Weight loss habits — a ready set | LEVEL UP', h1: 'Weight loss habits',
      lead: 'A ready set in LEVEL UP: no sugar, water, 10,000 steps, workouts and no eating after 7 pm.',
      why: 'Weight comes off from what you repeat every day. The set puts simple rules into one list: tick it and get XP, skip it and you see where you slipped. A streak of days without sugar motivates more than a promise to start on Monday.'},
  },
  quit: {
    ru: {name: 'Без вредных привычек', h: ['Не курить', 'Без алкоголя', 'Без энергетиков', 'Соцсети до 30 мин', 'Без импульсивных покупок'], w: ['Прогресс','Тренд','Уровень и серия'],
      t: 'Как избавиться от вредных привычек — набор | LEVEL UP', h1: 'Без вредных привычек',
      lead: 'Готовый набор в LEVEL UP: не курить, без алкоголя и энергетиков, соцсети до 30 минут и без импульсивных покупок. Каждый день «без» даёт галочку и опыт.',
      why: 'Бросать тяжело, потому что награды не видно: ты просто чего-то лишаешься. Здесь каждый чистый день даёт опыт, а серия растёт на глазах — её жалко обрывать. Прогресс видно по дням, неделям и месяцам.'},
    uk: {name: 'Без шкідливих звичок', h: ['Не палити', 'Без алкоголю', 'Без енергетиків', 'Соцмережі до 30 хв', 'Без імпульсивних покупок'], w: ['Прогрес','Тренд','Рівень і серія'],
      t: 'Як позбутися шкідливих звичок — готовий набір | LEVEL UP', h1: 'Без шкідливих звичок',
      lead: 'Готовий набір у LEVEL UP: не палити, без алкоголю й енергетиків, соцмережі до 30 хвилин і без імпульсивних покупок. Кожен день «без» дає галочку й досвід.',
      why: 'Кидати важко, бо нагороди не видно: ти просто чогось позбавляєшся. Тут кожен чистий день дає досвід, а серія росте на очах — її шкода обривати. Прогрес видно по днях, тижнях і місяцях.'},
    en: {name: 'Quit bad habits', h: ['No smoking', 'No alcohol', 'No energy drinks', 'Social media under 30 min', 'No impulse buys'], w: ['Progress','Trend','Level & streak'],
      t: 'Quit bad habits — a ready set in a habit tracker | LEVEL UP', h1: 'Quit bad habits',
      lead: 'A ready set in LEVEL UP: no smoking, no alcohol or energy drinks, social media under 30 minutes and no impulse buys. Every day “without” earns a tick and XP.',
      why: 'Quitting is hard because you don’t see a reward — you just give something up. Here every clean day earns XP, and the streak grows in front of you, so you don’t want to break it. Progress shows by day, week and month.'},
  },
  calm: {
    ru: {name: 'Спокойствие и баланс', h: ['Медитация 10 мин', 'Записать мысли', '3 благодарности', 'Прогулка на улице', 'Звонок близким', 'Йога'], w: ['Настроение','Заметка дня','Здоровье'],
      t: 'Привычки для спокойствия и баланса — набор | LEVEL UP', h1: 'Спокойствие и баланс',
      lead: 'Готовый набор в LEVEL UP: медитация, записи мыслей, три благодарности, прогулка, звонок близким и йога. Немного тишины каждый день.',
      why: 'Стресс копится незаметно, и снимать его тоже лучше понемногу каждый день. Десять минут медитации, пара строк в заметках и прогулка помогают выдохнуть. В разделе «Здоровье» видно, как меняется настроение.'},
    uk: {name: 'Спокій і баланс', h: ['Медитація 10 хв', 'Записати думки', '3 вдячності', 'Прогулянка надворі', 'Дзвінок рідним', 'Йога'], w: ['Настрій','Нотатка дня','Здоровʼя'],
      t: 'Звички для спокою й балансу — готовий набір | LEVEL UP', h1: 'Спокій і баланс',
      lead: 'Готовий набір у LEVEL UP: медитація, записи думок, три вдячності, прогулянка, дзвінок рідним і йога. Трохи тиші щодня.',
      why: 'Стрес накопичується непомітно, і знімати його теж краще потроху щодня. Десять хвилин медитації, кілька рядків у нотатках і прогулянка допомагають видихнути. У розділі «Здоровʼя» видно, як змінюється настрій.'},
    en: {name: 'Calm and balance', h: ['Meditate 10 min', 'Write down thoughts', '3 things I’m grateful for', 'Walk outside', 'Call family', 'Yoga'], w: ['Mood','Note of the day','Health'],
      t: 'Habits for calm and balance — a ready set | LEVEL UP', h1: 'Calm and balance',
      lead: 'A ready set in LEVEL UP: meditation, writing down thoughts, three things you’re grateful for, a walk, a call to family and yoga. A little quiet every day.',
      why: 'Stress builds up quietly, and it’s best let go of a little every day too. Ten minutes of meditation, a few lines of notes and a walk help you breathe out. The Health section shows how your mood changes.'},
  },
  focus: {
    ru: {name: 'Продуктивность', h: ['Спланировать день', 'Глубокая работа 1 час', 'Соцсети до 30 мин', 'Чтение 20 мин', 'Записать мысли'], w: ['Таймер фокуса','Планы на сегодня','Прогресс'],
      t: 'Привычки для продуктивности — готовый набор | LEVEL UP', h1: 'Привычки для продуктивности',
      lead: 'Готовый набор в LEVEL UP: план на день, час глубокой работы без отвлечений, соцсети до 30 минут, чтение и записи мыслей.',
      why: 'Один час без уведомлений даёт больше, чем полдня с ними. Таймер фокуса помогает этот час выдержать, а план на день — знать, на что его потратить.'},
    uk: {name: 'Продуктивність', h: ['Спланувати день', 'Глибока робота 1 год', 'Соцмережі до 30 хв', 'Читання 20 хв', 'Записати думки'], w: ['Таймер фокусу','Плани на сьогодні','Прогрес'],
      t: 'Звички для продуктивності — готовий набір | LEVEL UP', h1: 'Звички для продуктивності',
      lead: 'Готовий набір у LEVEL UP: план на день, година глибокої роботи без відволікань, соцмережі до 30 хвилин, читання й записи думок.',
      why: 'Одна година без сповіщень дає більше, ніж пів дня з ними. Таймер фокусу допомагає цю годину витримати, а план на день — знати, на що її витратити.'},
    en: {name: 'Productivity', h: ['Plan the day', '1 hour of deep work', 'Social media under 30 min', 'Read 20 min', 'Write down thoughts'], w: ['Focus timer','Today’s plans','Progress'],
      t: 'Productivity habits — a ready set | LEVEL UP', h1: 'Productivity habits',
      lead: 'A ready set in LEVEL UP: a plan for the day, an hour of deep work without distractions, social media under 30 minutes, reading and writing down thoughts.',
      why: 'One hour without notifications gets more done than half a day with them. The focus timer helps you hold that hour, and the daily plan tells you what to spend it on.'},
  },
};

// опис для пошуку ≤160 знаків (довший Google обріже): стільки звичок, скільки влазить; з малої літери, крім English і I’m
const low = s => /^(English|I’m)\b/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
const fit = (a, h, b) => { let n = h.length, s; do s = a + h.slice(0, n).map(low).join(', ') + b; while (s.length > 160 && --n > 1); return s; };
// «З чого почати» — своя порада для кожного набору (щоб сторінки не були однаковими); лише те, що програма вміє
const START = {
 "student": {
  "ru": "Семь привычек сразу почти никто не тянет. Начни с трёх: 5 новых слов, чтение и сон. Остальные включи через пару недель, когда первые станут привычными. В сессию план дня важнее всего, его не снимай.",
  "uk": "Сім звичок одразу майже ніхто не тягне. Почни з трьох: 5 нових слів, читання й сон. Решту увімкни за кілька тижнів, коли перші стануть звичними. У сесію план дня найважливіший, його не знімай.",
  "en": "Hardly anyone keeps up seven new habits at once. Start with three: 5 new words, reading and sleep. Turn on the rest after a couple of weeks, once the first ones feel normal. During exams, keep planning the day."
 },
 "freelancer": {
  "ru": "Начни с плана дня: пять минут утром, пока не открыл почту. Расходы записывай сразу, как получил оплату или потратил, иначе к концу месяца не вспомнишь. Прогулку удобнее ставить на обед, когда перерыв всё равно нужен.",
  "uk": "Почни з плану дня: п’ять хвилин зранку, поки не відкрив пошту. Витрати записуй одразу, як отримав оплату чи витратив, інакше до кінця місяця не згадаєш. Прогулянку зручніше ставити на обід, коли перерва все одно потрібна.",
  "en": "Start with the daily plan: five minutes in the morning, before you open your email. Log expenses the moment you get paid or spend, or you won’t remember them by the end of the month. A walk fits best at lunch, when you need a break anyway."
 },
 "sport": {
  "ru": "Если давно не тренировался, начни с прогулки, воды и сна, а тренировку добавь со второй недели. Растяжку удобно делать сразу после неё, тогда это одна галочка за другой.",
  "uk": "Якщо давно не тренувався, почни з прогулянки, води й сну, а тренування додай з другого тижня. Розтяжку зручно робити одразу після нього, тоді це одна галочка за іншою.",
  "en": "If you haven’t trained in a while, start with walks, water and sleep, and add workouts from the second week. Stretch right after a workout, so one tick follows the other."
 },
 "cushion": {
  "ru": "Первый месяц просто записывай все траты, ничего не урезая. Так станет видно, сколько у тебя уходит на самом деле и какой должна быть подушка. Потом поставь цель накоплений и откладывай с каждого дохода, даже немного.",
  "uk": "Перший місяць просто записуй усі витрати, нічого не урізаючи. Так стане видно, скільки в тебе йде насправді і якою має бути подушка. Потім постав ціль накопичень і відкладай з кожного доходу, навіть потроху.",
  "en": "For the first month, just log every expense without cutting anything. You’ll see how much really goes out and how big your fund should be. Then set a savings goal and put something aside from every payment, even a little."
 },
 "morning": {
  "ru": "Ранний подъём начинается с вечера: если ложишься поздно, сдвигай будильник на 15 минут раз в несколько дней. Телефон на ночь лучше оставить в другой комнате, тогда первый час без него получается сам собой.",
  "uk": "Ранній підйом починається з вечора: якщо лягаєш пізно, зсувай будильник на 15 хвилин раз на кілька днів. Телефон на ніч краще лишити в іншій кімнаті, тоді перша година без нього виходить сама собою.",
  "en": "An early start begins the night before: if you go to bed late, move the alarm 15 minutes earlier every few days. Leave your phone in another room overnight, and the first hour without it happens on its own."
 },
 "sleep": {
  "ru": "Начни с одного правила, которое ломает сон чаще всего. Обычно это телефон в кровати или кофе после обеда. Через неделю в разделе «Здоровье» уже будет видно, как меняется сон, и можно добавлять следующее.",
  "uk": "Почни з одного правила, яке найчастіше ламає сон. Зазвичай це телефон у ліжку або кава після обіду. За тиждень у розділі «Здоровʼя» вже буде видно, як змінюється сон, і можна додавати наступне.",
  "en": "Start with the one rule that hurts your sleep most. Usually it’s the phone in bed or coffee after lunch. After a week the Health section already shows how your sleep is changing, and you can add the next one."
 },
 "weight": {
  "ru": "Не начинай со всех семи пунктов сразу. Вода и 10 000 шагов даются легче всего, с них и начни. Сахар и еду после 19:00 добавь, когда первые две галочки станут обычным делом. Один пропуск не повод бросать весь список.",
  "uk": "Не починай з усіх семи пунктів одразу. Вода й 10 000 кроків даються найлегше, з них і почни. Цукор і їжу після 19:00 додай, коли перші дві галочки стануть звичною справою. Один пропуск не привід кидати весь список.",
  "en": "Don’t start with all seven at once. Water and 10,000 steps are the easiest, so begin there. Add no sugar and no eating after 7 pm once the first two feel routine. One slip is no reason to drop the whole list."
 },
 "quit": {
  "ru": "Бросать всё сразу тяжело. Выбери одну привычку, которая мешает больше других, и держи серию по ней. Остальные пункты набора можно снять и вернуть позже. Соцсети до 30 минут проще соблюдать, если убрать приложения с главного экрана телефона.",
  "uk": "Кидати все одразу важко. Обери одну звичку, яка заважає найбільше, і тримай серію по ній. Решту пунктів набору можна зняти й повернути пізніше. Соцмережі до 30 хвилин простіше дотримуватися, якщо прибрати застосунки з головного екрана телефона.",
  "en": "Quitting everything at once is hard. Pick the one habit that gets in your way most and keep the streak going on that. You can untick the rest of the set and bring them back later. Social media under 30 minutes is easier if you move the apps off your phone’s home screen."
 },
 "calm": {
  "ru": "Медитация на 10 минут поначалу кажется долгой: начни с трёх-пяти и не переживай, что мало. Благодарности и мысли удобно записывать вечером, это пара строк. Звонок близким не обязательно долгий, хватит нескольких минут.",
  "uk": "Медитація на 10 хвилин спершу здається довгою: почни з трьох-п’яти й не переймайся, що мало. Вдячності й думки зручно записувати ввечері, це пара рядків. Дзвінок рідним не обов’язково довгий, вистачить кількох хвилин.",
  "en": "Ten minutes of meditation feels long at first, so start with three to five and don’t worry that it’s short. Gratitude and thoughts are easiest to write in the evening, just a couple of lines. A call to family doesn’t have to be long, a few minutes is enough."
 },
 "focus": {
  "ru": "Час глубокой работы ставь на время, когда голова свежее всего, у многих это утро. Включи таймер фокуса и убери телефон из виду. Соцсети до 30 минут легче держать, если заходить в них только после этого часа.",
  "uk": "Годину глибокої роботи став на час, коли голова найсвіжіша, у багатьох це ранок. Увімкни таймер фокусу й прибери телефон з очей. Соцмережі до 30 хвилин легше тримати, якщо заходити в них лише після цієї години.",
  "en": "Put the hour of deep work when your head is freshest, for many people that’s the morning. Start the focus timer and put your phone out of sight. Social media under 30 minutes is easier to keep if you only open it after that hour."
 }
};

const L = {
  ru: {d: (n, h) => fit(`Готовый набор «${n}» в трекере LEVEL UP: `, h, '. Бесплатно для Windows, без аккаунта.'),
    s: ['Что в наборе', 'На Главной появятся', 'Как добавить', 'Зачем это', 'Другие наборы', 'С чего начать'],
    how: n => `В приветствии LEVEL UP открой вкладку «Готовые наборы» и нажми «${n}», лишнее можно снять. Позже набор можно добавить из окна «Добавить привычки».`,
    q: [['Это бесплатно?', 'Да. Если скачаешь программу до релиза, она останется для тебя бесплатной навсегда.'],
      ['Есть версия для телефона?', 'Версия для Android готова и проходит проверку в Google Play. Пока скачать можно для Windows 10 и 11.']]},
  uk: {d: (n, h) => fit(`Готовий набір «${n}» у трекері LEVEL UP: `, h, '. Безкоштовно для Windows, без облікового запису.'),
    s: ['Що в наборі', 'На Головній з’являться', 'Як додати', 'Навіщо це', 'Інші набори', 'З чого почати'],
    how: n => `У привітанні LEVEL UP відкрий вкладку «Готові набори» й натисни «${n}», зайве можна зняти. Пізніше набір можна додати з вікна «Додати звички».`,
    q: [['Це безкоштовно?', 'Так. Якщо завантажиш програму до релізу, вона залишиться для тебе безкоштовною назавжди.'],
      ['Є версія для телефона?', 'Версія для Android готова й проходить перевірку в Google Play. Поки завантажити можна для Windows 10 і 11.']]},
  en: {d: (n, h) => fit(`The “${n}” ready set in the LEVEL UP habit tracker: `, h, '. Free for Windows, no account.'),
    s: ['What’s in the set', 'Added to Home', 'How to add it', 'Why it works', 'Other sets', 'Where to start'],
    how: n => `In the LEVEL UP welcome window, open the “Ready sets” tab and click “${n}”, then untick anything you don’t need. Later you can add the set from the “Add habits” window.`,
    q: [['Is it free?', 'Yes. Download it before release and it stays free for you forever.'],
      ['Is there a phone version?', 'The Android version is ready and in Google Play review. For now you can download it for Windows 10 and 11.']]},
};

const esc = v => String(v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
// тексти у форматі C з landing.mjs: {img, ru: {t, d, h1, lead, s, q}, …}; рядки в s — HTML (проходять через fill)
export const PACK_TEXT = Object.fromEntries(Object.entries(P).map(([id, by]) => [id, {img: `set-${id}.webp`, ...Object.fromEntries(Object.entries(by).map(([l, T]) => {
  const U = L[l], other = Object.keys(P).filter(k => k !== id).map(k => `<a href="${PACK_URLS[k][l]}">${esc(P[k][l].name)}</a>`).join(' · ');
  return [l, {t: T.t, d: U.d(T.name, T.h), h1: T.h1, lead: T.lead,
    s: [[U.s[0], T.h], ...(T.w.length ? [[U.s[1], T.w]] : []), [U.s[2], esc(U.how(T.name))], [U.s[3], T.why], [U.s[5], START[id][l]], [U.s[4], other]], q: U.q}];
}))}]));
