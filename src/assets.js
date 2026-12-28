// CSS dan JS halaman web, disajikan sebagai file terpisah supaya CSP bisa melarang inline script.

export const CSS = `@font-face{font-family:Inter;src:url(/inter.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{color-scheme:light dark;--bg:#fff;--side:#f7f8f7;--ink:#18201d;--dim:#626b67;--line:#e4e7e5;--hover:#eff1f0;--on:#e5e9e7;--mine:#e4f4ea;--acc:#137a4b;--btn:#18201d;--btnfg:#fff;--warn:#a33a1d;--warnbg:#fdeee8}
@media(prefers-color-scheme:dark){:root{--bg:#161817;--side:#1c1f1d;--ink:#e9ecea;--dim:#9ca5a0;--line:#2c312e;--hover:#242826;--on:#2d3330;--mine:#1d3a2a;--acc:#6fcf9b;--btn:#e9ecea;--btnfg:#161817;--warn:#f5a48c;--warnbg:#3a231c}}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 Inter,system-ui,sans-serif;-webkit-text-size-adjust:100%}
h1{font-size:1.6rem;line-height:1.25;letter-spacing:-.015em;font-weight:650;margin:0 0 10px;overflow-wrap:anywhere;text-wrap:balance}h2{font-size:1rem;font-weight:650;margin:0 0 6px}p{margin:0 0 14px}a{color:var(--acc)}small{display:block;font-size:.87rem;font-weight:400;color:var(--dim)}.dim,.lead{color:var(--dim)}time{color:var(--dim);white-space:nowrap}
svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.brand{display:inline-flex;align-items:center;gap:9px;font-weight:700;font-size:1.1rem;color:inherit;text-decoration:none}.logo{width:22px;height:22px;stroke-width:3.4;color:var(--acc)}
label{display:block;font-weight:550;margin:0 0 16px}label small{margin-top:6px}input,textarea{display:block;width:100%;font:inherit;font-size:16px;font-weight:400;color:inherit;background:var(--bg);border:1px solid #a9b1ad;border-radius:8px;padding:10px 12px;margin-top:6px}input::placeholder,textarea::placeholder{color:var(--dim);opacity:1}input:focus{outline:2px solid var(--acc);outline-offset:-1px}
label.check{display:flex;gap:12px;font-weight:400}label.check input{width:18px;height:18px;margin:3px 0 0;flex:none;accent-color:var(--acc)}
button,.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;font:inherit;font-weight:580;padding:7px 16px;border:1px solid var(--btn);border-radius:8px;background:var(--btn);color:var(--btnfg);cursor:pointer;text-decoration:none;white-space:nowrap}button:hover,.btn:hover{opacity:.86}button[disabled]{opacity:.5;cursor:progress}.wide{width:100%;min-height:46px}
.quiet,.danger{background:none;color:var(--ink);border-color:var(--line)}.quiet:hover,.danger:hover{background:var(--hover);opacity:1}.danger{color:var(--warn);border-color:currentColor}.link{background:none;border:0;padding:7px 8px;color:var(--dim);font-weight:450}.link:hover{color:var(--ink);opacity:1}.copied{color:var(--acc)!important}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}
pre,code{font:.87rem/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow-wrap:anywhere}pre{background:var(--side);border:1px solid var(--line);border-radius:8px;padding:12px 14px;margin:0 0 14px;white-space:pre-wrap}
.copyrow{display:flex;gap:8px;margin:8px 0 12px}.copyrow code,.url{flex:1;display:block;background:var(--side);border:1px solid var(--line);border-radius:8px;padding:9px 12px}
.msg{border-radius:8px;padding:10px 14px;margin:0 0 16px}.err{background:var(--warnbg);color:var(--warn)}.ok{background:var(--mine)}
summary{cursor:pointer;font-weight:550}.help{color:var(--dim);margin:20px 0}.help summary{padding:6px 0}
.guide details{border-bottom:1px solid var(--line)}.guide summary{list-style:none;display:flex;justify-content:space-between;padding:12px 0}.guide summary::-webkit-details-marker{display:none}.guide summary::after{content:"+";font-size:1.2rem;line-height:1.2;font-weight:400;color:var(--dim)}.guide [open]>summary::after{content:"\\2013"}.guide ol{padding-left:20px;margin:0 0 14px}.guide li{margin-bottom:6px}.guide form{margin:0 0 16px}.guide+.dim{margin:14px 0 0}

.app{display:grid;grid-template-columns:300px minmax(0,1fr);height:100dvh;overflow:hidden}
.side{background:var(--side);border-right:1px solid var(--line);display:flex;flex-direction:column;overflow:hidden}.side header{display:flex;align-items:center;gap:2px;height:52px;padding:0 10px 0 18px;flex:none}.side .brand{margin-right:auto}
.side footer{flex:none;padding:8px;border-top:1px solid var(--line)}.side footer a{display:flex;align-items:center;gap:12px;min-height:40px;padding:6px 12px;border-radius:8px;color:inherit;text-decoration:none}.side footer a:hover{background:var(--hover)}.side footer a[aria-current]{background:var(--on)}.side footer svg{color:var(--dim)}
#people{list-style:none;margin:0;padding:0 8px 8px;overflow-y:auto;flex:1}.none{color:var(--dim);padding:8px 10px}
.chat{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;color:inherit;text-decoration:none}.chat:hover{background:var(--hover)}.chat[aria-current]{background:var(--on)}
.av{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;flex:none;background:var(--on);font-weight:600}.chat[aria-current] .av{background:var(--bg)}
.body{flex:1}.top,.last{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.top strong{font-weight:580;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.top time{font-size:.8rem}.last{color:var(--dim);font-size:.9rem;align-items:center}.last>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.last b{background:var(--acc);color:var(--bg);font-size:.75rem;line-height:1;font-weight:650;border-radius:10px;padding:4px 7px;flex:none}.new .last,.new .top time{color:var(--ink)}.new .top strong{font-weight:700}
.ask{border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:12px 14px;margin:2px 2px 8px;display:flex;flex-wrap:wrap;gap:8px}.ask p{width:100%;margin:0}
.app>main{display:flex;flex-direction:column;overflow:hidden}.bar{display:flex;align-items:center;gap:10px;height:52px;padding:0 16px;border-bottom:1px solid var(--line);flex:none}.bar h1{font-size:1.06rem;margin:0;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bar .av{width:32px;height:32px}.acts{margin-left:auto;display:flex;gap:8px;align-items:center}
.back{display:none;place-items:center;width:36px;height:36px;margin-left:-8px;border-radius:8px;color:var(--ink)}.back:hover{background:var(--hover)}.back.show{display:grid}.back svg{width:20px;height:20px}.from{font-weight:580;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.from time{font-weight:400;font-size:.87rem;margin-left:10px}
.more summary{list-style:none;color:var(--dim);font-weight:450;padding:8px;font-size:.9rem}.more summary:hover{color:var(--ink)}.more summary::-webkit-details-marker{display:none}.more[open] summary{display:none}
.scroll{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column}
.thread{list-style:none;margin:0;padding:0;width:100%;display:flex;flex-direction:column;gap:8px}.thread:has(.hello){flex:1}.msgcard{align-self:flex-start;max-width:min(640px,80%)}.msgcard a{display:block;color:inherit;text-decoration:none;border:1px solid var(--line);border-radius:12px;padding:12px 16px 10px;background:var(--bg)}.msgcard a:hover{border-color:#a9b1ad}.mine{align-self:flex-end}.mine a{background:var(--mine);border-color:transparent}.msgcard strong{font-weight:620;overflow-wrap:anywhere}
.snip{color:var(--dim);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;margin-top:2px}.mine .snip{color:inherit;opacity:.8}.meta{display:flex;justify-content:flex-end;align-items:center;gap:5px;font-size:.78rem;line-height:1;color:var(--dim);margin-top:5px}.tick{display:inline-flex}.fresh{width:8px;height:8px;border-radius:50%;background:var(--acc)}.tick svg{width:17px;height:17px;stroke-width:2.2}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.fresh,.seen{color:var(--acc)}.held,.hold strong{color:var(--warn)}.hold a{background:var(--warnbg);border-color:transparent}
.hello{margin:auto;max-width:44ch;text-align:center;color:var(--dim)}.hello strong{display:block;color:var(--ink);font-size:1.15rem;font-weight:620;margin-bottom:6px}.done{width:100%;margin:8px 0 0;text-align:right;font-size:.9rem;color:var(--acc);font-weight:550}.done.warn{color:var(--warn)}
#send{flex:none;padding:0 16px 16px;width:100%}.box{border:1px solid #a9b1ad;border-radius:12px;background:var(--bg)}.box:focus-within{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}.over .box{border-color:var(--acc);background:var(--mine)}.box textarea{border:0;background:none;margin:0;padding:13px 16px 4px;resize:none;field-sizing:content;min-height:62px;max-height:38vh}.box textarea:focus{outline:0}
.tools{display:flex;align-items:center;gap:2px;padding:4px 8px 8px}.filebtn{display:inline-flex;align-items:center;gap:7px;min-height:38px;margin:0;padding:6px 10px;border-radius:8px;position:relative;cursor:pointer;white-space:nowrap}.filebtn:hover{background:var(--hover)}.filebtn input{position:absolute;inset:0;margin:0;padding:0;opacity:0;cursor:pointer}.filebtn:focus-within{outline:2px solid var(--acc)}#count{margin-left:auto;padding:0 12px;color:var(--dim);font-size:.85rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#count.over-limit{color:var(--warn);font-weight:600}.go{background:var(--acc);border-color:var(--acc);color:var(--bg)}
.replying{display:flex;gap:6px;margin:0;padding:0 4px 8px;color:var(--dim)}.replying strong{color:var(--ink);font-weight:580;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.replying a{margin-left:auto}
.start{margin:auto;max-width:440px;padding:24px;text-align:center}.start p{color:var(--dim);font-size:1.05rem;margin-bottom:22px}.start button{min-height:46px;padding-inline:22px}.start .next{font-size:.95rem;margin:22px 0 0}
.first header{display:flex;align-items:center;gap:24px;height:52px;padding:0 24px;border-bottom:1px solid var(--line)}.first header .brand{margin-right:auto}.first header a:not(.brand){color:var(--ink);text-decoration:none}.first header a:not(.brand):hover{text-decoration:underline}
#first{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);min-height:calc(100dvh - 52px)}.steps{padding:28px 24px;width:100%}.steps h1{margin-bottom:20px}.steps section{margin-bottom:26px}.steps h2{font-size:1.12rem}.steps section>p{color:var(--dim)}
.demo{background:var(--side);border-left:1px solid var(--line);padding:28px 24px}.demo h2{margin-bottom:16px}.demo .thread{margin:0 0 16px}.msgcard>div{border:1px solid var(--line);border-radius:12px;padding:12px 16px 10px;background:var(--bg)}.mine>div{background:var(--mine);border-color:transparent}.say{border-left:2px solid var(--acc);padding-left:16px;margin-bottom:18px}.say p{font-size:1.2rem;font-weight:550;margin:2px 0 0}
.sect{display:flex;align-items:baseline;justify-content:space-between;padding:12px 10px 4px}.sect h2{margin:0;font-size:.84rem;font-weight:580;color:var(--dim)}.sect a{font-size:.84rem;color:var(--dim);text-decoration:none}.sect a:hover,.sect a[aria-current]{color:var(--ink);text-decoration:underline}.chat>b{background:var(--acc);color:var(--bg);font-size:.75rem;line-height:1;font-weight:650;border-radius:10px;padding:4px 7px;flex:none}#people .none{font-size:.9rem;padding:4px 10px}
.none a{color:inherit;text-decoration:none}.none a:hover,.none a[aria-current]{color:var(--ink);text-decoration:underline}.from a{color:inherit;text-decoration-color:var(--line);text-underline-offset:3px}.bar>time{font-size:.87rem}a.link{display:inline-flex;align-items:center;min-height:40px;font-size:.9rem;text-decoration:none;white-space:nowrap}
fieldset{border:0;padding:0;margin:0 0 18px}legend{padding:0;font-weight:550}.picks{border-top:1px solid var(--line);margin-top:8px}.picks label{display:flex;align-items:center;gap:12px;font-weight:400;margin:0;padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer}.picks input{width:18px;height:18px;margin:0;flex:none;accent-color:var(--acc)}
.bar.proj{border:0;height:58px;padding:0 24px}.proj h1{font-size:1.3rem;font-weight:680;letter-spacing:-.015em}.proj h1+a{flex:none;color:var(--dim);font-size:.9rem;white-space:nowrap;text-decoration-color:var(--line);text-underline-offset:3px;margin-top:4px}.proj h1+a:hover{color:var(--ink)}
.tabs{display:flex;gap:24px;flex:none;border-bottom:1px solid var(--line);padding:0 24px;overflow-x:auto;scrollbar-width:none}.tabs a{padding:6px 0 10px;border-bottom:2px solid transparent;color:var(--dim);text-decoration:none;white-space:nowrap}.tabs a:hover{color:var(--ink)}.tabs a[aria-current]{color:var(--ink);font-weight:580;border-color:var(--acc)}
.ws{width:100%;max-width:1240px;padding:12px 8px 36px}.brief{display:grid;grid-template-columns:minmax(0,2fr) minmax(240px,1fr);gap:0 52px;align-items:start}.brief section+section{margin-top:38px}.ws h2{font-size:1.18rem;letter-spacing:-.01em;margin:0 0 10px}.ws h2 span{color:var(--dim);font-weight:450;margin-left:5px}
.lines{list-style:none;margin:0;padding:0}.lines li{display:flex;align-items:center;gap:18px;padding:13px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.lines a{color:inherit;text-decoration:none}.lines a:hover{text-decoration:underline}.lines small{margin-top:3px}.lines small a{text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}.lines .t{display:block;font-size:1.06rem;line-height:1.45;font-weight:600}.lines .said{font-weight:500}.lines form,.lines .btn,.lines .link{flex:none}.lines .link{font-size:.9rem;padding-right:0}aside .lines .t{font-size:1rem;font-weight:560}.old .t{text-decoration:line-through;text-decoration-thickness:1px;color:var(--dim)}.blank{color:var(--dim);border-top:1px solid var(--line);padding-top:13px;max-width:70ch}.more-of{margin:2px 0 0;padding-top:12px;border-top:1px solid var(--line)}.closed{flex:none;margin:0;padding:14px 24px;color:var(--dim);background:var(--side);border-bottom:1px solid var(--line)}
.ws .inrow{max-width:520px;margin:0 0 22px}.day{display:grid;grid-template-columns:150px minmax(0,1fr);border-top:1px solid var(--line)}.day h2{font-size:.94rem;font-weight:580;letter-spacing:0;margin:0;padding:14px 0;color:var(--dim)}.day .lines li:first-child{border:0}.day .at{align-self:flex-start;padding-top:3px;color:var(--dim);font-size:.87rem;font-variant-numeric:tabular-nums}.log li{padding:8px 0;border:0}.log .t{font-size:1rem;font-weight:400}.log .t a{font-weight:580}.older{display:flex;gap:20px;margin:0;padding-top:16px;border-top:1px solid var(--line)}
.feed{gap:0;max-width:1240px;padding:0 8px}.feed .msgcard{align-self:stretch;max-width:none}.feed .msgcard+.msgcard{border-top:1px solid var(--line)}.feed .msgcard a{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 16px;border:0;border-radius:0;background:none;padding:13px 0}.feed .msgcard a>*{grid-column:1/-1}.feed .msgcard a>.who{grid-column:1;grid-row:1;font-size:.9rem;color:var(--dim);margin-bottom:2px}.feed .msgcard a>.meta{grid-column:2;grid-row:1;margin:0}.feed .msgcard strong{font-size:1.06rem;line-height:1.45}.feed .msgcard a:hover strong{text-decoration:underline}.feed .snip{color:var(--dim);opacity:1;max-width:90ch}.feed~.done{padding:0 8px}
.kinds{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 20px;margin:0;padding:0 8px 8px}.kinds label{margin:0;position:relative;font-weight:450;color:var(--dim);padding:4px 0;border-bottom:2px solid transparent;cursor:pointer}.kinds label:hover{color:var(--ink)}.kinds input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.kinds label:has(:checked){color:var(--ink);font-weight:580;border-color:var(--acc)}.kinds label:has(:focus-visible){outline:2px solid var(--acc);outline-offset:3px}.kinds span{color:var(--dim);font-size:.9rem;display:none}#send:has([value=question]:checked) .hq,#send:has([value=decision]:checked) .hd{display:inline}#send:has([value=question]:checked,[value=decision]:checked) :is(.filebtn,.tools .link){visibility:hidden}
.asked{color:var(--dim);margin:0 0 6px}.asked a{color:inherit;text-underline-offset:3px}.phone{display:none}
.card .seenby{margin-top:32px;padding-top:14px;border-top:1px solid var(--line);color:var(--dim);font-size:.9rem}.seenby h2{font-size:.9rem;font-weight:580}.seenby ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:2px 22px}.seenby time{margin-left:7px}.seenby p,.seenby li{margin:0}
@media(max-width:1080px){.brief{display:block}.brief aside{margin-top:38px}}@media(max-width:760px){.bar.proj,.tabs{padding-inline:16px}.bar.proj{height:52px}.proj h1{font-size:1.15rem}.tabs{gap:20px}.ws{padding:8px 4px 28px}.desk{display:none}.phone{display:block}.day{display:block}.day h2{padding:14px 0 0}.lines li{gap:12px}.feed{padding:0 4px}.closed{padding-inline:16px}}
.col,.card{width:100%;max-width:760px;padding:8px 8px 24px}.sep{margin-top:26px}.rows{list-style:none;margin:0;padding:0}.rows li{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}.inrow{display:flex;gap:8px;margin-top:6px}.inrow input{margin:0}.out{margin-top:24px}
.card{max-width:860px;overflow-wrap:anywhere}.sum{font-size:1.08rem;line-height:1.6}.card section{margin-top:18px}.card h2{margin-bottom:4px}.card ul{margin:0;padding-left:20px}.card li{margin-bottom:5px}.raw{white-space:pre-wrap}.file{display:flex;align-items:center;gap:8px;color:var(--dim);margin:-2px 0 18px;overflow-wrap:anywhere}.file a{margin-left:6px;flex:none}.file svg,.fname svg{flex:none}.fname{display:flex;align-items:center;gap:6px;font-size:.82rem;color:var(--dim);margin-bottom:3px;overflow-wrap:anywhere}.fname svg{width:15px;height:15px}
.tbl{overflow-x:auto;margin:0 0 18px;border:1px solid var(--line);border-radius:8px}table{border-collapse:collapse;width:100%;font-size:.94rem;line-height:1.5}th,td{text-align:left;vertical-align:top;padding:8px 12px;border-bottom:1px solid var(--line);overflow-wrap:break-word;min-width:72px}th{background:var(--side);font-weight:620}tbody tr:last-child td{border-bottom:0}td+td,th+th{border-left:1px solid var(--line)}.r{text-align:right;font-variant-numeric:tabular-nums}.c{text-align:center}
hr{border:0;border-top:1px solid var(--line);margin:26px 0}blockquote{margin:0 0 14px;padding:2px 0 2px 16px;border-left:3px solid var(--line);color:var(--dim)}
.long{display:grid;grid-template-columns:minmax(0,860px) minmax(170px,1fr);gap:32px;align-items:start;scroll-behavior:smooth}.toc{position:sticky;top:8px;max-height:calc(100dvh - 96px);overflow-y:auto;font-size:.88rem;padding:4px 0}.toc h2{font-size:.88rem;margin-bottom:6px}.toc a{display:block;color:var(--dim);text-decoration:none;padding:4px 0;line-height:1.4}.toc a:hover{color:var(--ink)}.toc .sub{padding-left:14px}
#files{list-style:none;display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:12px 12px 2px}#files li{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--side);border-radius:8px;padding:5px 4px 5px 12px;max-width:100%}#files li>*{flex:none}#files li>span{flex:0 1 auto;min-width:0}#files span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#files small{white-space:nowrap}#files button{min-height:32px;padding:0 9px;border:0;background:none;color:var(--dim);font-size:1.15rem}#files .bad{border-color:var(--warn);color:var(--warn)}
.detail{font-size:1rem;line-height:1.7}.detail li>ul,.detail li>ol{margin:5px 0 0}.detail [id]{scroll-margin-top:12px}.detail>:first-child{margin-top:0}.detail h2,.detail h3,.detail h4{font-size:1.02rem;margin:24px 0 6px}.detail h2{font-size:1.3rem;margin-top:30px}.detail h3{font-size:1.1rem}.detail p,.detail ul,.detail ol{margin:0 0 14px}.detail ol{padding-left:22px}.detail code{background:var(--hover);border-radius:4px;padding:1px 5px}
dl{margin:0}dl div{padding:7px 0;border-bottom:1px solid var(--line)}dd{margin:0;color:var(--dim);font:.84rem/1.6 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere}.guess h2{color:var(--warn)}.note{color:var(--dim);margin-top:26px}.held-box{background:var(--warnbg);border-radius:12px;padding:20px 22px 6px;margin-bottom:26px}.held-box h1{font-size:1.3rem;color:var(--warn)}.held-box .quiet{border-color:currentColor}
.gate main,.solo main{max-width:400px;margin:0 auto;padding:15vh 20px 48px}.solo main{max-width:560px;padding-top:7vh}.gate .brand,.solo .brand{margin-bottom:34px}.gate form{margin-top:22px}.token{border:1px solid var(--line);background:var(--side);border-radius:12px;padding:18px 20px 8px;margin:0 0 30px}.token code{background:var(--bg)}.solo .wide{margin-top:28px}.plain{list-style:none;padding:0;margin:0 0 20px}.plain li{padding:9px 0;border-bottom:1px solid var(--line)}
@media(max-width:1180px){.long{display:flex;flex-direction:column;gap:0}.toc{position:static;order:-1;width:100%;max-width:860px;max-height:148px;border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin-bottom:14px;flex:none}}@media(max-width:860px){#first{display:block}.demo{border:0;border-top:1px solid var(--line)}.steps{margin:0 auto}.first header{gap:16px;padding:0 18px;font-size:.9rem}}@media(max-width:760px){.app{display:block}.app>main,.side{height:100dvh}.on-list>main,.on-main>.side{display:none}.side{border:0;background:var(--bg)}.chat[aria-current]:not(:hover){background:none}.chat[aria-current] .av{background:var(--on)}.side footer a{min-height:46px}.back{display:grid}.bar{padding:0 14px}.scroll{padding:12px}#send{padding:0 10px 10px}.msgcard{max-width:90%}.col,.card{padding:4px 4px 24px}.tools .link{font-size:0;gap:0}.tools .link::after{content:"Perintah AI";font-size:.95rem;margin-left:6px}.tools .copied::after{content:"Tersalin"}button,.btn,.filebtn{min-height:44px}}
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
    const drop = document.querySelector("main");
    const count = $("count");
    const max = Number(count.dataset.max);
    const show = (note) => {
      const n = text.value.length;
      count.classList.toggle("over-limit", n > max);
      count.textContent = note || (n ? n.toLocaleString("id-ID") + (n > max ? " dari maks " + max.toLocaleString("id-ID") : "") + " karakter" : "");
    };
    // File tampil sebagai lampiran, bukan ditumpahkan ke kotak teks.
    const list = $("files");
    const picked = [];
    const draw = () => {
      list.hidden = !picked.length;
      text.required = !picked.length;
      list.replaceChildren(
        ...picked.map((f, i) => {
          const li = document.createElement("li");
          const name = document.createElement("span");
          const size = document.createElement("small");
          const del = document.createElement("button");
          name.textContent = f.name;
          size.textContent = f.text.length > max ? "terlalu panjang" : f.text.length.toLocaleString("id-ID") + " karakter";
          if (f.text.length > max) li.className = "bad";
          del.type = "button";
          del.textContent = "×";
          del.setAttribute("aria-label", "Hapus " + f.name);
          del.onclick = () => {
            picked.splice(i, 1);
            draw();
          };
          li.append(name, size, del);
          for (const [k, v] of [["fname", f.name], ["ftext", f.text]]) {
            const input = document.createElement("textarea");
            input.name = k;
            input.value = v;
            input.hidden = true;
            li.append(input);
          }
          return li;
        })
      );
    };
    const load = async (files) => {
      let note = "";
      for (const file of files) {
        if (!/\\.(md|markdown|txt)$/i.test(file.name)) note = "Hanya file .md atau .txt";
        else if (picked.length >= 10) note = "Maksimal 10 file";
        else if (file.size > max * 4) note = file.name + " terlalu besar";
        else if (!picked.some((f) => f.name === file.name)) picked.push({ name: file.name, text: await file.text() });
      }
      draw();
      show(note);
      $("file").value = "";
    };
    document.querySelector(".filebtn").hidden = false;
    $("file").addEventListener("change", (e) => load([...e.target.files]));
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
      load([...e.dataTransfer.files]);
    });
    text.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("send").requestSubmit();
    });
    // Cegah kiriman ganda saat koneksi lambat.
    $("send").addEventListener("submit", () => setTimeout(() => ($("send").querySelector("button.go").disabled = true)));
    addEventListener("pageshow", () => ($("send").querySelector("button.go").disabled = false));
    show();
  }

  // Jam setempat: hari ini "14.05", kemarin "Kemarin", selebihnya tanggal.
  const clock = (root) => {
    for (const t of root.querySelectorAll("time[datetime]")) {
      const d = new Date(t.dateTime);
      if (isNaN(d)) continue;
      const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
      const days = Math.round((day(new Date()) - day(d)) / 864e5);
      const hour = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      const date = days === 1 ? "Kemarin" : d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: days > 300 ? "numeric" : undefined });
      t.textContent = days < 1 ? hour : t.closest("#people") ? date : date + ", " + hour;
      t.title = d.toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" });
    }
  };
  clock(document);

  // Percakapan selalu mulai dari yang terbaru, dan kiriman baru muncul tanpa muat ulang.
  const thread = $("thread");
  const scroll = $("scroll");
  const first = $("first");
  if (thread) scroll.scrollTop = scroll.scrollHeight;
  if (thread || first || $("people")) {
    const here = thread ? "/app?t=" + encodeURIComponent(document.querySelector("#send [name=to]").value) : first ? "/app" : location.href;
    const swap = (id, next) => {
      const a = $(id);
      const b = next.getElementById(id);
      if (!a || !b || a.innerHTML === b.innerHTML) return;
      // Fokus keyboard dikembalikan ke tautan yang sama. Tombol yang sedang dipakai jangan diganggu.
      const at = a.contains(document.activeElement) ? document.activeElement : null;
      const href = at && at.getAttribute("href");
      if (at && !href) return;
      a.replaceChildren(...b.childNodes);
      if (href) [...a.querySelectorAll("a")].find((x) => x.getAttribute("href") === href)?.focus({ preventScroll: true });
    };
    let busy = false;
    let again = false;
    const refresh = async () => {
      if (busy) return void (again = true);
      busy = true;
      try {
        const res = await fetch(here, { redirect: "error" });
        if (res.ok) {
          const next = new DOMParser().parseFromString(await res.text(), "text/html");
          clock(next);
          if (first) {
            const asks = (root) => root.querySelectorAll(".ask").length;
            if (next.getElementById("thread") || asks(next) > asks(document)) location.href = "/app";
          } else {
            document.title = next.title;
            const bottom = thread && scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 80;
            swap("people", next);
            if (thread) swap("thread", next);
            if (bottom) scroll.scrollTop = scroll.scrollHeight;
          }
        }
      } catch {}
      busy = false;
      if (again) {
        again = false;
        refresh();
      }
    };

    // Server mendorong sinyal lewat WebSocket. Kalau putus, sambung lagi dan ambil yang terlewat.
    let ws = null;
    let tries = 0;
    let timer = 0;
    let alive = true;
    const connect = () => {
      clearTimeout(timer);
      if (ws) return;
      const s = (ws = new WebSocket(location.origin.replace(/^http/, "ws") + "/app/live"));
      s.onopen = () => {
        tries = 0;
        alive = true;
        refresh();
      };
      s.onmessage = (e) => {
        alive = true;
        if (e.data === "new") refresh();
      };
      s.onclose = () => {
        if (ws !== s) return;
        ws = null;
        timer = setTimeout(connect, Math.min(30000, 1000 * 2 ** tries++) * (0.7 + Math.random() * 0.6));
      };
    };
    const drop = () => {
      const s = ws;
      ws = null;
      clearTimeout(timer);
      if (s) s.close();
    };
    setInterval(() => {
      if (!ws) return document.hidden ? undefined : refresh();
      if (ws.readyState !== 1) return;
      // Tidak ada balasan sejak ping terakhir: sambungannya mati diam-diam.
      if (!alive) {
        drop();
        return connect();
      }
      alive = false;
      ws.send("ping");
    }, 25000);
    document.addEventListener("visibilitychange", () => document.hidden || ws || connect());
    addEventListener("online", () => {
      drop();
      connect();
    });
    addEventListener("pagehide", drop);
    addEventListener("pageshow", (e) => e.persisted && connect());
    connect();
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
