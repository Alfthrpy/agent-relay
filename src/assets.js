// CSS dan JS halaman web, disajikan sebagai file terpisah supaya CSP bisa melarang inline script.

export const CSS = `@font-face{font-family:Inter;src:url(/inter.woff2) format("woff2");font-weight:100 900;font-display:swap}
:root{--kep:#0f6b41;--tan:#c06a12;--dok:#4a6cc4;--jaw:#8d9691;color-scheme:light dark;--bg:#fff;--side:#f7f8f7;--ink:#18201d;--dim:#626b67;--line:#e4e7e5;--hover:#eff1f0;--on:#e5e9e7;--mine:#e4f4ea;--acc:#137a4b;--btn:#18201d;--btnfg:#fff;--warn:#a33a1d;--warnbg:#fdeee8}
@media(prefers-color-scheme:dark){:root{--kep:#3fa574;--tan:#d9822b;--dok:#6f90e0;--jaw:#7d8782;--bg:#161817;--side:#1c1f1d;--ink:#e9ecea;--dim:#9ca5a0;--line:#2c312e;--hover:#242826;--on:#2d3330;--mine:#1d3a2a;--acc:#6fcf9b;--btn:#e9ecea;--btnfg:#161817;--warn:#f5a48c;--warnbg:#3a231c}}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}html,body{height:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 Inter,system-ui,sans-serif;-webkit-text-size-adjust:100%}
h1{font-size:1.6rem;line-height:1.25;letter-spacing:-.015em;font-weight:650;margin:0 0 10px;overflow-wrap:anywhere;text-wrap:balance}h2{font-size:1rem;font-weight:650;margin:0 0 6px}p{margin:0 0 14px}a{color:var(--acc)}small{display:block;font-size:.87rem;font-weight:400;color:var(--dim)}.dim,.lead{color:var(--dim)}time{color:var(--dim);white-space:nowrap}
svg:not([height]){width:18px;height:18px}svg{flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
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
.chat{display:flex;gap:10px;align-items:center;min-height:44px;padding:5px 10px;border-radius:8px;color:inherit;text-decoration:none}.chat:hover{background:var(--hover)}.chat[aria-current]{background:var(--on)}
.chat strong{display:block;font-weight:560;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.new strong{font-weight:700}.chat small{font-size:.84rem;line-height:1.35}.chat>svg{color:var(--dim);margin:0 2px 0 5px}.av{display:grid;place-items:center;width:28px;height:28px;font-size:.85rem;border-radius:50%;flex:none;background:var(--on);font-weight:600}.chat[aria-current] .av{background:var(--bg)}
.body{flex:1}
.ask{border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:12px 14px;margin:2px 2px 8px;display:flex;flex-wrap:wrap;gap:8px}.ask p{width:100%;margin:0}
.app>main{display:flex;flex-direction:column;overflow:hidden}.bar{display:flex;align-items:center;gap:10px;height:52px;padding:0 16px;border-bottom:1px solid var(--line);flex:none}.bar h1{font-size:1.06rem;margin:0;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bar .av{width:32px;height:32px}.acts{margin-left:auto;display:flex;gap:8px;align-items:center}
.back{display:none;place-items:center;width:36px;height:36px;margin-left:-8px;border-radius:8px;color:var(--ink)}.back:hover{background:var(--hover)}.back.show{display:grid}.back svg{width:20px;height:20px}.from{font-weight:580;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.from time{font-weight:400;font-size:.87rem;margin-left:10px}
.more summary{list-style:none;color:var(--dim);font-weight:450;padding:8px;font-size:.9rem}.more summary:hover{color:var(--ink)}.more summary::-webkit-details-marker{display:none}.more[open] summary{display:none}
.scroll{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column}
.tick{display:inline-flex;color:var(--dim)}.tick svg{width:18px;height:18px;stroke-width:2.2}.tick.seen{color:var(--acc)}.fresh{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--acc);margin-left:9px;vertical-align:.12em}.held,.hold .t,.hold .ic{color:var(--warn)}.wait{color:var(--dim);font-size:.9rem;white-space:nowrap}
.busy body::before{content:"";position:fixed;inset:0 0 auto;height:2px;background:var(--acc);z-index:9;animation:go 1.2s ease-in-out infinite}@keyframes go{from{transform:translateX(-100%)}to{transform:translateX(100%)}}main:focus{outline:0}
.dest{font-size:1.12rem;margin:0 0 18px}.replying{border-left:3px solid var(--line);padding:2px 0 2px 14px;margin:0 0 20px;color:var(--dim)}.replying strong a{color:inherit;text-decoration-color:var(--line);text-underline-offset:3px}.replying strong{display:block;color:var(--ink);font-weight:580;font-size:1.06rem;overflow-wrap:anywhere}
.box{border:1px solid #a9b1ad;border-radius:10px;background:var(--bg);margin-bottom:16px}.box:focus-within{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}.over .box{border-color:var(--acc);background:var(--mine)}.box textarea{border:0;background:none;margin:0;padding:14px 16px 4px;resize:none;min-height:180px;overflow-y:auto}.box textarea:focus{outline:0}#send>.go{min-width:140px}#send .help{margin-top:28px}#send .help ol{padding-left:20px}#send .help li{margin-bottom:12px}#send .help button{margin-top:8px}
.tools{display:flex;align-items:center;padding:4px 8px 8px}.filebtn{display:inline-flex;align-items:center;gap:7px;min-height:38px;margin:0;padding:6px 10px;border-radius:8px;position:relative;cursor:pointer;white-space:nowrap}.filebtn:hover{background:var(--hover)}.filebtn input{position:absolute;inset:0;margin:0;padding:0;opacity:0;cursor:pointer}.filebtn:focus-within{outline:2px solid var(--acc)}#count{margin-left:auto;padding:0 8px;color:var(--dim);font-size:.85rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#count.over-limit{color:var(--warn);font-weight:600}.go{background:var(--acc);border-color:var(--acc);color:var(--bg)}
.start{margin:auto;max-width:440px;padding:24px;text-align:center}.start p{color:var(--dim);font-size:1.05rem;margin-bottom:22px}.start button{min-height:46px;padding-inline:22px}.start .next{font-size:.95rem;margin:22px 0 0}
.first header{display:flex;align-items:center;gap:24px;height:52px;padding:0 24px;border-bottom:1px solid var(--line)}.first header .brand{margin-right:auto}.first header a:not(.brand){color:var(--ink);text-decoration:none}.first header a:not(.brand):hover{text-decoration:underline}
#first{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);min-height:calc(100dvh - 52px)}.steps{padding:28px 24px;width:100%}.steps h1{margin-bottom:20px}.steps section{margin-bottom:26px}.steps h2{font-size:1.12rem}.steps section>p{color:var(--dim)}
.demo{background:var(--side);border-left:1px solid var(--line);padding:28px 24px}.demo h2{margin-bottom:16px}.say{border-left:2px solid var(--acc);padding-left:16px;margin-bottom:18px}.say p{font-size:1.2rem;font-weight:550;margin:2px 0 0}
.sect{display:flex;align-items:baseline;justify-content:space-between;padding:12px 10px 4px}.sect h2{margin:0;font-size:.84rem;font-weight:580;color:var(--dim)}.sect a{font-size:.84rem;color:var(--dim);text-decoration:none}.sect a:hover,.sect a[aria-current]{color:var(--ink);text-decoration:underline}.chat>b{background:var(--acc);color:var(--bg);font-size:.75rem;line-height:1;font-weight:650;border-radius:10px;padding:4px 7px;flex:none}#people .none{font-size:.9rem;padding:4px 10px}
.none a{color:inherit;text-decoration:none}.none a:hover,.none a[aria-current]{color:var(--ink);text-decoration:underline}.from a{color:inherit;text-decoration-color:var(--line);text-underline-offset:3px}.bar>time{font-size:.87rem}.acts{flex:none}a.link{display:inline-flex;align-items:center;min-height:40px;font-size:.9rem;text-decoration:none;white-space:nowrap}
fieldset{border:0;padding:0;margin:0 0 18px}legend{padding:0;font-weight:550}.picks{border-top:1px solid var(--line);margin-top:8px}.picks label{display:flex;align-items:center;gap:12px;font-weight:400;margin:0;padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer}.picks input{width:18px;height:18px;margin:0;flex:none;accent-color:var(--acc)}
.bar.proj{border:0;height:58px;padding:0 24px}.proj h1{font-size:1.3rem;font-weight:680;letter-spacing:-.015em}.proj h1+a{flex:none;color:var(--dim);font-size:.9rem;white-space:nowrap;text-decoration-color:var(--line);text-underline-offset:3px;margin-top:4px}.proj h1+a:hover{color:var(--ink)}
.tabs{display:flex;gap:24px;flex:none;border-bottom:1px solid var(--line);padding:0 24px;overflow-x:auto;scrollbar-width:none;scroll-padding-inline:24px}.tabs a{flex:none;padding:6px 0 10px;border-bottom:2px solid transparent;color:var(--dim);text-decoration:none;white-space:nowrap}.tabs a:hover{color:var(--ink)}.tabs a[aria-current]{scroll-initial-target:nearest;color:var(--ink);font-weight:580;border-color:var(--acc)}
.ws{width:100%;max-width:1240px;padding:12px 8px 36px}.brief{display:grid;grid-template-columns:minmax(0,1fr) minmax(270px,350px);gap:0 44px;align-items:start}.brief section+section{margin-top:38px}.ws h2{font-size:1.18rem;letter-spacing:-.01em;margin:0 0 10px}.ws h2 span{color:var(--dim);font-weight:450;margin-left:5px}
.lines{list-style:none;margin:0;padding:0}.lines li{display:flex;align-items:center;gap:18px;padding:13px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.lines a{color:inherit;text-decoration:none}.lines a:hover{text-decoration:underline}.lines small{margin-top:3px}.lines small a{text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}.lines .t{display:block;font-size:1.06rem;line-height:1.45;font-weight:600}.lines form,.lines .btn,.lines .link{flex:none}.lines .link{font-size:.9rem;padding-right:0;color:var(--dim)}.lines .link:hover{color:var(--ink)}.old .t{text-decoration:line-through;text-decoration-thickness:1px;color:var(--dim)}.blank{color:var(--dim);border-top:1px solid var(--line);padding-top:13px;max-width:70ch}.more-of{margin:2px 0 0;padding-top:12px;border-top:1px solid var(--line)}.closed{flex:none;margin:0;padding:14px 24px;color:var(--dim);background:var(--side);border-bottom:1px solid var(--line)}
.sieve{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 20px}.sieve input[type=search]{flex:1 1 240px;max-width:380px;margin:0}select{appearance:none;font:inherit;color:inherit;max-width:220px;min-height:42px;padding:8px 34px 8px 12px;border:1px solid #a9b1ad;border-radius:8px;text-overflow:ellipsis;cursor:pointer;background:var(--bg) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23808a85' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") right 10px center/16px no-repeat}select.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc);font-weight:560}.sieve .link{margin-left:auto;color:var(--dim)}.sieve .link:hover{color:var(--ink)}.sh .sieve{margin:0 0 8px}.sh .sieve select{min-height:36px;padding-block:5px;font-size:.9rem;max-width:170px}
.nums{display:flex;gap:12px 34px;margin:0 0 30px}.nums a{color:inherit;text-decoration:none}.nums strong{display:block;font-size:2.1rem;line-height:1.15;font-weight:660;letter-spacing:-.02em}.nums span{display:flex;align-items:center;gap:7px;color:var(--dim)}.nums a:hover span{color:var(--ink);text-decoration:underline;text-underline-offset:3px}
.sw{width:11px;height:11px;border-radius:3px;flex:none}.sw.kep{background:var(--kep)}.sw.tan{background:var(--tan)}.sw.dok{background:var(--dok)}.sw.jaw{background:var(--jaw)}svg .kep{fill:var(--kep)}svg .tan{fill:var(--tan)}svg .dok{fill:var(--dok)}svg .jaw{fill:var(--jaw)}
.topic{border-top:1px solid var(--line)}.topic summary{display:grid;grid-template-columns:minmax(0,170px) minmax(0,1fr) 12px;gap:16px;align-items:center;padding:11px 4px 11px 0;cursor:pointer;list-style:none}.topic summary::-webkit-details-marker{display:none}.topic summary::after{content:"";width:8px;height:8px;border:solid var(--dim);border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}.topic[open] summary::after{transform:translateY(2px) rotate(225deg)}.topic summary:hover{background:var(--hover)}.topic summary strong{font-weight:600;overflow-wrap:anywhere}.stack{width:100%;display:block}.stack rect{stroke:var(--bg);stroke-width:2}.stack text{fill:#fff;stroke:none;font-size:12.5px;font-weight:650;text-anchor:middle}
.parts,.legend{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0 0 6px;font-size:.92rem}.parts a,.legend span{display:flex;align-items:center;gap:7px;color:var(--dim);text-decoration-color:var(--line);text-underline-offset:3px}.parts a:hover{color:var(--ink)}.legend .sw{border-radius:50%}.topic ul{list-style:none;margin:0;padding:0 0 12px}.topic li{display:flex;justify-content:space-between;gap:18px;padding:6px 0;overflow-wrap:anywhere}.topic li a{color:inherit;text-decoration:none;font-weight:550}.topic li a:hover{text-decoration:underline}.topic li small{flex:none;margin:0}
.flow{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px}.flow ul{list-style:none;margin:0;padding:0}.flow li{height:44px;display:flex;align-items:center;font-weight:580;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.flow svg{width:100%;display:block;overflow:visible}.flow .grid{stroke:var(--line)}.flow .tie{stroke:var(--jaw);stroke-width:2;opacity:.55}.flow text{stroke:none;fill:var(--dim);font-size:12.5px}.flow circle{stroke:var(--bg);stroke-width:2}.flow .hit{fill:transparent;stroke:none}.flow a:hover circle:not(.hit),.flow a:focus-visible circle:not(.hit){stroke:var(--ink)}.flow a:focus{outline:0}
.asked{list-style:none;margin:0;padding:0}.asked>.q{padding:18px 0;border-top:1px solid var(--line)}.q{overflow-wrap:anywhere}.q>small{display:block}.q b{font-weight:650;color:var(--ink)}.q>strong{display:block;font-size:1.1rem;font-weight:620;line-height:1.4;margin-top:2px;max-width:70ch}.q>strong a{color:inherit;text-decoration:none}.q>strong a:hover{text-decoration:underline}.q ol,.toanswer{margin:8px 0 0;padding:0 0 0 22px;max-width:70ch}.q ol li,.toanswer li{padding:3px 0;line-height:1.5}.q>p{margin:8px 0 0;max-width:70ch}.q .tag{margin-top:8px}.asked{margin-bottom:26px}.sh+.waiting{margin-top:12px}.q .rest{display:inline-block;margin:4px 0 0 22px;color:var(--dim);font-size:.92rem}.toanswer{margin:-8px 0 20px}.do{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}.do form{margin:0}.do svg{width:17px;height:17px}#live>.do{margin:22px 0 0}
#send:not(:has([value=question]:checked)) .forin{display:none}.forin select{display:block;width:100%;margin-top:6px}
.toast{font:15px/1.5 Inter,system-ui,sans-serif;position:fixed;z-index:9;left:50%;bottom:24px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:10px 12px 10px 18px;border-radius:10px;background:var(--btn);color:var(--btnfg);box-shadow:0 6px 24px #0003;white-space:nowrap}.toast form{margin:0}.toast button{background:none;border:0;color:inherit;text-decoration:underline;text-underline-offset:3px;padding:4px 8px;min-height:36px}
.tabs b{color:var(--warn);font-weight:680;margin-left:6px}
.qa{border:1px solid var(--line);border-radius:12px;margin:0 0 16px;overflow:hidden}.qa header{background:var(--side);padding:13px 18px;border-bottom:1px solid var(--line)}.qa small{margin:0}.qa h3{font-size:1.1rem;font-weight:650;line-height:1.4;margin:2px 0 3px;overflow-wrap:anywhere}.qa a{color:inherit;text-decoration:none}.qa a:hover{text-decoration:underline}.qa small a{text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}.qa ul{list-style:none;margin:0;padding:0 18px}.qa li{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--line);line-height:1.5;overflow-wrap:anywhere}.qa li:first-child{border:0}.qa li>svg{color:var(--acc);margin-top:3px}.qa .old>svg{color:var(--dim)}.qa .t{display:block}.qa a.link{min-height:0;padding:0;line-height:1.65;font-size:.9rem;color:var(--dim)}.qa .rest{display:block;padding:10px 18px;border-top:1px solid var(--line);color:var(--dim);font-size:.92rem}.sh+.qa{margin-top:2px}
.waiting{list-style:none;margin:0 0 30px;padding:0;background:var(--warnbg);border-radius:12px}.waiting>li{padding:16px 18px}.waiting>li+li{border-top:1px solid var(--bg)}.waiting .do .quiet{border-color:currentColor}.waiting .q b{color:inherit}.waiting small,.waiting time{color:var(--warn)}.waiting strong{display:block;font-size:1.08rem;font-weight:620;line-height:1.4;overflow-wrap:anywhere}.waiting strong a{color:inherit;text-decoration:none}.waiting strong a:hover{text-decoration:underline}.waiting .btn{flex:none}.waiting+section{margin-top:0}section+.waiting{margin-top:30px}
.reply{display:flex;gap:8px;margin-top:8px!important}.reply svg{width:16px;height:16px;transform:scaleX(-1);margin-top:2px}.reply strong{display:block;font-weight:560;color:var(--ink);font-size:.98rem}.reply strong a{text-decoration:none!important}
.catin{max-width:320px;margin-bottom:18px}.catform .lines li>input{width:190px;flex:none;margin:0}.catform .save{position:sticky;bottom:-16px;background:var(--bg);margin:0;padding:14px 0 16px;border-top:1px solid var(--line)}.hand{border-left:2px solid var(--acc);padding-left:14px;margin:0 0 20px}.hand div{display:flex;align-items:center;gap:8px;font-weight:560}.hand .link{min-height:32px;padding:4px 8px}.day{display:grid;grid-template-columns:150px minmax(0,1fr);border-top:1px solid var(--line)}.day h2{font-size:.94rem;font-weight:580;letter-spacing:0;margin:0;padding:14px 0;color:var(--dim)}.day .lines li:first-child{border:0}.day .at{align-self:flex-start;padding-top:3px;color:var(--dim);font-size:.87rem;font-variant-numeric:tabular-nums}.log li{padding:8px 0;border:0}.log .t{font-size:1rem;font-weight:400}.log .t a{font-weight:580}.older{display:flex;gap:20px;margin:0;padding-top:16px;border-top:1px solid var(--line)}
.kinds{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:0 0 16px}.kinds label{margin:0;display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:12px 14px;font-weight:400;cursor:pointer}.kinds label:hover{background:var(--hover)}.kinds label:has(:checked){border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}.kinds input{width:18px;height:18px;margin:2px 0 0;padding:0;flex:none;accent-color:var(--acc)}.kinds strong{font-weight:600}.kinds small{margin-top:2px;line-height:1.4}#send:has([value=question]:checked,[value=decision]:checked) .filebtn{visibility:hidden}
.intro{max-width:74ch;margin:4px 0 30px;color:var(--dim);font-size:1.02rem}.intro strong{display:block;color:var(--ink);font-size:1.45rem;line-height:1.3;letter-spacing:-.015em;font-weight:680;margin-bottom:6px}
.sh{display:flex;align-items:baseline;justify-content:space-between;gap:16px}.sh a{flex:none;font-size:.9rem;color:var(--dim);text-decoration-color:var(--line);text-underline-offset:3px}.sh a:hover{color:var(--ink)}.ic{align-self:flex-start;color:var(--dim);padding-top:3px;line-height:0}.ic svg{width:19px;height:19px}.lines li:has(.ic){gap:14px}
.tell{background:var(--side);border:1px solid var(--line);border-radius:12px;padding:18px 20px 16px}.tell ul{list-style:none;margin:0;padding:0}.tell li{padding:10px 0;border-top:1px solid var(--line)}.tell li div{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-top:2px}.tell li span{font-weight:560;line-height:1.45;overflow-wrap:anywhere}.tell .link{min-height:28px;padding:3px 6px;margin-right:-6px;font-size:.85rem}.tell .dim{margin:0;padding-top:12px;border-top:1px solid var(--line);font-size:.87rem}.gem{padding:12px 0 14px;border-top:1px solid var(--line)}.gem button{width:100%;margin-top:8px;background:var(--bg)}.scroll>.msg{flex:none;margin:4px 8px 12px}#bar{flex:none}
.card .talk{margin-top:30px}.talk>h2{font-size:1.1rem}.talk>h2 span{color:var(--dim);font-weight:400}.card .talk ol{list-style:none;margin:10px 0 0;padding:0}.card .talk ol>li{border:1px solid var(--line);border-radius:12px;padding:13px 18px 15px;margin:0 0 12px}.talk header{display:flex;align-items:center;flex-wrap:wrap;gap:2px 8px;min-height:28px;font-size:.92rem;color:var(--dim)}.talk header strong{color:var(--ink);font-weight:620}.talk header .link{margin-left:auto;min-height:28px;padding:3px 8px}.talk h3{font-size:1.1rem;font-weight:620;line-height:1.45;margin:3px 0 4px}.talk h3 a{color:inherit;text-decoration:none}.talk h3 a:hover{text-decoration:underline}.talk li section{margin-top:12px}.talk li h2{font-size:.94rem}.talk li .sum{font-size:1rem;margin:0}.talk .file{margin:12px 0 0}.talk .held{color:var(--warn);margin:4px 0 0}
.card .seenby{margin-top:32px;padding-top:14px;border-top:1px solid var(--line);color:var(--dim);font-size:.9rem}.seenby h2{font-size:.9rem;font-weight:580}.card .seenby ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:2px 22px}.seenby time{margin-left:7px}.seenby p,.seenby li{margin:0}
@media(max-width:1080px){.brief{display:block}.brief aside{margin-top:34px;max-width:620px}}@media(max-width:760px){.nums{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.nums strong{font-size:1.7rem}.nums span{align-items:flex-start;line-height:1.3;font-size:.87rem}.nums .sw{margin-top:3px}.topic summary{grid-template-columns:minmax(0,1fr) 12px;gap:6px 14px}.stack{grid-row:2;grid-column:1/3}.flow{gap:8px}.flow li{max-width:74px;font-size:.87rem}.bar.proj,.tabs{padding-inline:16px}.bar.proj{height:52px}.proj h1{font-size:1.15rem}.tabs{gap:20px}.ws{padding:8px 4px 28px}.desk{display:none}.kinds{grid-template-columns:1fr}.sieve input[type=search]{flex-basis:100%;max-width:none}.sieve select{flex:1 1 40%;max-width:none}.sh:has(.sieve){display:block}.catform .lines li{flex-wrap:wrap}.catform .lines .body{flex:1 1 70%}.catform .lines li>input{width:calc(100% - 31px);margin-left:31px}.lines li:has(form){flex-wrap:wrap}.lines li:has(form) .body{flex:1 1 75%}.lines li:has(form) form:first-of-type{margin-left:31px}.waiting>li{padding:14px}.qa header,.qa ul,.qa .rest{padding-inline:14px}.intro strong{font-size:1.25rem}.day{display:block}.day h2{padding:14px 0 0}.lines li{gap:12px}.closed{padding-inline:16px}}
.col,.card{width:100%;max-width:760px;padding:8px 8px 24px}.sep{margin-top:26px}.rows{list-style:none;margin:0;padding:0}.rows li{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}.inrow{display:flex;gap:8px;margin-top:6px}.inrow input{margin:0}.out{margin-top:24px}
.card{max-width:860px;overflow-wrap:anywhere}.sum{font-size:1.08rem;line-height:1.6}.card section{margin-top:18px}.card h2{margin-bottom:4px}.card ul{margin:0;padding-left:20px}.card li{margin-bottom:5px}.raw{white-space:pre-wrap}.file{display:flex;align-items:center;gap:8px;color:var(--dim);margin:-2px 0 18px;overflow-wrap:anywhere}.file a{margin-left:6px;flex:none}.file svg,.fname svg{flex:none}.fname{display:flex;align-items:center;gap:6px;font-size:.82rem;color:var(--dim);margin-bottom:3px;overflow-wrap:anywhere}.fname svg{width:15px;height:15px}
.tbl{overflow-x:auto;margin:0 0 18px;border:1px solid var(--line);border-radius:8px}table{border-collapse:collapse;width:100%;font-size:.94rem;line-height:1.5}th,td{text-align:left;vertical-align:top;padding:8px 12px;border-bottom:1px solid var(--line);overflow-wrap:break-word;min-width:72px}th{background:var(--side);font-weight:620}tbody tr:last-child td{border-bottom:0}td+td,th+th{border-left:1px solid var(--line)}.r{text-align:right;font-variant-numeric:tabular-nums}.c{text-align:center}
hr{border:0;border-top:1px solid var(--line);margin:26px 0}blockquote{margin:0 0 14px;padding:2px 0 2px 16px;border-left:3px solid var(--line);color:var(--dim)}
.long{display:grid;grid-template-columns:minmax(0,860px) minmax(170px,1fr);gap:32px;align-items:start;scroll-behavior:smooth}.toc{position:sticky;top:8px;max-height:calc(100dvh - 96px);overflow-y:auto;font-size:.88rem;padding:4px 0}.toc h2{font-size:.88rem;margin-bottom:6px}.toc a{display:block;color:var(--dim);text-decoration:none;padding:4px 0;line-height:1.4}.toc a:hover{color:var(--ink)}.toc .sub{padding-left:14px}
#files{list-style:none;display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:12px 12px 2px}#files li{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--side);border-radius:8px;padding:5px 4px 5px 12px;max-width:100%}#files li>*{flex:none}#files li>span{flex:0 1 auto;min-width:0}#files span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#files small{white-space:nowrap}#files button{min-height:32px;padding:0 9px;border:0;background:none;color:var(--dim);font-size:1.15rem}#files .bad{border-color:var(--warn);color:var(--warn)}
.detail{font-size:1rem;line-height:1.7}.detail li>ul,.detail li>ol{margin:5px 0 0}.detail [id]{scroll-margin-top:12px}.detail>:first-child{margin-top:0}.detail h2,.detail h3,.detail h4{font-size:1.02rem;margin:24px 0 6px}.detail h2{font-size:1.3rem;margin-top:30px}.detail h3{font-size:1.1rem}.detail p,.detail ul,.detail ol{margin:0 0 14px}.detail ol{padding-left:22px}.detail code{background:var(--hover);border-radius:4px;padding:1px 5px}
dl{margin:0}dl div{padding:7px 0;border-bottom:1px solid var(--line)}dd{margin:0;color:var(--dim);font:.84rem/1.6 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere}.guess h2{color:var(--warn)}.note{color:var(--dim);margin-top:26px}.held-box{background:var(--warnbg);border-radius:12px;padding:20px 22px 6px;margin-bottom:26px}.held-box h1{font-size:1.3rem;color:var(--warn)}.held-box .quiet{border-color:currentColor}
.gate main,.solo main{max-width:400px;margin:0 auto;padding:15vh 20px 48px}.solo main{max-width:560px;padding-top:7vh}.gate .brand,.solo .brand{margin-bottom:34px}.gate form{margin-top:22px}.token{border:1px solid var(--line);background:var(--side);border-radius:12px;padding:18px 20px 8px;margin:0 0 30px}.token code{background:var(--bg)}.solo .wide{margin-top:28px}.plain{list-style:none;padding:0;margin:0 0 20px}.plain li{padding:9px 0;border-bottom:1px solid var(--line)}
@media(max-width:1180px){.long{display:flex;flex-direction:column;gap:0}.toc{position:static;order:-1;width:100%;max-width:860px;max-height:148px;border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin-bottom:14px;flex:none}}@media(max-width:860px){#first{display:block}.demo{border:0;border-top:1px solid var(--line)}.steps{margin:0 auto}.first header{gap:16px;padding:0 18px;font-size:.9rem}}@media(max-width:760px){.app{display:block}.app>main,.side{height:100dvh}.on-list>main,.on-main>.side{display:none}.side{border:0;background:var(--bg)}.chat[aria-current]:not(:hover){background:none}.chat[aria-current] .av{background:var(--on)}.side footer a{min-height:46px}.back{display:grid}.bar{padding:0 14px}.scroll{padding:12px}.col,.card{padding:4px 4px 24px}button,.btn,.filebtn{min-height:44px}.tell .link{min-height:44px}#send>.go{width:100%}}
`;

export const JS = `(() => {
  const $ = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const drafts = new Map(); // teks yang belum terkirim, per tujuan
  const scrolls = new Map(); // posisi baca, supaya kembali dari dokumen tidak kehilangan tempat
  const opens = new Map(); // topik yang sedang dibuka, per halaman
  let picked = [];

  // ---------- riwayat ----------
  // Tiap langkah mencatat nomor urut dan asalnya, jadi panah kembali benar-benar ke halaman sebelumnya.
  // i: 0 berarti tidak ada halaman Relay sebelum ini di tab ini. prev: alamatnya. name: judulnya.
  const plain = (t) => t.replace(/^\\(\\d+\\) /, "").replace(/ · Relay$/, "");
  const note = () => {
    try { sessionStorage.setItem("nav", nav.i); } catch {}
  };
  const begin = () => {
    let i = 0;
    let prev = "";
    try {
      const from = new URL(document.referrer);
      const type = performance.getEntriesByType("navigation")[0]?.type;
      // Halaman dimuat penuh dari halaman Relay lain, misalnya setelah versi baru dipasang.
      if (type === "navigate" && from.origin === location.origin && /^\\/app(\\/|$)/.test(from.pathname)) {
        i = Number(sessionStorage.getItem("nav") || 0) + 1;
        prev = from.pathname + from.search;
      }
    } catch {}
    return { i, prev, name: "" };
  };
  let nav = history.state?.i >= 0 ? history.state : begin();
  if (document.body.classList.contains("app")) history.replaceState(nav, "");
  note();
  const step = (to, over) => {
    if (!over) nav = { i: nav.i + 1, prev: keyOf(location.href), name: plain(document.title) };
    history[over ? "replaceState" : "pushState"](nav, "", to);
    note();
  };

  // ---------- salin ----------
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b || b.classList.contains("copied")) return;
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
    await wait(1800);
    b.replaceChildren(...before);
    b.classList.remove("copied");
  });

  // ---------- jam setempat ----------
  // Hari ini "14.05", kemarin "Kemarin", selebihnya tanggal.
  const clock = (root) => {
    for (const t of root.querySelectorAll("time[datetime]")) {
      const d = new Date(t.dateTime);
      if (isNaN(d)) continue;
      const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
      const days = Math.round((day(new Date()) - day(d)) / 864e5);
      const hour = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      const date = days === 1 ? "Kemarin" : d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: days > 300 ? "numeric" : undefined });
      // Riwayat sudah dikelompokkan per hari, jadi cukup jamnya.
      t.textContent = days < 1 || "hour" in t.dataset ? hour : date + ", " + hour;
      t.title = d.toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" });
    }
  };

  // ---------- kotak kirim ----------
  const max = () => Number($("count").dataset.max);
  const show = (note) => {
    const text = $("text");
    const n = text.value.length;
    $("count").classList.toggle("over-limit", n > max());
    $("count").textContent = note || (n > max() * 0.8 ? n.toLocaleString("id-ID") + " dari maks " + max().toLocaleString("id-ID") : "");
    // Kotak tumbuh mengikuti isi.
    text.style.height = "auto";
    text.style.height = Math.min(text.scrollHeight + 2, Math.max(200, innerHeight * 0.5)) + "px";
  };
  const drawFiles = () => {
    const list = $("files");
    list.hidden = !picked.length;
    $("text").required = !picked.length;
    list.replaceChildren(
      ...picked.map((f, i) => {
        const li = document.createElement("li");
        const name = document.createElement("span");
        const size = document.createElement("small");
        const del = document.createElement("button");
        name.textContent = f.name;
        size.textContent = f.text.length > max() ? "terlalu panjang" : f.text.length.toLocaleString("id-ID") + " karakter";
        if (f.text.length > max()) li.className = "bad";
        del.type = "button";
        del.textContent = "×";
        del.setAttribute("aria-label", "Hapus " + f.name);
        del.onclick = () => {
          picked.splice(i, 1);
          drawFiles();
        };
        li.append(name, size, del);
        return li;
      })
    );
  };
  const load = async (files) => {
    let note = "";
    for (const file of files) {
      if (!/\\.(md|markdown|txt)$/i.test(file.name)) note = "Hanya file .md atau .txt";
      else if (picked.length >= 10) note = "Maksimal 10 file";
      else if (file.size > max() * 4) note = file.name + " terlalu besar";
      else if (!picked.some((f) => f.name === file.name)) picked.push({ name: file.name, text: await file.text() });
    }
    if (!$("text")) return;
    drawFiles();
    show(note);
    $("file").value = "";
    $("text").focus();
  };
  document.addEventListener("input", (e) => e.target.id === "text" && show());
  document.addEventListener("change", (e) => e.target.id === "file" && load([...e.target.files]));
  document.addEventListener("keydown", (e) => {
    if (e.target.id === "text" && e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("send").requestSubmit();
  });
  const over = (on) => document.querySelector("main")?.classList.toggle("over", on);
  document.addEventListener("dragover", (e) => {
    if (!$("text") || !e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    over(true);
  });
  document.addEventListener("dragleave", (e) => e.relatedTarget || over(false));
  document.addEventListener("drop", (e) => {
    over(false);
    if (!$("text") || !e.dataTransfer.files.length) return;
    e.preventDefault();
    load([...e.dataTransfer.files]);
  });

  // ---------- pindah halaman tanpa muat ulang ----------
  const parse = (html) => new DOMParser().parseFromString(html, "text/html");
  const script = (d) => d.querySelector("script[src]")?.getAttribute("src");
  const soft = (d) => d.body.classList.contains("app") && document.body.classList.contains("app") && script(d) === script(document);
  const writing = () => $("send")?.dataset.url; // halaman kirim manual yang sedang terbuka
  const box = () => document.querySelector("main .scroll");
  let flash = null; // kabar "Terkirim", ditampilkan sekali di halaman asal
  let here = location.href; // alamat halaman yang sedang tampil, juga saat tombol kembali baru saja ditekan
  const unfolded = (root = document) => new Set([...root.querySelectorAll("details[data-key][open]")].map((d) => d.dataset.key));
  const unfold = (keys, root = document) => {
    for (const d of root.querySelectorAll("details[data-key]")) if (keys?.has(d.dataset.key)) d.open = true;
  };
  const remember = () => {
    if (writing()) drafts.set(writing(), $("text").value);
    if (box()) scrolls.set(here, box().scrollTop);
    opens.set(here, unfolded());
  };

  // Siapkan isi halaman yang baru dipasang.
  const ready = ({ keep = false } = {}) => {
    clock(document);
    if ($("text")) {
      document.querySelector(".filebtn").hidden = false;
      const draft = drafts.get(writing());
      if (draft && !$("text").value) $("text").value = draft;
      drawFiles();
      show();
      if (matchMedia("(hover:hover)").matches) $("text").focus();
    }
    here = location.href;
    if (keep) unfold(opens.get(here));
    if (keep && box()) box().scrollTop = scrolls.get(here) || 0;
    // Sebutkan tujuannya, supaya jelas panah ini ke mana.
    const arrow = document.querySelector(".bar .back:not(.menu)");
    if (arrow && nav.i && nav.name) {
      arrow.title = "Kembali ke " + nav.name;
      arrow.setAttribute("aria-label", arrow.title);
    }
    if (flash && box()) {
      box().prepend(flash);
      flash = null;
    }
    const tab = document.querySelector(".tabs [aria-current]");
    if (tab) tab.parentElement.scrollLeft = tab.offsetLeft - 16;
    look();
    offer();
  };
  // Pasang halaman baru. Daftar kiri tidak dibongkar, jadi tidak berkedip dan posisinya tetap.
  // cached: isinya dari simpanan, jadi angka di daftar kiri yang sekarang lebih baru.
  let shown = document.querySelector("main")?.innerHTML; // isi asli dari server, untuk tahu apakah ada yang berubah
  const mark = (scope, isHere) => {
    for (const a of document.querySelectorAll(scope + " a")) isHere(a) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  };
  const mount = (d, { cached, ...opts } = {}) => {
    const unread = /^\\(\\d+\\) /;
    document.title = cached ? (unread.exec(document.title)?.[0] || "") + d.title.replace(unread, "") : d.title;
    document.body.className = d.body.className;
    shown = d.querySelector("main")?.innerHTML;
    const side = document.querySelector("body > .side");
    const next = d.querySelector("body > .side");
    if (side && next) {
      if (!cached) {
        clock(next);
        swap("people", d, true);
      }
      const here = new Set([...next.querySelectorAll("a[aria-current]")].map((a) => a.getAttribute("href")));
      mark(".side", (a) => here.has(a.getAttribute("href")));
      const nodes = [...d.body.childNodes];
      const i = nodes.indexOf(next);
      for (const n of [...document.body.childNodes]) if (n !== side) n.remove();
      side.before(...nodes.slice(0, i));
      side.after(...nodes.slice(i + 1));
    } else document.body.replaceChildren(...d.body.childNodes);
    ready(opts);
    warm();
  };

  // ---------- simpanan halaman ----------
  // Hanya di memori tab ini, hilang saat tab ditutup atau keluar. Yang tampil dari simpanan selalu dicocokkan lagi dengan server.
  const pages = new Map(); // alamat -> { html, at }
  const flying = new Map();
  let era = 0;
  const keyOf = (url) => {
    const u = new URL(url, location.href);
    return u.pathname + u.search;
  };
  const stash = (url, html) => {
    const k = keyOf(url);
    pages.delete(k);
    pages.set(k, { html, at: Date.now() });
    if (pages.size > 60) pages.delete(pages.keys().next().value);
  };
  const stored = (url) => {
    const p = pages.get(keyOf(url));
    return p && Date.now() - p.at < 18e5 ? p : null;
  };
  // Ada yang berubah: simpanan masih boleh tampil dulu, tapi selalu dicocokkan lagi dengan server.
  const age = () => {
    for (const p of pages.values()) p.at = Math.min(p.at, Date.now() - 2000);
  };
  const wipe = () => {
    era++;
    pages.clear();
    flying.clear();
  };
  // Lupakan semua halaman milik satu percakapan atau project.
  const forget = (url) => {
    const about = (k) => ["p", "t"].map((n) => new URL(k, location.href).searchParams.get(n)).join("|");
    const id = about(url);
    era++;
    flying.clear();
    for (const k of [...pages.keys()]) if (about(k) === id) pages.delete(k);
  };
  // Ambil lebih dulu. Server tidak menghitungnya sebagai "sudah dibuka".
  let resting = 0; // jatah mengambil lebih dulu sedang habis
  const fetchAhead = (url) => {
    const k = keyOf(url);
    if (Date.now() < resting || stored(url) || !inApp(new URL(url, location.href)) || k.startsWith("/app/sent")) return null;
    if (flying.has(k)) return flying.get(k);
    const mine = era;
    const job = fetch(url, { headers: { "x-relay-peek": "1" } })
      .then(async (r) => {
        const html = await r.text();
        if (r.status === 429) resting = Date.now() + 3e4;
        if (r.ok && !r.redirected && mine === era) stash(url, html);
      })
      .catch(() => {})
      .finally(() => flying.get(k) === job && flying.delete(k));
    flying.set(k, job);
    return job;
  };
  // Saat halaman sudah tenang: tab project ini, percakapan di kiri, lalu beberapa kiriman terakhir.
  let warming = 0;
  const warm = () => {
    clearTimeout(warming);
    warming = setTimeout(async () => {
      if (document.hidden || navigator.connection?.saveData || !document.body.classList.contains("app")) return;
      const pick = (sel, n) => [...document.querySelectorAll(sel)].slice(0, n).map((a) => a.href);
      const urls = [...new Set([...pick(".tabs a", 6), ...pick("#people a.chat", 7), ...pick(".acts a", 2), ...pick("#live a[href^='/app/card'],#live a[href^='/app/send']", 6)])];
      const mine = turn;
      await Promise.all([0, 1, 2].map(async () => {
        while (urls.length && mine === turn) await fetchAhead(urls.shift());
      }));
    }, 250);
  };
  // Niat mengklik sudah terlihat sebelum kliknya: penunjuk berhenti di tautan, atau jari menyentuh layar.
  let aim = 0;
  const target = (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || a.hasAttribute("target") || a.hasAttribute("download") || !document.body.classList.contains("app")) return null;
    const u = new URL(a.getAttribute("href"), location.href); // tautan di dalam gambar tidak punya a.href biasa
    return inApp(u) ? u.href : null;
  };
  document.addEventListener("pointerover", (e) => {
    clearTimeout(aim);
    const url = target(e);
    if (url) aim = setTimeout(fetchAhead, 50, url);
  });
  document.addEventListener("pointerdown", (e) => {
    const url = target(e);
    if (url) fetchAhead(url);
  });

  // ---------- buka halaman ----------
  let turn = 0;
  const bar = (on) => document.documentElement.classList.toggle("busy", on);
  // how: "push" langkah baru, "swap" menggantikan halaman ini di riwayat, kosong berarti riwayatnya sudah benar.
  const place = (d, to, { how, ...opts }) => {
    // Tujuan lain, lampiran lain: file yang belum terkirim jangan ikut pindah.
    if (d.getElementById("send")?.dataset.url !== writing()) picked = [];
    if (how && to !== location.href) step(to, how === "swap");
    mount(d, opts);
    document.querySelector("main h1")?.closest("main").setAttribute("tabindex", "-1");
  };
  const visit = async (url, { how = "push", form, from, keep } = {}) => {
    const mine = ++turn;
    const key = form && writing();
    remember();
    if (!form) {
      const k = keyOf(url);
      // Tandai tujuan saat itu juga, supaya klik selalu terasa.
      for (const scope of ["#people", ".tabs"]) {
        const links = [...document.querySelectorAll(scope + " a")];
        if (links.some((a) => a.getAttribute("href") === k)) mark(scope, (a) => a.getAttribute("href") === k);
      }
    }
    const slow = setTimeout(() => bar(true), 180);
    let hit = null;
    try {
      if (!form) {
        if (!stored(url)) await flying.get(keyOf(url));
        if (mine !== turn) return;
        hit = stored(url);
        const d = hit && parse(hit.html);
        if (d && soft(d)) {
          bar(false);
          clearTimeout(slow);
          place(d, new URL(url, location.href).href, { how, keep, cached: true });
          how = "";
          // Baru saja diambil: cukup. Kiriman tetap dibuka sungguhan supaya tercatat sudah dibaca.
          if (Date.now() - hit.at < 2000 && !keyOf(url).startsWith("/app/card")) return;
        } else hit = null;
      }
      const born = era;
      const res = await fetch(url, form ? { method: "POST", body: form } : {});
      const html = await res.text();
      if (form) {
        wipe();
        if (res.ok && res.redirected && key) drafts.delete(key);
      }
      else if (res.ok && !res.redirected && born === era) stash(url, html);
      if (keyOf(url).startsWith("/app/card")) age(); // baru saja dibuka, jadi titiknya di halaman lain sudah usang
      if (mine !== turn) return;
      const d = parse(html);
      if (!soft(d)) {
        // Halaman lain (login, kunci baru, versi baru): GET dibuka biasa, hasil POST dipasang apa adanya.
        if (!form || res.redirected) return void (location.href = res.redirected ? res.url : url);
        document.title = d.title;
        document.body.className = d.body.className;
        document.body.replaceChildren(...d.body.childNodes);
        return void ready();
      }
      if (hit && res.ok && !res.redirected) return void (html === hit.html || apply(d, true));
      if (!res.ok) pages.delete(keyOf(url));
      // Mundur ke sesuatu yang sudah tidak ada atau tidak boleh dibuka lagi: ke Beranda saja.
      if (!form && !how && res.status === 404) return void visit("/app", { how: "swap" });
      if (form && res.redirected) return void finish(d, res.url, from);
      place(d, form ? location.href : res.url, { how: how || (res.redirected ? "swap" : ""), keep });
    } catch {
      if (mine === turn && form) {
        idle();
        alert("Koneksi terputus. Belum terkirim, coba lagi.");
      }
      else if (mine === turn && !hit) location.href = url;
    } finally {
      clearTimeout(slow);
      if (mine === turn) bar(false);
    }
  };
  // Salah pencet bisa dibatalkan langsung: formulir yang sama dengan perintah sebaliknya.
  let toastEnd = 0;
  const undo = (from) => {
    document.querySelector(".toast")?.remove();
    clearTimeout(toastEnd);
    if (!from.dataset.undo) return;
    const box = document.createElement("div");
    box.className = "toast";
    box.setAttribute("role", "status");
    const f = from.cloneNode(true);
    delete f.dataset.undo;
    const b = f.querySelector("button");
    b.value = from.dataset.undo;
    b.className = "";
    b.disabled = false;
    b.textContent = "Batalkan";
    box.append("Ditandai terjawab", f);
    document.documentElement.append(box);
    toastEnd = setTimeout(() => box.remove(), 9000);
  };
  // Formulir selesai: kembali ke tempat ia dibuka, dan formulirnya tidak tertinggal di riwayat.
  const finish = (d, url, from) => {
    const sent = new URL(url).pathname === "/app/sent" && d.getElementById("live")?.dataset.url;
    const to = sent ? new URL(sent, url).href : url;
    if (from && "stay" in from.dataset) undo(from);
    if (keyOf(to) === keyOf(location.href)) return place(d, to, { keep: true });
    if (from && "stay" in from.dataset) return void visit(location.href, { how: "", keep: true });
    const inside = Boolean(from?.closest("main"));
    const same = keyOf(to) === nav.prev;
    if (nav.i && inside && (same || "done" in from.dataset)) {
      flash = sent ? d.querySelector("main .scroll > .msg") : null;
      flash?.remove();
      if (same) stash(to, d.documentElement.outerHTML);
      return history.back();
    }
    place(d, to, { how: inside ? "swap" : "push" });
  };
  const inApp = (u) => u.origin === location.origin && /^\\/app(\\/|$)/.test(u.pathname) && !/^\\/app\\/(file|export|live)$/.test(u.pathname);

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = target(e);
    if (!url) return;
    const u = new URL(url);
    e.preventDefault();
    // Daftar isi hanya menggulir, bukan pindah halaman.
    if (u.hash && u.pathname + u.search === location.pathname + location.search) return void $(u.hash.slice(1))?.scrollIntoView();
    const now = keyOf(location.href);
    const to = keyOf(url);
    if (a.matches(".back:not(.menu)")) return void (nav.i ? history.back() : visit(url, { how: "swap" }));
    // Di HP, daftar dan Beranda bolak-balik tanpa menumpuk.
    if (nav.i && nav.prev === to && (a.matches(".menu") || (now === "/app?list" && to === "/app"))) return void history.back();
    if (a.closest(".tabs")) {
      // Berapa pun tab yang dibuka, kembali selalu ke Ringkasan dulu, lalu keluar dari project.
      const home = a.closest(".tabs").querySelector("a").getAttribute("href");
      if (now !== home) return void (nav.i && to === home && nav.prev === home ? history.back() : visit(url, { how: "swap" }));
    }
    visit(url, { how: "swap" in a.dataset ? "swap" : "push" });
  });
  addEventListener("popstate", () => {
    if (!document.body.classList.contains("app")) return;
    nav = history.state?.i >= 0 ? history.state : { i: 0, prev: "", name: "" };
    note();
    if (keyOf(location.href) === keyOf(here) && !flash) {
      // Batal pindah sebelum halamannya sempat tampil.
      turn++;
      bar(false);
      const k = keyOf(here);
      for (const scope of ["#people", ".tabs"]) if ([...document.querySelectorAll(scope + " a")].some((a) => a.getAttribute("href") === k)) mark(scope, (a) => a.getAttribute("href") === k);
      return;
    }
    visit(location.href, { how: "", keep: true });
  });

  document.addEventListener("submit", (e) => {
    const f = e.target;
    const u = new URL(f.action);
    if (!inApp(u) || !document.body.classList.contains("app")) return;
    e.preventDefault();
    const data = new URLSearchParams(new FormData(f, e.submitter));
    if (f.id === "send") return void send(f, u.href, data);
    if (f.getAttribute("role") === "search") return void sift(f);
    if (f.method === "get") return void visit(u.origin + u.pathname + "?" + data);
    visit(u.href, { form: data, from: f });
  });

  // ---------- menyaring daftar ----------
  // Hanya daftarnya yang diganti. Kotak cari tetap di tempat, jadi mengetik tidak terputus.
  let sifting = 0;
  const sift = async (f) => {
    clearTimeout(sifting);
    const u = new URL(f.action);
    for (const [k, v] of new FormData(f)) if (v.trim()) u.searchParams.append(k, v.trim());
    for (const s of f.querySelectorAll("select")) s.classList.toggle("on", Boolean(s.value));
    if (u.href === location.href) return;
    const mine = ++turn;
    const slow = setTimeout(() => bar(true), 180);
    try {
      const old = stored(u.href);
      const res = old ? null : await fetch(u.href);
      const html = old ? old.html : await res.text();
      if (mine !== turn) return;
      const d = parse(html);
      const next = d.getElementById("live");
      if (!next || !soft(d) || (res && !res.ok)) return void (location.href = u.href);
      if (!old) stash(u.href, html);
      const held = $("live").contains(document.activeElement) && document.activeElement.name;
      clock(next);
      $("live").replaceWith(next);
      if (held) next.querySelector('[name="' + held + '"]')?.focus();
      step(u.href, true);
      here = u.href;
      if (box()) box().scrollTop = Math.min(box().scrollTop, next.offsetTop);
      warm();
    } catch {
      if (mine === turn) location.href = u.href;
    } finally {
      clearTimeout(slow);
      if (mine === turn) bar(false);
    }
  };
  document.addEventListener("change", (e) => e.target.matches("[role=search] select") && sift(e.target.form));
  document.addEventListener("input", (e) => {
    if (!e.target.matches("[role=search] [type=search]")) return;
    clearTimeout(sifting);
    sifting = setTimeout(() => e.target.isConnected && sift(e.target.form), 250);
  });

  // ---------- kirim ----------
  const idle = () => {
    const b = document.querySelector("#send .go");
    if (b) b.disabled = false;
    if (b) b.textContent = "Kirim";
  };
  const send = (f, url, data) => {
    const b = f.querySelector(".go");
    const typed = $("text").value;
    if (b.disabled || (!typed.trim() && !picked.length)) return;
    if (typed.length > max() || picked.some((x) => x.text.length > max())) return show("Terlalu panjang, maks " + max().toLocaleString("id-ID"));
    // File hanya ikut sebagai konteks atau dokumen; server menolak yang lain dengan penjelasan.
    for (const x of picked) {
      data.append("fname", x.name);
      data.append("ftext", x.text);
    }
    b.disabled = true;
    b.textContent = "Mengirim…";
    visit(url, { form: data, from: f });
  };

  // ---------- pembaruan langsung ----------
  const swap = (id, next, force) => {
    const a = $(id);
    const b = next.getElementById(id);
    if (!a || !b) return;
    const at = a.contains(document.activeElement) ? document.activeElement : null;
    const href = at && at.getAttribute("href");
    const fold = at?.closest("summary")?.parentElement.dataset.key;
    // Tombol atau isian yang sedang dipakai jangan diganggu. Fokus tautan dikembalikan ke tautan yang sama.
    if (a.innerHTML !== b.innerHTML && (force || !at || href || fold)) {
      unfold(unfolded(a), b);
      a.replaceChildren(...b.childNodes);
      if (fold) [...a.querySelectorAll("details[data-key]")].find((x) => x.dataset.key === fold)?.querySelector("summary").focus({ preventScroll: true });
      if (href) [...a.querySelectorAll("a")].find((x) => x.getAttribute("href") === href)?.focus({ preventScroll: true });
    }
  };
  // Angka di daftar kiri hilang begitu halaman project atau temannya benar-benar terlihat.
  const seen = new Map();
  const look = () => {
    const t = $("live");
    const url = t?.dataset.url;
    const id = Number(t?.querySelector("[data-seen]")?.dataset.seen);
    if (!id || document.hidden || !t.offsetParent || seen.get(url) >= id) return;
    seen.set(url, id);
    const row = document.querySelector("#people [aria-current] b");
    if (row) {
      const n = Number(/^\\((\\d+)\\) /.exec(document.title)?.[1] || 0) - Number(row.textContent);
      document.title = (n > 0 ? "(" + n + ") " : "") + document.title.replace(/^\\(\\d+\\) /, "");
      row.closest("a").classList.remove("new");
      row.remove();
    }
    fetch("/app/seen", { method: "POST", body: new URLSearchParams({ u: url, id }) }).then(
      (r) => r.ok || seen.delete(url),
      () => seen.delete(url)
    );
  };
  // Notifikasi browser, hanya saat tab tidak dilihat dan hanya kalau sudah diizinkan.
  const notify = (before, next) => {
    if (!document.hidden || !("Notification" in window) || Notification.permission !== "granted") return;
    for (const a of next.querySelectorAll("#people a.new")) {
      const href = a.getAttribute("href");
      const n = Number(a.querySelector("b")?.textContent) || 0;
      if (n <= (before.get(href) || 0)) continue;
      try {
        const note = new Notification(a.querySelector("strong").textContent, { body: "Ada kiriman baru untuk kamu dan AI-mu", tag: href });
        note.onclick = () => {
          focus();
          note.close();
          visit(new URL(href, location.href).href);
        };
      } catch {}
    }
  };
  const counts = () => new Map([...document.querySelectorAll("#people a")].map((a) => [a.getAttribute("href"), Number(a.querySelector("b")?.textContent) || 0]));
  const offer = () => {
    const p = $("notif");
    if (!p || !("Notification" in window) || Notification.permission === "denied") return;
    p.hidden = false;
    const b = p.querySelector("button");
    const on = () => {
      b.disabled = Notification.permission === "granted";
      if (b.disabled) b.textContent = "Notifikasi browser aktif";
    };
    b.onclick = () => Notification.requestPermission().then(on);
    on();
  };
  // Diperbarui saat tab tidak dilihat: isinya belum dihitung dibaca, jadi dicocokkan lagi begitu dilihat.
  let missed = false;
  document.addEventListener("visibilitychange", () => {
    look();
    if (document.hidden || !missed) return;
    missed = false;
    refresh();
  });

  // Pasang isi terbaru ke halaman yang sedang tampil tanpa mengganggu yang sedang dikerjakan.
  // same: next adalah halaman ini juga, bukan hanya sumber daftar kirinya.
  const apply = (next, same) => {
    const main = next.querySelector("main");
    const fresh = main?.innerHTML;
    clock(next);
    const unread = /^\\(\\d+\\) /.exec(next.title)?.[0] || "";
    document.title = unread + document.title.replace(/^\\(\\d+\\) /, "");
    const now = document.querySelector("#people [aria-current]")?.getAttribute("href");
    for (const a of next.querySelectorAll("#people a")) a.getAttribute("href") === now ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    notify(counts(), next);
    swap("people", next);
    if (same && !$("live")) {
      const old = document.querySelector("main");
      const using = old.querySelector("details[open]") || old.contains(document.activeElement) || (getSelection().toString() && old.contains(getSelection().anchorNode));
      if (fresh !== shown && !using) {
        const top = old.querySelector(".scroll")?.scrollTop;
        old.replaceChildren(...main.childNodes);
        shown = fresh;
        if (top) old.querySelector(".scroll").scrollTop = top;
        offer();
      }
    }
    if (next.getElementById("live")?.dataset.url === $("live")?.dataset.url) {
      swap("bar", next);
      swap("live", next);
    }
    look();
  };

  let busy = false;
  let again = false;
  const refresh = async () => {
    if (busy) return void (again = true);
    busy = true;
    age();
    const at = turn;
    const source = () => $("live")?.dataset.url || ($("first") ? "/app" : $("people") ? "/app?list" : null);
    const src = source();
    try {
      const away = document.hidden && Boolean(src?.startsWith("/app/card"));
      if (away) missed = true;
      const res = src && (await fetch(src, away ? { headers: { "x-relay-peek": "1" } } : {}));
      if (res && res.redirected && new URL(res.url).pathname === "/login") location.href = "/login";
      else if (res && res.status === 404 && at === turn) wipe(), visit("/app", { how: "swap" }); // tidak lagi punya akses ke halaman ini
      else if (res && res.ok) {
        const html = await res.text();
        const next = parse(html);
        // Halamannya bisa sudah berganti selagi menunggu, misalnya karena kiriman baru saja selesai.
        if (at === turn && src === source()) {
          if ($("first")) {
            const asks = (root) => root.querySelectorAll(".ask").length;
            if (next.body.classList.contains("app") || asks(next) > asks(document)) location.href = "/app";
          } else {
            const rows = (root) => new Map([...root.querySelectorAll("#people a.chat")].map((a) => [a.getAttribute("href"), a.textContent]));
            const before = rows(document);
            const after = rows(next);
            // Berubah, baru, atau sudah tidak ada (dikeluarkan, terputus): simpanannya dibuang.
            for (const href of new Set([...before.keys(), ...after.keys()])) if (before.get(href) !== after.get(href)) forget(href);
            stash(src, html);
            apply(next);
            warm();
          }
        } else again = true;
      }
    } catch {}
    busy = false;
    if (again) {
      again = false;
      refresh();
    }
  };

  // Server mendorong sinyal lewat WebSocket. Kalau putus, sambung lagi dan ambil yang terlewat.
  if ($("people") || $("first")) {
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

  ready();
  warm();

  // Mundur ke halaman masuk padahal masih masuk: langsung ke Beranda.
  addEventListener("pageshow", (e) => {
    const type = performance.getEntriesByType("navigation")[0]?.type;
    if ($("login") && (e.persisted || type === "back_forward")) location.replace("/app");
  });

  // Kode dari tautan ada di #fragment, yang tidak pernah dikirim ke server atau log.
  const code = /^#[A-Za-z0-9_-]{10,100}$/.test(location.hash) ? location.hash.slice(1) : "";
  if (code) {
    history.replaceState(history.state, "", location.pathname);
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
