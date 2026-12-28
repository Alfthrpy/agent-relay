// CSS dan JS halaman web, disajikan sebagai file terpisah supaya CSP bisa melarang inline script.

export const CSS = `@font-face{font-family:"Inter Tight";src:url(/inter-tight.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{color-scheme:light dark;--field:#00463c;--field2:#0b5a4e;--onfield:#fff;--mute:#a9cfc5;--lime:#e6f5c8;--bg:#fff;--ink:#0c1f1b;--dim:#53645f;--line:#d9e0dd;--soft:#f3f6f4;--sel:#e6f5c8;--btn:#00463c;--btnfg:#fff;--coral:#b93620;--coralbg:#ffe6e0;--link:#00594c}
@media(prefers-color-scheme:dark){:root{--field:#00322b;--field2:#07463c;--bg:#0d1513;--ink:#e9f0ed;--dim:#9bada7;--line:#26332f;--soft:#15201d;--sel:#1f3a2f;--btn:#e6f5c8;--btnfg:#0c1f1b;--coral:#ff9c88;--coralbg:#3d1f19;--link:#c4e3a0}}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
html,body{height:100%}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Inter Tight",system-ui,sans-serif;letter-spacing:.006em;-webkit-text-size-adjust:100%}
h1{font-size:2rem;line-height:1.12;letter-spacing:-.012em;font-weight:680;margin:0 0 20px;overflow-wrap:anywhere;text-wrap:balance}h2{font-size:1rem;font-weight:680;margin:0 0 8px}p{margin:0 0 12px}a{color:var(--link)}
.dim,small{color:var(--dim)}small{display:block;font-size:.875rem;font-weight:400}.lead{font-size:1.1rem;color:var(--dim)}
svg{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
:focus-visible{outline:3px solid var(--link);outline-offset:2px}.side :focus-visible,.scene :focus-visible{outline-color:var(--lime)}
.brand{display:inline-flex;align-items:center;gap:10px;font-weight:720;font-size:1.25rem;letter-spacing:-.02em;color:inherit;text-decoration:none}.logo{width:30px;height:30px;stroke-width:4;stroke:var(--mute)}.logo circle{fill:var(--lime);stroke:none}
label{display:block;font-weight:600;margin:0 0 18px}input,textarea{display:block;width:100%;font:inherit;font-weight:400;color:inherit;background:var(--bg);border:1px solid var(--dim);border-radius:6px;padding:11px 12px;margin-top:6px}label small{margin-top:6px}
input::placeholder,textarea::placeholder{color:var(--dim);opacity:1}
label.check{display:flex;gap:12px;font-weight:400}label.check input{width:20px;height:20px;margin:2px 0 0;flex:none;accent-color:var(--btn)}
button,.btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:44px;font:inherit;font-weight:640;padding:8px 18px;border:1px solid var(--btn);border-radius:6px;background:var(--btn);color:var(--btnfg);cursor:pointer;text-decoration:none;white-space:nowrap}
button:hover,.btn:hover{opacity:.88}button[disabled]{opacity:.55;cursor:progress}.wide{width:100%;min-height:50px}
.quiet,.danger{background:none;color:var(--ink);border-color:var(--line)}.quiet:hover,.danger:hover{background:var(--soft);opacity:1}.danger{color:var(--coral);border-color:currentColor}.copied{background:var(--sel)!important;color:var(--ink)!important;border-color:var(--sel)!important}
.bar{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}
pre,code{font:.875rem/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow-wrap:anywhere}pre{background:var(--soft);border-radius:6px;padding:12px 14px;margin:0 0 12px;white-space:pre-wrap}
.copyrow{display:flex;gap:8px;margin:8px 0 12px}.copyrow code{flex:1;background:var(--soft);border-radius:6px;padding:10px 12px;align-content:center}
.msg{border-radius:6px;padding:12px 16px;margin:0 0 20px;max-width:760px}.err{background:var(--coralbg);color:var(--coral)}.ok{background:var(--sel)}.done{display:flex;gap:12px}.done svg{margin-top:3px;stroke-width:2.6}
summary{cursor:pointer;font-weight:600}.help{color:var(--dim);margin:20px 0}.help summary{padding:8px 0}
.guide details{border-bottom:1px solid var(--line)}.guide details:first-child{border-top:1px solid var(--line)}.guide summary{list-style:none;display:flex;justify-content:space-between;padding:13px 0}.guide summary::-webkit-details-marker{display:none}.guide summary::after{content:"+";font-size:1.3rem;line-height:1.15;font-weight:400;color:var(--dim)}.guide [open]>summary::after{content:"\\2013"}.guide ol{padding-left:20px;margin:0 0 16px}.guide li{margin-bottom:8px}.guide form{margin:0 0 18px}.guide+.dim{margin:16px 0 0}

.app{display:grid;grid-template-columns:236px minmax(0,1fr);height:100dvh}.app.split{grid-template-columns:236px minmax(290px,380px) minmax(0,1fr)}
.side{background:var(--field);color:var(--onfield);display:flex;flex-direction:column;padding:22px 14px 14px;overflow-y:auto}.side .brand{padding:0 10px}
.compose{display:flex;align-items:center;gap:10px;background:var(--lime);color:#0c1f1b;font-weight:680;text-decoration:none;border-radius:6px;padding:11px 14px;margin:24px 0 16px}.compose:hover{background:#fff}
.side nav{display:grid;gap:2px}.side nav a{display:flex;align-items:center;gap:11px;padding:9px 12px;border-radius:6px;color:var(--mute);text-decoration:none;font-weight:560}.side nav a:hover{color:#fff}.side nav a[aria-current]{background:var(--field2);color:#fff}.side nav b{margin-left:auto;background:var(--lime);color:#0c1f1b;font-size:.8rem;line-height:1;padding:4px 7px;border-radius:5px;font-variant-numeric:tabular-nums}
.quick{flex:1;margin-top:28px}.quick h2{font-size:.875rem;font-weight:500;color:var(--mute);padding:0 12px;margin:0 0 4px}.quick a{display:block;color:#fff;text-decoration:none;padding:7px 12px;border-radius:6px;overflow:hidden;text-overflow:ellipsis}.quick a:hover{background:var(--field2)}
.who{display:flex;align-items:center;gap:8px;padding:14px 12px 0;border-top:1px solid var(--field2);font-size:.875rem;color:var(--mute)}.who span{flex:1}.who strong{display:block;color:#fff;font-size:1rem;overflow:hidden;text-overflow:ellipsis}.who button{background:none;border:0;color:var(--mute);padding:8px;font-weight:500}.who button:hover{color:#fff}.only-m{display:none}
.list{border-right:1px solid var(--line);overflow-y:auto}.listhead{position:sticky;top:0;background:var(--bg);padding:24px 20px 0;border-bottom:1px solid var(--line);z-index:1}.listhead h2{font-size:1.35rem;letter-spacing:-.015em;margin:0 0 10px}
.tabs{display:flex;gap:20px}.tabs a{color:var(--dim);text-decoration:none;font-weight:600;padding:8px 0 10px;border-bottom:3px solid transparent;margin-bottom:-1px}.tabs a:hover{color:var(--ink)}.tabs a[aria-current]{color:var(--ink);border-color:var(--btn)}
.list ul{list-style:none;margin:0;padding:0}.item{display:block;padding:15px 20px 16px;color:inherit;text-decoration:none;border-bottom:1px solid var(--line)}.item:hover{background:var(--soft)}.item[aria-current]{background:var(--sel)}.item:focus-visible{outline-offset:-3px}
.top{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:.9rem}.top strong{overflow:hidden;text-overflow:ellipsis}.top time{color:var(--dim);white-space:nowrap}.read .top strong{font-weight:500}
.ttl{display:block;font-weight:660;line-height:1.35;margin-top:2px;overflow-wrap:anywhere}.read .ttl{font-weight:450}.snip{color:var(--dim);font-size:.925rem;line-height:1.45;margin-top:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.meta{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.875rem;color:var(--dim)}.item .meta{margin-top:7px}.held{color:var(--coral);font-weight:640}.seen{display:inline-flex;align-items:center;gap:4px;color:var(--link);font-weight:640}.seen svg{width:15px;height:15px;stroke-width:2.6}.none{padding:28px 20px;color:var(--dim)}.none strong{color:var(--ink)}
.app>main{overflow-y:auto;padding:clamp(24px,3vw,44px) clamp(24px,3.6vw,60px)}
.composer{display:flex;flex-direction:column;min-height:100%}.composer h1{margin-bottom:18px}fieldset{border:0;padding:0;margin:0 0 18px;display:flex;gap:14px;align-items:baseline}legend{float:left;font-weight:600;color:var(--dim);padding:0}.picks{display:flex;flex-wrap:wrap;gap:8px}
.pick{position:relative;margin:0}.pick input{position:absolute;inset:0;height:100%;margin:0;opacity:0;cursor:pointer}.pick span{display:block;padding:8px 16px;border:1px solid var(--dim);border-radius:6px}.pick:hover span{background:var(--soft)}.pick input:checked+span{background:var(--btn);border-color:var(--btn);color:var(--btnfg)}.pick input:focus-visible+span{outline:3px solid var(--link);outline-offset:2px}
.drop{flex:1;display:flex;min-height:220px}.drop textarea{flex:1;resize:none;margin:0;padding:18px 20px;font-size:1.05rem;line-height:1.6;background:var(--soft);border-color:transparent}.drop textarea:focus{outline:0;border-color:var(--link);background:var(--bg)}.over textarea{background:var(--sel);border:2px dashed var(--link)}
.tools{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin:14px 0 0}.filebtn{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:0;padding:8px 14px;border:1px solid var(--line);border-radius:6px;position:relative;cursor:pointer}.filebtn:hover{background:var(--soft)}.filebtn input{position:absolute;inset:0;margin:0;opacity:0;cursor:pointer}.filebtn:focus-within{outline:3px solid var(--link)}
.proj{display:flex;align-items:center;gap:10px;margin:0;color:var(--dim)}.proj input{margin:0;width:150px;min-height:44px;border-color:var(--line);color:var(--ink)}#count{color:var(--dim);font-size:.9rem;font-variant-numeric:tabular-nums}#count.over-limit{color:var(--coral);font-weight:640}.go{margin-left:auto;min-width:132px}
.tip{display:flex;align-items:center;gap:24px;margin-top:26px;padding-top:20px;border-top:1px solid var(--line);color:var(--dim)}.tip p{flex:1;margin:0;max-width:62ch}.tip strong{color:var(--ink)}
.empty{max-width:46ch;padding-top:6vh}.empty p{color:var(--dim);font-size:1.1rem;margin-bottom:22px}
.back{display:none}.card{max-width:760px}.route{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 0 16px}.route i{width:44px;height:3px;background:var(--link);position:relative}.route i::after{content:"";position:absolute;right:-1px;top:-4px;width:11px;height:11px;border-radius:50%;background:var(--link)}.route .meta{margin-left:auto;font-size:.925rem}
.card .bar{margin:0 0 26px}.sum{font-size:1.2rem;line-height:1.5}.card section{margin-top:28px;overflow-wrap:anywhere}.card ul{margin:0;padding-left:20px}.card li{margin-bottom:6px}.raw{white-space:pre-wrap}.detail{font-size:1.05rem;line-height:1.65}.detail>:first-child{margin-top:0}.detail h2,.detail h3,.detail h4{font-size:1.1rem;margin:26px 0 8px}.detail h2{font-size:1.3rem}.detail p,.detail ul,.detail ol{margin:0 0 14px}.detail ol{padding-left:22px}.detail code{background:var(--soft);border-radius:4px;padding:1px 5px}.tbl{white-space:pre;overflow-x:auto}
dl{margin:0;border-top:1px solid var(--line)}dl div{display:grid;grid-template-columns:3fr 2fr;gap:20px;padding:10px 0;border-bottom:1px solid var(--line)}dd{margin:0;color:var(--dim);font:.875rem/1.7 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere}
.guess{background:var(--soft);border-radius:6px;padding:16px 20px}.guess h2{color:var(--coral)}.note{color:var(--dim);margin-top:28px}.held-box{background:var(--coralbg);border-radius:6px;padding:24px 26px 10px;margin-bottom:28px}.held-box h1{color:var(--coral);margin-bottom:10px}.held-box .bar{margin:18px 0 14px}.held-box .quiet{border-color:currentColor}.card .t{font-size:1.35rem}
.two{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);gap:clamp(32px,4vw,64px);max-width:1120px;align-items:start}.two>div>section{margin-bottom:34px}
.rows{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}.rows li{display:flex;align-items:center;gap:14px;padding:11px 0;border-bottom:1px solid var(--line)}.body{flex:1}.body strong{font-size:1.08rem;overflow-wrap:anywhere}.acts{display:flex;align-items:center;gap:10px}
.more summary{list-style:none;color:var(--dim);font-weight:500;padding:9px 8px}.more summary::-webkit-details-marker{display:none}.more[open] summary{display:none}
.invite,.token{background:var(--field);color:#fff;border-radius:6px;padding:26px 26px 28px}.invite h2,.token h2{font-size:1.35rem;letter-spacing:-.015em}.invite p,.token p{color:var(--mute);margin-bottom:18px}.invite button,.token button{background:var(--lime);border-color:var(--lime);color:#0c1f1b}.invite code,.token code{display:block;background:var(--field2);color:#fff;border-radius:6px;padding:12px 14px}.invite .quiet{color:#fff;border-color:var(--mute)}.invite .quiet:hover{background:var(--field2)}.invite .bar{margin-bottom:0}.token .copyrow{margin:0}.token+.btn{margin-top:16px}
.set{display:grid;grid-template-columns:minmax(200px,280px) minmax(0,620px);gap:clamp(24px,4vw,64px);padding:28px 0;border-top:1px solid var(--line)}.set>div>p{color:var(--dim)}.set .dim{color:var(--dim)}

.gate{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(400px,1fr)}.scene{background:var(--field);color:#fff;display:flex;flex-direction:column;justify-content:space-between;gap:24px;padding:36px clamp(28px,4vw,64px) 44px 0;overflow:hidden;min-height:100dvh}.scene .brand,.scene>p{margin-left:clamp(28px,4vw,64px)}.scene>p{font-size:clamp(1.3rem,2vw,1.75rem);line-height:1.3;letter-spacing:-.015em;font-weight:560;max-width:26ch;margin-bottom:0;text-wrap:pretty}
.lines{width:calc(100% + clamp(28px,4vw,64px));height:auto;max-height:58vh;stroke-width:0}.track{stroke:#2f8574;stroke-width:9;fill:none}.main{stroke:var(--lime)}.stop circle{fill:var(--field);stroke:#fff;stroke-width:5}.hub{fill:var(--lime);stroke:var(--field);stroke-width:7}.lbl text{fill:#fff;font-size:18px;font-weight:600}
.gate main{align-self:center;width:100%;max-width:480px;margin:0 auto;padding:40px 32px}.gate form{margin-top:26px}
.solo header{background:var(--field);color:#fff;padding:16px max(24px,calc(50vw - 260px))}.solo main{max-width:568px;margin:0 auto;padding:44px 24px 64px}.solo.wider header{padding-inline:max(24px,calc(50vw - 536px))}.solo.wider main{max-width:1120px}.plain{list-style:none;padding:0;margin:0 0 22px}.plain li{padding:10px 0;border-bottom:1px solid var(--line)}
@media(min-width:861px) and (max-width:1160px){.app{grid-template-columns:200px minmax(0,1fr)}.app.split{grid-template-columns:200px 290px minmax(0,1fr)}.two,.set{grid-template-columns:minmax(0,1fr);gap:16px}.tip{flex-wrap:wrap}}
@media(max-width:860px){.app,.app.split{display:block;height:auto;min-height:100dvh;padding-bottom:calc(72px + env(safe-area-inset-bottom))}.side{display:block;padding:12px 18px;overflow:visible}.side .brand{padding:0}.compose,.quick,.who{display:none}
.side nav{position:fixed;z-index:5;inset:auto 0 0;background:var(--field);display:flex;gap:2px;padding:6px 8px calc(6px + env(safe-area-inset-bottom))}.only-m{display:contents}.side nav a{flex:1;flex-direction:column;gap:2px;font-size:.8rem;padding:7px 2px;position:relative}.side nav b{position:absolute;top:3px;left:calc(50% + 8px);margin:0;padding:3px 5px;font-size:.72rem}
.on-list>main,.on-main>.list{display:none}.list{border:0;overflow:visible}.listhead{padding-top:18px}.app>main{padding:22px 18px 28px}h1{font-size:1.7rem}.back{display:inline-block;margin:0 0 16px;text-decoration:none;font-weight:600}.back::before{content:"\\2190  "}
.two,.set{grid-template-columns:minmax(0,1fr);gap:12px}.two{gap:28px}.set{padding:22px 0}.composer{min-height:0}.drop{min-height:230px}.tools{gap:12px}.proj{flex:1 0 170px}.proj input{flex:1;width:0}#count{width:100%}#count:empty{display:none}.go{width:100%;min-height:50px}.tip{flex-direction:column;align-items:stretch;gap:14px}.route .meta{margin-left:0;width:100%}.rows li{flex-wrap:wrap}.acts{margin-left:auto}
.gate{display:block}.scene{min-height:0;padding-top:18px;padding-bottom:22px;gap:10px}.scene .brand,.scene>p{margin-left:20px}.scene>p{display:none}.lines{max-height:210px}.gate main{padding:28px 20px 48px}}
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
    $("send").addEventListener("submit", () => setTimeout(() => ($("send").querySelector("button.go").disabled = true)));
    addEventListener("pageshow", () => ($("send").querySelector("button.go").disabled = false));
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
