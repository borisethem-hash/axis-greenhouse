import { KNOWLEDGE, type KnowledgeDoc, type KnowledgeSection } from "@/lib/domain/knowledge";
import type { AssistantAnswer, Lang } from "@/lib/domain/types";

const STOP = new Set([
  "the", "a", "an", "is", "are", "of", "to", "in", "on", "and", "or", "for", "what", "how", "why", "do", "does", "i", "we", "should", "can", "it", "at", "with", "when", "my", "be",
  "de", "het", "een", "van", "en", "of", "in", "op", "wat", "hoe", "waarom", "is", "zijn", "moet", "ik", "we", "wij", "bij", "met", "als", "er", "te", "voor", "dat", "die", "naar",
]);

const JA = /[\u3040-\u30ff\u3400-\u9fff]/;

function tokens(text: string): string[] {
  const norm = text.normalize("NFKC").toLowerCase();
  const words = (norm.match(/[a-zà-ÿ0-9]+(?:-[a-z0-9]+)*/g) ?? []).filter((w) => w.length > 1 && !STOP.has(w));
  // Katakana loanwords stay whole; kanji compounds are split into overlapping pairs.
  const kana = norm.match(/[\u30a0-\u30ff]{3,}/g) ?? [];
  const kanji = (norm.match(/[\u3400-\u9fff]{2,}/g) ?? []).flatMap((r) => Array.from({ length: r.length - 1 }, (_, i) => r.slice(i, i + 2)));
  return [...new Set([...words, ...kana, ...kanji])];
}

/** 3 for a keyword, 1 for a mention in the text, 0 otherwise. */
function termHit(q: string, section: KnowledgeSection, doc: KnowledgeDoc, lang: Lang): number {
  const text = `${section.title[lang]} ${section.body[lang]} ${doc.title[lang]}`.toLowerCase();
  const isJa = JA.test(q);
  const keyword = section.keywords.some((k) => (isJa ? k.includes(q) || (k.length > 1 && q.includes(k)) : k === q || (q.length > 4 && k.startsWith(q.slice(0, 5)))));
  const mention = isJa ? text.includes(q) : new RegExp(`(^|[^a-zà-ÿ0-9])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-zà-ÿ0-9])`).test(text);
  return (keyword ? 3 : 0) + (mention ? 1 : 0);
}

const FOLLOW: Record<Lang, [string, string, string][]> = {
  en: [["rv240", "The vent motor is making a noise. What does that mean?", "vent"], ["botrytis", "What is the disease risk after high humidity?", "mould"], ["support", "What should I include in a support ticket?", "ticket"]],
  nl: [["rv240", "De motor van het dakraam maakt geluid. Wat betekent dat?", "raam"], ["botrytis", "Wat is het ziekterisico na hoge luchtvochtigheid?", "schimmel"], ["support", "Wat hoort er in een supportticket?", "ticket"]],
  ja: [["rv240", "天窓のモーターから異音がします。原因は何ですか？", "天窓"], ["botrytis", "高湿度の後、病気のリスクはありますか？", "病気"], ["support", "サポートチケットには何を記載しますか？", "チケット"]],
};

/** Simulated assistant: retrieval over the bundled documents, quoting only what they contain. */
export function answer(question: string, lang: Lang): AssistantAnswer {
  const q = tokens(question);
  const all = KNOWLEDGE.flatMap((doc) => doc.sections.map((section) => ({ doc, section, s: 0 })));
  // Terms found in few sections say more about the question than terms found everywhere.
  for (const term of q) {
    const hits = all.map((r) => termHit(term, r.section, r.doc, lang));
    const found = hits.filter(Boolean).length;
    if (found) hits.forEach((h, i) => { all[i].s += (h * Math.log(1 + all.length / found)) / Math.sqrt(q.length); });
  }
  const ranked = all.sort((a, b) => b.s - a.s);
  const hits = ranked.filter((r) => r.s >= 1.6 && r.s >= ranked[0].s * 0.45).slice(0, 3);
  const followUps = FOLLOW[lang].filter(([, text]) => text !== question).map(([, text]) => text);
  if (hits.length === 0) return { matched: false, summary: "", steps: [], citations: [], followUps };
  const top = hits[0];
  return {
    matched: true,
    summary: top.section.body[lang],
    steps: top.section.steps?.[lang] ?? [],
    citations: hits.map(({ doc, section, s }) => ({
      sectionId: section.id, docTitle: doc.title, sectionTitle: section.title,
      excerpt: section.body[lang], score: Math.min(0.98, Math.round((0.5 + s / 20) * 100) / 100),
    })),
    followUps,
  };
}
