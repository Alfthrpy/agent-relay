// Markdown untuk dibaca manusia. Semua teks di-escape; yang ditambahkan hanya tag tetap.
// Tautan, gambar, dan HTML sengaja tetap jadi teks biasa supaya alamat aslinya selalu terlihat.

export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const MAX_DEPTH = 6;
const FENCE = /^\s*(```|~~~)/;
const HEAD = /^(#{1,6})\s+(\S.*)$/;
const HR = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const ITEM = /^(\s*)([-*+]|\d{1,6}[.)])\s+(\S.*)$/;
const SEP = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const QUOTE = /^\s*>\s?/;

// Kode dititipkan dulu supaya tanda * di dalamnya tidak ikut diproses. \u0000 tidak mungkin ada: sudah dibuang clean().
function inline(text) {
  const codes = [];
  return esc(text.replace(/\u0000/g, "").replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`))
    .replace(/\*\*([^*]+(?:\*[^*]+)*)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(>“;])\*([^\s*][^*]*)\*(?![\w*])/g, "$1<em>$2</em>")
    .replace(/\u0000(\d+)\u0000/g, (_, n) => `<code>${esc(codes[n])}</code>`);
}

function cells(line) {
  const out = [""];
  let code = false;
  const s = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") out[out.length - 1] += s[++i];
    else if (s[i] === "|" && !code) out.push("");
    else {
      if (s[i] === "`") code = !code;
      out[out.length - 1] += s[i];
    }
  }
  return out.map((c) => c.trim());
}

function table(rows) {
  const align = cells(rows[1]).map((c) => (/^:.*:$/.test(c) ? ' class="c"' : /:$/.test(c) ? ' class="r"' : ""));
  const row = (line, tag) => {
    const v = cells(line);
    return `<tr>${align.map((a, i) => `<${tag}${a}>${inline(v[i] || "")}</${tag}>`).join("")}</tr>`;
  };
  return `<div class="tbl"><table><thead>${row(rows[0], "th")}</thead><tbody>${rows.slice(2).map((l) => row(l, "td")).join("")}</tbody></table></div>`;
}

const indentOf = (line) => line.length - line.trimStart().length;

function blocks(lines, heads, depth = 0) {
  const out = [];
  let para = [];
  const flush = () => {
    if (para.length) out.push(`<p>${para.map((l) => inline(l.trim())).join("<br>")}</p>`);
    para = [];
  };
  for (let i = 0; i < lines.length; ) {
    const line = lines[i];
    if (FENCE.test(line)) {
      flush();
      const body = [];
      for (i++; i < lines.length && !FENCE.test(lines[i]); i++) body.push(lines[i]);
      i++;
      out.push(`<pre>${esc(body.join("\n"))}</pre>`);
      continue;
    }
    const head = HEAD.exec(line);
    if (head) {
      flush();
      const level = head[1].length;
      const n = Math.min(level + 1, 4);
      heads.push({ level, text: head[2].replace(/[*`]/g, "").trim() });
      out.push(`<h${n} id="s${heads.length}">${inline(head[2])}</h${n}>`);
      i++;
    } else if (HR.test(line)) {
      flush();
      out.push("<hr>");
      i++;
    } else if (line.includes("|") && lines[i + 1]?.includes("-") && lines[i + 1].includes("|") && SEP.test(lines[i + 1])) {
      flush();
      const rows = [];
      while (i < lines.length && lines[i].includes("|")) rows.push(lines[i++]);
      out.push(table(rows));
    } else if (QUOTE.test(line) && depth < MAX_DEPTH) {
      flush();
      const body = [];
      while (i < lines.length && QUOTE.test(lines[i])) body.push(lines[i++].replace(QUOTE, ""));
      out.push(`<blockquote>${blocks(body, heads, depth + 1)}</blockquote>`);
    } else if (ITEM.test(line) && depth < MAX_DEPTH) {
      flush();
      const base = indentOf(line);
      const ordered = /\d/.test(ITEM.exec(line)[2]);
      const start = ordered ? Number.parseInt(ITEM.exec(line)[2], 10) : 1;
      const items = [];
      while (i < lines.length) {
        const m = ITEM.exec(lines[i]);
        if (m && indentOf(lines[i]) <= base + 1 && !HR.test(lines[i]) && /\d/.test(m[2]) === ordered) items.push([m[3]]);
        else if (lines[i].trim() && indentOf(lines[i]) > base) items.at(-1).push(lines[i]);
        else if (!lines[i].trim() && lines[i + 1]?.trim() && (indentOf(lines[i + 1]) > base || (ITEM.test(lines[i + 1]) && /\d/.test(ITEM.exec(lines[i + 1])[2]) === ordered))) items.at(-1).push("");
        else break;
        i++;
      }
      const html = items.map(([first, ...rest]) => {
        const cut = Math.min(...rest.filter((l) => l.trim()).map(indentOf), 99);
        const inner = blocks([first, ...rest.map((l) => l.slice(cut))], heads, depth + 1);
        return `<li>${inner.replace(/^<p>([\s\S]*?)<\/p>/, "$1")}</li>`;
      });
      out.push(`<${ordered ? `ol start="${start}"` : "ul"}>${html.join("")}</${ordered ? "ol" : "ul"}>`);
    } else if (!line.trim()) {
      flush();
      i++;
    } else {
      para.push(line);
      i++;
    }
  }
  flush();
  return out.join("");
}

export function markdown(src) {
  const heads = [];
  return { html: blocks(src.split("\n"), heads), heads };
}

// Judul dan ringkasan yang dikutip dari isi: judul dari baris pertama, ringkasan dari kalimat biasa sesudahnya.
export function excerpt(body, oneLine) {
  const short = (v, max) => (v.length > max ? v.slice(0, max - 1).trimEnd() + "…" : v);
  const plain = (l) => oneLine(l.replace(/^[\s#>*+-]+/, "").replace(/[*`]+/g, ""));
  const lines = body.split("\n").filter((l) => !/^\s*(\||```|~~~)/.test(l) && !HR.test(l) && /[\p{L}\p{N}]/u.test(l));
  const title = short(lines.length ? plain(lines[0]) : "Tanpa judul", 120);
  const prose = lines.slice(1).filter((l) => !HEAD.test(l)).slice(0, 6).map(plain).join(" ");
  return { title, summary: short(prose || title, 280) };
}
