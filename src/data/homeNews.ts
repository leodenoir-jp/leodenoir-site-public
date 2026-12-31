type HomeNewsItem = {
  date: string;
  category: "Achievements" | "Website" | "Learning" | "Information" | "Services";
  title: string;
  body: string;
  linkLabel: string;
  href: string;
};

// TOP掲載の承認を得た記事のみ、新しい順で管理する。Learningの投稿とは連動させない。
export const homeNews: readonly HomeNewsItem[] = [
  {
    date: "2027-01-01",
    category: "Achievements",
    title: "2026年の日本語学習支援実績を公開しました",
    body: "2026年7月の日本語能力試験（JLPT）では、16名の受講者が合格しました。級別の内訳と、就職・転職面接や日本への移住・留学準備の支援実績を、Learningにまとめました。",
    linkLabel: "学習支援実績を見る",
    href: "/learning"
  },
  {
    date: "2026-12-15",
    category: "Website",
    title: "スマートフォン版の公式サイトをリニューアルしました",
    body: "スマートフォンでは、深いネイビーを基調としたデザインで各ページをご覧いただけます。サービス紹介やレッスンの案内も、小さな画面で読みやすいように整えました。",
    linkLabel: "サービス一覧を見る",
    href: "/services"
  },
  {
    date: "2026-12-01",
    category: "Website",
    title: "サービス案内やお問い合わせが英語と繁体字中国語に対応しました",
    body: "運営者紹介、サービス一覧と各サービスの紹介、お問い合わせフォームを、日本語・英語・繁体字中国語でご覧いただけます。各ページの冒頭でご希望の言語をお選びください。",
    linkLabel: "運営者紹介を見る",
    href: "/about"
  },
  {
    date: "2026-11-28",
    category: "Learning",
    title: "1on1日本語レッスンに4回・8回・12回のパッケージを追加しました",
    body: "週1回のペースで1か月試したい方には4回、数か月かけてじっくり学びたい方には8回・12回など、目標や予定に合わせて受講回数を選べます。対象コースは日本語レッスンのページでご確認ください。",
    linkLabel: "日本語レッスンを見る",
    href: "/learning/japanese"
  },
  {
    date: "2026-11-28",
    category: "Information",
    title: "Instagramアカウントのご案内",
    body: "Leo de NoirのInstagramアカウントは「@leo.amazingtalker」です。Instagramをご利用の方は、こちらからご覧ください。",
    linkLabel: "Instagramを見る",
    href: "/external/instagram"
  },
  {
    date: "2026-10-22",
    category: "Information",
    title: "お問い合わせ用メールアドレスを変更しました",
    body: "サービスのご相談やご依頼は、leobiz555@leodenoir.com で承ります。これまでのアドレスを登録されている方は、連絡先の更新をお願いいたします。お問い合わせフォームも引き続きご利用いただけます。",
    linkLabel: "お問い合わせフォームへ",
    href: "/contact"
  },
  {
    date: "2026-10-20",
    category: "Learning",
    title: "受講者の声を日本語・英語の翻訳付きでご紹介します",
    body: "Learningに新しいレッスンレビューを掲載しました。繁体字のレビューには日本語訳と英訳を、日本語のレビューには英訳を添えています。受講者の言葉から、レッスンの雰囲気を感じていただけます。",
    linkLabel: "受講者の声を読む",
    href: "/learning/reviews"
  },
  {
    date: "2026-10-17",
    category: "Services",
    title: "ライフ=キャリアコーチングの3つのプランをご紹介します",
    body: "まずは今の課題を整理したい方、ご自身のペースで継続したい方、集中的に取り組みたい方へ。初月限定トライアル・スタンダード・プレミアムの面談回数やサポート内容を比較できます。",
    linkLabel: "3つのプランを比較する",
    href: "/services/life-career-coaching"
  },
  {
    date: "2026-10-16",
    category: "Services",
    title: "タロットカード鑑定のお申し込みを公式サイトで受け付けます",
    body: "オンライン鑑定と東京23区内での対面鑑定は、カレンダーから希望日時をお選びいただけます。時間を合わせるのが難しい方には、メールで鑑定結果をお届けするメール鑑定もご用意しています。",
    linkLabel: "鑑定方法を確認する",
    href: "/services/tarot-card-reading"
  },
  {
    date: "2026-09-28",
    category: "Learning",
    title: "日本語レッスンと英語発音コーチングの紹介動画を更新しました",
    body: "1on1日本語レッスンでは、講師の自己紹介、レッスンの利点、コースの特徴を日本語と英語の動画でご紹介しています。英語発音コーチングのページでも、講師の自己紹介動画をご覧いただけます。",
    linkLabel: "Learningでコースを選ぶ",
    href: "/learning"
  }
];
