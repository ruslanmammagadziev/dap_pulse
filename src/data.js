export const periodOptions = [
  { id: "week", label: "Эта неделя", factor: 1 },
  { id: "previous", label: "Прошлая неделя", factor: 0.84 },
  { id: "month", label: "Месяц", factor: 3.7 },
  { id: "quarter", label: "Квартал", factor: 11.4 }
];

export const weeklyMetrics = [
  {
    id: "activities",
    value: 8,
    suffix: "",
    label: "активностей",
    delta: "+14%",
    source: "Календарь активностей",
    color: "green"
  },
  {
    id: "universities",
    value: 14,
    suffix: "",
    label: "вузов",
    delta: "+3",
    source: "Реестр партнёрств",
    color: "blue"
  },
  {
    id: "cities",
    value: 5,
    suffix: "",
    label: "городов",
    delta: "+1",
    source: "Отчёты регионов",
    color: "violet"
  },
  {
    id: "publications",
    value: 23,
    suffix: "",
    label: "публикации",
    delta: "+28%",
    source: "Медиа-мониторинг",
    color: "orange"
  },
  {
    id: "reach",
    value: 1.2,
    suffix: " млн",
    label: "совокупный охват",
    delta: "+19%",
    source: "Медиа + digital",
    color: "lime"
  },
  {
    id: "participants",
    value: 740,
    suffix: "",
    label: "участников",
    delta: "+86",
    source: "Регистрации и факт",
    color: "green"
  }
];

export const reachTrend = [
  { day: "Пн", reach: 120 },
  { day: "Вт", reach: 184 },
  { day: "Ср", reach: 310 },
  { day: "Чт", reach: 458 },
  { day: "Пт", reach: 690 },
  { day: "Сб", reach: 860 },
  { day: "Вс", reach: 1200 }
];

export const visibility = [
  {
    id: "external",
    title: "Внешний контур",
    number: "18",
    unit: "публикаций",
    reach: "420 тыс. охват",
    channels: ["СМИ", "Telegram", "VK", "Вузовские каналы"],
    accent: "green"
  },
  {
    id: "internal",
    title: "Внутри Сбера",
    number: "12",
    unit: "размещений",
    reach: "86 тыс. сотрудников",
    channels: ["Пульс", "СберДруг", "Дайджест", "Экраны"],
    accent: "blue"
  },
  {
    id: "leadership",
    title: "Управленческий контур",
    number: "4",
    unit: "материала",
    reach: "3 решения поддержано",
    channels: ["HR-блок", "Кураторы", "Комитет", "Дайджест"],
    accent: "violet"
  }
];

export const projects = [
  {
    id: "mayaki",
    title: "МАЯКИ",
    type: "Флагманский проект",
    status: "В росте",
    progress: 82,
    metric: "5 784 участника",
    note: "Новый цикл в пяти городах",
    color: "green"
  },
  {
    id: "programs",
    title: "Совместные программы",
    type: "Образование",
    status: "64 программы",
    progress: 68,
    metric: "4 170 студентов",
    note: "7 программ обновлены",
    color: "blue"
  },
  {
    id: "internships",
    title: "Стажировки",
    type: "Ранний найм",
    status: "Набор открыт",
    progress: 74,
    metric: "2 500 стажёров",
    note: "418 переходов в найм",
    color: "orange"
  },
  {
    id: "student",
    title: "СберСтудент",
    type: "Медиа",
    status: "Еженедельно",
    progress: 59,
    metric: "15 млн охват",
    note: "205 тыс. переходов",
    color: "violet"
  }
];

export const cities = [
  { name: "Москва", x: 29, y: 55, activities: 4, universities: 6 },
  { name: "Санкт-Петербург", x: 24, y: 39, activities: 2, universities: 3 },
  { name: "Казань", x: 42, y: 56, activities: 2, universities: 2 },
  { name: "Екатеринбург", x: 55, y: 56, activities: 1, universities: 2 },
  { name: "Новосибирск", x: 72, y: 62, activities: 2, universities: 1 }
];

export const funnel = [
  { label: "Охват", value: "15 млн", width: 100, conversion: "100%" },
  { label: "Переходы", value: "205 тыс.", width: 82, conversion: "1,37%" },
  { label: "Заявки", value: "6 682", width: 66, conversion: "3,26%" },
  { label: "Участники", value: "5 784", width: 52, conversion: "86,6%" },
  { label: "Стажёры", value: "2 500", width: 38, conversion: "43,2%" },
  { label: "Найм", value: "418", width: 24, conversion: "16,7%" }
];

export const impact = [
  { value: "64", label: "совместные программы", detail: "в 31 вузе" },
  { value: "4 170", label: "студентов", detail: "в образовательном контуре" },
  { value: "2 500", label: "стажёров", detail: "в раннем карьерном треке" },
  { value: "111,7 млн", label: "медийный охват", detail: "накопительно" }
];

export const evidence = {
  activities: [
    ["03.06", "МАЯКИ: проектная сессия", "Москва", "142 участника"],
    ["04.06", "Робошкола: финал", "Казань", "96 участников"],
    ["05.06", "Менторская гостиная", "Онлайн", "214 участников"],
    ["06.06", "День открытых дверей", "Екатеринбург", "188 участников"]
  ],
  universities: [
    ["МГУ", "МАЯКИ", "Активен", "Москва"],
    ["ИТМО", "AI / Data", "Активен", "Санкт-Петербург"],
    ["КФУ", "Робошкола", "Активен", "Казань"],
    ["УрФУ", "Стажировки", "Активен", "Екатеринбург"]
  ],
  cities: [
    ["Москва", "4 активности", "6 вузов", "312 тыс. охват"],
    ["Санкт-Петербург", "2 активности", "3 вуза", "198 тыс. охват"],
    ["Казань", "2 активности", "2 вуза", "164 тыс. охват"],
    ["Екатеринбург", "1 активность", "2 вуза", "96 тыс. охват"]
  ],
  publications: [
    ["03.06", "РБК Тренды", "МАЯКИ", "148 тыс."],
    ["04.06", "СберСтудент", "Стажировки", "96 тыс."],
    ["05.06", "ИТМО.NEWS", "AI / Data", "72 тыс."],
    ["06.06", "Пульс", "Дайджест ДАП", "86 тыс."]
  ],
  reach: [
    ["СМИ", "18 выходов", "420 тыс.", "Медиа-мониторинг"],
    ["Telegram", "32 поста", "180 тыс.", "TGStat"],
    ["Digital", "4 кампании", "530 тыс.", "Рекламные кабинеты"],
    ["Внутренние каналы", "12 размещений", "86 тыс.", "Пульс"]
  ],
  participants: [
    ["МАЯКИ", "Москва", "214 регистраций", "188 участников"],
    ["Робошкола", "Казань", "118 регистраций", "96 участников"],
    ["Менторская гостиная", "Онлайн", "252 регистрации", "214 участников"],
    ["Стажировки", "5 городов", "286 заявок", "242 участника"]
  ]
};

export const activityTypes = [
  "Все",
  "Мероприятия",
  "СМИ",
  "Внутри Сбера",
  "Управленческий контур"
];
