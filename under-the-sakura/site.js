const header = document.querySelector("#site-header");
const page = document.body.dataset.page;
const brand = '<span class="brand-flower" aria-hidden="true">✿</span> ' + portfolio.name;
const nav = [["Home", "index.html", "home"], ["About", "about.html", "about"], ["Projects", "projects.html", "projects"], ["Play", "garden.html", "play"]];
header.innerHTML = '<a class="skip" href="#main">Skip to content</a><div class="wrap nav-inner"><a class="brand" href="index.html">' + brand + '</a><nav aria-label="Main navigation">' +
  nav.map(([label, url, key]) => '<a href="' + url + '"' + ((page === key || (page === "project" && key === "projects")) ? ' aria-current="page"' : '') + '>' + label + '</a>').join("") + '</nav></div>';

const gitIcon = '<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .9a11.1 11.1 0 0 0-3.5 21.6c.55.1.75-.24.75-.53v-2c-3.08.67-3.73-1.31-3.73-1.31-.5-1.28-1.23-1.62-1.23-1.62-1.01-.7.07-.69.07-.69 1.12.08 1.7 1.14 1.7 1.14 1 .17 1.87 1.72 3.2.8.1-.72.4-1.21.7-1.48-2.46-.28-5.04-1.23-5.04-5.48 0-1.22.43-2.22 1.14-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.14a10.5 10.5 0 0 1 5.55 0c2.12-1.44 3.05-1.14 3.05-1.14.61 1.54.23 2.68.11 2.96.71.78 1.14 1.78 1.14 3 0 4.26-2.59 5.2-5.06 5.47.4.35.75 1.02.75 2.06v3.11c0 .3.2.64.76.53A11.1 11.1 0 0 0 12 .9Z"/></svg>';
const repositoryLink = label => '<a class="repo-link" href="' + portfolio.repository + '">' + label + ' <span aria-hidden="true">↗</span></a>';
document.querySelector("#site-footer").innerHTML = '<div class="wrap footer-inner"><a class="brand" href="index.html">' + brand + '</a><p>' + portfolio.name + ' · ' + portfolio.degree + '</p><a class="repo" href="' + portfolio.repository + '" aria-label="GitHub repository">' + gitIcon + '</a></div>';

const projectURL = project => "project.html?id=" + encodeURIComponent(project.id);
const gardenURL = project => "garden.html?stop=" + encodeURIComponent(project.id);
const projectPhoto = project => project.gallery[0] || {src: project.art, alt: project.caption, caption: project.caption};
const picture = project => '<figure class="project-picture"><img src="' + project.art + '" alt="' + project.caption + '"><figcaption>' + project.caption + '</figcaption></figure>';
const projectDetails = project => [
  ["Team project", project.team],
  ["My contribution", project.contribution],
  ["Tools and skills", project.tools.join(", ")],
  ["Garden journal stamp", portfolio.achievements.find(item => item.id === project.prizeId)?.title || ""]
].filter(([, value]) => value).map(([title, value]) => '<section><h2>' + title + '</h2><p>' + value + '</p></section>').join("");
const videoLink = project => project.video
  ? '<a class="button primary project-video" href="' + project.video + '" aria-label="Watch the ' + project.title + ' project video">Watch project video <span aria-hidden="true">↗</span></a>'
  : '';
const videoSection = project => project.video
  ? '<section class="project-media"><h2>Project video</h2><div class="video-actions">' + videoLink(project) +
    (project.backupVideo ? '<a class="button ghost" href="' + project.backupVideo + '" aria-label="Watch the ' + project.title + ' project video on Vimeo">Vimeo backup <span aria-hidden="true">↗</span></a>' : '') + '</div></section>'
  : '';
const cards = document.querySelector("#project-cards");
if (cards) cards.innerHTML = portfolio.projects.map(project =>
  '<article class="card ' + project.theme + '"><a class="card-image" href="' + projectURL(project) + '" aria-label="View ' + project.title + '"><img src="' + projectPhoto(project).src + '" alt="' + projectPhoto(project).alt + '"></a><div class="card-body"><p class="eyebrow">' + project.category + '</p><h3><a href="' + projectURL(project) + '">' + project.title + '</a></h3><p class="project-summary">' + project.team + '</p><p class="contribution"><strong>My contribution:</strong> ' + project.contribution + '</p><p class="project-caption">' + projectPhoto(project).caption + '</p><div class="card-actions"><a class="text-link" href="' + projectURL(project) + '">Project details <span aria-hidden="true">↗</span></a>' + (project.video ? videoLink(project) : '') + '</div></div></article>'
).join("");

const aboutText = () => '<p class="lede">' + portfolio.about + '</p>';
const about = document.querySelector("#about-content");
if (about) {
  const projectTools = [...new Set(portfolio.projects.flatMap(project => project.tools))];
  const zones = (window.CV && window.CV.zones) || [];
  const aboutZone = zones.find(zone => zone.title === "About") || { blocks: [] };
  const skillsZone = zones.find(zone => zone.title === "Skills") || { blocks: [] };
  const programmingBlock = skillsZone.blocks.find(block => block.h === "Programming languages") || { items: [], note: "" };
  const beyondBlock = aboutZone.blocks.find(block => block.h === "Beyond the code") || { p: "" };
  const hobbyCards = aboutZone.blocks.filter(block => block.icon).map(block =>
    '<article class="hobby-card"><span class="hobby-icon" aria-hidden="true">' + block.icon + '</span><h3>' + block.h + '</h3><p>' + block.p + '</p></article>'
  ).join("");
  const beyondSection = '<section class="about-section" aria-labelledby="beyond-title"><p class="eyebrow">PERSONAL INTERESTS</p><h2 id="beyond-title">Beyond the code</h2><div class="hobby-grid">' + hobbyCards + '</div><p class="beyond-note">' + beyondBlock.p + '</p></section>';
  const programmingLanguages = '<div><h3>Programming languages</h3><div class="language-badges">' + programmingBlock.items.map(language => '<span class="language-badge">' + language + '</span>').join("") + '</div><p class="language-note">' + programmingBlock.note + '</p></div>';
  const coursework = portfolio.projects.map(project =>
    '<figure class="coursework-item"><button class="coursework-trigger" type="button" data-image="' + projectPhoto(project).src + '" data-caption="' + projectPhoto(project).caption + '" aria-label="Enlarge image: ' + project.title + '"><img src="' + projectPhoto(project).src + '" alt="' + projectPhoto(project).alt + '" loading="lazy"><span class="image-action">Enlarge picture</span></button><figcaption><strong>' + project.title + '</strong><br>' + projectPhoto(project).caption + '</figcaption></figure>'
  ).join("");
  about.innerHTML =
    '<section class="about-hero" aria-labelledby="about-title"><p class="eyebrow">ADA UNIVERSITY · CLASS OF 2030</p><h1 id="about-title">Who I Am</h1><p class="about-name">' + portfolio.name + ' <span>·</span> ' + portfolio.degree + '</p>' + aboutText() + '<div class="about-actions">' + repositoryLink("GitHub repository") + '<a class="button primary" href="projects.html">Explore my projects <span aria-hidden="true">↗</span></a></div></section>' +
    '<section class="about-section" aria-labelledby="background-title"><p class="eyebrow">ORIGIN & INTERESTS</p><h2 id="background-title">Background</h2><p>Originally from ' + portfolio.hometown + ', I am studying Information Technologies at ' + portfolio.university + '. My interests include ' + portfolio.interests.join(" and ") + '.</p></section>' +
    beyondSection +
    '<section class="about-section" aria-labelledby="education-title"><p class="eyebrow">CURRENT STUDIES</p><h2 id="education-title">Education</h2><ol class="education-timeline"><li><span class="blossom-marker" aria-hidden="true">✿</span><div><h3>' + portfolio.university + '</h3><p>' + portfolio.degree + '</p></div></li></ol></section>' +
    '<section class="about-section" aria-labelledby="coursework-title"><p class="eyebrow">SELECTED COURSEWORK</p><h2 id="coursework-title">Coursework in Pictures</h2><div class="coursework-gallery">' + coursework + '</div></section>' +
    '<section class="about-section" aria-labelledby="achievements-title"><p class="eyebrow">MILESTONES</p><h2 id="achievements-title">Achievements</h2><div class="achievement-grid">' + portfolio.achievements.map(item => '<article class="achievement-card"><span class="blossom-marker" aria-hidden="true">✿</span><h3>' + item.title + '</h3><p>' + item.description + '</p></article>').join("") + '</div></section>' +
    '<section class="about-section" aria-labelledby="skills-title"><p class="eyebrow">TOOLS & COMMUNICATION</p><h2 id="skills-title">Skills and Languages</h2><div class="skills-layout">' + programmingLanguages + '<div><h3>Coursework skills</h3><ul class="skill-list">' + portfolio.skills.map(item => '<li>' + item + '</li>').join("") + '</ul></div><div><h3>Project tools</h3><ul class="tool-list">' + projectTools.map(item => '<li>' + item + '</li>').join("") + '</ul></div><div><h3>Spoken languages</h3><p>' + portfolio.languages.join(", ") + '</p></div></div></section>';

  const viewer = document.createElement("dialog");
  viewer.className = "photo-viewer";
  viewer.setAttribute("aria-label", "Coursework picture viewer");
  viewer.innerHTML = '<button class="close-dialog" type="button" aria-label="Close picture">×</button><figure><figcaption></figcaption></figure>';
  document.body.append(viewer);
  const closeViewer = viewer.querySelector(".close-dialog");
  const viewerFigure = viewer.querySelector("figure");
  const viewerCaption = viewer.querySelector("figcaption");
  let returnFocus = null;
  about.addEventListener("click", event => {
    const trigger = event.target.closest(".coursework-trigger");
    if (!trigger) return;
    returnFocus = trigger;
    const viewerImage = document.createElement("img");
    viewerImage.src = trigger.dataset.image;
    viewerImage.alt = trigger.querySelector("img").alt;
    viewerFigure.prepend(viewerImage);
    viewerCaption.textContent = trigger.dataset.caption;
    viewer.showModal();
    closeViewer.focus();
  });
  closeViewer.addEventListener("click", () => viewer.close());
  viewer.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      viewer.close();
    }
  });
  viewer.addEventListener("close", () => {
    viewerFigure.querySelector("img")?.remove();
    if (returnFocus?.isConnected) returnFocus.focus();
  });
}

const projectGallery = project => project.gallery.length
  ? '<section><h2>Project gallery</h2><div class="gallery">' + project.gallery.map(item => '<figure><img src="' + item.src + '" alt="' + item.alt + '" loading="lazy"><figcaption>' + item.caption + '</figcaption></figure>').join("") + '</div></section>'
  : '';
const detail = document.querySelector("#project-content");
if (detail) {
  const project = portfolio.projects.find(item => item.id === new URLSearchParams(location.search).get("id"));
  if (project) {
    document.body.dataset.project = project.id;
    document.title = project.title + " · " + portfolio.name;
    detail.innerHTML = '<a class="text-link back" href="projects.html">← All projects</a><p class="eyebrow">' + project.category + '</p><h1>' + project.title + '</h1><p class="lede">' + project.summary + '</p>' + videoSection(project) + '<div class="details">' + projectDetails(project) + '</div>' + picture(project) + projectGallery(project) + '<div class="project-actions"><a class="button primary" href="' + gardenURL(project) + '">Visit the ' + project.stop + ' <span aria-hidden="true">↗</span></a></div>';
  } else {
    detail.innerHTML = '<h1>Project unavailable</h1><a class="text-link" href="projects.html">Browse all projects →</a>';
  }
}
