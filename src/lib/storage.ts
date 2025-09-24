// src/lib/storage.ts
import type { VocabV2, Example, CollocationGroups } from "@/types/vocab-v2";

const KEY_V2 = "tsensei-vocab-v2";
const KEY_V1 = "tsensei-vocab"; // key cũ

export function saveVocabulary(items: VocabV2[]) {
  localStorage.setItem(KEY_V2, JSON.stringify(items));
}

export function loadVocabulary(): VocabV2[] {
  // 1) Ưu tiên v2
  const v2Raw = localStorage.getItem(KEY_V2);
  if (v2Raw) {
    try {
      return JSON.parse(v2Raw) as VocabV2[];
    } catch {}
  }
  // 2) Nếu chưa có, thử v1 -> migrate
  const v1Raw = localStorage.getItem(KEY_V1);
  if (v1Raw) {
    try {
      const v1 = JSON.parse(v1Raw);
      const migrated = migrateV1toV2(v1);
      localStorage.setItem(KEY_V2, JSON.stringify(migrated));
      return migrated;
    } catch {}
  }
  return [];
}

/** ===== Kiểu tạm cho dữ liệu V1 (để migrate) ===== */
type VocabV1 = {
  id: string;
  kanji?: string;
  hiragana?: string;
  jlpt?: string | number;
  tags?: string[] | string | null;
  meaning?: string;
  example?: string | string[];
  exampleMeaning?: string | string[];
  collocations?: CollocationGroups;
  leitner?: {
    box?: number;
    nextReview?: string | Date;
    lastReviewed?: string | Date;
    correctStreak?: number;
    totalReviews?: number;
    [k: string]: unknown;
  };
};

/** Gộp dữ liệu cũ (1 nghĩa) thành cấu trúc senses[] của V2 */
export function migrateV1toV2(v1List: unknown): VocabV2[] {
  if (!Array.isArray(v1List)) return [];

  const list = v1List as VocabV1[];

  return list.map((x): VocabV2 => {
    const examples = makeExamples(x.example, x.exampleMeaning);

    // chuẩn hoá tags về string[]
    const tags: string[] = Array.isArray(x.tags)
      ? x.tags
      : x.tags
      ? String(x.tags)
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    // đảm bảo kanji luôn là string (VocabV2.kanji bắt buộc)
    const kanji: string = (x.kanji ?? x.hiragana ?? "").toString();

    // ép jlpt về string | undefined
    const jlpt: string | undefined =
      x.jlpt === undefined || x.jlpt === null
        ? undefined
        : typeof x.jlpt === "number"
        ? String(x.jlpt)
        : x.jlpt;

    const out: VocabV2 = {
      id: x.id,
      kanji,
      hiragana: x.hiragana ?? undefined,
      jlpt,
      tags,
      senses: [
        {
          index: 1,
          meaning_vi: x.meaning ?? "",
          examples,
          // collocations trong VocabV2 là bắt buộc -> dùng {} nếu không có
          collocations: x.collocations ?? {},
        },
      ],
      // ===== CHỈNH Ở ĐÂY: đảm bảo đủ field bắt buộc và có default an toàn =====
      leitner: x.leitner
        ? {
            box: x.leitner.box ?? 1,
            nextReview:
              x.leitner.nextReview ?? new Date().toISOString(),
            correctStreak: Number(x.leitner.correctStreak ?? 0),
            totalReviews: Number(x.leitner.totalReviews ?? 0),
            lastReviewed: x.leitner.lastReviewed,
          }
        : undefined,
    };

    return out;
  });
}

function makeExamples(
  jp: string | string[] | undefined,
  vi: string | string[] | undefined
): Example[] {
  const J = Array.isArray(jp) ? jp : jp ? [jp] : [];
  const V = Array.isArray(vi) ? vi : vi ? [vi] : [];
  const n = Math.max(J.length, V.length);
  return Array.from({ length: n }, (_, i) => ({
    jp: J[i] || "",
    vi: V[i] || undefined,
  }));
}
