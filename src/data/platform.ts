export type PlatformLanguage = "ja" | "en" | "zh-Hant";

export type LessonKind = "japanese" | "english";
export type DeliveryMode = "online" | "inPerson";
export type BookingStatus = "requested" | "approved" | "reschedule_requested" | "cancel_requested" | "cancelled";
export type ApprovalGate = "owner" | "tutor" | "customer_success" | "none";

export type LessonCopy = {
  eyebrow: string;
  title: string;
  summary: string;
  outcomes: string[];
  method: string[];
};

export type LessonProduct = {
  kind: LessonKind;
  path: string;
  image: string;
  demoVideoLabel: string;
  timezoneLabel: string;
  copy: Record<PlatformLanguage, LessonCopy>;
  packageOptions: LessonPackage[];
};

export type LessonPackage = {
  id: string;
  name: string;
  lessons: number;
  minutes: number;
  priceLabel: string;
  status: "draft" | "ready_for_invoice";
};

export type LessonVideo = {
  id: string;
  title: string;
  description: string;
  order: number;
  youtubeId?: string;
  youtubeUrl?: string;
};

export type LessonMenu = {
  id: string;
  category: string;
  name: string;
  description: string;
  currency: "USD" | "JPY";
  unitPrice: number;
  previousUnitPrices?: number[];
  priceOnRequest?: boolean;
  pricingReferenceRate?: number;
  unitMinutes: number;
  durations: number[];
  purchaseCounts: number[];
  note?: string;
};

export type BookingRecord = {
  id: string;
  student: string;
  studentEmail: string;
  lessonKind: LessonKind;
  lessonMenuId?: string;
  courseLabel?: string;
  requestedAt: string;
  requestedSlot: string;
  timezone: string;
  status: BookingStatus;
  reason?: string;
  approvalGate: ApprovalGate;
  creditAction?: "hold" | "restore_pending" | "restored" | "consumed";
  lessonNoteSent?: boolean;
};

export type TimelineEvent = {
  at: string;
  title: string;
  detail: string;
  source: string;
};

export type CustomerRecord = {
  id: string;
  name: string;
  email: string;
  status: "active" | "watch" | "restricted" | "blocked";
  language: PlatformLanguage;
  timezone: string;
  packageRemaining: number;
  lessonCredits: {
    lessonKind: LessonKind;
    lessonMenuId: string;
    packageLabel: string;
    currency: "USD" | "JPY";
    unitPrice: number;
    purchasedLessons: number;
    remainingLessons: number;
    purchasedAt: string;
  }[];
  renewalDue: string;
  consent: {
    marketing: boolean;
    dataExportRequested: boolean;
    deletionRequested: boolean;
  };
  timeline: TimelineEvent[];
};

export const languageLabels: Record<PlatformLanguage, string> = {
  ja: "日本語",
  en: "English",
  "zh-Hant": "繁體中文"
};

export const platformUi = {
  ja: {
    requestLesson: "予約リクエストを送る",
    dashboard: "受講者ダッシュボード",
    notLivePayment: "購入希望の送信後、内容確認のうえPayPayまたは口座振込の支払い案内をメールでお送りします。表示される販売価格は支払い方法にかかわらず同一です。口座振込の振込手数料は利用者負担となります。",
    timezone: "表示タイムゾーン",
    approvalRequired: "日程調整後にご案内"
  },
  en: {
    requestLesson: "Send booking request",
    dashboard: "Student dashboard",
    notLivePayment: "After you send a purchase request, payment instructions for PayPay or bank transfer will be shared by email. The displayed selling price is the same for every payment method. Bank transfer fees are borne by the customer.",
    timezone: "Display timezone",
    approvalRequired: "Schedule details by email"
  },
  "zh-Hant": {
    requestLesson: "送出預約申請",
    dashboard: "學生儀表板",
    notLivePayment: "送出購買申請後，將透過電子郵件提供 PayPay 或銀行轉帳資訊。所有付款方式皆適用相同的顯示售價，銀行轉帳手續費由學生負擔。",
    timezone: "顯示時區",
    approvalRequired: "日程確認後以郵件通知"
  }
};

export const lessonProducts: LessonProduct[] = [
  {
    kind: "japanese",
    path: "/learning/japanese",
    image: "/images/service_online-japanese-lesson.png",
    demoVideoLabel: "Japanese conversation lesson video",
    timezoneLabel: "Asia/Tokyo / learner local time shown together",
    copy: {
      ja: {
        eyebrow: "1on1日本語レッスン",
        title: "知っている日本語から、伝わる日本語へ。",
        summary: "仕事・面接・日常会話で自然に使える日本語を、目的に合わせて練習する1on1レッスンです。",
        outcomes: ["自然な言い換えと敬語", "面接・職場会話の練習", "発音・イントネーション確認", "日本語で考えを整理する力"],
        method: ["オンライン・対面の受講形式に対応", "目的に合わせて内容を調整", "表示販売価格は支払い方法にかかわらず同一。口座振込の振込手数料は利用者負担"]
      },
      en: {
        eyebrow: "1-on-1 Japanese Lessons",
        title: "Japanese that communicates.",
        summary: "A practical online lesson for interviews, work conversations, and natural daily communication.",
        outcomes: ["Natural phrasing and keigo", "Interview and workplace practice", "Pronunciation and intonation checks", "Organizing thoughts in Japanese"],
        method: ["Online and in-person formats available", "Lesson content is adjusted to your goals", "The displayed selling price is the same for every payment method; bank transfer fees are borne by the customer"]
      },
      "zh-Hant": {
        eyebrow: "線上日語課",
        title: "從知道日語，到能自然傳達。",
        summary: "依照面試、工作與日常溝通目標設計的實用線上日語課。",
        outcomes: ["自然表達與敬語", "面試與職場會話練習", "發音與語調確認", "用日語整理想法"],
        method: ["可選擇線上或面對面課程", "依照學習目標調整內容", "所有付款方式皆適用相同的顯示售價；銀行轉帳手續費由學生負擔"]
      }
    },
    packageOptions: [
      { id: "jp-trial", name: "Trial / Intake", lessons: 1, minutes: 25, priceLabel: "Payment details by email", status: "draft" },
      { id: "jp-4", name: "4 Lesson Package", lessons: 4, minutes: 50, priceLabel: "Payment details by email", status: "ready_for_invoice" },
      { id: "jp-8", name: "8 Lesson Package", lessons: 8, minutes: 50, priceLabel: "Payment details by email", status: "ready_for_invoice" }
    ]
  },
  {
    kind: "english",
    path: "/learning/english",
    image: "/images/service_english-pronunciation-coaching.png",
    demoVideoLabel: "English pronunciation coaching video",
    timezoneLabel: "Asia/Tokyo / learner local time shown together",
    copy: {
      ja: {
        eyebrow: "英語発音コーチング",
        title: "伝わる英語は、発音から整える。",
        summary: "日本語話者が聞き返されにくい英語へ近づくための、口・舌・息・リズムに特化したオンラインコーチングです。",
        outcomes: ["日本語話者が苦手な音の整理", "面接・会議・プレゼンの音読練習", "録音フィードバック", "話す負担を減らす発音設計"],
        method: ["オンライン・対面の受講形式に対応", "目的に合わせて発音課題を整理", "表示販売価格は支払い方法にかかわらず同一。口座振込の振込手数料は利用者負担"]
      },
      en: {
        eyebrow: "English Pronunciation Coaching",
        title: "Clearer English starts with pronunciation.",
        summary: "A focused online coaching program for Japanese speakers to improve clarity, rhythm, and confidence.",
        outcomes: ["Sounds Japanese speakers often struggle with", "Interview, meeting, and presentation read-aloud practice", "Recording-based feedback", "Pronunciation design that reduces speaking load"],
        method: ["Online and in-person formats available", "Pronunciation focus is adjusted to your goals", "The displayed selling price is the same for every payment method; bank transfer fees are borne by the customer"]
      },
      "zh-Hant": {
        eyebrow: "英語發音教練",
        title: "更容易傳達的英語，從發音開始整理。",
        summary: "為日語母語者設計，聚焦口型、舌位、氣息、節奏與清晰度的線上發音教練。",
        outcomes: ["整理日語母語者常卡住的音", "面試、會議、簡報朗讀練習", "錄音回饋", "降低開口負擔的發音設計"],
        method: ["可選擇線上或面對面課程", "依照目標調整發音練習重點", "所有付款方式皆適用相同的顯示售價；銀行轉帳手續費由學生負擔"]
      }
    },
    packageOptions: [
      { id: "en-trial", name: "Pronunciation Check", lessons: 1, minutes: 25, priceLabel: "Payment details by email", status: "draft" },
      { id: "en-4", name: "4 Coaching Sessions", lessons: 4, minutes: 50, priceLabel: "Payment details by email", status: "ready_for_invoice" },
      { id: "en-8", name: "8 Coaching Sessions", lessons: 8, minutes: 50, priceLabel: "Payment details by email", status: "ready_for_invoice" }
    ]
  }
];

export const lessonVideos: Record<LessonKind, Record<PlatformLanguage, LessonVideo[]>> = {
  japanese: {
    ja: [
      { id: "introduction-ja", title: "自己紹介", description: "", order: 1, youtubeId: "m7fYT0YVVgY" },
      { id: "lesson-benefits-ja", title: "レッスンの利点", description: "", order: 2, youtubeId: "_BFKeejGVh8" },
      { id: "course-features-ja", title: "コースの特徴", description: "", order: 3, youtubeId: "ZNVhL1yvW5E" }
    ],
    en: [
      { id: "introduction-en", title: "Introduction", description: "", order: 1, youtubeId: "Q7dFyoAiA74" },
      { id: "lesson-benefits-en", title: "Lesson Benefits", description: "", order: 2, youtubeId: "4isrvjv1ZQ0" },
      { id: "course-features-en", title: "Course Features", description: "", order: 3, youtubeId: "PgST3sTprT4" }
    ],
    "zh-Hant": [
      { id: "introduction-zh-hant", title: "自我介紹", description: "", order: 1, youtubeId: "Q7dFyoAiA74" },
      { id: "lesson-benefits-zh-hant", title: "課程優勢", description: "", order: 2, youtubeId: "4isrvjv1ZQ0" },
      { id: "course-features-zh-hant", title: "課程特色", description: "", order: 3, youtubeId: "PgST3sTprT4" }
    ]
  },
  english: {
    ja: [
      { id: "english-introduction-ja", title: "自己紹介", description: "", order: 1, youtubeId: "uSM-Gyulxi0" }
    ],
    en: [
      { id: "english-introduction-en", title: "Introduction", description: "", order: 1, youtubeId: "uSM-Gyulxi0" }
    ],
    "zh-Hant": [
      { id: "english-introduction-zh-hant", title: "自我介紹", description: "", order: 1, youtubeId: "uSM-Gyulxi0" }
    ]
  }
};

export const japaneseRates = { trial: 15, conversation: 35, standard: 44, premium: 46, intensive: 50 } as const;

export const japaneseLessonMenus: LessonMenu[] = [
  {
    id: "jp-trial",
    category: "体験",
    name: "体験レッスン",
    description: "現在の日本語レベル、学習目的、課題を確認する初回向けレッスンです。",
    currency: "USD",
    unitPrice: japaneseRates.trial,
    pricingReferenceRate: 0,
    unitMinutes: 25,
    durations: [25],
    purchaseCounts: [1]
  },
  {
    id: "jp-free-talk",
    category: "会話",
    name: "フリートークコース",
    description: "日常の話題を使い、自然な受け答え、語彙、言い換えを増やします。",
    currency: "USD",
    unitPrice: japaneseRates.conversation,
    previousUnitPrices: [30],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [25, 50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-daily-conversation",
    category: "会話",
    name: "日常会話コース",
    description: "生活場面で使う自然な受け答えや表現を、場面別に実践練習します。",
    currency: "USD",
    unitPrice: japaneseRates.standard,
    previousUnitPrices: [38],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-travel-conversation",
    category: "会話",
    name: "日本旅行会話コース",
    description: "移動、飲食、買い物、宿泊など、日本旅行中に使う表現を実践練習します。",
    currency: "USD",
    unitPrice: japaneseRates.standard,
    previousUnitPrices: [38],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-business-negotiation",
    category: "ビジネス実践日本語",
    name: "社内交渉トレーニング",
    description: "依頼、調整、反論、合意形成など、社内での交渉場面を練習します。",
    currency: "USD",
    unitPrice: japaneseRates.premium,
    previousUnitPrices: [40],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-business-conversation",
    category: "ビジネス実践日本語",
    name: "ビジネス会話（会議 / 報告 / 雑談 等）",
    description: "会議、報連相、雑談など、職場で自然に話すための表現を磨きます。",
    currency: "USD",
    unitPrice: japaneseRates.standard,
    previousUnitPrices: [38],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-business-writing",
    category: "ビジネス実践日本語",
    name: "ビジネス作文",
    description: "メール、チャット、報告文など、読み手に伝わる文章を整えます。",
    currency: "USD",
    unitPrice: japaneseRates.standard,
    previousUnitPrices: [38],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-business-presentation",
    category: "ビジネス実践日本語",
    name: "ビジネスプレゼンテーション",
    description: "構成、説明、質疑応答まで、日本語で伝える力を実践的に練習します。",
    currency: "USD",
    unitPrice: japaneseRates.premium,
    previousUnitPrices: [40],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-expat-prep",
    category: "ビジネス実践日本語",
    name: "日本駐在準備",
    description: "赴任前後に必要な職場・生活・関係構築の日本語を準備します。",
    currency: "USD",
    unitPrice: japaneseRates.premium,
    previousUnitPrices: [40],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-intensive-interview",
    category: "3か月以内 短期集中型パッケージ",
    name: "面接対策（ビジネス / 入試 / 資格受験）",
    description: "短期間で想定質問、回答構成、発音、自然な受け答えを整えます。",
    currency: "USD",
    unitPrice: japaneseRates.intensive,
    priceOnRequest: true,
    previousUnitPrices: [38, 46],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-intensive-presentation",
    category: "3か月以内 短期集中型パッケージ",
    name: "プレゼンテーション準備",
    description: "発表原稿、構成、質疑応答、話し方を期限から逆算して整えます。",
    currency: "USD",
    unitPrice: japaneseRates.intensive,
    priceOnRequest: true,
    previousUnitPrices: [38, 46],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-intensive-exhibition",
    category: "3か月以内 短期集中型パッケージ",
    name: "展示会準備",
    description: "来場者対応、商品説明、名刺交換、商談導入の日本語を練習します。",
    currency: "USD",
    unitPrice: japaneseRates.intensive,
    priceOnRequest: true,
    previousUnitPrices: [38, 46],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-study-abroad",
    category: "留学準備",
    name: "日本留学準備コース",
    description: "授業、生活、面接、学校手続きで必要になる日本語を準備します。",
    currency: "USD",
    unitPrice: japaneseRates.standard,
    previousUnitPrices: [38],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20],
    note: "U20割引あり"
  },
  {
    id: "jp-jlpt-n5",
    category: "JLPT受験対策",
    name: "N5対策コース",
    description: "基礎文法、語彙、読解、聴解を無理なく積み上げます。",
    currency: "USD",
    unitPrice: japaneseRates.conversation,
    previousUnitPrices: [30],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-jlpt-n4-n2",
    category: "JLPT受験対策",
    name: "N4〜N2対策コース",
    description: "レベル別に弱点を整理し、問題演習と解説で得点力を高めます。",
    currency: "USD",
    unitPrice: japaneseRates.standard,
    previousUnitPrices: [38],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  },
  {
    id: "jp-jlpt-n1",
    category: "JLPT受験対策",
    name: "N1対策コース",
    description: "高度な語彙、読解、聴解を中心に、実戦的に対策します。",
    currency: "USD",
    unitPrice: japaneseRates.premium,
    previousUnitPrices: [40],
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50, 75],
    purchaseCounts: [1, 4, 8, 10, 12, 20]
  }
];

export const englishPronunciationMenus: LessonMenu[] = [
  {
    id: "en-trial",
    category: "体験",
    name: "体験レッスン",
    description: "現在の発音課題を確認し、練習方針を整理する25分の初回レッスンです。",
    currency: "JPY",
    unitPrice: 2500,
    unitMinutes: 25,
    durations: [25],
    purchaseCounts: [1]
  },
  {
    id: "en-single",
    category: "発音コーチング",
    name: "1レッスン",
    description: "",
    currency: "JPY",
    unitPrice: 5600,
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50],
    purchaseCounts: [1]
  },
  {
    id: "en-five",
    category: "発音コーチング",
    name: "5レッスン",
    description: "",
    currency: "JPY",
    unitPrice: 5500,
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50],
    purchaseCounts: [5]
  },
  {
    id: "en-ten",
    category: "発音コーチング",
    name: "10レッスン",
    description: "",
    currency: "JPY",
    unitPrice: 5200,
    pricingReferenceRate: 0,
    unitMinutes: 50,
    durations: [50],
    purchaseCounts: [10]
  }
];

export const demoBookings: BookingRecord[] = [];

export const demoCustomer: CustomerRecord = {
  id: "",
  name: "",
  email: "",
  status: "active",
  language: "ja",
  timezone: "Asia/Tokyo",
  packageRemaining: 0,
  lessonCredits: [],
  renewalDue: "",
  consent: {
    marketing: false,
    dataExportRequested: false,
    deletionRequested: false
  },
  timeline: []
};
