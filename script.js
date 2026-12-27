document.addEventListener("DOMContentLoaded", () => {
  const MOBILE_QUERY = "(max-width: 800px)";
  const mobileMedia = window.matchMedia(MOBILE_QUERY);

  //footer shared weatherrrr
  const temperatureApiKey =
    typeof config !== "undefined" && config.MY_KEY ? config.MY_KEY : "";

  const latitude = 45.3032;
  const longitude = -121.7593;

  const colorOrange = [255, 165, 0];
  const colorBlue = [0, 0, 255];
  const colorBlack = [0, 0, 0];
  const colorPurple = [128, 0, 128];
  const colorDarkBlue = [0, 0, 139];

  let currentTemperature = null;
  let sunrise = null;
  let sunset = null;
  let webcamSunDays = [];

  function updateHomeWebcamVisibility() {
    const now = Date.now();
    const buffer = 30 * 60 * 1000;
    const visible = webcamSunDays.some(day =>
      now >= day.sunrise * 1000 - buffer &&
      now < day.sunset * 1000 + buffer
    );
    document.body.classList.toggle("home-webcam-daylight", visible);
  }

  // -------------------------------------------------
  // Main page slected projects
  const siteShell = document.getElementById("site-shell");
  const projectsToggle = document.getElementById("projects-toggle");
  const projectsColumn = document.getElementById("projects-column");
  const projectMedia = document.getElementById("project-media");
  const mediaEmpty = document.getElementById("project-media-empty");
  const projectEntries = [...document.querySelectorAll(".project-entry")];
  const mediaSets = [...document.querySelectorAll(".media-set")];
  const educationToggle = document.getElementById("education-toggle");
  const education = document.getElementById("education");
  const mobileProjects = document.getElementById("mobile-projects");

  let projectsOpen = false;
  let lockedProject = null;
  let mobileProjectsBuilt = false;

  function markMediaLoaded(img) {
    if (!img) return;

  
    if (img.complete && img.naturalWidth > 0 && !img.dataset.src) {
      requestAnimationFrame(() => img.classList.add("is-loaded"));
      return;
    }

    img.addEventListener(
      "load",
      () => requestAnimationFrame(() => img.classList.add("is-loaded")),
      { once: true }
    );
  }

  function hydrateImage(img) {
    if (!img || img.dataset.hydrated === "true") return;


    img.addEventListener(
      "load",
      () => requestAnimationFrame(() => img.classList.add("is-loaded")),
      { once: true }
    );

    if (img.dataset.srcset) {
      img.srcset = img.dataset.srcset;
    }

    if (img.dataset.src) {
      img.src = img.dataset.src;
    }

    img.dataset.hydrated = "true";
  }

  function hydrateVideo(video) {
    if (!video || video.dataset.hydrated === "true") return;

    const source = video.querySelector("source[data-src]");

    if (source?.dataset.src) {
      source.src = source.dataset.src;
      source.removeAttribute("data-src");
    } else if (video.dataset.src) {
      video.src = video.dataset.src;
    }

    video.preload = "metadata";
    video.dataset.hydrated = "true";
    video.load();
  }

  function hydrateMediaSet(mediaSet) {
    if (!mediaSet) return;

    mediaSet.querySelectorAll("img[data-src], img[data-srcset]").forEach(hydrateImage);
    mediaSet.querySelectorAll("video").forEach((video) => {
      if (video.dataset.src || video.querySelector("source[data-src]")) {
        hydrateVideo(video);
      }
    });
  }

  function showProject(projectName) {
    if (mediaEmpty) mediaEmpty.hidden = true;

    mediaSets.forEach((set) => {
      const isVisible = set.dataset.media === projectName;
      set.classList.toggle("is-visible", isVisible);

      if (isVisible) {
        hydrateMediaSet(set);
      }
    });

    projectEntries.forEach((entry) => {
      entry.classList.toggle("is-active", entry.dataset.project === projectName);
      entry.classList.toggle("is-expanded", entry.dataset.project === lockedProject);
      entry.setAttribute("aria-expanded", String(entry.dataset.project === lockedProject));
    });

    if (projectMedia) projectMedia.scrollTop = 0;
  }

  function clearProject() {
    mediaSets.forEach((set) => set.classList.remove("is-visible"));
    projectEntries.forEach((entry) => {
      entry.classList.remove("is-active", "is-expanded");
      entry.setAttribute("aria-expanded", "false");
    });
    if (mediaEmpty) mediaEmpty.hidden = false;
  }

  function buildMobileProjects() {
    if (!mobileProjects || mobileProjectsBuilt) return;

    mobileProjects.innerHTML = "";

    projectEntries.forEach((entry) => {
      const projectName = entry.dataset.project;
      const title = entry.querySelector("h2");
      const description = entry.querySelector("p");
      const mediaSet = document.querySelector(
        `.media-set[data-media="${projectName}"]`
      );

      if (!title || !description || !mediaSet) return;

      const mediaItems = [...mediaSet.querySelectorAll("img, video")];
      if (!mediaItems.length) return;

      let currentIndex = 0;

      const project = document.createElement("article");
      project.className = "mobile-project";
      project.dataset.project = projectName;

      const projectTitle = document.createElement("h2");
      projectTitle.className = "mobile-project-title";
      projectTitle.innerHTML = title.innerHTML;

      const mediaWrap = document.createElement("div");
      mediaWrap.className = "mobile-project-image-wrap";

      const displayImage = document.createElement("img");
      displayImage.className = "mobile-project-image";
      displayImage.loading = "eager";

      const displayVideo = document.createElement("video");
      displayVideo.className = "mobile-project-image";
      displayVideo.muted = true;
      displayVideo.loop = true;
      displayVideo.playsInline = true;
      displayVideo.style.display = "none";

      const prevButton = document.createElement("button");
      prevButton.className = "mobile-project-prev";
      prevButton.type = "button";
      prevButton.setAttribute("aria-label", "Previous image");

      const nextButton = document.createElement("button");
      nextButton.className = "mobile-project-next";
      nextButton.type = "button";
      nextButton.setAttribute("aria-label", "Next image");

      const counter = document.createElement("div");
      counter.className = "mobile-project-counter";

      const projectDescription = document.createElement("div");
      projectDescription.className = "mobile-project-description";
      projectDescription.innerHTML = description.innerHTML;

      function showSlide(index) {
        currentIndex = (index + mediaItems.length) % mediaItems.length;
        const item = mediaItems[currentIndex];

        displayVideo.pause();
        displayVideo.style.display = "none";
        displayImage.classList.remove("is-loaded");
        displayImage.removeAttribute("srcset");

        if (item.tagName === "IMG") {
          const blurSrc = item.getAttribute("src") || "";
          const fullSrc = item.dataset.src || item.currentSrc || item.src || "";
          const fullSrcset = item.dataset.srcset || "";

          displayImage.src = blurSrc;
          displayImage.alt = item.alt || title.textContent.trim();
          displayImage.classList.add("progressive-media");
          displayImage.style.display = "block";

          
          requestAnimationFrame(() => {
            displayImage.addEventListener(
              "load",
              () => requestAnimationFrame(() => displayImage.classList.add("is-loaded")),
              { once: true }
            );

            if (fullSrcset) displayImage.srcset = fullSrcset;
            displayImage.src = fullSrc;
          });
        } else if (projectName === "ghost-v1" || projectName === "tokens") {
          displayImage.style.display = "none";
          displayVideo.poster = item.poster;
          displayVideo.src = item.dataset.src || item.src;
          displayVideo.style.display = "block";
          displayVideo.play().catch(() => {});
        } else {
          const poster = item.dataset.poster || item.poster || "";
          displayImage.src = poster;
          displayImage.alt = title.textContent.trim();
          displayImage.style.display = poster ? "block" : "none";
        }

        counter.textContent = `${currentIndex + 1} / ${mediaItems.length}`;
      }

      prevButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        showSlide(currentIndex - 1);
      });

      nextButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        showSlide(currentIndex + 1);
      });

      mediaWrap.append(displayImage, displayVideo, prevButton, nextButton);
      project.append(projectTitle, mediaWrap, counter, projectDescription);
      mobileProjects.appendChild(project);

      showSlide(0);
    });

    mobileProjectsBuilt = true;
  }

  function setProjectsOpen(open) {
    projectsOpen = open;

    siteShell?.classList.toggle("projects-open", open);

    if (projectsToggle) {
      projectsToggle.classList.toggle("is-active", open);
      projectsToggle.setAttribute("aria-expanded", String(open));
      projectsToggle.textContent = open ? "return" : "See selected projects";
    }

    projectsColumn?.setAttribute("aria-hidden", String(!open));

    if (open) {
      if (mobileMedia.matches) buildMobileProjects();
    } else {
      resetRecentSnapshotPreview();
      lockedProject = null;
      siteShell?.classList.remove("project-selected");
      clearProject();
      window.scrollTo(0, 0);

      if (projectsColumn) projectsColumn.scrollTop = 0;
      if (projectMedia) projectMedia.scrollTop = 0;
    }
  }

  if (projectsToggle && siteShell) {
    projectsToggle.addEventListener("click", () => {
      setProjectsOpen(!projectsOpen);
    });
  }

  projectEntries.forEach((entry) => {
    const projectName = entry.dataset.project;
    entry.setAttribute("aria-expanded", "false");

    entry.addEventListener("click", () => {
      if (mobileMedia.matches) return;

      if (lockedProject === projectName) {
        lockedProject = null;
        siteShell?.classList.remove("project-selected");
        clearProject();
        return;
      }
      lockedProject = projectName;
      siteShell?.classList.add("project-selected");
      showProject(projectName);
    });

    entry.addEventListener("keydown", (event) => {
      if (
        (event.key === "Enter" || event.key === " ") &&
        !mobileMedia.matches
      ) {
        event.preventDefault();
        entry.click();
      }
    });
  });

  if (educationToggle) {
    educationToggle.addEventListener("click", () => {
      const expanded = education?.classList.toggle("is-visible") ?? false;
      educationToggle.setAttribute("aria-expanded", String(expanded));
    });
  }

  const descriptionEducationToggle = document.getElementById("description-education-toggle");
  const descriptionEducation = document.getElementById("description-education");
  descriptionEducationToggle?.addEventListener("click", () => {
    const expanded = descriptionEducation?.classList.toggle("is-visible") ?? false;
    descriptionEducationToggle.setAttribute("aria-expanded", String(expanded));
  });

  if (mobileMedia.matches) buildMobileProjects();

  function handleLayoutChange(event) {
    window.scrollTo(0, 0);

    if (event.matches) {
      buildMobileProjects();
    } else {
      if (projectsColumn) projectsColumn.scrollTop = 0;
      if (projectMedia) projectMedia.scrollTop = 0;
    }
  }

  if (typeof mobileMedia.addEventListener === "function") {
    mobileMedia.addEventListener("change", handleLayoutChange);
  } else if (typeof mobileMedia.addListener === "function") {
    mobileMedia.addListener(handleLayoutChange);
  }

 
  // Description page: View All snapshot archive
  const snapshotArchive = document.getElementById("snapshot-archive");
  const liveSnapshot = document.getElementById("live-snapshot");

  const SNAPSHOT_SERVER = "https://snapshots.jakekuerbis.com";

  let snapshotArchiveLoaded = false;
  let snapshotArchiveLoading = false;

  function snapshotUrl(src) {
    if (!src) return "";

    if (/^https?:\/\//i.test(src)) {
      return src;
    }

    if (src.startsWith("/")) {
      return `${SNAPSHOT_SERVER}${src}`;
    }

    return `${SNAPSHOT_SERVER}/${src}`;
  }

  // Filenames use UTC timestamps. Format the capture in Oregon local time,
  // accounting for daylight saving time automatically.
  const captureDateFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit"
  });
  const captureTimeFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit", hour12: true
  });
  function parseSnapshotCapture(src) {
    const match = decodeURIComponent(src).match(/(\d{4})-(\d{2})-(\d{2})T(\d{2})[-:](\d{2})[-:](\d{2})(?:[-.](\d{1,3}))?Z/i);
    if (!match) return null;
    const stamp = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}.${(match[7] || "0").padEnd(3, "0")}Z`;
    const date = new Date(stamp);
    if (Number.isNaN(date.getTime())) return null;
    const parts = Object.fromEntries(captureDateFormatter.formatToParts(date)
      .filter(p => p.type !== "literal").map(p => [p.type, p.value]));
    return {
      dateKey: `${parts.year}-${parts.month}-${parts.day}`,
      dateLabel: `${parts.month}/${parts.day}/${parts.year.slice(-2)}`,
      timeLabel: captureTimeFormatter.format(date),
      weekday: new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", weekday: "long" }).format(date)
    };
  }

  // Open-Meteo: modelled daily snowfall (cm), displayed as inches.
  // Historical reanalysis can lag by several days; recent dates use forecast data.
  const WEATHER_LAT = 45.3318;
  const WEATHER_LON = -121.7119;
  async function loadSnowfallForSnapshots(dates, records) {
    if (!dates.size) return;
    const sorted = [...dates].sort();
    const results = new Map();
    const todayParts = Object.fromEntries(captureDateFormatter.formatToParts(new Date())
      .filter(p => p.type !== "literal").map(p => [p.type, p.value]));
    const localToday = `${todayParts.year}-${todayParts.month}-${todayParts.day}`;
    const todayUTC = new Date(`${localToday}T12:00:00Z`);
    const cutoff = new Date(todayUTC.getTime() - 6 * 86400000).toISOString().slice(0, 10);
    const base = `latitude=${WEATHER_LAT}&longitude=${WEATHER_LON}&daily=snowfall_sum&timezone=America%2FLos_Angeles`;
    async function readWeather(url) {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Weather API ${response.status}`);
      const data = await response.json();
      if (!data.daily?.time || !data.daily?.snowfall_sum) throw new Error("Missing snowfall data");
      data.daily.time.forEach((day, i) => {
        const cm = data.daily.snowfall_sum[i];
        if (typeof cm === "number" && Number.isFinite(cm)) results.set(day, cm / 2.54);
      });
    }
    const tasks = [];
    if (sorted[0] <= cutoff) {
      const end = sorted[sorted.length - 1] < cutoff ? sorted[sorted.length - 1] : cutoff;
      tasks.push(readWeather(`https://archive-api.open-meteo.com/v1/archive?${base}&start_date=${sorted[0]}&end_date=${end}`));
    }
    if (sorted[sorted.length - 1] > cutoff) {
      tasks.push(readWeather(`https://api.open-meteo.com/v1/forecast?${base}&past_days=7&forecast_days=1`));
    }
    await Promise.allSettled(tasks);
    records.forEach(({ dateKey, snowLine }) => {
      const inches = results.get(dateKey);
      snowLine.textContent = Number.isFinite(inches)
        ? `${Number(inches.toFixed(1))}” Snowfall` : "— Snowfall";
    });
  }

  const snapshotModeToggle = document.getElementById("snapshot-mode-toggle");
  const snapshotPagination = document.getElementById("snapshot-pagination");
  const PAGE_SIZE = 6;
  let allSnapshotSources = [];
  let currentSnapshotPage = 1;
  let snapshotImageMode = true;

  const liveSnapshotCard = document.getElementById("live-snapshot-card");
  const liveDate = document.getElementById("live-date");
  const liveTime = document.getElementById("live-time");
  const liveSnowfall = document.getElementById("live-snowfall");
  async function updateLiveSnowfall() {
    if (!liveSnowfall) return;
    try {
      // Same Timberline coordinates and daily snowfall metric as archived snapshots.
      // This is today's modeled total, not an observed live snow-depth measurement.
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${WEATHER_LAT}&longitude=${WEATHER_LON}&daily=snowfall_sum&timezone=America%2FLos_Angeles&forecast_days=1`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Weather API ${response.status}`);
      const data = await response.json();
      const cm = data.daily?.snowfall_sum?.[0];
      liveSnowfall.textContent = typeof cm === "number" && Number.isFinite(cm)
        ? `${Number((cm / 2.54).toFixed(1))}” Snowfall` : "— Snowfall";
    } catch (error) {
      liveSnowfall.textContent = "— Snowfall";
      console.warn("Live snowfall unavailable:", error);
    }
  }
  updateLiveSnowfall();
  setInterval(updateLiveSnowfall, 60 * 60 * 1000);
  function updateLiveSnapshotInfo() {
    const now = new Date();
    if (liveDate) liveDate.textContent = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles", month: "numeric", day: "numeric", year: "numeric"
    }).format(now);
    if (liveTime) liveTime.textContent = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit", hour12: true
    }).format(now);
  }
  function updateLiveSnapshotMode() {
    liveSnapshotCard?.classList.toggle("show-image", snapshotImageMode);
    updateLiveSnapshotInfo();
  }
  updateLiveSnapshotMode();
  setInterval(updateLiveSnapshotInfo, 60000);


  function paginationButton(label, target, disabled = false, active = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "snapshot-page-button" + (active ? " is-active" : "");
    button.textContent = label;
    button.disabled = disabled;
    if (active) button.setAttribute("aria-current", "page");
    if (!disabled) button.addEventListener("click", () => {
      currentSnapshotPage = target;
      renderSnapshotArchive();
    });
    return button;
  }

  function renderSnapshotPagination() {
    if (!snapshotPagination) return;
    snapshotPagination.replaceChildren();
    snapshotPagination.hidden = snapshotImageMode;
    if (snapshotImageMode) return;

    const total = Math.ceil(allSnapshotSources.length / PAGE_SIZE);
    if (total < 2) return;
    currentSnapshotPage = Math.min(Math.max(1, currentSnapshotPage), total);

    const add = (label, target, disabled, description) => {
      const button = paginationButton(label, target, disabled);
      button.setAttribute("aria-label", description);
      snapshotPagination.appendChild(button);
    };

    add("<", Math.min(total, currentSnapshotPage + 10), currentSnapshotPage === total, "Back 10 weeks");
    add("Backward", currentSnapshotPage + 1, currentSnapshotPage === total, "Previous week");
    const separator = document.createElement("span");
    separator.textContent = "/";
    separator.setAttribute("aria-hidden", "true");
    snapshotPagination.appendChild(separator);
    add("Forward", currentSnapshotPage - 1, currentSnapshotPage === 1, "Next week");
    add(">", Math.max(1, currentSnapshotPage - 10), currentSnapshotPage === 1, "Forward 10 weeks");
  }

  function renderSnapshotArchive() {
    if (!snapshotArchive) return;
    snapshotArchive.replaceChildren();
    snapshotArchive.classList.toggle("show-images", snapshotImageMode);
    snapshotArchive.classList.toggle("text-page", !snapshotImageMode);
    const sources = snapshotImageMode ? allSnapshotSources :
      allSnapshotSources.slice((currentSnapshotPage - 1) * PAGE_SIZE, currentSnapshotPage * PAGE_SIZE);
    const dates = new Set();
    const records = [];
    sources.forEach((src) => {
      const capture = parseSnapshotCapture(src);
      const wrapper = document.createElement("div");
      wrapper.className = "snapshot-item";
      const img = document.createElement("img");
      img.className = "snapshot";
      img.alt = "Mount Hood sunset capture";
      img.loading = "lazy";
      img.addEventListener("error", () => wrapper.classList.add("image-unavailable"));
      img.addEventListener("load", () => wrapper.classList.remove("image-unavailable"));
      img.src = snapshotUrl(src);
      const metrics = document.createElement("div");
      metrics.className = "snapshot-metrics";
      const dateLine = document.createElement("span");
      const timeLine = document.createElement("span");
      const snowLine = document.createElement("span");
      dateLine.textContent = capture ? capture.dateLabel : "Date unavailable";
      timeLine.textContent = capture ? capture.timeLabel : "Time unavailable";
      snowLine.textContent = "— Snowfall";
      metrics.append(dateLine, timeLine, snowLine);
      wrapper.append(img, metrics);
      snapshotArchive.appendChild(wrapper);
      if (capture && !snapshotImageMode) {
        dates.add(capture.dateKey);
        records.push({dateKey: capture.dateKey, snowLine});
      }
    });
    if (records.length) loadSnowfallForSnapshots(dates, records);
    renderSnapshotPagination();
  }

  snapshotModeToggle?.addEventListener("click", () => {
    snapshotImageMode = !snapshotImageMode;
    snapshotModeToggle.textContent = snapshotImageMode ? "View Text" : "View Snapshots";
    snapshotModeToggle.setAttribute("aria-pressed", String(snapshotImageMode));
    updateLiveSnapshotMode();
    renderSnapshotArchive();
  });

  const seeMore = document.getElementById("circadian-see-more");
  const recentPreview = document.getElementById("recent-snapshot-preview");
  let previewRequest = 0;
  let previewPending = false;

  function resetRecentSnapshotPreview() {
    previewRequest++;
    previewPending = false;
    if (recentPreview) {
      recentPreview.hidden = true;
      recentPreview.replaceChildren();
    }
    if (seeMore) {
      seeMore.hidden = false;
      seeMore.textContent = "(see more)";
      seeMore.removeAttribute("aria-busy");
      seeMore.setAttribute("aria-expanded", "false");
    }
    const leftColumn = siteShell?.querySelector(".column-left");
    if (leftColumn) leftColumn.scrollTop = 0;
  }

  function finishPreviewRequest() {
    previewPending = false;
    seeMore?.removeAttribute("aria-busy");
  }

  function renderRecentSnapshotPreview() {
    if (!recentPreview || !previewPending) return;
    const request = previewRequest;
    const sources = allSnapshotSources.slice(0, 6);
    if (!sources.length) {
      finishPreviewRequest();
      return;
    }
    const links = sources.map((src, index) => {
      const link = document.createElement("a");
      link.href = "#description";
      const img = document.createElement("img");
      img.alt = "Recent Mount Hood sunset snapshot";
      link.appendChild(img);
      const row = document.createElement("div");
      row.className = "recent-snapshot-row";
      const label = document.createElement("span");
      label.className = "recent-snapshot-weekday";
      label.textContent = `${index + 2}.`;
      row.append(label, link);
      return { row, img, src };
    });
    // Keep the preview out of the layout until its newest image is ready.
    const first = links[0].img;
    const reveal = async () => {
      try { if (first.decode) await first.decode(); } catch (_) {}
      if (request !== previewRequest || !previewPending) return;
      if (!first.naturalWidth) { finishPreviewRequest(); return; }
      recentPreview.replaceChildren(...links.map(({row}) => row));
      recentPreview.hidden = false;
      seeMore.setAttribute("aria-expanded", "true");
      seeMore.textContent = "(see less)";
      finishPreviewRequest();
    };
    first.addEventListener("load", reveal, { once: true });
    first.addEventListener("error", () => {
      if (request === previewRequest) finishPreviewRequest();
    }, { once: true });
    links.forEach(({img, src}) => { img.src = snapshotUrl(src); });
    if (first.complete && first.naturalWidth) reveal();
  }

  seeMore?.addEventListener("click", () => {
    if (!recentPreview || previewPending) return;
    if (!recentPreview.hidden) {
      const leftColumn = siteShell?.querySelector(".column-left");
      const scrollTop = leftColumn?.scrollTop || 0;
      resetRecentSnapshotPreview();
      if (leftColumn) leftColumn.scrollTop = scrollTop;
      return;
    }
    previewRequest++;
    previewPending = true;
    seeMore.setAttribute("aria-busy", "true");
    if (snapshotArchiveLoaded) renderRecentSnapshotPreview();
    else loadSnapshotArchive();
  });

  async function loadSnapshotArchive() {
    if (!snapshotArchive || snapshotArchiveLoaded || snapshotArchiveLoading) {
      return;
    }

    snapshotArchiveLoading = true;

    try {
      const response = await fetch(`${SNAPSHOT_SERVER}/?t=${Date.now()}`, {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(
          `Snapshot archive request failed: ${response.status}`
        );
      }

      const html = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");

      let snapshots = Array.from(doc.querySelectorAll("img"))
        .map((img) => img.getAttribute("src"))
        .filter((src) => {
          if (!src) return false;

          const lower = src.toLowerCase();

          return (
            lower.includes("webcam-sunset") &&
            /\.(jpg|jpeg|png)(\?.*)?$/.test(lower)
          );
        });

      allSnapshotSources = [...new Set(snapshots)].sort((a, b) => b.localeCompare(a));
      currentSnapshotPage = 1;
      renderRecentSnapshotPreview();
      renderSnapshotArchive();
      snapshotArchiveLoaded = true;
      console.log(`Snapshots loaded: ${allSnapshotSources.length}`);
    } catch (error) {
      console.error("Failed to load snapshot archive:", error);
      if (previewPending) finishPreviewRequest();
    } finally {
      snapshotArchiveLoading = false;
    }
  }

  // Load archived snapshots automatically without a toggle.
  loadSnapshotArchive();

  function refreshDescriptionWebcam() {
    if (!liveSnapshot) return;

    liveSnapshot.src =
      "https://www.timberlinelodge.com/snowcameras//palmerbottom.jpg?nocache=" +
      Date.now();
  }

  if (liveSnapshot) {
    refreshDescriptionWebcam();
    setInterval(refreshDescriptionWebcam, 60000);
  }


  // Weather / footer / homepage webcam

  function fetchTemperature() {
    if (!temperatureApiKey) return;

    fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=imperial&appid=${temperatureApiKey}`
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Temperature request failed: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        if (typeof data?.main?.temp === "number") {
          currentTemperature = Math.round(data.main.temp);
          updateClock();
        }
      })
      .catch((error) =>
        console.error("Error fetching temperature:", error)
      );
  }

  function fetchSunTimes() {
    if (!temperatureApiKey) return;

    fetch(
      `https://api.openweathermap.org/data/3.0/onecall?lat=${latitude}&lon=${longitude}&exclude=minutely,hourly,alerts&units=imperial&appid=${temperatureApiKey}`
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Sun-times request failed: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        webcamSunDays = (data?.daily || []).filter(day =>
          Number.isFinite(day.sunrise) && Number.isFinite(day.sunset)
        );
        updateHomeWebcamVisibility();
        const today = data?.daily?.[0];
        if (!today) return;

        sunrise = new Date(today.sunrise * 1000);
        sunset = new Date(today.sunset * 1000);

        updateStatus();
        updateBackgroundColor();
      })
      .catch((error) =>
        console.error("Error fetching sun times:", error)
      );
  }

  function updateClock() {
    const clock = document.getElementById("clock");
    if (!clock) return;

    const timeString = new Date().toLocaleTimeString("en-US", {
      timeZone: "America/Los_Angeles",
    });

    const temperatureDisplay =
      currentTemperature !== null ? `${currentTemperature}°F` : "Loading...";

    clock.textContent = `${timeString} (PST) / ${temperatureDisplay}`;
  }

  function updateStatus() {
    const about = document.getElementById("about");
    if (!about || !sunrise || !sunset) return;

    const now = new Date();

    if (now >= sunrise && now < sunset) {
      about.textContent = "Status: Online";
      return;
    }

    const nextSunrise = new Date(sunrise);
    if (now >= sunset) {
      nextSunrise.setDate(nextSunrise.getDate() + 1);
    }

    const minutesUntilSunrise = Math.max(
      0,
      Math.ceil((nextSunrise.getTime() - now.getTime()) / 60000)
    );

    about.textContent = `Status: ${minutesUntilSunrise} min until sunrise`;
  }

  function interpolateColor(colorA, colorB, ratio) {
    const clampedRatio = Math.max(0, Math.min(1, ratio));

    const r = Math.round(
      colorA[0] + (colorB[0] - colorA[0]) * clampedRatio
    );
    const g = Math.round(
      colorA[1] + (colorB[1] - colorA[1]) * clampedRatio
    );
    const b = Math.round(
      colorA[2] + (colorB[2] - colorA[2]) * clampedRatio
    );

    return `rgb(${r}, ${g}, ${b})`;
  }

  function updateBackgroundColor() {
    const footer = document.querySelector("footer");
    if (!footer || !sunrise || !sunset) return;

    const now = Date.now();
    const sunriseTime = sunrise.getTime();
    const sunsetTime = sunset.getTime();
    const transition = 30 * 60 * 1000;
    const segment = transition / 3;

    let backgroundColor;

    if (now < sunriseTime - transition) {
      backgroundColor = "rgb(0, 0, 0)";
    } else if (now < sunriseTime) {
      const elapsed = now - (sunriseTime - transition);

      if (elapsed < segment) {
        backgroundColor = interpolateColor(
          colorBlack,
          colorDarkBlue,
          elapsed / segment
        );
      } else if (elapsed < segment * 2) {
        backgroundColor = interpolateColor(
          colorDarkBlue,
          colorPurple,
          (elapsed - segment) / segment
        );
      } else {
        backgroundColor = interpolateColor(
          colorPurple,
          colorOrange,
          (elapsed - segment * 2) / segment
        );
      }
    } else if (now < sunriseTime + transition) {
      backgroundColor = interpolateColor(
        colorOrange,
        colorBlue,
        (now - sunriseTime) / transition
      );
    } else if (now < sunsetTime - transition) {
      backgroundColor = `rgb(${colorBlue.join(", ")})`;
    } else if (now < sunsetTime) {
      backgroundColor = interpolateColor(
        colorBlue,
        colorOrange,
        (now - (sunsetTime - transition)) / transition
      );
    } else if (now < sunsetTime + transition) {
      const elapsed = now - sunsetTime;

      if (elapsed < segment) {
        backgroundColor = interpolateColor(
          colorOrange,
          colorPurple,
          elapsed / segment
        );
      } else if (elapsed < segment * 2) {
        backgroundColor = interpolateColor(
          colorPurple,
          colorDarkBlue,
          (elapsed - segment) / segment
        );
      } else {
        backgroundColor = interpolateColor(
          colorDarkBlue,
          colorBlack,
          (elapsed - segment * 2) / segment
        );
      }
    } else {
      backgroundColor = "rgb(0, 0, 0)";
    }

    footer.style.backgroundColor = backgroundColor;
    updateCircadianFavicon(backgroundColor);
  }

  function updateWebcam() {
    const webcam = document.getElementById("webcam");
    if (!webcam) return;

    webcam.src =
      "https://www.timberlinelodge.com/snowcameras//palmerbottom.jpg?nocache=" +
      Date.now();
  }

  // Use the same color as the circadian footer, without loading webcam imagery.
  const favicon = document.getElementById("circadian-favicon");
  const faviconCanvas = document.createElement("canvas");
  faviconCanvas.width = faviconCanvas.height = 64;
  const faviconContext = faviconCanvas.getContext("2d");
  let lastFaviconColor = "";
  function updateCircadianFavicon(color) {
    if (!favicon || !faviconContext || !color || color === lastFaviconColor) return;
    faviconContext.fillStyle = color;
    faviconContext.fillRect(0, 0, 64, 64);
    favicon.href = faviconCanvas.toDataURL("image/png");
    lastFaviconColor = color;
  }
  const initialFooter = document.querySelector("footer");
  if (initialFooter) updateCircadianFavicon(getComputedStyle(initialFooter).backgroundColor);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateBackgroundColor();
  });

  updateClock();
  updateWebcam();
  fetchTemperature();
  fetchSunTimes();

  updateHomeWebcamVisibility();
  setInterval(updateHomeWebcamVisibility, 1000);
  document.addEventListener("visibilitychange", updateHomeWebcamVisibility);
  setInterval(updateClock, 1000);
  setInterval(updateStatus, 60000);
  setInterval(updateWebcam, 60000);
  setInterval(fetchTemperature, 300000);
  setInterval(updateBackgroundColor, 1000);
  setInterval(fetchSunTimes, 60 * 60 * 1000);

  // Single-page navigation. Hash URLs work with GitHub Pages on refresh.
  const descriptionView = document.getElementById("description-view");
  const mainView = document.getElementById("site-shell");
  /* Sunset lapse temporarily disabled.
  const sunsetLapse = document.createElement("video");
  sunsetLapse.className = "description-sunset-lapse";
  sunsetLapse.muted = true;
  sunsetLapse.defaultMuted = true;
  sunsetLapse.loop = true;
  sunsetLapse.playsInline = true;
  sunsetLapse.preload = "none";
  sunsetLapse.setAttribute("aria-label", "Mount Hood sunset time-lapse");
  const lapsePreview = document.createElement("div");
  lapsePreview.className = "description-lapse-crops";
  const crops = [
    { rect: [400, 120, 210, 160], label: "Webcam and browser address" },
    { rect: [31, 650, 210, 24], label: "Changing sunset status and footer" }
  ];
  crops.forEach(crop => {
    crop.canvas = document.createElement("canvas");
    crop.canvas.width = crop.rect[2] * 3;
    crop.canvas.height = crop.rect[3] * 3;
    crop.canvas.setAttribute("role", "img");
    crop.canvas.setAttribute("aria-label", crop.label);
    crop.context = crop.canvas.getContext("2d");
    lapsePreview.append(crop.canvas);
  });
  lapsePreview.append(sunsetLapse);
  descriptionView?.querySelector(".description-text")?.before(lapsePreview);
  let lapseFrame = 0;
  function drawLapse() {
    if (sunsetLapse.readyState >= 2) {
      const sx = sunsetLapse.videoWidth / 800;
      const sy = sunsetLapse.videoHeight / 800;
      crops.forEach(({rect: [x,y,w,h], canvas, context}) => {
        context.drawImage(sunsetLapse, x*sx, y*sy, w*sx, h*sy, 0, 0, canvas.width, canvas.height);
      });
    }
    lapseFrame = requestAnimationFrame(drawLapse);
  }

  */

  function applyView() {
    const isDescription = window.location.hash === "#description";
    if (isDescription && projectsOpen) setProjectsOpen(false);
    document.body.classList.toggle("view-description", isDescription);
    if (descriptionView) descriptionView.hidden = !isDescription;
    if (mainView) mainView.hidden = isDescription;
    /* Sunset lapse playback temporarily disabled.
    if (isDescription) {
      if (!sunsetLapse.getAttribute("src")) sunsetLapse.src = "photos/web/website_sunset_lapse.mp4";
      sunsetLapse.play().catch(() => { lapsePreview.classList.add("playback-blocked"); sunsetLapse.controls = true; });
      cancelAnimationFrame(lapseFrame);
      drawLapse();
    } else {
      sunsetLapse.pause();
      cancelAnimationFrame(lapseFrame);
    }
    */

    document.title = isDescription ? "Jake Kuerbis — Circadian Rhythm" : "Jake Kuerbis";
    window.scrollTo(0, 0);
    if (isDescription && typeof refreshDescriptionWebcam === "function") refreshDescriptionWebcam();
  }
  document.querySelector(".description-projects-toggle")?.addEventListener("click", () => {
    window.location.hash = "home";
    setProjectsOpen(true);
  });
  window.addEventListener("hashchange", applyView);
  applyView();

});
