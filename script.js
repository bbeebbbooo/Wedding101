(function () {
  const body = document.body;
  const waxButton = document.querySelector('.wax-hit-area');
  const backButton = document.querySelector('.back-button');
  const musicButton = document.querySelector('.music-button');
  const musicNote = document.querySelector('.music-note');
  const backgroundVideo = document.getElementById('second-page-video');
  const envelopeText = document.querySelector('.envelope-text');
  const storyPage = document.querySelector('.story-page');

  let hasOpened = false;
  let noteTimer = null;
  let wheelLock = false;

  window.addEventListener('load', () => {
    window.setTimeout(() => {
      body.classList.add('is-loaded');
    }, 800);

    prepareVideoForMobile();

    if (window.location.hash === '#invitation') {
      showInvitation(false, false);
    }
  });

  function prepareVideoForMobile() {
    if (!backgroundVideo) return;

    backgroundVideo.playsInline = true;
    backgroundVideo.setAttribute('playsinline', '');
    backgroundVideo.setAttribute('webkit-playsinline', '');
    backgroundVideo.setAttribute('autoplay', '');
    backgroundVideo.setAttribute('muted', '');

    // Mobile browsers require muted autoplay to render background video reliably.
    backgroundVideo.defaultMuted = true;
    backgroundVideo.muted = true;
    backgroundVideo.volume = 1;

    try {
      backgroundVideo.load();
      backgroundVideo.currentTime = 0;
    } catch (error) {}
  }

  function showMusicNote(message) {
    if (!musicNote) return;

    musicNote.innerHTML = message;
    musicNote.classList.add('is-visible');

    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => {
      musicNote.classList.remove('is-visible');
    }, 5200);
  }

  function updateMusicButton() {
    if (!musicButton || !backgroundVideo) return;

    if (backgroundVideo.paused) {
      musicButton.classList.remove('is-playing');
      musicButton.classList.add('is-paused');
      musicButton.setAttribute('aria-label', 'Play background video');
      musicButton.setAttribute('title', 'Play background video');
      return;
    }

    musicButton.classList.remove('is-paused');
    musicButton.classList.add('is-playing');

    if (backgroundVideo.muted) {
      musicButton.setAttribute('aria-label', 'Turn video sound on');
      musicButton.setAttribute('title', 'Turn video sound on');
    } else {
      musicButton.setAttribute('aria-label', 'Mute video sound');
      musicButton.setAttribute('title', 'Mute video sound');
    }
  }

  async function playMutedForVisibility() {
    if (!backgroundVideo) return false;

    try {
      backgroundVideo.muted = true;
      backgroundVideo.defaultMuted = true;
      await backgroundVideo.play();
      updateMusicButton();
      return true;
    } catch (error) {
      updateMusicButton();
      showMusicNote('If the video does not appear, tap the music button once.');
      return false;
    }
  }

  async function playWithSoundFromUserGesture() {
    if (!backgroundVideo) return false;

    try {
      backgroundVideo.muted = false;
      backgroundVideo.defaultMuted = false;
      backgroundVideo.volume = 1;
      await backgroundVideo.play();
      updateMusicButton();
      return true;
    } catch (error) {
      // Fallback: mobile may block sound. Keep video visible muted.
      try {
        backgroundVideo.muted = true;
        backgroundVideo.defaultMuted = true;
        await backgroundVideo.play();
      } catch (fallbackError) {}

      updateMusicButton();
      showMusicNote('Your browser blocked sound autoplay. The video is playing muted — tap the music button once to turn sound on.');
      return false;
    }
  }

  function pauseBackgroundVideo(resetToBeginning) {
    if (!backgroundVideo) return;

    backgroundVideo.pause();

    if (resetToBeginning) {
      try {
        backgroundVideo.currentTime = 0;
      } catch (error) {}
    }

    updateMusicButton();
  }

  function resetStoryScroll() {
    if (storyPage) storyPage.scrollTop = 0;
  }

  function showInvitation(pushToHistory, startSound) {
    if (hasOpened && body.classList.contains('is-opened')) return;

    hasOpened = true;
    resetStoryScroll();
    body.classList.remove('is-returning');
    body.classList.add('is-opening');

    if (backgroundVideo) {
      try {
        backgroundVideo.currentTime = 0;
      } catch (error) {}
    }

    // Important: call play immediately inside the wax click/touch gesture.
    // This is the best chance mobile browsers allow sound.
    if (startSound) {
      playWithSoundFromUserGesture();
    } else {
      playMutedForVisibility();
    }

    if (pushToHistory && window.location.hash !== '#invitation') {
      history.pushState({ page: 'invitation' }, '', '#invitation');
    }

    window.setTimeout(() => {
      body.classList.add('is-opened');

      // Safety call: ensures the video remains visible after animation finishes.
      if (backgroundVideo && backgroundVideo.paused) {
        if (startSound) {
          playWithSoundFromUserGesture();
        } else {
          playMutedForVisibility();
        }
      }
    }, 760);
  }

  function closeInvitation() {
    if (!hasOpened && !body.classList.contains('is-opened')) return;

    hasOpened = false;
    resetStoryScroll();
    body.classList.remove('is-opening', 'is-opened');
    body.classList.add('is-returning');
    pauseBackgroundVideo(true);

    window.setTimeout(() => {
      body.classList.remove('is-returning');
    }, 900);
  }

  function scrollStoryToNextSection(direction) {
    if (!storyPage || !body.classList.contains('is-opened')) return;

    const sections = Array.from(storyPage.querySelectorAll('.story-section'));
    if (!sections.length) return;

    const currentScroll = storyPage.scrollTop;
    const sectionTops = sections.map((section) => section.offsetTop);
    let currentIndex = 0;

    for (let index = 0; index < sectionTops.length; index += 1) {
      if (Math.abs(currentScroll - sectionTops[index]) < storyPage.clientHeight * 0.45 || currentScroll >= sectionTops[index]) {
        currentIndex = index;
      }
    }

    const nextIndex = Math.max(0, Math.min(sections.length - 1, currentIndex + direction));
    storyPage.scrollTo({
      top: sectionTops[nextIndex],
      behavior: 'smooth'
    });
  }

  if (storyPage) {
    storyPage.addEventListener('wheel', (event) => {
      if (Math.abs(event.deltaY) < 28 || wheelLock) return;

      event.preventDefault();
      wheelLock = true;
      scrollStoryToNextSection(event.deltaY > 0 ? 1 : -1);

      window.setTimeout(() => {
        wheelLock = false;
      }, 720);
    }, { passive: false });
  }

  function goBackToEnvelope() {
    if (window.location.hash === '#invitation') {
      history.back();
    } else {
      closeInvitation();
    }
  }

  if (waxButton) {
    waxButton.addEventListener('click', () => showInvitation(true, true));

    waxButton.addEventListener('touchstart', () => {
      if (envelopeText) envelopeText.classList.add('glowing');
    }, { passive: true });

    waxButton.addEventListener('touchend', (event) => {
      event.preventDefault();
      showInvitation(true, true);
    }, { passive: false });

    waxButton.addEventListener('mouseenter', () => {
      if (envelopeText) envelopeText.classList.add('glowing');
    });

    waxButton.addEventListener('mouseleave', () => {
      if (envelopeText) envelopeText.classList.remove('glowing');
    });
  }

  if (backButton) {
    backButton.addEventListener('click', goBackToEnvelope);
  }

  if (musicButton && backgroundVideo) {
    musicButton.addEventListener('click', async () => {
      if (backgroundVideo.paused) {
        await playWithSoundFromUserGesture();
        return;
      }

      if (backgroundVideo.muted) {
        await playWithSoundFromUserGesture();
      } else {
        backgroundVideo.muted = true;
        backgroundVideo.defaultMuted = true;
        updateMusicButton();
        showMusicNote('Video sound muted. Tap again to turn the sound back on.');
      }
    });

    backgroundVideo.addEventListener('canplay', () => {
      if (body.classList.contains('is-opened') && backgroundVideo.paused) {
        playMutedForVisibility();
      }
    });

    backgroundVideo.addEventListener('play', updateMusicButton);
    backgroundVideo.addEventListener('pause', updateMusicButton);
    backgroundVideo.addEventListener('volumechange', updateMusicButton);
    backgroundVideo.addEventListener('error', () => {
      updateMusicButton();
      showMusicNote('The background video could not be loaded. Keep the videos folder next to index.html.');
    });
  }

  window.addEventListener('popstate', () => {
    if (window.location.hash === '#invitation') {
      showInvitation(false, false);
    } else {
      closeInvitation();
    }
  });

  document.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && !body.classList.contains('is-opened')) {
      showInvitation(true, true);
    }

    if ((event.key === 'ArrowDown' || event.key === 'PageDown') && body.classList.contains('is-opened')) {
      event.preventDefault();
      scrollStoryToNextSection(1);
    }

    if ((event.key === 'ArrowUp' || event.key === 'PageUp') && body.classList.contains('is-opened')) {
      event.preventDefault();
      scrollStoryToNextSection(-1);
    }

    if (event.key === 'Escape' && body.classList.contains('is-opened')) {
      goBackToEnvelope();
    }
  });
})();
