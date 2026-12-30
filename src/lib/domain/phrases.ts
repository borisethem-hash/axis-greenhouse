import type { Localized } from "./types";

const p = (ja: string, nl: string, en: string): Localized => ({ ja, nl, en });

/** Sentences offered as one-tap observations in the inspection form. */
export const OBSERVATION_PHRASES: Localized[] = [
  p("天窓の開度が指令値30%に対して4%で停止しています。", "Het dakraam staat stil op 4%, terwijl de ingestelde stand 30% is.", "The ridge vent has stopped at 4%, although the commanded position is 30%."),
  p("駆動モーターから異音がします。", "De aandrijfmotor maakt een abnormaal geluid.", "The drive motor is making an abnormal noise."),
  p("葉の表面に結露を確認しました。", "Er is condens zichtbaar op het bladoppervlak.", "Condensation is visible on the leaf surfaces."),
  p("灰色かび病の症状は見られません。", "Er zijn geen symptomen van grauwe schimmel (Botrytis) gevonden.", "No symptoms of grey mould (Botrytis) were found."),
  p("センサーの表示は携帯型湿度計と一致しています。", "De sensorwaarde komt overeen met de handhygrometer.", "The sensor reading matches the handheld hygrometer."),
  p("ラックとピニオンに目立った損傷はありません。", "Er is geen zichtbare schade aan de tandheugel en het rondsel.", "There is no visible damage to the rack and pinion."),
  p("除湿機は正常に運転しています。", "De ontvochtiger werkt normaal.", "The dehumidifier is running normally."),
  p("手動運転でも天窓は動きません。", "Het dakraam beweegt ook niet in handbediening.", "The vent does not move in manual mode either."),
];

/** Sentences offered as one-tap replies to the Dutch support engineer. */
export const REPLY_PHRASES: Localized[] = [
  p("詳しいご報告ありがとうございます。", "Bedankt voor de duidelijke melding.", "Thank you for the clear report."),
  p("RV-240のリミットスイッチのずれが原因と考えられます。", "Dit wijst op een verlopen eindschakelaar van de RV-240.", "This points to a limit switch on the RV-240 that has drifted out of position."),
  p("駆動部を手動に切り替え、4.2項に従ってリミットスイッチをリセットしてください。", "Zet de aandrijving in handbediening en reset de eindschakelaar volgens paragraaf 4.2.", "Switch the drive to manual and reset the limit switch as described in section 4.2."),
  p("その後、開度を0%から100%まで再校正してください。", "Kalibreer daarna de raamstand opnieuw van 0% tot 100%.", "Then recalibrate the vent position from 0% to 100%."),
  p("湿度は30分以内に85%を下回るはずです。", "De luchtvochtigheid moet binnen 30 minuten onder 85% komen.", "Humidity should fall below 85% within 30 minutes."),
  p("異音が続く場合は、ピニオンを交換してください。", "Vervang het rondsel als het geluid aanhoudt.", "Replace the pinion if the noise continues."),
  p("リミットスイッチの写真を送っていただけますか。", "Kunt u een foto van de eindschakelaar sturen?", "Could you send a photo of the limit switch?"),
  p("交換部品を本日発送します。", "We versturen het vervangende onderdeel vandaag.", "We will ship the replacement part today."),
];

export const TICKET_PHRASES = {
  greeting: p("お世話になっております。", "Geachte supportafdeling,", "Dear support team,"),
  problem: p("B3区画で湿度の異常が発生しました。", "In zone B3 is een afwijkende luchtvochtigheid opgetreden.", "An abnormal humidity level has occurred in zone B3."),
  values: p("測定値は93.4%、上限は85%です。", "De gemeten waarde is 93,4%, de bovengrens is 85%.", "The measured value is 93.4% and the upper limit is 85%."),
  findings: p("現地点検の結果は次のとおりです。", "De inspectie ter plaatse leverde het volgende op.", "The on-site inspection found the following."),
  request: p("対処方法をご教示ください。", "Kunt u ons adviseren hoe we dit kunnen verhelpen?", "Please advise us how to resolve this."),
};

export const RESOLUTION_PHRASES: Localized[] = [
  p("リミットスイッチをリセットし、開度を再校正しました。", "De eindschakelaar is gereset en de raamstand is opnieuw gekalibreerd.", "The limit switch was reset and the vent position recalibrated."),
  p("湿度は正常範囲に戻りました。", "De luchtvochtigheid is terug binnen het normale bereik.", "Humidity has returned to the normal range."),
];

/** Sentences used by seeded records and the translation workspace. */
export const GENERAL_PHRASES: Localized[] = [
  p("CO2センサーの値が基準器より40 ppm高く表示されます。", "De CO2-sensor geeft 40 ppm meer aan dan het referentie-instrument.", "The CO2 sensor reads 40 ppm higher than the reference instrument."),
  p("再校正の手順を教えてください。", "Kunt u de kalibratieprocedure toesturen?", "Please send us the recalibration procedure."),
  p("基準ガスを使用して2点校正を行ってください。", "Voer een tweepuntskalibratie uit met referentiegas.", "Carry out a two-point calibration with reference gas."),
  p("校正が完了し、誤差は5 ppm以内になりました。", "De kalibratie is voltooid en de afwijking is minder dan 5 ppm.", "Calibration is complete and the deviation is within 5 ppm."),
  p("遮光カーテンのモーターについて、保守部品の納期を確認したいです。", "Graag vernemen we de levertijd van onderdelen voor de schermmotor.", "We would like to know the lead time for spare parts for the screen motor."),
  p("納期は約10営業日です。", "De levertijd is ongeveer 10 werkdagen.", "The lead time is about 10 working days."),
  p("LED照明が予定より3時間長く点灯していました。", "De ledverlichting heeft 3 uur langer gebrand dan gepland.", "The LED lighting stayed on 3 hours longer than scheduled."),
  p("スケジュール設定を修正しました。", "De schema-instelling is gecorrigeerd.", "The schedule setting has been corrected."),
  p("フィルターの目詰まりを清掃しました。", "Het verstopte filter is gereinigd.", "The clogged filter has been cleaned."),
  p("流量は正常に戻りました。", "Het debiet is weer normaal.", "The flow rate is back to normal."),
  p("本日の収穫量は予定どおりです。", "De oogst van vandaag verloopt volgens planning.", "Today's harvest is on schedule."),
  p("培養液のEC値を確認してください。", "Controleer de EC-waarde van de voedingsoplossing.", "Please check the EC value of the nutrient solution."),
  p("夜間の暖房設定を1度下げました。", "De nachttemperatuur van de verwarming is met 1 graad verlaagd.", "The night heating setpoint has been lowered by 1 degree."),
  p("明日の午前9時に点検を予定しています。", "De inspectie staat gepland voor morgenochtend 9 uur.", "The inspection is scheduled for 9 o'clock tomorrow morning."),
  p("ご協力ありがとうございます。", "Hartelijk dank voor uw medewerking.", "Thank you for your cooperation."),
  p("換気窓を確認してください。", "Controleer het dakraam.", "Please check the ridge vent."),
  p("ポンプの圧力が低下しています。", "De pompdruk daalt.", "The pump pressure is dropping."),
  p("定期点検を完了しました。", "Het periodieke onderhoud is afgerond.", "The scheduled service has been completed."),
  p("異常は見つかりませんでした。", "Er zijn geen afwijkingen gevonden.", "No abnormalities were found."),
];

/** Domain vocabulary used for term highlighting. */
export const GLOSSARY: Localized[] = [
  p("天窓", "dakraam", "ridge vent"),
  p("湿度", "luchtvochtigheid", "humidity"),
  p("温度", "temperatuur", "temperature"),
  p("結露", "condens", "condensation"),
  p("灰色かび病", "grauwe schimmel", "grey mould"),
  p("リミットスイッチ", "eindschakelaar", "limit switch"),
  p("駆動モーター", "aandrijfmotor", "drive motor"),
  p("ピニオン", "rondsel", "pinion"),
  p("除湿機", "ontvochtiger", "dehumidifier"),
  p("手動", "handbediening", "manual"),
  p("校正", "kalibratie", "calibration"),
  p("開度", "raamstand", "vent position"),
  p("センサー", "sensor", "sensor"),
  p("培養液", "voedingsoplossing", "nutrient solution"),
  p("暖房", "verwarming", "heating"),
  p("収穫", "oogst", "harvest"),
  p("点検", "inspectie", "inspection"),
  p("流量", "debiet", "flow rate"),
];

export const TRANSLATION_MEMORY: Localized[] = [
  ...OBSERVATION_PHRASES, ...REPLY_PHRASES, ...Object.values(TICKET_PHRASES), ...RESOLUTION_PHRASES, ...GENERAL_PHRASES,
];

const pick = (list: Localized[], lang: keyof Localized, idx: number[]) =>
  idx.map((i) => list[i][lang]).join(lang === "ja" ? "" : " ");

export const demoObservation = (lang: keyof Localized) => pick(OBSERVATION_PHRASES, lang, [0, 1, 2]);
export const demoReply = (lang: keyof Localized) => pick(REPLY_PHRASES, lang, [0, 1, 2, 3, 4]);
export const demoResolution = (lang: keyof Localized) => pick(RESOLUTION_PHRASES, lang, [0, 1]);
export const generalText = (lang: keyof Localized, idx: number[]) => pick(GENERAL_PHRASES, lang, idx);
