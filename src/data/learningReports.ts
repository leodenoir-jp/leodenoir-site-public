import type { NewsFeed, NewsLanguage, NewsText } from "../../shared/learningNews.js";

type ReportCopy = {
  title: string;
  exam: string;
  interviews: string;
  industries: string;
  workingHoliday: string;
  relocation: string;
  closing: string[];
};

type LearningReport = {
  year: number;
  reportDate: string;
  levels: Record<string, number>;
  interviews: number;
  workingHoliday: number;
  relocation: number;
  copy: Record<NewsLanguage, ReportCopy>;
};

// Newest first. Only the JLPT breakdown is specific to one exam session.
const learningReports: LearningReport[] = [
  {
    year: 2026,
    reportDate: "2027-01-01",
    levels: { N1: 3, N2: 5, N3: 3, "N4・N5": 5 },
    interviews: 36,
    workingHoliday: 12,
    relocation: 23,
    copy: {
      ja: {
        title: "日本語学習支援実績",
        exam: "JLPT合格者",
        interviews: "就職・転職面接合格",
        industries: "主な業界：半導体、通信、製薬、コンサルティング、製造、小売、不動産、出版など",
        workingHoliday: "ワーホリ就職面接合格",
        relocation: "移住・留学準備支援",
        closing: [
          "目標に向かって努力を重ねてこられた皆さまに、心から敬意を表します。",
          "Leo de Noir Learningでは、日本語を学んだ先で、一人ひとりが何を実現したいのかを大切にしています。2027年も、皆さまが学んだ日本語を生かして新たな一歩を踏み出せるよう、支援を続けてまいります。"
        ]
      },
      en: {
        title: "Japanese Language Learning Achievements",
        exam: "JLPT passes",
        interviews: "Successful job interviews",
        industries: "Industries include semiconductors, telecommunications, pharmaceuticals, consulting, manufacturing, retail, real estate and publishing.",
        workingHoliday: "Successful working holiday job interviews",
        relocation: "Learners supported in moving to or studying in Japan",
        closing: [
          "We admire the dedication our learners have shown in working toward their goals.",
          "At Leo de Noir Learning, we start by asking what each learner wants to do with Japanese. In 2027, we look forward to helping learners put their skills to work in their studies, careers and daily lives."
        ]
      },
      "zh-Hant": {
        title: "日語學習輔導成果",
        exam: "通過日語能力試驗（JLPT）",
        interviews: "通過求職或轉職面試",
        industries: "主要產業：半導體、電信、製藥、顧問服務、製造、零售、房地產、出版等。",
        workingHoliday: "打工度假期間通過求職面試",
        relocation: "接受移居日本或赴日留學準備輔導",
        closing: [
          "向每一位為了實現目標而持續努力的學員，致上誠摯的敬意。",
          "在 Leo de Noir Learning，我們重視的是每位學員希望運用日語達成什麼目標。2027 年，我們將繼續陪伴大家，把所學的日語運用在生活、學業與工作中，迎接新的挑戰。"
        ]
      }
    }
  }
];

// Seed only until the first saved edition. An empty published feed stays empty.
export function initialLearningNews(): NewsFeed {
  const localized = (fn: (language: NewsLanguage) => string): NewsText =>
    ({ ja: fn("ja"), en: fn("en"), "zh-Hant": fn("zh-Hant") });
  return { version: 0, posts: learningReports.map(report => {
    const { copy, year } = report;
    const levels = Object.entries(report.levels);
    const cumulative = { ja: "累計", en: "Cumulative", "zh-Hant": "累計" };
    return {
      id: "annual-" + year, date: report.reportDate, category: "Annual Report",
      title: localized(() => year + " " + copy.en.title),
      metrics: [
        { label: localized(lang => copy[lang].exam), value: levels.reduce((n, [, v]) => n + v, 0),
          period: { ja: year + "年7月", en: "July " + year, "zh-Hant": year + " 年 7 月" } },
        ...(["interviews", "workingHoliday", "relocation"] as const).map(key =>
          ({ label: localized(lang => copy[lang][key]), value: report[key], period: cumulative }))
      ],
      body: localized(lang => {
        const breakdown = levels.map(([level, n]) => lang === "en"
          ? level.replace("・", " & ") + ": " + n
          : level + "：" + n + (lang === "ja" ? "名" : " 人")).join("　");
        return [
          lang === "en" ? "" : year + "年 " + copy[lang].title,
          { ja: "日本語能力試験（JLPT）合格者の内訳", en: "JLPT passes by level", "zh-Hant": "日語能力試驗（JLPT）各級合格人數" }[lang] + "\n" + breakdown,
          { ja: "就職・転職面接の合格実績", en: "Successful job interviews", "zh-Hant": "求職與轉職面試成果" }[lang] + "\n" + copy[lang].industries,
          ...copy[lang].closing
        ].filter(Boolean).join("\n\n");
      })
    };
  }) };
}
