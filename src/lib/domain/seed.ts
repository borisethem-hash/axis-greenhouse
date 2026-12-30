import { generalText } from "./phrases";
import { reading } from "./sensors";
import type { AppState, Equipment, Localized, Minute, Person, Role, Shift, Task } from "./types";

export const STATE_VERSION = 3;

const l = (en: string, nl: string, ja: string): Localized => ({ en, nl, ja });
const D = 1440;
const co2Peak = reading("A1", "co2", -8 * D, { startedAt: null, fixedAt: null });

export const PEOPLE: Person[] = [
  { id: "misaki", name: "Misaki Sato", nameJa: "佐藤 美咲", initials: "MS", lang: "ja", role: "manager", title: l("Greenhouse manager", "Kasmanager", "温室マネージャー") },
  { id: "kenta", name: "Kenta Tanaka", nameJa: "田中 健太", initials: "KT", lang: "ja", role: "technician", title: l("Maintenance technician", "Onderhoudstechnicus", "保守技術者") },
  { id: "sho", name: "Sho Ito", nameJa: "伊藤 翔", initials: "SI", lang: "ja", role: null, title: l("Climate technician", "Klimaattechnicus", "環境制御技術者") },
  { id: "aoi", name: "Aoi Suzuki", nameJa: "鈴木 葵", initials: "AS", lang: "ja", role: null, title: l("Crop specialist", "Teeltspecialist", "栽培スペシャリスト") },
  { id: "yui", name: "Yui Watanabe", nameJa: "渡辺 結衣", initials: "YW", lang: "ja", role: null, title: l("Grower", "Teler", "栽培担当") },
  { id: "hiroshi", name: "Hiroshi Nakamura", nameJa: "中村 浩", initials: "HN", lang: "ja", role: "director", title: l("Operations director", "Operationeel directeur", "事業統括責任者") },
  { id: "daan", name: "Daan de Wit", nameJa: "ダーン・デ・ウィット", initials: "DW", lang: "nl", role: "support", title: l("Technical support engineer", "Technisch supportengineer", "技術サポートエンジニア") },
];

export const personById = (id: string | null) => PEOPLE.find((p) => p.id === id) ?? null;
export const personForRole = (role: Role) => PEOPLE.find((p) => p.role === role)!;
/** People who can be given tasks in the greenhouse. */
export const FIELD_STAFF = PEOPLE.filter((p) => ["kenta", "sho", "aoi", "yui"].includes(p.id));
export const ROSTER = PEOPLE.filter((p) => p.id !== "daan" && p.id !== "hiroshi");

export const SITE = {
  name: "Aoba Glasshouse",
  place: l("Sendai, Japan", "Sendai, Japan", "日本・仙台市"),
  supplier: "Westkas Techniek",
};

export const ZONE_INFO: Record<string, { crop: Localized; area: number; rows: number }> = {
  A1: { crop: l("Truss tomato", "Trostomaat", "房どりトマト"), area: 1240, rows: 18 },
  A2: { crop: l("Truss tomato", "Trostomaat", "房どりトマト"), area: 1240, rows: 18 },
  A3: { crop: l("Cucumber", "Komkommer", "キュウリ"), area: 1240, rows: 16 },
  B1: { crop: l("Strawberry", "Aardbei", "イチゴ"), area: 1080, rows: 22 },
  B2: { crop: l("Propagation", "Opkweek", "育苗"), area: 1080, rows: 12 },
  B3: { crop: l("Cherry tomato", "Cherrytomaat", "ミニトマト"), area: 1240, rows: 18 },
};

export const SHIFT_HOURS: Record<Exclude<Shift, "off">, [number, number]> = { early: [6, 15], day: [9, 18], late: [12, 21] };

export const INSPECTION_CHECKS: { id: string; label: Localized }[] = [
  { id: "vent", label: l("Ridge vent moves freely", "Dakraam beweegt vrij", "天窓がスムーズに動く") },
  { id: "motor", label: l("Drive motor runs quietly", "Aandrijfmotor loopt stil", "駆動モーターに異音がない") },
  { id: "sensor", label: l("Sensor matches handheld meter", "Sensor komt overeen met handmeter", "センサーが携帯測定器と一致する") },
  { id: "crop", label: l("Crop is dry and healthy", "Gewas is droog en gezond", "作物が乾いていて健全である") },
];

function equipment(): Equipment[] {
  const rec = (at: Minute, by: string, summary: Localized) => ({ at, by, summary });
  const serviced = l("Scheduled service completed", "Gepland onderhoud uitgevoerd", "定期点検を実施");
  const base = { healthNote: null, health: "ok" as const };
  return [
    { ...base, id: "RV-B3", name: l("Ridge vent drive B3", "Dakraamaandrijving B3", "天窓駆動装置 B3"), model: "RV-240", category: "ventilation", zone: "B3", installed: "2021-04", runtimeHours: 11840, serviceIntervalDays: 180, nextService: 9 * D,
      history: [rec(-171 * D, "kenta", serviced), rec(-352 * D, "sho", l("Rack lubricated, limit switches checked", "Tandheugel gesmeerd, eindschakelaars gecontroleerd", "ラックを給脂し、リミットスイッチを点検"))] },
    { ...base, id: "RV-A1", name: l("Ridge vent drive A1", "Dakraamaandrijving A1", "天窓駆動装置 A1"), model: "RV-240", category: "ventilation", zone: "A1", installed: "2021-04", runtimeHours: 11620, serviceIntervalDays: 180, nextService: 64 * D, history: [rec(-116 * D, "kenta", serviced)] },
    { ...base, id: "RV-A2", name: l("Ridge vent drive A2", "Dakraamaandrijving A2", "天窓駆動装置 A2"), model: "RV-240", category: "ventilation", zone: "A2", installed: "2021-04", runtimeHours: 11705, serviceIntervalDays: 180, nextService: 65 * D, history: [rec(-115 * D, "kenta", serviced)] },
    { ...base, id: "DH-B3", name: l("Dehumidifier B3", "Ontvochtiger B3", "除湿機 B3"), model: "DH-80", category: "climate", zone: "B3", installed: "2023-09", runtimeHours: 5210, serviceIntervalDays: 30, nextService: 12 * D, history: [rec(-18 * D, "sho", l("Intake filter cleaned", "Aanzuigfilter gereinigd", "吸気フィルターを清掃"))] },
    { ...base, id: "DH-A3", name: l("Dehumidifier A3", "Ontvochtiger A3", "除湿機 A3"), model: "DH-80", category: "climate", zone: "A3", installed: "2023-09", runtimeHours: 5475, serviceIntervalDays: 30, nextService: -2 * D, health: "warning",
      healthNote: l("Filter cleaning is two days overdue", "Filterreiniging is twee dagen te laat", "フィルター清掃が2日遅れています"), history: [rec(-32 * D, "sho", l("Intake filter cleaned", "Aanzuigfilter gereinigd", "吸気フィルターを清掃"))] },
    { ...base, id: "HP-01", name: l("Heat pump", "Warmtepomp", "ヒートポンプ"), model: "HP-90", category: "energy", zone: null, installed: "2020-10", runtimeHours: 18930, serviceIntervalDays: 365, nextService: 120 * D, history: [rec(-245 * D, "sho", serviced)] },
    { ...base, id: "LX-A2", name: l("LED grow lights A2", "Ledbelichting A2", "LED補光照明 A2"), model: "LX-600", category: "lighting", zone: "A2", installed: "2022-08", runtimeHours: 9320, serviceIntervalDays: 365, nextService: 88 * D, history: [rec(-2 * D, "sho", l("Lighting schedule corrected", "Belichtingsschema gecorrigeerd", "点灯スケジュールを修正")), rec(-277 * D, "kenta", serviced)] },
    { ...base, id: "LX-B3", name: l("LED grow lights B3", "Ledbelichting B3", "LED補光照明 B3"), model: "LX-600", category: "lighting", zone: "B3", installed: "2022-08", runtimeHours: 9105, serviceIntervalDays: 365, nextService: 91 * D, history: [rec(-274 * D, "kenta", serviced)] },
    { ...base, id: "IR-01", name: l("Irrigation unit", "Irrigatie-unit", "灌水ユニット"), model: "IR-6", category: "irrigation", zone: null, installed: "2021-02", runtimeHours: 14260, serviceIntervalDays: 90, nextService: 23 * D, history: [rec(-67 * D, "sho", l("Disc filter flushed", "Schijffilter doorgespoeld", "ディスクフィルターを洗浄"))] },
    { ...base, id: "CS-B3", name: l("Climate sensor B3", "Klimaatsensor B3", "環境センサー B3"), model: "CS-5", category: "sensing", zone: "B3", installed: "2024-03", runtimeHours: 24400, serviceIntervalDays: 180, nextService: 41 * D, history: [rec(-139 * D, "sho", l("Two-point calibration", "Tweepuntskalibratie", "二点校正"))] },
    { ...base, id: "CS-A1", name: l("Climate sensor A1", "Klimaatsensor A1", "環境センサー A1"), model: "CS-5", category: "sensing", zone: "A1", installed: "2024-03", runtimeHours: 24380, serviceIntervalDays: 180, nextService: 174 * D, history: [rec(-6 * D, "sho", l("Two-point calibration after CO2 deviation", "Tweepuntskalibratie na CO2-afwijking", "CO2の誤差を受けて二点校正"))] },
    { ...base, id: "SC-B2", name: l("Energy screen motor B2", "Schermmotor B2", "保温カーテンモーター B2"), model: "SC-12", category: "climate", zone: "B2", installed: "2021-04", runtimeHours: 7830, serviceIntervalDays: 180, nextService: 5 * D, health: "warning",
      healthNote: l("Travel time 18% above normal", "Looptijd 18% boven normaal", "動作時間が通常より18%長い"), history: [rec(-175 * D, "kenta", serviced)] },
  ];
}

function tasks(): Task[] {
  const t = (id: number, title: Localized, kind: Task["kind"], zone: Task["zone"], assignee: string | null, due: Minute, status: Task["status"], priority: Task["priority"] = "normal", equipmentId: string | null = null): Task =>
    ({ id: `W-${id}`, title, kind, zone, assignee, due, status, priority, incidentId: null, equipmentId });
  return [
    t(301, l("Clean dehumidifier filter in A3", "Filter ontvochtiger A3 reinigen", "A3 除湿機フィルターの清掃"), "maintenance", "A3", "sho", 110, "todo", "high", "DH-A3"),
    t(302, l("Weekly climate walk, zones A1 to A3", "Wekelijkse klimaatronde, zones A1 t/m A3", "週次環境巡回 A1〜A3"), "inspection", "A1", "kenta", 80, "todo"),
    t(303, l("Check strawberry runners", "Aardbeiuitlopers controleren", "イチゴのランナー確認"), "crop", "B1", "yui", 50, "doing"),
    t(304, l("Harvest cherry tomato, rows 1 to 9", "Cherrytomaat oogsten, rij 1 t/m 9", "ミニトマト収穫 1〜9列"), "crop", "B3", "aoi", -120, "done"),
    t(305, l("Disinfect propagation benches", "Opkweektafels ontsmetten", "育苗ベンチの消毒"), "cleaning", "B2", "yui", D - 200, "todo", "low"),
    t(306, l("Measure energy screen travel time in B2", "Looptijd energiescherm B2 meten", "B2 保温カーテンの動作時間測定"), "maintenance", "B2", null, D + 30, "todo", "normal", "SC-B2"),
    t(307, l("Take leaf samples for analysis", "Bladmonsters nemen voor analyse", "葉サンプルの採取"), "crop", "A2", "aoi", 2 * D - 260, "todo"),
  ];
}

function weekShifts(weekday: number): Record<string, Shift[]> {
  const s: Record<string, Shift[]> = {
    misaki: ["day", "day", "day", "day", "day", "off", "off"],
    kenta: ["late", "late", "late", "late", "early", "off", "off"],
    sho: ["early", "early", "off", "late", "late", "late", "off"],
    aoi: ["early", "off", "early", "early", "day", "off", "early"],
    yui: ["off", "day", "day", "off", "day", "day", "day"],
  };
  // The demonstration needs these people on site at any day of the week it is presented.
  s.misaki[weekday] = "day";
  s.kenta[weekday] = "late";
  s.yui[weekday] = "day";
  return s;
}

/** Epoch of 16:10 in Sendai (UTC+9) on the calendar day that contains `now` there. */
export function anchorFor(now: number): number {
  const jst = new Date(now + 9 * 3600_000);
  return Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate(), 7, 10);
}

/** Monday = 0, in Sendai time. */
export const weekdayAt = (anchor: number, minute: Minute) => (new Date(anchor + minute * 60_000 + 9 * 3600_000).getUTCDay() + 6) % 7;

export function createSeed(now: number): AppState {
  const anchor = anchorFor(now);
  return {
    version: STATE_VERSION, anchor, clock: 0, live: true, simulateFailure: false,
    scenario: { startedAt: null, fixedAt: null },
    incidents: [
      {
        id: "INC-1041", title: l("Night lighting ran past its schedule", "Nachtverlichting brandde langer dan gepland", "夜間照明が予定時間を超過"), zone: "A2", metric: "energy", severity: "warning", status: "resolved",
        detectedAt: -3 * D + 190, value: 58, limit: 5, unit: "kWh/h", confidence: 0.91, source: "auto", assignee: "sho", equipmentId: "LX-A2", inspectionId: null, ticketId: null, knowledge: [], resolvedAt: -2 * D - 120,
        resolution: { lang: "ja", text: generalText("ja", [6, 7]) },
        timeline: [
          { at: -3 * D + 190, actor: "axis", kind: "detected", vars: { value: "58 kWh/h", limit: "5 kWh/h" } },
          { at: -3 * D + 215, actor: "misaki", kind: "assigned", vars: { person: "sho" } },
          { at: -2 * D - 120, actor: "sho", kind: "resolved" },
        ],
      },
      {
        id: "INC-1040", title: l("CO2 sensor deviates from reference", "CO2-sensor wijkt af van referentie", "CO2センサーの誤差"), zone: "A1", metric: "co2", severity: "warning", status: "resolved",
        detectedAt: -8 * D, value: co2Peak, limit: 1100, unit: "ppm", confidence: 0.84, source: "auto", assignee: "sho", equipmentId: "CS-A1", inspectionId: null, ticketId: "T-2207", knowledge: [], resolvedAt: -6 * D + 60,
        resolution: { lang: "ja", text: generalText("ja", [3]) },
        timeline: [
          { at: -8 * D, actor: "axis", kind: "detected", vars: { value: `${co2Peak} ppm`, limit: "1100 ppm" } },
          { at: -8 * D + 30, actor: "misaki", kind: "assigned", vars: { person: "sho" } },
          { at: -7 * D, actor: "misaki", kind: "ticket", vars: { ticket: "T-2207" } },
          { at: -6 * D + 60, actor: "misaki", kind: "resolved" },
        ],
      },
      {
        id: "INC-1039", title: l("Low irrigation flow", "Lage doorstroming irrigatie", "灌水流量の低下"), zone: "B1", metric: "equipment", severity: "warning", status: "resolved",
        detectedAt: -15 * D, value: 6.1, limit: 8, unit: "L/min", confidence: 0.88, source: "manual", assignee: "sho", equipmentId: "IR-01", inspectionId: null, ticketId: null, knowledge: [], resolvedAt: -15 * D + 170,
        resolution: { lang: "ja", text: generalText("ja", [8, 9]) },
        timeline: [
          { at: -15 * D, actor: "yui", kind: "note", note: { lang: "ja", text: generalText("ja", [16]) } },
          { at: -15 * D + 20, actor: "misaki", kind: "assigned", vars: { person: "sho" } },
          { at: -15 * D + 170, actor: "sho", kind: "resolved" },
        ],
      },
    ],
    tasks: tasks(),
    inspections: [
      { id: "R-118", at: -D - 80, by: "kenta", zone: "A2", incidentId: null, taskId: null, checks: { vent: "ok", motor: "ok", sensor: "ok", crop: "ok" }, ventPosition: 12, observation: { lang: "ja", text: generalText("ja", [17, 18]) }, photo: null, reviewed: true },
    ],
    tickets: [
      {
        id: "T-2207", subject: l("CO2 sensor reads too high", "CO2-sensor geeft te hoge waarde", "CO2センサーの表示値が高い"), equipmentId: "CS-A1", incidentId: "INC-1040", priority: "normal", status: "closed", createdAt: -7 * D,
        evidence: [{ label: l("Deviation", "Afwijking", "誤差"), value: "+40 ppm" }],
        messages: [
          { id: "m1", at: -7 * D, by: "misaki", body: { lang: "ja", text: generalText("ja", [0, 1]) }, translation: { lang: "nl", text: generalText("nl", [0, 1]) } },
          { id: "m2", at: -7 * D + 50, by: "daan", body: { lang: "nl", text: generalText("nl", [2]) }, translation: { lang: "ja", text: generalText("ja", [2]) } },
          { id: "m3", at: -6 * D + 60, by: "misaki", body: { lang: "ja", text: generalText("ja", [3, 14]) }, translation: { lang: "nl", text: generalText("nl", [3, 14]) } },
        ],
      },
      {
        id: "T-2208", subject: l("Lead time for screen motor parts", "Levertijd onderdelen schermmotor", "カーテンモーター部品の納期"), equipmentId: "SC-B2", incidentId: null, priority: "low", status: "answered", createdAt: -2 * D - 60,
        evidence: [{ label: l("Travel time", "Looptijd", "動作時間"), value: "+18%" }],
        messages: [
          { id: "m1", at: -2 * D - 60, by: "misaki", body: { lang: "ja", text: generalText("ja", [4]) }, translation: { lang: "nl", text: generalText("nl", [4]) } },
          { id: "m2", at: -D, by: "daan", body: { lang: "nl", text: generalText("nl", [5]) }, translation: { lang: "ja", text: generalText("ja", [5]) } },
        ],
      },
    ],
    equipment: equipment(),
    shifts: weekShifts(weekdayAt(anchor, 0)),
    reports: [],
    chat: [],
    translations: {},
    integrations: {
      climate: { connected: true, lastSync: -2 },
      weather: { connected: true, lastSync: -10 },
      energy: { connected: true, lastSync: -40 },
      supportdesk: { connected: true, lastSync: -65 },
      erp: { connected: false, lastSync: null },
      chat: { connected: false, lastSync: null },
    },
    integrationLog: [],
    notifications: [
      { id: "n1", at: -65, text: l("Westkas Techniek answered ticket T-2208", "Westkas Techniek heeft ticket T-2208 beantwoord", "Westkas TechniekがチケットT-2208に回答しました"), href: "/app/support/T-2208", roles: ["manager"], tone: "info", readBy: [] },
      { id: "n2", at: -140, text: l("Filter cleaning for dehumidifier A3 is overdue", "Filterreiniging van ontvochtiger A3 is te laat", "A3除湿機のフィルター清掃が遅れています"), href: "/app/equipment?id=DH-A3", roles: ["manager", "technician"], tone: "warning", readBy: [] },
    ],
    counters: { incident: 1042, task: 308, inspection: 119, ticket: 2209, report: 1 },
  };
}
