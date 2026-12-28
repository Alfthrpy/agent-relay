// CSS dan JS halaman web, disajikan sebagai file terpisah supaya CSP bisa melarang inline script.

export const CSS = `:root{color-scheme:light dark;--bg:#f2f4f8;--box:#fff;--fg:#161b2b;--dim:#5a6379;--line:#dfe3ec;--soft:#e9ecf4;--acc:#3345d4;--accfg:#fff;--tint:#e8ebff;--warn:#fff1cf;--warnfg:#6b4700;--err:#fde5e4;--bad:#b3261e;--ok:#0f7a52;--oktint:#daf3e7}
@media(prefers-color-scheme:dark){:root{--bg:#10131c;--box:#191d29;--fg:#e9ecf5;--dim:#9ea7bd;--line:#2b3142;--soft:#232838;--acc:#98a5ff;--accfg:#10131c;--tint:#262c4d;--warn:#3a2f12;--warnfg:#f7d88b;--err:#43211f;--bad:#ff9d95;--ok:#6fd6a8;--oktint:#173a2c}}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;min-height:100dvh;background:var(--bg);color:var(--fg);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}
header{display:flex;align-items:center;gap:28px;max-width:960px;margin:0 auto;padding:14px 20px}
.brand{display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none;font-size:1.05rem}
.logo{width:30px;height:30px;flex:none}.logo rect{fill:var(--acc);stroke:none}.logo path{fill:none;stroke:var(--accfg);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
nav{display:flex;gap:4px;flex:1}nav a{display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:10px;color:var(--dim);text-decoration:none;font-weight:550}
nav a:hover{background:var(--soft)}nav a[aria-current]{background:var(--tint);color:var(--acc)}
.me{display:flex;align-items:center;gap:8px;color:var(--dim);font-size:.92rem}.me .av{width:28px;height:28px;font-size:.8rem}
main{max-width:640px;margin:0 auto;padding:20px 20px 72px}.out main{max-width:460px;padding-top:7vh}
h1{font-size:1.75rem;line-height:1.2;letter-spacing:-.02em;margin:0 0 20px;overflow-wrap:anywhere;text-wrap:balance}h2{font-size:1.02rem;margin:32px 0 10px}
p{margin:0 0 12px}.lead{font-size:1.08rem;color:var(--dim);margin:-8px 0 24px}.dim,small{color:var(--dim)}small{display:block;font-size:.86rem;font-weight:400;margin-top:6px}a{color:var(--acc)}
.panel{background:var(--box);border:1px solid var(--line);border-radius:16px;padding:20px;margin:0 0 16px}.panel h2{margin-top:0}.panel>:last-child{margin-bottom:0}
label{display:block;margin:0 0 16px;font-weight:600}label.check{font-weight:400;display:flex;gap:12px;align-items:flex-start;margin-bottom:12px}label.check input{width:20px;height:20px;margin:2px 0 0;flex:none;accent-color:var(--acc)}
input,textarea{display:block;width:100%;margin-top:6px;padding:12px 14px;font:inherit;font-weight:400;color:inherit;background:var(--bg);border:1px solid var(--line);border-radius:10px}
input::placeholder,textarea::placeholder{color:var(--dim);opacity:1}
button,.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;font:inherit;font-weight:600;padding:9px 18px;border:1px solid var(--acc);border-radius:10px;background:var(--acc);color:var(--accfg);cursor:pointer;text-decoration:none;white-space:nowrap}
button:hover,.btn:hover{filter:brightness(1.08)}button:active,.btn:active{transform:translateY(1px)}button[disabled]{opacity:.6;cursor:progress}
.wide{width:100%;min-height:50px}.quiet{background:var(--box);color:var(--fg);border-color:var(--line)}.danger{background:none;color:var(--bad);border-color:var(--bad)}.copied{background:var(--oktint);border-color:var(--oktint);color:var(--ok)}
:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
pre,code{font:.9rem/1.5 ui-monospace,SFMono-Regular,Menlo,monospace}pre{background:var(--soft);border-radius:10px;padding:12px 14px;margin:0 0 12px;white-space:pre-wrap;overflow-wrap:anywhere}code{overflow-wrap:anywhere}
.copyrow{display:flex;gap:8px;align-items:stretch;margin:8px 0 12px}.copyrow code{flex:1;min-width:0;background:var(--soft);border-radius:10px;padding:10px 14px;display:flex;align-items:center;word-break:break-all}
.msg{border-radius:12px;padding:12px 16px;margin:0 0 16px}.msg.err{background:var(--err);color:var(--bad)}.msg.ok{background:var(--oktint);color:var(--ok)}.msg.warn{background:var(--warn);color:var(--warnfg)}
div.msg{display:flex;gap:12px}div.msg p{margin:4px 0 0}div.msg svg{width:26px;height:26px}
details summary{cursor:pointer;font-weight:600}.help{margin:0 0 16px;color:var(--dim)}.help summary{font-weight:500;padding:8px 0}.help label{color:var(--fg)}
.guide{border:1px solid var(--line);border-radius:16px;background:var(--box);margin:0 0 16px;overflow:hidden}.guide details+details{border-top:1px solid var(--line)}
.guide summary{list-style:none;padding:15px 20px;display:flex;justify-content:space-between}.guide summary::-webkit-details-marker{display:none}.guide summary::after{content:"+";color:var(--dim);font-weight:400;font-size:1.3rem;line-height:1.1}.guide [open]>summary::after{content:"–"}
.guide details>:not(summary){margin-left:20px;margin-right:20px}.guide ol{padding-left:20px;margin:0 0 16px}.guide li{margin-bottom:8px}.guide form{margin-bottom:18px}
.av{display:inline-flex;align-items:center;justify-content:center;flex:none;width:44px;height:44px;border-radius:50%;font-weight:700;color:#fff}.h0{background:#3f5bd9}.h1{background:#a83f7c}.h2{background:#23795a}.h3{background:#a5531c}.h4{background:#6d4bc3}.h5{background:#1f7391}.av.all{background:var(--dim);color:var(--box)}
.tabs{display:inline-flex;gap:2px;background:var(--soft);border-radius:12px;padding:4px;margin:0 0 16px}.tabs a{padding:7px 16px;border-radius:9px;color:var(--dim);text-decoration:none;font-weight:600;font-size:.94rem}.tabs a[aria-current]{background:var(--box);color:var(--fg)}
.feed{list-style:none;margin:0 0 16px;padding:0;background:var(--box);border:1px solid var(--line);border-radius:16px;overflow:hidden}.feed li+li{border-top:1px solid var(--line)}
.item{display:flex;gap:14px;padding:14px 16px;color:inherit;text-decoration:none}.item:hover{background:var(--bg)}.item:focus-visible{outline-offset:-3px}.body{flex:1;min-width:0;display:block}
.top{display:flex;justify-content:space-between;gap:12px;align-items:baseline}.top strong{overflow:hidden;text-overflow:ellipsis}time{color:var(--dim);font-size:.84rem;white-space:nowrap}
.ttl{display:block;font-weight:600;overflow-wrap:anywhere}.read .ttl{font-weight:400}.item:not(.read) time{color:var(--acc);font-weight:600}
.snip{color:var(--dim);font-size:.94rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.84rem}.item .tags:not(:empty){margin-top:6px}.tag{padding:2px 9px;border-radius:7px;background:var(--soft);color:var(--dim);font-weight:550}.tag.question,.tag.answer{background:var(--tint);color:var(--acc)}.tag.held{background:var(--warn);color:var(--warnfg)}
.seen{display:inline-flex;align-items:center;gap:4px;color:var(--ok);font-weight:600}.seen svg{width:16px;height:16px;stroke-width:2.4}
.person{display:flex;align-items:center;gap:14px;padding:12px 16px}.person .body strong{overflow-wrap:anywhere}.person small{margin:0}.acts{display:flex;gap:8px;align-items:center}.acts form{margin:0}
.more{position:relative}.more summary{list-style:none;min-width:44px;height:44px;display:grid;place-items:center;border-radius:10px;color:var(--dim)}.more summary::-webkit-details-marker{display:none}.more[open] summary{display:none}
.back{display:inline-block;margin:0 0 16px;color:var(--dim);text-decoration:none;font-weight:550}.back::before{content:"← "}.cardhead{display:flex;align-items:center;gap:12px;margin:0 0 18px}.cardhead time{display:block}.cardhead .tags{margin-left:auto}
.card{background:var(--box);border:1px solid var(--line);border-radius:16px;padding:20px;margin:0 0 14px;overflow-wrap:anywhere}.card>:last-child,.card section>:last-child{margin-bottom:0}.card section{margin-top:20px}.card>section:first-child{margin-top:0}.card h2{font-size:.92rem;color:var(--dim);margin:0 0 6px}.card .t{font-size:1.1rem;color:var(--fg);margin-bottom:10px}
.card ul{margin:0;padding-left:20px}.card li{margin-bottom:6px}.card li small{margin:0}.sum{font-size:1.06rem}.detail{white-space:pre-wrap}.guess{background:var(--warn);color:var(--warnfg);border-radius:12px;padding:12px 16px}.guess h2{color:inherit}.note{font-size:.92rem}
.bar{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}
.empty{text-align:center;padding:52px 20px;background:var(--box);border:1px solid var(--line);border-radius:16px}.empty .logo{width:48px;height:48px;margin-bottom:12px}.empty h2{font-size:1.2rem;margin:0 0 6px}.empty p{color:var(--dim);max-width:36ch;margin:0 auto 20px}.empty h1{margin-bottom:10px}.empty .bar{justify-content:center;margin-bottom:0}
.tick{display:inline-grid;place-items:center;width:68px;height:68px;border-radius:50%;background:var(--oktint);color:var(--ok);margin-bottom:18px}.tick svg{width:34px;height:34px;stroke-width:2.4}.tick path{stroke-dasharray:24;animation:draw .45s .1s ease-out both}@keyframes draw{from{stroke-dashoffset:24}}
fieldset{border:0;padding:0;margin:0 0 20px;min-width:0}legend{font-weight:600;padding:0;margin-bottom:10px}.picks{display:flex;flex-wrap:wrap;gap:8px}.pick{margin:0;position:relative;font-weight:550}.pick input{position:absolute;opacity:0;inset:0;margin:0;height:100%;cursor:pointer}
.pick span:not(.av){display:flex;align-items:center;gap:10px;padding:6px 16px 6px 6px;border-radius:26px;background:var(--box);border:2px solid var(--line)}.pick .av{width:34px;height:34px;font-size:.92rem}.pick input:checked+span{border-color:var(--acc);background:var(--tint)}.pick input:focus-visible+span{outline:3px solid var(--acc);outline-offset:2px}
.drop{background:var(--box);border:1px solid var(--line);border-radius:16px;margin:0 0 8px}.drop>label{margin:0;padding:14px 16px 0}.drop textarea{border:0;background:none;margin:0;padding:8px 16px;resize:vertical;min-height:200px;border-radius:0}.drop textarea:focus{outline:0}.drop:focus-within{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}.drop.over{border-color:var(--acc);background:var(--tint)}
.dropbar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 16px 12px;font-size:.9rem;min-height:52px}.filebtn{display:inline-flex;align-items:center;gap:8px;margin:0;padding:8px 14px;border-radius:10px;background:var(--soft);cursor:pointer;position:relative}.filebtn input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer}.filebtn:focus-within{outline:3px solid var(--acc)}.over-limit{color:var(--bad)!important;font-weight:600}
.tip{display:flex;gap:16px;align-items:center;margin-top:28px;padding-top:22px;border-top:1px solid var(--line)}.tip>div{flex:1}.tip p{color:var(--dim);font-size:.94rem;margin:2px 0 0}.plain{list-style:none;padding:0}.plain li{margin-bottom:6px}.logout{margin-top:28px}.token{border-color:var(--acc)}
@media(max-width:680px){.in header{justify-content:space-between}.in main{padding-bottom:104px;padding-top:8px}
nav{position:fixed;z-index:5;left:0;right:0;bottom:0;background:var(--box);border-top:1px solid var(--line);padding:6px 8px calc(6px + env(safe-area-inset-bottom));gap:2px}nav a{flex:1;flex-direction:column;gap:2px;padding:7px 2px;font-size:.76rem}nav svg{width:23px;height:23px}
.drop textarea{height:200px;min-height:140px}.person{flex-wrap:wrap}.person .body{min-width:100px}.acts{margin-left:auto}.tip{flex-direction:column;align-items:stretch}.bar>*{flex:1}.bar form{display:contents}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
`;

export const JS = `(() => {
  const $ = (id) => document.getElementById(id);
  for (const b of document.querySelectorAll("[data-copy]")) {
    b.addEventListener("click", async () => {
      const el = $(b.dataset.copy);
      const before = [...b.childNodes];
      try {
        await navigator.clipboard.writeText(el.textContent);
        b.textContent = "Tersalin";
        b.classList.add("copied");
      } catch {
        el.hidden = false;
        getSelection().selectAllChildren(el);
        b.textContent = "Tekan Ctrl+C";
      }
      setTimeout(() => {
        b.replaceChildren(...before);
        b.classList.remove("copied");
      }, 1800);
    });
  }

  const text = $("text");
  if (text) {
    const drop = $("drop");
    const count = $("count");
    const max = Number(count.dataset.max);
    const show = (note) => {
      const n = text.value.length;
      count.classList.toggle("over-limit", n > max);
      count.textContent = note || (n ? n.toLocaleString("id-ID") + (n > max ? " dari maks " + max.toLocaleString("id-ID") : "") + " karakter" : "");
    };
    const load = async (file) => {
      if (!file) return;
      if (!/\\.(md|markdown|txt)$/i.test(file.name) && !file.type.startsWith("text/")) return show("Hanya file teks atau .md");
      if (file.size > max * 4) return show("File terlalu besar");
      text.value = await file.text();
      show();
      count.textContent = file.name + " · " + count.textContent;
    };
    document.querySelector(".filebtn").hidden = false;
    $("file").addEventListener("change", (e) => load(e.target.files[0]));
    text.addEventListener("input", () => show());
    drop.addEventListener("dragover", (e) => {
      e.preventDefault();
      drop.classList.add("over");
    });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => {
      drop.classList.remove("over");
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      load(e.dataTransfer.files[0]);
    });
    text.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("send").requestSubmit();
    });
    // Cegah kiriman ganda saat koneksi lambat.
    $("send").addEventListener("submit", () => setTimeout(() => ($("send").querySelector("button.wide").disabled = true)));
    addEventListener("pageshow", () => ($("send").querySelector("button.wide").disabled = false));
    show();
  }

  // Kode dari tautan ada di #fragment, yang tidak pernah dikirim ke server atau log.
  const code = /^#[A-Za-z0-9_-]{10,100}$/.test(location.hash) ? location.hash.slice(1) : "";
  if (code) {
    history.replaceState(null, "", location.pathname);
    const login = document.querySelector("#login [name=secret]");
    const join = document.querySelector("#join [name=invite]");
    if (login) login.value = code;
    if (join) {
      join.value = code;
      $("code").hidden = true;
      $("cli").textContent = $("cli").textContent.replace("KODE", code);
      document.querySelector("#join [name=name]").focus();
    }
  }
})();
`;
