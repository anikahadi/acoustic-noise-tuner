(function(){
  // Mobile navigation
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', function(){
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute(
        'aria-label',
        open ? 'Close navigation menu' : 'Open navigation menu'
      );
    });

    navLinks.querySelectorAll('a').forEach(function(link){
      link.addEventListener('click', function(){
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.setAttribute(
          'aria-label',
          'Open navigation menu'
        );
      });
    });
  }


  // Interactive demo
  const pitch = document.getElementById('pitch');
  const rpm = document.getElementById('rpm');

  const dbValue = document.getElementById('dbValue');
  const pitchValue = document.getElementById('pitchValue');
  const rpmValue = document.getElementById('rpmValue');

  const meterFill = document.getElementById('meterFill');
  const status = document.getElementById('status');
  const insight = document.getElementById('insight');

  const rotor = document.getElementById('demoRotor');
  const reset = document.getElementById('resetBtn');
  const soundBtn = document.getElementById('soundBtn');
  const waveform = document.getElementById('waveform');
  const referenceMarker = document.getElementById('referenceMarker');
  const presets = document.querySelectorAll('.preset');


  // ============================================
  // AUDIO VARIABLES
  // ============================================

  let audioCtx = null;
  let osc = null;
  let gain = null;
  let soundOn = false;


  // ============================================
  // DECIBEL SIMULATION
  // ============================================

  function noise(p, r){
    return 48 +
      0.34 * p +
      0.0009 * p * p +
      ((r - 1200) / 600) * 3;
  }


  // ============================================
  // UPDATE DEMO
  // ============================================

  function update(){

    if(!pitch || !rpm) return;

    const p = Number(pitch.value);
    const r = Number(rpm.value);

    const db = noise(p, r);


    // Display values
    pitchValue.textContent = p + '°';
    rpmValue.textContent = r + ' RPM';
    dbValue.textContent = db.toFixed(1);

    // Persist the latest reading so the Compare page can use it.
    try {
      localStorage.setItem('acousticNoiseLastDb', db.toFixed(1));
    } catch(e) {}

    if(referenceMarker){
      const refPercent = Math.min(100, Math.max(0, ((db - 50) / 50) * 100));
      referenceMarker.style.left = refPercent + '%';
    }

    if(waveform){
      waveform.hidden = !soundOn;
    }


    // dB meter
    meterFill.style.width =
      Math.min(
        100,
        Math.max(
          0,
          ((db - 45) / 40) * 100
        )
      ) + '%';


    // Noise status
    if(db < 58) {
      status.textContent = 'QUIET';
    }
    else if(db < 70) {
      status.textContent = 'MODERATE';
    }
    else {
      status.textContent = 'HIGH';
    }


    // Educational insight
    if(p < 20) {
      insight.textContent =
        'Low pitch: a gentle starting state. Try increasing the angle.';
    }
    else if(p < 55) {
      insight.textContent =
        'Mid pitch: the acoustic level is rising. Compare it with the low state.';
    }
    else {
      insight.textContent =
        'High pitch: the simulated noise is now much stronger.';
    }


    // Rotor animation
    if(rotor){
      const speed =
        5 - ((r - 800) / 1000) * 3.5;

      rotor.style.animationDuration =
        speed + 's';
    }


    // ==========================================
    // SOUND
    // ==========================================

    if(soundOn && gain && osc && audioCtx){

      const now =
        audioCtx.currentTime;


      /*
        Original simple sound:

        Blade pitch → frequency
        RPM → small frequency adjustment
        dB → volume
      */

      const targetFrequency =
        150 +
        (p / 90) * 500 +
        (r - 800) * 0.05;


      const targetGain =
        0.015 +
        Math.min(
          0.035,
          Math.max(
            0,
            (db - 48) / 100
          )
        );


      // Smooth frequency change
      osc.frequency.setTargetAtTime(
        targetFrequency,
        now,
        0.05
      );


      // Smooth volume change
      gain.gain.setTargetAtTime(
        targetGain,
        now,
        0.08
      );
    }
  }


  // ============================================
  // ENABLE SOUND
  // ============================================

  function enableSound(){

    /*
      Create AudioContext only after
      user interaction.
    */

    if(!audioCtx){

      const AudioContextClass =
        window.AudioContext ||
        window.webkitAudioContext;


      if(!AudioContextClass){

        soundBtn.textContent =
          'Audio unavailable';

        return;
      }


      // Create AudioContext
      audioCtx =
        new AudioContextClass();


      // Create ONE oscillator
      osc =
        audioCtx.createOscillator();


      // Create volume controller
      gain =
        audioCtx.createGain();


      // ========================================
      // ORIGINAL SOUND
      // ========================================

      osc.type = 'sine';


      // Connect oscillator → gain → speaker
      osc.connect(gain);

      gain.connect(
        audioCtx.destination
      );


      // Start silent
      gain.gain.value = 0;


      // Start oscillator
      osc.start();
    }


    // Resume AudioContext if browser suspended it
    if(audioCtx.state === 'suspended'){
      audioCtx.resume();
    }


    const now =
      audioCtx.currentTime;


    // Toggle sound
    soundOn = !soundOn;


    // ==========================================
    // SOUND ON
    // ==========================================

    if(soundOn){

      soundBtn.textContent =
        '■ Mute Sound';


      // Update current pitch/RPM sound
      update();


      // Smooth fade in
      gain.gain.setTargetAtTime(
        0.02,
        now,
        0.12
      );
    }


    // ==========================================
    // SOUND OFF
    // ==========================================

    else{

      soundBtn.textContent =
        '▶ Enable Sound';

      if(waveform) waveform.hidden = true;

      // Smooth fade out
      gain.gain.setTargetAtTime(
        0,
        now,
        0.12
      );
    }
  }


  // ============================================
  // PITCH SLIDER
  // ============================================

  if(pitch){
    pitch.addEventListener(
      'input',
      update
    );
  }


  // ============================================
  // RPM SLIDER
  // ============================================

  if(rpm){
    rpm.addEventListener(
      'input',
      update
    );
  }


  // ============================================
  // SOUND BUTTON
  // ============================================

  if(soundBtn){
    soundBtn.addEventListener(
      'click',
      enableSound
    );
  }


  // ============================================
  // RESET BUTTON
  // ============================================

  if(reset){
    reset.addEventListener(
      'click',
      function(){

        pitch.value = 0;
        rpm.value = 1200;
        if(soundOn && gain && audioCtx){
          gain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.08);
          soundOn = false;
          if(soundBtn) soundBtn.textContent = '▶ Enable Sound';
          if(waveform) waveform.hidden = true;
        }
        presets.forEach(function(item){ item.classList.remove('active'); });

        update();
      }
    );
  }


  // ============================================
  // PRESETS
  // ============================================

  presets.forEach(function(button){
    button.addEventListener('click', function(){
      if(!pitch || !rpm) return;
      pitch.value = button.dataset.pitch;
      rpm.value = button.dataset.rpm;
      presets.forEach(function(item){ item.classList.remove('active'); });
      button.classList.add('active');
      update();
    });
  });

  if(pitch){
  }
  if(rpm){
  }

  // Blade mechanics interactive states
  const bladeDiagram = document.querySelector('.blade-diagram');
  const angleButtons = document.querySelectorAll('.angle-btn');
  const angleLabel = document.getElementById('angleLabel');
  const angleHint = document.getElementById('angleHint');
  const angleStates = [
    ['LOW PITCH', 'low angle of attack'],
    ['MEDIUM PITCH', 'balanced blade angle'],
    ['HIGH PITCH', 'higher angle of attack']
  ];
  angleButtons.forEach(function(button, index){
    button.addEventListener('click', function(){
      if(!bladeDiagram) return;
      angleButtons.forEach(function(item){ item.classList.remove('active'); });
      button.classList.add('active');
      bladeDiagram.style.animation = 'none';
      bladeDiagram.style.transform = 'rotate(' + button.dataset.angle + 'deg)';
      if(angleLabel) angleLabel.textContent = angleStates[index][0];
      if(angleHint) angleHint.textContent = angleStates[index][1];
    });
  });

  // Reset the visitor experience from the Learn More exit point.
  const resetExperience = document.getElementById('resetExperience');
  if(resetExperience){
    resetExperience.addEventListener('click', function(){
      try { localStorage.removeItem('acousticNoiseLastDb'); } catch(e) {}
      window.location.href = 'index.html';
    });
  }

  // ============================================
  // INITIAL UPDATE
  // ============================================

  update();

})();