import { ChevronDown } from "lucide-react";
import { learningReports } from "../data/learningReports";
import type { PlatformLanguage } from "../data/platform";
import { choose } from "../lib/siteLanguage";
import "./LearningReports.css";

export function LearningReports({ language }: { language: PlatformLanguage }) {
  const tr = (ja: string, en: string, zh: string) => choose(language, ja, en, zh);
  const cumulative = tr("累計", "Cumulative", "累計");
  const count = (n: number) => tr(`${n}名`, `${n} learners`, `${n} 人`);

  return (
    <section className="learning-reports" lang={language} aria-labelledby="learning-reports-title">
      <p className="report-brand" lang="en">Leo de Noir | Learning Service</p>
      <h2 id="learning-reports-title" lang="en">News &amp; Achievements</h2>
      <p>{tr("学習者の成果とサービスの最新情報", "Learner milestones and service updates", "學員成果與最新服務資訊")}</p>
      {learningReports.map(report => {
        const copy = report.copy[language];
        const levels = Object.entries(report.levels);
        const metrics = [
          { label: copy.exam, value: levels.reduce((sum, [, n]) => sum + n, 0), period: tr(`${report.year}年7月`, `July ${report.year}`, `${report.year} 年 7 月`) },
          { label: copy.interviews, value: report.interviews, period: cumulative },
          { label: copy.workingHoliday, value: report.workingHoliday, period: cumulative },
          { label: copy.relocation, value: report.relocation, period: cumulative }
        ];
        return (
          <article key={report.reportDate}>
            <p className="report-meta">
              <time dateTime={report.reportDate}>{report.reportDate.replace(/-/g, ".")}</time>
              <span lang="en">Annual Report</span>
            </p>
            <h3 lang="en">{report.year} {report.copy.en.title}</h3>
            <dl className="report-metrics">
              {metrics.map(({ label, value, period }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd className="report-number">{value}</dd>
                  <dd>{period}</dd>
                </div>
              ))}
            </dl>
            <details>
              <summary>
                <span className="report-show">{tr("詳細を見る", "View details", "查看詳情")}</span>
                <span className="report-hide">{tr("詳細を閉じる", "Hide details", "收合詳情")}</span>
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <div className="report-body">
                {language !== "en" && <h4>{report.year}年 {copy.title}</h4>}
                <p><strong>{tr("日本語能力試験（JLPT）合格者の内訳", "JLPT passes by level", "日語能力試驗（JLPT）各級合格人數")}</strong></p>
                <ul>
                  {levels.map(([level, n]) => (
                    <li key={level}>{level === "N4・N5" ? tr(level, "N4 & N5", "N4、N5") : level}{language === "en" ? ": " : "："}{count(n)}</li>
                  ))}
                </ul>
                <p><strong>{tr("就職・転職面接の合格実績", "Successful job interviews", "求職與轉職面試成果")}</strong></p>
                <p>{copy.industries}</p>
                <div className="report-closing">
                  {copy.closing.map(p => <p key={p}>{p}</p>)}
                </div>
              </div>
            </details>
          </article>
        );
      })}
    </section>
  );
}
