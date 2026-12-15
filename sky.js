/* The night sky behind every page: a fixed starfield that streams outward as
   the page scrolls, like flying forward. Needs <canvas id="sky"> on the page. */
(function(){
  "use strict";
  var canvas = document.getElementById("sky");
  var ctx = canvas.getContext("2d");
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  var stars = [];
  var skyW = 0, skyH = 0; // the size of the window the stars were scattered for
  var flight = 0;         // how far the page has flown into the sky (follows scroll)
  var boost = 0;          // extra flight from a fly-in, on top of scrolling
  var focus = { x: 0, y: 0 }; // how far the vanishing point has moved toward a fly-in target
  var mouse = { x: 0, y: 0, active: false };
  var parallax = { x: 0, y: 0 };
  var startTime = performance.now();

  /* Each star lives on a loop of depth. Its place on screen is its direction
     from the centre (bx, by) times a scale that runs from 0.5 (far, near the
     middle) to 2 (close, flying out past the edges), then wraps back to far.
     Scrolling moves every star along its loop, so the sky streams outward
     like flying forward. The stars are scattered so that at any moment the
     screen is evenly filled. */
  var FAR = 0.5, SPAN = 4; // scale = FAR * SPAN^phase
  function newStar(){
    return {
      bx: Math.random() * 2 - 1,
      by: Math.random() * 2 - 1,
      u: Math.random(),                  // where on its loop it starts
      speed: Math.random() * 0.8 + 0.6,  // nearer-feeling stars move faster
      r: Math.random() * 1.1 + 0.3,
      base: Math.random() * 0.5 + 0.25,
      twSpeed: Math.random() * 0.0012 + 0.0004,
      twPhase: Math.random() * Math.PI * 2,
      depth: Math.random() * 0.6 + 0.4
    };
  }

  function resize(){
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // scatter the sky afresh only for a new width. A height-only change (a
    // phone's address bar sliding away while scrolling) keeps every star in
    // place, so the sky never jumps; the 1.15 leaves room for that taller window.
    if (W !== skyW){
      stars = [];
      skyW = W; skyH = H * 1.15;
      // about a third of the stars are on screen at any moment
      var n = Math.round(W * H / 5000 * 3);
      for (var i = 0; i < n; i++) stars.push(newStar());
    }
  }

  function smooth(v){ v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }

  function draw(now){
    if(document.documentElement.classList.contains("earth-intro-ready"))return;
    var t = now - startTime;
    // on a computer the sky leans a few pixels away from the cursor
    var tx = 0, ty = 0;
    if (mouse.active){
      tx = -((mouse.x / W) * 2 - 1) * 16;
      ty = -((mouse.y / H) * 2 - 1) * 12;
    }
    parallax.x += (tx - parallax.x) * 0.04;
    parallax.y += (ty - parallax.y) * 0.04;

    // one screen of scrolling carries a star about a fifth of the way along its loop
    var target = reduceMotion ? 0 : window.scrollY / Math.max(1, H) * 0.2 + boost;
    flight += (target - flight) * 0.1;

    ctx.clearRect(0, 0, W, H);
    var cx = W / 2 + focus.x, cy = skyH / 2.3 + focus.y;
    for (var i = 0; i < stars.length; i++){
      var s = stars[i];
      var ph = s.u + flight * s.speed;
      ph -= Math.floor(ph);
      var scale = FAR * Math.pow(SPAN, ph);
      var x = cx + s.bx * W * scale + parallax.x * s.depth;
      var y = cy + s.by * skyH * scale + parallax.y * s.depth;
      if (x < -3 || x > W + 3 || y < -3 || y > H + 3) continue;
      var flicker = reduceMotion ? 0 : Math.sin(t * s.twSpeed + s.twPhase) * 0.25;
      // fade in at the far end of the loop and out at the near end, so the wrap is never seen
      var edge = smooth(ph / 0.12) * smooth((1 - ph) / 0.12);
      var alpha = Math.max(0, Math.min(1, s.base + flicker)) * edge;
      if (alpha < 0.01) continue;
      ctx.beginPath();
      ctx.fillStyle = "rgba(255,255,255," + alpha.toFixed(3) + ")";
      ctx.arc(x, y, s.r * (0.7 + 0.3 * scale), 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }

  /* a long rush toward a point of the sky: window.skyFlyIn(ms, amount, x, y).
     The point becomes the new centre the stars stream out from. */
  window.skyFlyIn = function(ms, amount, x, y){
    if (reduceMotion) return;
    var from = performance.now();
    var dx = (x === undefined ? W / 2 : x) - W / 2;
    var dy = (y === undefined ? skyH / 2.3 : y) - skyH / 2.3;
    (function step(now){
      var k = Math.min(1, (now - from) / ms);
      // the same travel curve the camera uses: steady approach, soft landing
      var e = 1 - Math.pow(1 - k, 1.8);
      boost = amount * e;
      focus.x = dx * e;
      focus.y = dy * e;
      if (k < 1) requestAnimationFrame(step);
    })(from);
  };

  window.addEventListener("mousemove", function(e){
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", function(){ mouse.active = false; }, { passive: true });

  window.addEventListener("resize", resize, { passive: true });
  resize();
  requestAnimationFrame(draw);
})();
