import type { Localized } from "./types";

export interface KnowledgeSection {
  id: string;
  title: Localized;
  body: Localized;
  steps?: Record<keyof Localized, string[]>;
  /** Extra search terms, all languages mixed. */
  keywords: string[];
}

export interface KnowledgeDoc {
  id: string;
  title: Localized;
  kind: "manual" | "protocol" | "guide";
  revision: string;
  equipmentModel: string | null;
  sections: KnowledgeSection[];
}

const l = (en: string, nl: string, ja: string): Localized => ({ en, nl, ja });

/** Fictional documentation written for this demonstration. */
export const KNOWLEDGE: KnowledgeDoc[] = [
  {
    id: "rv240", kind: "manual", revision: "Rev. 6", equipmentModel: "RV-240",
    title: l("RV-240 ridge vent drive: service manual", "RV-240 dakraamaandrijving: servicehandleiding", "RV-240 天窓駆動装置 サービスマニュアル"),
    sections: [
      {
        id: "rv240-4.2",
        title: l("4.2 Limit switch reset and calibration", "4.2 Eindschakelaar resetten en kalibreren", "4.2 リミットスイッチのリセットと校正"),
        body: l(
          "If the vent stops between 0 and 10% while a larger opening is commanded, the closing limit switch has usually drifted. The drive then reports 'end position reached' and ignores further commands. Humidity rises quickly in the affected zone, especially around sunset.",
          "Stopt het dakraam tussen 0 en 10% terwijl een grotere opening is ingesteld, dan is de eindschakelaar voor de sluitstand meestal verlopen. De aandrijving meldt 'eindstand bereikt' en negeert verdere opdrachten. De luchtvochtigheid loopt in de betreffende zone snel op, vooral rond zonsondergang.",
          "大きな開度を指令しているのに天窓が0〜10%で停止する場合、閉側リミットスイッチのずれが主な原因です。駆動装置は「終端位置に到達」と判断し、以降の指令を無視します。特に日没前後は、該当区画の湿度が急速に上昇します。",
        ),
        steps: {
          en: ["Switch the drive to manual at the local control box and lock out automatic control.", "Loosen the limit switch cam, return it to the 0% mark and tighten to 4 Nm.", "Run the vent once from 0% to 100% and back to store the new positions.", "Return to automatic and confirm that actual and commanded position differ by less than 2%."],
          nl: ["Zet de aandrijving op de lokale schakelkast in handbediening en vergrendel de automatische regeling.", "Draai de nok van de eindschakelaar los, zet deze terug op de 0%-markering en draai vast met 4 Nm.", "Laat het raam één keer van 0% naar 100% en terug lopen om de nieuwe standen op te slaan.", "Schakel terug naar automatisch en controleer of de werkelijke en ingestelde stand minder dan 2% verschillen."],
          ja: ["現場操作盤で駆動装置を手動に切り替え、自動制御をロックします。", "リミットスイッチのカムを緩めて0%の目印に戻し、4 Nmで締め付けます。", "天窓を0%から100%まで一往復させ、新しい位置を記憶させます。", "自動に戻し、実開度と指令値の差が2%未満であることを確認します。"],
        },
        keywords: ["vent", "stuck", "stop", "stopped", "window", "limit", "switch", "position", "humidity", "dakraam", "raam", "vast", "stil", "eindschakelaar", "luchtvochtigheid", "vochtigheid", "天窓", "停止", "開度", "動かない", "リミットスイッチ", "湿度", "rv-240"],
      },
      {
        id: "rv240-5.1",
        title: l("5.1 Abnormal motor noise", "5.1 Abnormaal motorgeluid", "5.1 モーターの異音"),
        body: l(
          "A grinding noise under load points to a worn pinion or a motor pushing against a false end position. Correct the limit switch first (section 4.2). If the noise remains after calibration, replace the pinion and check the rack for burrs.",
          "Een schurend geluid onder belasting wijst op een versleten rondsel of op een motor die tegen een verkeerde eindstand drukt. Corrigeer eerst de eindschakelaar (paragraaf 4.2). Blijft het geluid na kalibratie aanwezig, vervang dan het rondsel en controleer de tandheugel op bramen.",
          "負荷時の擦れるような音は、ピニオンの摩耗、または誤った終端位置に押し付けられたモーターが原因です。まずリミットスイッチを修正してください（4.2項）。校正後も音が続く場合は、ピニオンを交換し、ラックのバリを確認します。",
        ),
        keywords: ["noise", "grinding", "motor", "pinion", "rack", "geluid", "rondsel", "tandheugel", "異音", "モーター", "ピニオン", "ラック"],
      },
    ],
  },
  {
    id: "humidity", kind: "guide", revision: "2026-03", equipmentModel: null,
    title: l("Humidity control in glasshouse tomato", "Vochtregeling in de tomatenteelt onder glas", "ガラス温室トマトの湿度管理"),
    sections: [
      {
        id: "humidity-1",
        title: l("Target range and response", "Streefwaarden en respons", "目標範囲と対応"),
        body: l(
          "Keep relative humidity between 55 and 85%. Above 85% transpiration slows and condensation forms on cool leaves. Act within one hour when readings stay above 90%.",
          "Houd de relatieve luchtvochtigheid tussen 55 en 85%. Boven 85% neemt de verdamping af en ontstaat condens op koele bladeren. Grijp binnen een uur in als de waarde boven 90% blijft.",
          "相対湿度は55〜85%に保ちます。85%を超えると蒸散が低下し、冷えた葉に結露が生じます。90%を超える状態が続く場合は、1時間以内に対応してください。",
        ),
        steps: {
          en: ["Confirm the reading with a handheld hygrometer.", "Compare actual and commanded vent position.", "Raise the pipe temperature by 2 °C to support transpiration.", "Open the energy screen by 5% to release moist air."],
          nl: ["Controleer de meting met een handhygrometer.", "Vergelijk de werkelijke en ingestelde raamstand.", "Verhoog de buistemperatuur met 2 °C om de verdamping te ondersteunen.", "Open het energiescherm 5% om vochtige lucht af te voeren."],
          ja: ["携帯型湿度計で測定値を確認します。", "天窓の実開度と指令値を比較します。", "配管温度を2 °C上げて蒸散を促します。", "保温カーテンを5%開き、湿った空気を逃がします。"],
        },
        keywords: ["humidity", "humid", "high", "range", "target", "limit", "moisture", "luchtvochtigheid", "vocht", "vochtigheid", "hoog", "streefwaarde", "湿度", "高い", "目標", "範囲", "対処"],
      },
    ],
  },
  {
    id: "botrytis", kind: "protocol", revision: "2025-11", equipmentModel: null,
    title: l("Grey mould (Botrytis) prevention protocol", "Preventieprotocol grauwe schimmel (Botrytis)", "灰色かび病 予防手順"),
    sections: [
      {
        id: "botrytis-1",
        title: l("Risk after a humid period", "Risico na een vochtige periode", "高湿度後のリスク"),
        body: l(
          "Spores germinate when leaves stay wet for more than four hours at 15 to 22 °C. After any period above 90% humidity, inspect stem wounds and lower leaves within 24 hours and remove affected tissue.",
          "Sporen kiemen als bladeren langer dan vier uur nat blijven bij 15 tot 22 °C. Controleer na elke periode boven 90% luchtvochtigheid binnen 24 uur stengelwonden en onderste bladeren en verwijder aangetast weefsel.",
          "15〜22 °Cで葉が4時間以上濡れたままになると胞子が発芽します。湿度90%を超えた後は、24時間以内に茎の傷口と下葉を点検し、発病した組織を取り除いてください。",
        ),
        keywords: ["botrytis", "mould", "mold", "disease", "fungus", "leaf", "wet", "condensation", "schimmel", "ziekte", "blad", "condens", "灰色かび", "病気", "カビ", "結露", "葉"],
      },
    ],
  },
  {
    id: "dh80", kind: "manual", revision: "Rev. 3", equipmentModel: "DH-80",
    title: l("DH-80 dehumidifier: operating manual", "DH-80 ontvochtiger: gebruikershandleiding", "DH-80 除湿機 取扱説明書"),
    sections: [
      {
        id: "dh80-3",
        title: l("3 Capacity and filter care", "3 Capaciteit en filteronderhoud", "3 能力とフィルター管理"),
        body: l(
          "One unit removes up to 80 litres per hour. It supports ventilation but cannot replace it at full crop transpiration. Clean the intake filter every 30 days; a clogged filter reduces capacity by up to 40%.",
          "Eén unit verwijdert tot 80 liter per uur. Het apparaat ondersteunt de ventilatie, maar kan die bij volle gewasverdamping niet vervangen. Reinig het aanzuigfilter elke 30 dagen; een verstopt filter verlaagt de capaciteit met maximaal 40%.",
          "1台で毎時最大80リットルを除湿します。換気を補助しますが、作物の蒸散が最大のときは換気の代わりにはなりません。吸気フィルターは30日ごとに清掃してください。目詰まりすると能力が最大40%低下します。",
        ),
        keywords: ["dehumidifier", "filter", "capacity", "clean", "ontvochtiger", "capaciteit", "reinigen", "除湿機", "フィルター", "清掃", "能力", "dh-80"],
      },
    ],
  },
  {
    id: "cs5", kind: "manual", revision: "Rev. 9", equipmentModel: "CS-5",
    title: l("CS-5 climate sensor: calibration guide", "CS-5 klimaatsensor: kalibratiehandleiding", "CS-5 環境センサー 校正ガイド"),
    sections: [
      {
        id: "cs5-2",
        title: l("2 Two-point calibration", "2 Tweepuntskalibratie", "2 二点校正"),
        body: l(
          "Calibrate CO2 and humidity every six months, or when the reading differs from a reference by more than 30 ppm or 3% RH.",
          "Kalibreer CO2 en luchtvochtigheid elke zes maanden, of wanneer de waarde meer dan 30 ppm of 3% RV afwijkt van een referentie.",
          "CO2と湿度は6か月ごと、または基準器との差が30 ppmか3% RHを超えた場合に校正します。",
        ),
        steps: {
          en: ["Place the sensor in the calibration chamber for 20 minutes.", "Apply the low reference and store point 1.", "Apply the high reference and store point 2.", "Compare with the handheld instrument in the zone."],
          nl: ["Plaats de sensor 20 minuten in de kalibratiekamer.", "Bied de lage referentie aan en sla punt 1 op.", "Bied de hoge referentie aan en sla punt 2 op.", "Vergelijk met het handinstrument in de zone."],
          ja: ["センサーを校正チャンバーに20分間置きます。", "低濃度の基準を与え、ポイント1を保存します。", "高濃度の基準を与え、ポイント2を保存します。", "区画内で携帯型測定器と比較します。"],
        },
        keywords: ["sensor", "calibration", "calibrate", "co2", "accuracy", "deviation", "kalibratie", "kalibreren", "afwijking", "校正", "センサー", "誤差"],
      },
    ],
  },
  {
    id: "lighting", kind: "guide", revision: "2026-01", equipmentModel: "LX-600",
    title: l("LED lighting and energy schedule", "Ledbelichting en energieschema", "LED照明と電力スケジュール"),
    sections: [
      {
        id: "lighting-1",
        title: l("Avoiding peak demand", "Piekvermogen vermijden", "ピーク電力の抑制"),
        body: l(
          "Lighting is the largest controllable load. Shift one third of the evening light period to the early morning to keep hourly demand below the contracted limit. Check the schedule after every season change.",
          "Belichting is de grootste stuurbare belasting. Verschuif een derde van de avondbelichting naar de vroege ochtend om het uurvermogen onder de contractgrens te houden. Controleer het schema na elke seizoenswissel.",
          "照明は調整可能な最大の負荷です。夕方の点灯時間の3分の1を早朝に移すと、1時間あたりの需要を契約電力以下に抑えられます。季節の変わり目ごとにスケジュールを確認してください。",
        ),
        keywords: ["energy", "electricity", "lighting", "led", "peak", "cost", "schedule", "power", "energie", "stroom", "verlichting", "belichting", "piek", "kosten", "電力", "電気", "照明", "ピーク", "コスト", "節電"],
      },
    ],
  },
  {
    id: "ir6", kind: "manual", revision: "Rev. 2", equipmentModel: "IR-6",
    title: l("IR-6 irrigation unit: maintenance manual", "IR-6 irrigatie-unit: onderhoudshandleiding", "IR-6 灌水ユニット 保守マニュアル"),
    sections: [
      {
        id: "ir6-6",
        title: l("6 Low flow or pressure", "6 Lage doorstroming of druk", "6 流量・圧力の低下"),
        body: l(
          "Low flow is most often caused by a clogged disc filter. Flush the filter, then check pump pressure (2.5 to 3.0 bar) and the EC of the nutrient solution before restarting the cycle.",
          "Een lage doorstroming komt meestal door een verstopt schijffilter. Spoel het filter door en controleer daarna de pompdruk (2,5 tot 3,0 bar) en de EC van de voedingsoplossing voordat u de cyclus herstart.",
          "流量低下の主な原因はディスクフィルターの目詰まりです。フィルターを洗浄した後、ポンプ圧力（2.5〜3.0 bar）と培養液のECを確認してからサイクルを再開してください。",
        ),
        keywords: ["irrigation", "flow", "pressure", "pump", "filter", "water", "nutrient", "ec", "irrigatie", "druk", "pomp", "voeding", "灌水", "流量", "圧力", "ポンプ", "培養液"],
      },
    ],
  },
  {
    id: "support", kind: "protocol", revision: "2026-02", equipmentModel: null,
    title: l("International support procedure", "Procedure internationale ondersteuning", "海外技術サポート手順"),
    sections: [
      {
        id: "support-1",
        title: l("What to include in a ticket", "Wat hoort er in een ticket", "チケットに記載する内容"),
        body: l(
          "Send the original observation together with its translation, the equipment model and runtime, and the sensor readings around the event. The support desk in the Netherlands answers urgent tickets within one working hour (08:00 to 17:00 CET).",
          "Stuur de oorspronkelijke waarneming mee met de vertaling, het model en de draaiuren van de installatie en de sensorwaarden rond het voorval. De servicedesk in Nederland beantwoordt urgente tickets binnen één werkuur (08:00 tot 17:00 CET).",
          "元の観察記録と翻訳、機器の型式と稼働時間、発生前後の測定値を添付してください。オランダのサポート窓口は、緊急チケットに1営業時間以内に回答します（中央ヨーロッパ時間8:00〜17:00）。",
        ),
        keywords: ["support", "ticket", "warranty", "contact", "netherlands", "ondersteuning", "garantie", "nederland", "サポート", "チケット", "保証", "オランダ", "問い合わせ"],
      },
    ],
  },
];

export const findSection = (id: string) => {
  for (const doc of KNOWLEDGE) {
    const section = doc.sections.find((s) => s.id === id);
    if (section) return { doc, section };
  }
  return null;
};
