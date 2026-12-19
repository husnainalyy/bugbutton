/** The widget cannot read our stylesheet, so the landing page's values are written out here. */
export const STYLES = `
:host{all:initial;position:static}
*,*::before,*::after{box-sizing:border-box}
.bb{--ink:#121212;--quiet:#5c5c58;--paper:#fff;--well:#f3f3f1;--line:rgb(0 0 0/14%);--chip:#fff;--bad:#b42318;--soft:cubic-bezier(.22,1,.36,1);
  color:var(--ink);font:400 15px/1.45 "DM Sans",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;text-align:left;letter-spacing:-.005em}
.bb[data-theme=dark]{--ink:#f6f6f4;--quiet:#b2b2ac;--paper:#1a1a1a;--well:#2a2a2a;--line:rgb(255 255 255/18%);--chip:#4a4a4a;--bad:#ffb3a1;color-scheme:dark}
button,input,textarea{font:inherit;color:inherit;letter-spacing:inherit}
button{cursor:pointer;border:0;background:none;padding:0;margin:0}
svg{display:block;flex:none}
:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
[hidden]{display:none!important}

.tab{position:fixed;z-index:2147483000;top:var(--y);display:flex;align-items:center;height:52px;touch-action:none;user-select:none;-webkit-user-select:none;transition:transform .42s var(--soft);will-change:transform}
.tab[data-side=right]{right:0;transform:translate(calc(100% - 22px + var(--pull,0px)),-50%)}
.tab[data-side=left]{left:0;flex-direction:row-reverse;transform:translate(calc(-100% + 22px + var(--pull,0px)),-50%)}
.tab::before{content:"";position:absolute;inset:-6px -14px}
.tab .body{position:relative;display:flex;align-items:center;gap:9px;height:52px;background:#121212;color:#fff;font-size:14px;font-weight:600;white-space:nowrap;box-shadow:0 12px 30px -12px rgb(0 0 0/55%)}
.tab[data-side=right] .body{border-radius:17px 0 0 17px;padding:0 18px 0 9px}
.tab[data-side=left] .body{border-radius:0 17px 17px 0;padding:0 9px 0 18px;flex-direction:row-reverse}
.tab .grip{width:4px;height:24px;border-radius:4px;background:var(--color)}
.tab .body svg{color:var(--color)}
.tab:focus-visible{outline:0}
.tab:focus-visible .body{outline:2px solid var(--color);outline-offset:2px}
.tab:hover,.tab:focus-visible,.tab[data-peek]{transform:translate(0,-50%)}
.tab[data-drag]{transition:none;cursor:grabbing}

.pill{position:fixed;z-index:2147483000;bottom:max(20px,env(safe-area-inset-bottom));display:inline-flex;align-items:center;gap:9px;height:48px;padding:0 19px 0 16px;border-radius:99px;background:#121212;color:#fff;font-size:14.5px;font-weight:600;box-shadow:0 14px 34px -12px rgb(0 0 0/55%);transition:transform .25s var(--soft)}
.pill[data-side=right]{right:20px}.pill[data-side=left]{left:20px}
.pill svg{color:var(--color)}.pill:hover{transform:translateY(-2px)}.pill:active{transform:scale(.97)}
.pill:focus-visible{outline-color:var(--color)}

.panel{display:flex;flex-direction:column;background:var(--paper);color:var(--ink);border-radius:24px;overflow:hidden}
.float{position:fixed;z-index:2147483001;bottom:20px;width:384px;max-height:min(720px,calc(100dvh - 40px));box-shadow:0 0 0 1px var(--line),0 34px 80px -24px rgb(0 0 0/50%);animation:in .42s var(--soft)}
.float[data-side=right]{right:20px;--from:28px}.float[data-side=left]{left:20px;--from:-28px}
.inline{width:100%;max-width:460px;box-shadow:0 0 0 1px var(--line)}
@keyframes in{from{opacity:0;transform:translateX(var(--from))}}
@keyframes up{from{transform:translateY(100%)}}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 12px 4px 20px}
h2{margin:0;font-size:21px;line-height:1.15;font-weight:600;letter-spacing:-.03em;overflow-wrap:anywhere}
.round{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;flex:none}
.round:hover{background:var(--well)}
form{display:flex;flex-direction:column;min-height:0;padding-bottom:18px}
.fields{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-height:0;padding:8px 20px 12px;overflow-y:auto;overscroll-behavior:contain}
.kinds{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;border-radius:99px;background:var(--well)}
.kinds button{height:38px;border-radius:99px;font-size:13px;font-weight:600;color:var(--quiet);transition:background-color .2s,color .2s}
.kinds button:hover{color:var(--ink)}
.kinds button[aria-pressed=true]{background:var(--chip);color:var(--ink);box-shadow:0 2px 8px rgb(0 0 0/12%)}
textarea,.in{width:100%;border:1px solid var(--line);border-radius:15px;background:var(--paper);font-size:16px;outline:0;transition:border-color .2s}
textarea{display:block;min-height:96px;padding:12px 14px;resize:vertical;line-height:1.45}
textarea[data-short]{min-height:64px}
.in{height:44px;padding:0 14px}
textarea::placeholder,.in::placeholder{color:var(--quiet);opacity:1}
textarea:focus,.in:focus{outline:0;border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
[aria-invalid=true]{border-color:var(--bad)!important}
.bad{margin:-6px 0 0;color:var(--bad);font-size:13.5px;font-weight:600}

.proof{display:grid;grid-template-columns:112px minmax(0,1fr);gap:12px;align-items:stretch}
.shot{position:relative;min-height:88px;border-radius:15px;background:var(--well) center/cover no-repeat;overflow:hidden;display:grid;place-items:center;color:var(--quiet);padding:8px;font-size:12px;line-height:1.35;text-align:center;box-shadow:inset 0 0 0 1px var(--line)}
.shot[data-busy]::after{content:"";width:20px;height:20px;border-radius:50%;border:2.5px solid var(--line);border-top-color:var(--ink);animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(1turn)}}
.x{position:absolute;top:0;right:0;display:grid;place-items:center;width:36px;height:36px}
.x i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#121212;color:#fff}
.do{display:grid;gap:6px;align-content:center}
.act{display:flex;align-items:center;gap:9px;min-height:44px;padding:0 13px;border-radius:13px;background:var(--well);font-size:13.5px;font-weight:600;text-align:left;min-width:0}
.act span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.act:hover{box-shadow:inset 0 0 0 1px var(--line)}
.act[data-on]{background:var(--color);color:var(--on)}
.added{display:flex;gap:8px;flex-wrap:wrap}
.added .shot{width:72px;min-height:56px;height:56px}

.who{display:flex;align-items:center;gap:10px;padding:5px 5px 5px 13px;border-radius:15px;background:var(--well);font-size:13.5px}
.who div{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.who button{min-height:38px;padding:0 12px;border-radius:11px;font-weight:600;font-size:13px}
.who button:hover{background:var(--paper)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.hint{margin:0;color:var(--quiet);font-size:13px}
details{border-top:1px solid var(--line);padding-top:2px}
summary{display:flex;align-items:center;justify-content:space-between;min-height:42px;cursor:pointer;list-style:none;font-size:13.5px;font-weight:600}
summary::-webkit-details-marker{display:none}
summary svg{transition:transform .25s var(--soft)}details[open] summary svg{transform:rotate(180deg)}
dl{display:grid;grid-template-columns:96px minmax(0,1fr);gap:5px 12px;margin:0 0 6px;font-size:13px}
dt{color:var(--quiet)}dd{margin:0;overflow-wrap:anywhere}
.send{flex:none;height:50px;margin:2px 20px 0;border-radius:99px;background:var(--color);color:var(--on);font-weight:700;font-size:15.5px;transition:transform .2s var(--soft),opacity .2s}
.send:hover{transform:translateY(-1px)}.send:active{transform:scale(.98)}.send:disabled{opacity:.6;cursor:default;transform:none}
.by{margin:8px 0 -6px;text-align:center;font-size:12px;color:var(--quiet)}.by a{color:inherit;display:inline-block;padding:4px}
.done{display:grid;justify-items:center;gap:14px;padding:34px 28px 30px;text-align:center}
.done .tick{display:grid;place-items:center;width:60px;height:60px;border-radius:50%;background:var(--color);color:var(--on);animation:pop .5s var(--soft)}
@keyframes pop{from{transform:scale(.4);opacity:0}}
.done p{margin:0;font-size:17px;font-weight:600;letter-spacing:-.02em;overflow-wrap:anywhere}
.done button{min-height:44px;padding:0 18px;border-radius:99px;font-weight:600;font-size:14px;background:var(--well)}

.pick{position:fixed;inset:0;z-index:2147483002;cursor:crosshair}
.ring{position:fixed;z-index:2147483003;pointer-events:none;border-radius:8px;box-shadow:0 0 0 3px var(--color),0 0 0 5px #121212}
.bar{position:fixed;z-index:2147483004;left:50%;top:18px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;width:max-content;max-width:calc(100vw - 24px);padding:7px 7px 7px 18px;border-radius:99px;background:#121212;color:#fff;font-size:14px;font-weight:600;box-shadow:0 14px 34px -12px rgb(0 0 0/60%)}
.bar button{min-height:38px;padding:0 15px;border-radius:99px;background:#fff;color:#121212;font-weight:600;font-size:13.5px}

[data-still] *{animation:none!important}

@media (max-width:520px){
  .float{left:0!important;right:0!important;bottom:0;width:100%;max-height:92dvh;border-radius:26px 26px 0 0;animation-name:up;padding-bottom:env(safe-area-inset-bottom)}
}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
`;
