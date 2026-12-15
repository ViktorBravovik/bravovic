// The signature palette. Colours are defined once, in :root of ride.css;
// this reads them so the 3D scene and the captions can never drift apart.
// Rule: amber (signal) means "something is firing" and is used for nothing else.
window.NR = window.NR || {};
(function(){
  const css = getComputedStyle(document.documentElement);
  const read = (name)=> new THREE.Color(css.getPropertyValue(name).trim());
  NR.palette = {
    bg: read('--bg'),
    tissue: read('--tissue'),        // dendrites, axon, ambient network
    membrane: read('--membrane'),    // soma rim, tips
    nucleus: read('--nucleus'),      // bright cell centre
    signal: read('--signal'),        // impulses, firing
    signalHot: read('--signal-hot'), // head of a firing wave
  };

  // A section's tone is a small hue shift around the base tissue colour:
  // -1 leans teal, +1 leans violet. A lesson drifts across this range along the ride.
  const TONE_DEGREES = 40;
  NR.toneFor = (i, n)=> n <= 1 ? 0 : -0.6 + 1.2 * i / (n - 1);
  NR.toneColor = function(tone){
    const hsl = { h:0, s:0, l:0 };
    NR.palette.tissue.getHSL(hsl);
    const h = (hsl.h + (tone * TONE_DEGREES) / 360 + 1) % 1;
    return new THREE.Color().setHSL(h, hsl.s, hsl.l);
  };
  // quieter version of a colour, for the ambient network
  NR.muted = function(color, keep){
    const hsl = { h:0, s:0, l:0 };
    color.getHSL(hsl);
    return new THREE.Color().setHSL(hsl.h, hsl.s * keep, hsl.l * 0.9);
  };
})();
