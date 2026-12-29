// Membaca bentuk sebuah pertanyaan: judul, butir-butirnya, dan sisanya. Yang tersimpan tidak pernah diubah.

import { parseJson } from "./lib.js";
import { clean, oneLine } from "./safety.js";

// Judul yang terpotong di tengah daftar ("Soal ongkir: 1. Ongkir per…") cukup sampai pokoknya.
export const tidy = (title) => {
  const t = oneLine(title || "");
  return t.replace(/^\[Untuk [^\]]+\]\s*(?=\S)/i, "").replace(/\s*:?\s+1[.)]\s.*…$/, "") || t;
};

// Butir bernomor berurutan mulai dari 1, baik per baris maupun menyambung dalam satu baris.
function numbered(text) {
  const marks = [...text.matchAll(/(^|\s)(\d{1,2})[.)]\s+(?=\S)/g)];
  const found = [];
  for (const m of marks) if (Number(m[2]) === found.length + 1) found.push(m);
  if (found.length < 2) return null;
  let rest = "";
  const items = found.map((m, i) => {
    const body = text.slice(m.index + m[0].length, found[i + 1]?.index);
    if (i < found.length - 1) return oneLine(body);
    // Sesudah butir terakhir sering ada usulan penanya; itu bukan bagian dari butirnya.
    const cut = body.search(/\n\s*\n|\n(?!\s)|\s(?=(?:Usulan|Usul|Saran)\b[^:.?\n]{0,40}:)/);
    if (cut < 0) return oneLine(body);
    rest = body.slice(cut).trim();
    return oneLine(body.slice(0, cut));
  });
  return items.every(Boolean) ? { head: text.slice(0, found[0].index), items, rest } : null;
}

export function readAsk(c) {
  const listed = parseJson(c.open_questions, []).map((s) => oneLine(s)).filter(Boolean);
  if (c.kind !== "question") return { title: tidy(c.title), tag: "", items: listed, rest: "", context: "" };
  const detail = clean(c.detail || "");
  const at = detail.search(/(^|\n)Konteks: /);
  const context = at < 0 ? "" : detail.slice(at).trim().slice("Konteks: ".length);
  const full = (at < 0 ? detail : detail.slice(0, at)).trim() || clean(c.summary || c.title || "").trim();
  const tag = /^\[([^\]\n]{3,120})\]\s*(?=\S)/.exec(full);
  const text = tag ? full.slice(tag[0].length) : full;
  const list = numbered(text);
  const head = oneLine(list ? list.head : text.split("\n")[0]).replace(/\s*:$/, "");
  const rest = list ? list.rest : text.split("\n").slice(1).join("\n").trim();
  return { title: head && head.length <= 200 ? head : tidy(c.title), tag: tag ? oneLine(tag[1]) : "", items: list?.items || listed, rest, context };
}
