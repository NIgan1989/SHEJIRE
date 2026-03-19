import { Zhuz } from './types';

export const SHEJIRE_DB: Zhuz[] = [
  {
    id: "uly",
    name_kaz: "Ұлы Жүз",
    name_rus: "Старший Жуз",
    color: "#C8A84B",
    region: "Жетісу, Оңтүстік Қазақстан (Алматы, Жамбыл, Түркістан облыстары)",
    tribes: [
      { 
        id: "dulat", name_kaz: "Дулат", name_rus: "Дулат", uran: "Бақтияр!", tamga: "Дөңгелек", 
        clans: [
          { name_kaz: "Жаныс", name_rus: "Жаныс", subclans: [{name_kaz: "Қапал", name_rus: "Капал", subclans: [{name_kaz: "Сырымбет", name_rus: "Сырымбет"}, {name_kaz: "Жарылқамыс", name_rus: "Жарылкамыс"}]}, {name_kaz: "Жамбай", name_rus: "Жамбай", subclans: [{name_kaz: "Қасқарау", name_rus: "Каскарау"}, {name_kaz: "Өтеміс", name_rus: "Отемис"}]}, {name_kaz: "Бөгежіл", name_rus: "Богежил"}, {name_kaz: "Өтеміс", name_rus: "Отемис"}] },
          { name_kaz: "Ботпай", name_rus: "Ботпай", subclans: [{name_kaz: "Құдайқұл", name_rus: "Кудайкул", subclans: [{name_kaz: "Шағай", name_rus: "Шагай"}, {name_kaz: "Бидас", name_rus: "Бидас"}]}, {name_kaz: "Шағай", name_rus: "Шагай"}, {name_kaz: "Бидас", name_rus: "Бидас"}, {name_kaz: "Қоралас", name_rus: "Коралас"}] },
          { name_kaz: "Шымыр", name_rus: "Шымыр", subclans: [{name_kaz: "Шынқожа", name_rus: "Шынкожа", subclans: [{name_kaz: "Бекболат", name_rus: "Бекболат"}, {name_kaz: "Темір", name_rus: "Темир"}]}, {name_kaz: "Бекболат", name_rus: "Бекболат"}, {name_kaz: "Темір", name_rus: "Темир"}, {name_kaz: "Күнту", name_rus: "Кунту"}] },
          { name_kaz: "Сиқым", name_rus: "Сикым", subclans: [{name_kaz: "Борас", name_rus: "Борас", subclans: [{name_kaz: "Тоғатай", name_rus: "Тогатай"}, {name_kaz: "Буас", name_rus: "Буас"}]}, {name_kaz: "Тоғатай", name_rus: "Тогатай"}, {name_kaz: "Буас", name_rus: "Буас"}, {name_kaz: "Құсқара", name_rus: "Кускара"}] }
        ], 
        description_kaz: "Ұлы жүздің ең ірі тайпасы.", description_rus: "Самый многочисленный род Старшего жуза." 
      },
      { 
        id: "alban", name_kaz: "Албан", name_rus: "Албан", uran: "Райымбек!", tamga: "Дөңгелек", 
        clans: [
          { name_kaz: "Сары", name_rus: "Сары", subclans: [{name_kaz: "Шоған", name_rus: "Шоган"}, {name_kaz: "Досалы", name_rus: "Досалы"}] },
          { name_kaz: "Шыбыл", name_rus: "Шыбыл", subclans: [{name_kaz: "Қоңырбөрік", name_rus: "Конырборик"}, {name_kaz: "Қызылбөрік", name_rus: "Кызылборик"}] },
          { name_kaz: "Айт", name_rus: "Айт" },
          { name_kaz: "Бозым", name_rus: "Бозым" }
        ], 
        description_kaz: "Жетісу мен Іле бойын мекендеген.", description_rus: "Населяли Семиречье и долину реки Или." 
      },
      { 
        id: "suan", name_kaz: "Суан", name_rus: "Суан", uran: "Байсуан!", tamga: "Дөңгелек", 
        clans: [
          { name_kaz: "Тоқарыстан", name_rus: "Токарыстан" },
          { name_kaz: "Байтүгей", name_rus: "Байтугей" },
          { name_kaz: "Мұрат", name_rus: "Мурат" },
          { name_kaz: "Бағыс", name_rus: "Багыс" }
        ], 
        description_kaz: "Жетісу өңірінің ежелгі тайпасы.", description_rus: "Древнее племя региона Семиречья." 
      },
      { 
        id: "zhalayir", name_kaz: "Жалайыр", name_rus: "Жалайыр", uran: "Қабылан!", tamga: "Тарақ", 
        clans: [
          { name_kaz: "Сырманақ", name_rus: "Сырманак", subclans: [{name_kaz: "Ақбұйым", name_rus: "Акбуйым"}, {name_kaz: "Арықтыным", name_rus: "Арыктыным"}, {name_kaz: "Байбөрі", name_rus: "Байбори"}] },
          { name_kaz: "Шуманақ", name_rus: "Шуманак", subclans: [{name_kaz: "Андас", name_rus: "Андас"}, {name_kaz: "Мырза", name_rus: "Мырза"}, {name_kaz: "Қарашаш", name_rus: "Карашаш"}] },
          { name_kaz: "Бірманақ", name_rus: "Бирманак" }
        ], 
        description_kaz: "Көне тайпалардың бірі, Шу және Іле өзендерінің бойын мекендеген.", description_rus: "Один из древнейших родов, населявший берега рек Чу и Или." 
      },
      { 
        id: "shapyrashty", name_kaz: "Шапырашты", name_rus: "Шапырашты", uran: "Қарасай!", tamga: "Ай, Тұмар", 
        clans: [
          { name_kaz: "Екей", name_rus: "Екей" },
          { name_kaz: "Есқожа", name_rus: "Ескожа" },
          { name_kaz: "Асыл", name_rus: "Асыл" },
          { name_kaz: "Шыбыл", name_rus: "Шыбыл" },
          { name_kaz: "Айқым", name_rus: "Айкым" }
        ], 
        description_kaz: "Іле Алатауының бөктерін мекендеген.", description_rus: "Населяли предгорья Заилийского Алатау." 
      },
      { id: "saryuysun", name_kaz: "Сарыүйсін", name_rus: "Сарыуйсун", uran: "Байтоқ!", tamga: "Абақ", clans: ["Қалша", "Жақып"], description_kaz: "Ұлы жүздің ежелгі тайпаларының бірі.", description_rus: "Одно из древних племен Старшего жуза." },
      { id: "ysty", name_kaz: "Ысты", name_rus: "Ысты", uran: "Жауатар!", tamga: "Көсеу", clans: ["Ойық", "Тілік"], description_kaz: "Тараз, Шу өңірлерін мекендеген.", description_rus: "Населяли регионы Тараза и Чу." },
      { id: "oshakty", name_kaz: "Ошақты", name_rus: "Ошакты", uran: "Бақтияр!", tamga: "Тұмар", clans: ["Аталық", "Байлы", "Қоңыр", "Тасжүрек"], description_kaz: "Қаратау баурайы мен Талас өзені бойын мекендеген.", description_rus: "Населяли склоны Каратау и долину реки Талас." },
      { id: "sirgeli", name_kaz: "Сіргелі", name_rus: "Сиргели", uran: "Тұғанақ!", tamga: "Сірге, Құрық", clans: ["Байұлы", "Үштамғалы", "Ақкөңірдек", "Қараш", "Тутаңбалы"], description_kaz: "Түркістан, Ташкент өңірлерін мекендеген.", description_rus: "Населяли регионы Туркестана и Ташкента." },
      { id: "kanly", name_kaz: "Қаңлы", name_rus: "Канлы", uran: "Бәйтерек!", tamga: "Көсеу", clans: ["Қара қаңлы", "Қызыл қаңлы", "Сары қаңлы", "Қапқаңлы"], description_kaz: "Ежелгі түркі тайпасы, Сырдария бойын мекендеген.", description_rus: "Древнее тюркское племя, населявшее берега Сырдарьи." },
      { id: "shanyshkyly", name_kaz: "Шанышқылы", name_rus: "Шанышкылы", uran: "Айырылмас!", tamga: "Қолтаңба", clans: ["Құрбақа", "Дархан", "Қырықсадақ", "Бектау"], description_kaz: "Ташкент маңы мен Оңтүстік Қазақстанды мекендеген.", description_rus: "Населяли окрестности Ташкента и Южный Казахстан." }
    ]
  },
  {
    id: "orta",
    name_kaz: "Орта Жүз",
    name_rus: "Средний Жуз",
    color: "#1B4F8A",
    region: "Орталық, Солтүстік, Шығыс Қазақстан",
    tribes: [
      { 
        id: "argyn", name_kaz: "Арғын", name_rus: "Аргын", uran: "Ақжол!", tamga: "Көз", 
        clans: [
          { name_kaz: "Қаракесек", name_rus: "Каракесек", subclans: [{name_kaz: "Болатқожа", name_rus: "Болаткожа", subclans: [{name_kaz: "Қамбар", name_rus: "Камбар"}, {name_kaz: "Жалықпас", name_rus: "Жалыкпас"}, {name_kaz: "Шұбыртпалы", name_rus: "Шубыртпалы"}, {name_kaz: "Бошан", name_rus: "Бошан", subclans: [{name_kaz: "Таз", name_rus: "Таз"}, {name_kaz: "Байбөрі", name_rus: "Байбори"}, {name_kaz: "Машай", name_rus: "Машай", subclans: [{name_kaz: "Көшөн", name_rus: "Кошон"}, {name_kaz: "Тарақты", name_rus: "Таракты"}]}]}]}, {name_kaz: "Ақша", name_rus: "Акша", subclans: [{name_kaz: "Күшік", name_rus: "Кушик"}]}, {name_kaz: "Түйте", name_rus: "Туйте"}, {name_kaz: "Кәрсөн", name_rus: "Карсон"}, {name_kaz: "Қамбар", name_rus: "Камбар"}] },
          { name_kaz: "Қуандық", name_rus: "Куандык", subclans: [{name_kaz: "Алтай", name_rus: "Алтай", subclans: [{name_kaz: "Мойын", name_rus: "Мойын"}, {name_kaz: "Саналы", name_rus: "Саналы"}]}, {name_kaz: "Қарпық", name_rus: "Карпык"}, {name_kaz: "Темеш", name_rus: "Темеш"}, {name_kaz: "Ағыс", name_rus: "Агыс"}] },
          { name_kaz: "Сүйіндік", name_rus: "Суйиндик", subclans: [{name_kaz: "Айдабол", name_rus: "Айдабол", subclans: [{name_kaz: "Тұлпар", name_rus: "Тулпар"}, {name_kaz: "Ақша", name_rus: "Акша"}, {name_kaz: "Жанқозы", name_rus: "Жанкозы"}, {name_kaz: "Малқозы", name_rus: "Малкозы"}, {name_kaz: "Бозқозы", name_rus: "Бозкозы"}, {name_kaz: "Қарақозы", name_rus: "Каракозы"}, {name_kaz: "Тайкелтір", name_rus: "Тайкелтир"}, {name_kaz: "Қожагелді", name_rus: "Кожагелди"}]}, {name_kaz: "Күлік", name_rus: "Кулик"}, {name_kaz: "Қаржас", name_rus: "Каржас"}, {name_kaz: "Орманшы", name_rus: "Орманшы"}] },
          { name_kaz: "Бегендік", name_rus: "Бегендик", subclans: [{name_kaz: "Қозған", name_rus: "Козган"}, {name_kaz: "Тәңірберді", name_rus: "Танирберди"}] },
          { name_kaz: "Шегендік", name_rus: "Шегендик", subclans: [{name_kaz: "Қақсал", name_rus: "Каксал"}, {name_kaz: "Аман", name_rus: "Аман"}] },
          { name_kaz: "Атығай", name_rus: "Атыгай", subclans: [{name_kaz: "Ақкиік", name_rus: "Аккиик"}, {name_kaz: "Құдайберді", name_rus: "Кудайберди"}, {name_kaz: "Бәйімбет", name_rus: "Байимбет"}] },
          { name_kaz: "Қарауыл", name_rus: "Карауыл", subclans: [{name_kaz: "Жақсылық", name_rus: "Жаксылык"}, {name_kaz: "Құттықадам", name_rus: "Куттыкадам"}] },
          { name_kaz: "Бәсентиін", name_rus: "Басентиин", subclans: [{name_kaz: "Ақмайдан", name_rus: "Акмайдан"}, {name_kaz: "Бөрі", name_rus: "Бори"}, {name_kaz: "Сырым", name_rus: "Сырым"}] },
          { name_kaz: "Тобықты", name_rus: "Тобыкты", subclans: [{name_kaz: "Жуантаяқ", name_rus: "Жуантаяк"}, {name_kaz: "Көкше", name_rus: "Кокше"}, {name_kaz: "Дадан", name_rus: "Дадан"}, {name_kaz: "Бөкенші", name_rus: "Бокенши"}] }
        ], 
        description_kaz: "Орта жүздің ең ірі тайпасы. Орталық және Солтүстік Қазақстанды мекендейді.", description_rus: "Самый крупный род Среднего жуза. Населяет Центральный и Северный Казахстан." 
      },
      { 
        id: "naiman", name_kaz: "Найман", name_rus: "Найман", uran: "Қаптағай!", tamga: "Бақан", 
        clans: [
          { name_kaz: "Қаракерей", name_rus: "Каракерей", subclans: [{name_kaz: "Байжігіт", name_rus: "Байжигит", subclans: [{name_kaz: "Жұмағұл", name_rus: "Жумагул"}, {name_kaz: "Мамыт", name_rus: "Мамыт"}, {name_kaz: "Тоғас", name_rus: "Тогас"}]}, {name_kaz: "Мұрын", name_rus: "Мурын", subclans: [{name_kaz: "Жолымбет", name_rus: "Жолымбет"}]}, {name_kaz: "Сыбан", name_rus: "Сыбан"}, {name_kaz: "Ақнайман", name_rus: "Акнайман"}, {name_kaz: "Жаңалы", name_rus: "Жаналы"}] },
          { name_kaz: "Матай", name_rus: "Матай", subclans: [{name_kaz: "Аталық", name_rus: "Аталык"}, {name_kaz: "Кенже", name_rus: "Кенже"}, {name_kaz: "Қаптағай", name_rus: "Каптагай"}, {name_kaz: "Қызай", name_rus: "Кызай"}] },
          { name_kaz: "Садыр", name_rus: "Садыр", subclans: [{name_kaz: "Тоғын", name_rus: "Тогын"}, {name_kaz: "Шірік", name_rus: "Ширик"}, {name_kaz: "Жейін", name_rus: "Жейин"}] },
          { name_kaz: "Төртқара", name_rus: "Торткара", subclans: [{name_kaz: "Қараш", name_rus: "Караш"}, {name_kaz: "Ораз", name_rus: "Ораз"}] },
          { name_kaz: "Бағаналы", name_rus: "Баганалы", subclans: [{name_kaz: "Жұрық", name_rus: "Журык"}, {name_kaz: "Бабас", name_rus: "Бабас"}, {name_kaz: "Ақтаз", name_rus: "Актаз"}] },
          { name_kaz: "Балталы", name_rus: "Балталы", subclans: [{name_kaz: "Қарабала", name_rus: "Карабала"}, {name_kaz: "Сарыбала", name_rus: "Сарыбала"}] },
          { name_kaz: "Терістаңбалы", name_rus: "Теристанбалы", subclans: [{name_kaz: "Мәмбет", name_rus: "Мамбет"}, {name_kaz: "Рысқұл", name_rus: "Рыскул"}] },
          { name_kaz: "Көкжарлы", name_rus: "Кокжарлы" },
          { name_kaz: "Ергенекті", name_rus: "Ергенекти", subclans: [{name_kaz: "Көкжал", name_rus: "Кокжал"}, {name_kaz: "Қаратай", name_rus: "Каратай"}] }
        ], 
        description_kaz: "Шығыс Қазақстан мен Алтай өңірінің негізгі халқы.", description_rus: "Основное население Восточного Казахстана и Алтая." 
      },
      { 
        id: "kipchak", name_kaz: "Қыпшақ", name_rus: "Кыпшак", uran: "Ойбас!", tamga: "Қос әліп", 
        clans: [
          { name_kaz: "Қарақыпшақ", name_rus: "Каракыпшак", subclans: [{name_kaz: "Ұзын", name_rus: "Узын"}, {name_kaz: "Бұлтың", name_rus: "Бултын"}, {name_kaz: "Торы", name_rus: "Торы"}, {name_kaz: "Қарабалық", name_rus: "Карабалык"}, {name_kaz: "Көлденең", name_rus: "Колденен"}] },
          { name_kaz: "Сарықыпшақ", name_rus: "Сарыкыпшак" },
          { name_kaz: "Қытайқыпшақ", name_rus: "Кытайкыпшак" },
          { name_kaz: "Құланқыпшақ", name_rus: "Куланкыпшак" }
        ], 
        description_kaz: "Ұлы Даланың ежелгі билеуші тайпасы.", description_rus: "Древнее правящее племя Великой Степи." 
      },
      { 
        id: "konyrat", name_kaz: "Қоңырат", name_rus: "Конырат", uran: "Алатау!", tamga: "Босаға", 
        clans: [
          { name_kaz: "Көтінбақ", name_rus: "Котинбак" },
          { name_kaz: "Көктіңұлы", name_rus: "Коктинулы" },
          { name_kaz: "Оразкелді", name_rus: "Оразкелди" },
          { name_kaz: "Тоқболат", name_rus: "Токболат" },
          { name_kaz: "Жаманбай", name_rus: "Жаманбай" },
          { name_kaz: "Божбан", name_rus: "Божбан" },
          { name_kaz: "Маңғытай", name_rus: "Мангытай" },
          { name_kaz: "Саңғыл", name_rus: "Сангыл" }
        ], 
        description_kaz: "Оңтүстік Қазақстан мен Сырдария бойын мекендеген.", description_rus: "Населяли Южный Казахстан и берега Сырдарьи." 
      },
      { id: "kerey", name_kaz: "Керей", name_rus: "Керей", uran: "Ошыбай!", tamga: "Ашамай", clans: [{name_kaz: "Абақ", name_rus: "Абак", subclans: [{name_kaz: "Жәнтекей", name_rus: "Жантекей"}, {name_kaz: "Жәдік", name_rus: "Жадик"}, {name_kaz: "Шұбарайғыр", name_rus: "Шубарайгыр"}, {name_kaz: "Ителі", name_rus: "Ители"}]}, {name_kaz: "Ашамайлы", name_rus: "Ашамайлы", subclans: [{name_kaz: "Балта", name_rus: "Балта"}, {name_kaz: "Көшебе", name_rus: "Кошебе"}, {name_kaz: "Тарақты", name_rus: "Таракты"}]}], description_kaz: "Солтүстік және Шығыс Қазақстанды мекендеген.", description_rus: "Населяли Северный и Восточный Казахстан." },
      { id: "uak", name_kaz: "Уақ", name_rus: "Уак", uran: "Жаубасар!", tamga: "Бақан", clans: ["Еркөкше", "Ерқосай", "Баян", "Сіргелі", "Шоға"], description_kaz: "Солтүстік және Шығыс Қазақстанды мекендеген жауынгер тайпа.", description_rus: "Воинственное племя, населявшее Северный и Восточный Казахстан." }
    ]
  },
  {
    id: "kishi",
    name_kaz: "Кіші Жүз",
    name_rus: "Младший Жуз",
    color: "#2D6A4F",
    region: "Батыс Қазақстан (Ақтөбе, Орал, Атырау, Маңғыстау, Қызылорда)",
    tribes: [
      { 
        id: "alimuly", name_kaz: "Əлімұлы", name_rus: "Алимулы", uran: "Жалантос!", tamga: "Шалғы", 
        subtribes: [
          { name_kaz: "Шекті", name_rus: "Шекти", subclans: [{name_kaz: "Жақайым", name_rus: "Жакайым", subclans: [{name_kaz: "Ақбұра", name_rus: "Акбура"}, {name_kaz: "Тоқбұра", name_rus: "Токбура"}, {name_kaz: "Ағыс", name_rus: "Агыс"}, {name_kaz: "Көгіс", name_rus: "Когис"}]}, {name_kaz: "Шүрен", name_rus: "Шурен"}, {name_kaz: "Жеңсейіт", name_rus: "Женсейит"}, {name_kaz: "Орыс", name_rus: "Орыс", subclans: [{name_kaz: "Айдарбек", name_rus: "Айдарбек"}, {name_kaz: "Есеналы", name_rus: "Есеналы"}]}, {name_kaz: "Бөлек", name_rus: "Болек"}] },
          { name_kaz: "Шөмекей", name_rus: "Шомекей", subclans: [{name_kaz: "Тоқа", name_rus: "Тока"}, {name_kaz: "Көнек", name_rus: "Конек"}, {name_kaz: "Аспан", name_rus: "Аспан"}, {name_kaz: "Бозғұл", name_rus: "Бозгул"}, {name_kaz: "Сейіт", name_rus: "Сейит"}] },
          { name_kaz: "Төртқара", name_rus: "Торткара", subclans: [{name_kaz: "Қараш", name_rus: "Караш"}, {name_kaz: "Оразгелді", name_rus: "Оразгелди"}, {name_kaz: "Ораз", name_rus: "Ораз"}, {name_kaz: "Жаншұқыр", name_rus: "Жаншукыр"}, {name_kaz: "Мақша", name_rus: "Макша"}] },
          { name_kaz: "Кете", name_rus: "Кете", subclans: [{name_kaz: "Ақкете", name_rus: "Аккете"}, {name_kaz: "Қаракете", name_rus: "Каракете"}, {name_kaz: "Тоққожа", name_rus: "Токкожа"}, {name_kaz: "Байсары", name_rus: "Байсары"}] },
          { name_kaz: "Қаракесек", name_rus: "Каракесек", subclans: [{name_kaz: "Есіл", name_rus: "Есил"}, {name_kaz: "Тобыл", name_rus: "Тобыл"}, {name_kaz: "Үңгіт", name_rus: "Унгит"}] },
          { name_kaz: "Қарасақал", name_rus: "Карасакал", subclans: [{name_kaz: "Сарбас", name_rus: "Сарбас"}, {name_kaz: "Пұсырман", name_rus: "Пусырман"}, {name_kaz: "Шүңгір", name_rus: "Шунгир"}] }
        ], 
        description_kaz: "Кіші жүздің 6 ата Әлімұлы бірлестігі.", description_rus: "Объединение 6 родов Младшего жуза (Алимулы)." 
      },
      { 
        id: "bayuly", name_kaz: "Байұлы", name_rus: "Байулы", uran: "Ағатай!", tamga: "Тұмар", 
        subtribes: [
          { name_kaz: "Адай", name_rus: "Адай", subclans: [{name_kaz: "Келімберді", name_rus: "Келимберди", subclans: [{name_kaz: "Құнанорыс", name_rus: "Кунанорыс"}, {name_kaz: "Ақпан", name_rus: "Акпан"}, {name_kaz: "Балықшы", name_rus: "Балыкшы"}, {name_kaz: "Бұзау", name_rus: "Бузау"}, {name_kaz: "Тәзіке", name_rus: "Тазике"}, {name_kaz: "Қосай", name_rus: "Косай"}]}, {name_kaz: "Құдайке", name_rus: "Кудайке", subclans: [{name_kaz: "Тәзіке", name_rus: "Тазике"}, {name_kaz: "Қосай", name_rus: "Косай"}]}, {name_kaz: "Тәзіке", name_rus: "Тазике"}, {name_kaz: "Қосай", name_rus: "Косай"}, {name_kaz: "Мұңал", name_rus: "Мунал", subclans: [{name_kaz: "Әли", name_rus: "Али"}, {name_kaz: "Бәйімбет", name_rus: "Байимбет"}, {name_kaz: "Жаулы", name_rus: "Жаулы"}, {name_kaz: "Шоғы", name_rus: "Шогы"}]}, {name_kaz: "Тобыш", name_rus: "Тобыш", subclans: [{name_kaz: "Ораз", name_rus: "Ораз"}, {name_kaz: "Бегей", name_rus: "Бегей"}]}, {name_kaz: "Жеменей", name_rus: "Жеменей", subclans: [{name_kaz: "Шобан", name_rus: "Шобан"}, {name_kaz: "Кедей", name_rus: "Кедей"}]}] },
          { name_kaz: "Жаппас", name_rus: "Жаппас", subclans: [{name_kaz: "Сұмдық", name_rus: "Сумдык"}, {name_kaz: "Өтеміс", name_rus: "Отемис"}, {name_kaz: "Қияқы", name_rus: "Киякы"}] },
          { name_kaz: "Алаша", name_rus: "Алаша", subclans: [{name_kaz: "Сары", name_rus: "Сары"}, {name_kaz: "Қожамберді", name_rus: "Кожамберди"}, {name_kaz: "Майлыбай", name_rus: "Майлыбай"}] },
          { name_kaz: "Шеркеш", name_rus: "Шеркеш", subclans: [{name_kaz: "Қосым", name_rus: "Косым"}, {name_kaz: "Құламан", name_rus: "Куламан"}, {name_kaz: "Жауқашты", name_rus: "Жаукашты"}, {name_kaz: "Шуаш", name_rus: "Шуаш"}] },
          { name_kaz: "Есентемір", name_rus: "Есентемир", subclans: [{name_kaz: "Сұпы", name_rus: "Супы"}, {name_kaz: "Көкірек", name_rus: "Кокирек"}] },
          { name_kaz: "Байбақты", name_rus: "Байбакты", subclans: [{name_kaz: "Жауғашты", name_rus: "Жаугашты"}, {name_kaz: "Шолан", name_rus: "Шолан"}] },
          { name_kaz: "Масқар", name_rus: "Маскар", subclans: [{name_kaz: "Құттықадам", name_rus: "Куттыкадам"}, {name_kaz: "Масақ", name_rus: "Масак"}] },
          { name_kaz: "Беріш", name_rus: "Бериш", subclans: [{name_kaz: "Есенғұл", name_rus: "Есенгул"}, {name_kaz: "Жайық", name_rus: "Жайык"}, {name_kaz: "Қаратоқай", name_rus: "Каратокай"}, {name_kaz: "Себек", name_rus: "Себек"}, {name_kaz: "Бегіс", name_rus: "Бегис"}] },
          { name_kaz: "Таз", name_rus: "Таз", subclans: [{name_kaz: "Абдал", name_rus: "Абдал"}, {name_kaz: "Жастабан", name_rus: "Жастабан"}] },
          { name_kaz: "Қызылқұрт", name_rus: "Кызылкурт", subclans: [{name_kaz: "Ерші", name_rus: "Ерши"}, {name_kaz: "Сұбаныс", name_rus: "Субаныс"}] },
          { name_kaz: "Тана", name_rus: "Тана", subclans: [{name_kaz: "Қараман", name_rus: "Караман"}, {name_kaz: "Асан", name_rus: "Асан"}] },
          { name_kaz: "Ысық", name_rus: "Ысык", subclans: [{name_kaz: "Сарыбас", name_rus: "Сарыбас"}, {name_kaz: "Тоғын", name_rus: "Тогын"}] }
        ], 
        description_kaz: "Кіші жүздің 12 ата Байұлы бірлестігі.", description_rus: "Объединение 12 родов Младшего жуза (Байулы)." 
      },
      { 
        id: "jetyru", name_kaz: "Жетіру", name_rus: "Жетиру", uran: "Алаш!", tamga: "Бақан", 
        subtribes: [
          { name_kaz: "Табын", name_rus: "Табын", subclans: [{name_kaz: "Тарақ", name_rus: "Тарак"}, {name_kaz: "Шөміш", name_rus: "Шомиш"}, {name_kaz: "Көсеу", name_rus: "Косеу"}] },
          { name_kaz: "Тама", name_rus: "Тама", subclans: [{name_kaz: "Есенгелді", name_rus: "Есенгелди"}, {name_kaz: "Жабал", name_rus: "Жабал"}, {name_kaz: "Жөгі", name_rus: "Жоги"}] },
          { name_kaz: "Кердері", name_rus: "Кердери" },
          { name_kaz: "Керейт", name_rus: "Керейт" },
          { name_kaz: "Жағалбайлы", name_rus: "Жагалбайлы", subclans: [{name_kaz: "Білге", name_rus: "Билге"}, {name_kaz: "Ман-Ата", name_rus: "Ман-Ата"}] },
          { name_kaz: "Телеу", name_rus: "Телеу" },
          { name_kaz: "Рамадан", name_rus: "Рамадан" }
        ], 
        description_kaz: "Кіші жүздің 7 ата Жетіру бірлестігі.", description_rus: "Объединение 7 родов Младшего жуза (Жетиру)." 
      }
    ]
  },
  {
    id: "special",
    name_kaz: "Ақсүйектер",
    name_rus: "Вне жузов (Аксюек)",
    color: "#6D28D9",
    region: "Қазақстанның барлық өңірлері",
    tribes: [
      { id: "tore", name_kaz: "Төре", name_rus: "Торе", uran: "Архар!", tamga: "Тарақ", description_kaz: "Шыңғыс ханның ұрпақтары. Қазақ хандары мен сұлтандары осы рудан шыққан.", description_rus: "Потомки Чингис-хана. Казахские ханы и султаны происходили из этого рода." },
      { id: "koja", name_kaz: "Қожа", name_rus: "Кожа", uran: "Алла!", tamga: "Алиф", description_kaz: "Араб миссионерлерінің, дін таратушылардың ұрпақтары.", description_rus: "Потомки арабских миссионеров, распространителей ислама." },
      { id: "tolengit", name_kaz: "Төленгіт", name_rus: "Толенгит", description_kaz: "Хандар мен сұлтандардың әскери және қызметші кастасы.", description_rus: "Военная и служилая каста при ханах и султанах." },
      { id: "sunak", name_kaz: "Сұнақ", name_rus: "Сунак", description_kaz: "Сығанақ қаласынан шыққан діни топ.", description_rus: "Религиозная группа, выходцы из города Сыганак." }
    ]
  }
];

export const JETI_ATA_LABELS = {
  kaz: ['Мен', 'Әке', 'Ата', 'Баба', 'Шөбере', 'Шөпшек', 'Немене', 'Туажат'],
  rus: ['Я', 'Отец', 'Дед', 'Прадед', 'Прапрадед', '5-е колено', '6-е колено', '7-е колено'],
  eng: ['Me', 'Father', 'Grandfather', 'Great-grandfather', 'Great-great-grandfather', '5th generation', '6th generation', '7th generation']
};
