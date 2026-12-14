/* Transisi halaman: port dari rizwoow (page-transition.tsx + transition-link.tsx).
   Satu arah (turun) terus, tanpa memantul balik:
   1. Klik produk -> halaman lama turun pelan (+14vh) sambil redup (opacity 0.4),
      dan navigasi langsung jalan di waktu yang sama (tidak menunggu animasi).
   2. Begitu halaman baru muncul, ia langsung "loncat" ke -30vh (tidak kelihatan,
      isinya sudah ganti) lalu meluncur turun ke posisi 0 sambil opacity kembali 1.
   Navbar tetap diam, hanya <main> yang bergerak.
   Easing quartic ease-out sama dengan Lenis/scrollEase di rizwoow. */
(function(){
  var KEY="rl-enter",
      d=document.documentElement,
      EASE="cubic-bezier(.25,1,.5,1)",
      EXIT_VH=14,EXIT_MS=600,
      ENTER_VH=30,ENTER_MS=700,
      FADE_MS=350,FADE_MIN=.4,
      calm=matchMedia("(prefers-reduced-motion:reduce)").matches,
      exiting=[];

  function flag(){try{sessionStorage.setItem(KEY,"1");}catch(e){}}

  // Datang dari navigasi internal (atau tombol back/forward) => mainkan entrance.
  var arrived=false;
  try{if(sessionStorage.getItem(KEY)){sessionStorage.removeItem(KEY);arrived=true;}}catch(e){}
  var nav=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];
  if(nav&&nav.type==="back_forward")arrived=true;

  // Posisi awal dipasang sebelum paint pertama supaya tidak ada kedipan.
  var st=document.createElement("style");
  st.textContent=".rl-enter main{transform:translateY(-"+ENTER_VH+"vh);opacity:"+FADE_MIN+"}";
  document.head.appendChild(st);
  if(arrived&&!calm)d.classList.add("rl-enter");

  function enter(){
    var m=document.querySelector("main");
    if(!m||!d.classList.contains("rl-enter"))return;
    var opt=function(ms){return{duration:ms,easing:EASE,fill:"both"};};
    var a=m.animate([{transform:"translateY(-"+ENTER_VH+"vh)"},{transform:"none"}],opt(ENTER_MS)),
        b=m.animate([{opacity:FADE_MIN},{opacity:1}],opt(FADE_MS));
    Promise.all([a.finished,b.finished]).then(function(){
      d.classList.remove("rl-enter");a.cancel();b.cancel();
    }).catch(function(){d.classList.remove("rl-enter");});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enter);else enter();

  // Exit + navigasi barengan, persis TransitionLink di rizwoow.
  function go(url){
    flag();
    var m=document.querySelector("main");
    if(m&&!calm){
      var opt=function(ms){return{duration:ms,easing:EASE,fill:"forwards"};};
      exiting=[
        m.animate([{transform:"none"},{transform:"translateY("+EXIT_VH+"vh)"}],opt(EXIT_MS)),
        m.animate([{opacity:1},{opacity:FADE_MIN}],opt(FADE_MS))
      ];
    }
    location.href=url;
  }

  // Link biasa (logo, breadcrumb, menu): tidak ada exit, tapi entrance tetap main
  // di halaman tujuan, sama seperti next/link biasa di rizwoow.
  document.addEventListener("click",function(e){
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var a=e.target.closest&&e.target.closest("a[href]");
    if(!a||a.target||a.hasAttribute("download"))return;
    var u;try{u=new URL(a.href,location.href);}catch(x){return;}
    if(u.origin!==location.origin)return;
    if(u.pathname===location.pathname&&u.search===location.search&&u.hash)return;
    if(a.hasAttribute("data-transition")){e.preventDefault();go(a.href);}
    else flag();
  });

  // Kembali lewat bfcache: batalkan exit yang menggantung lalu mainkan entrance.
  addEventListener("pageshow",function(e){
    if(!e.persisted)return;
    exiting.forEach(function(x){x.cancel();});exiting=[];
    if(!calm){d.classList.add("rl-enter");enter();}
  });

  window.RLTransition={go:go,link:function(url){flag();location.href=url;}};
})();
