const header = document.querySelector("#site-header");
const page = document.body.dataset.page;
const brand = '<span class="brand-flower" aria-hidden="true">✿</span> ' + portfolio.name;
const nav = [["Home", "index.html", "home"], ["About", "about.html", "about"], ["Projects", "projects.html", "projects"], ["Play", "play.html", "play"]];
header.innerHTML = '<a class="skip" href="#main">Skip to content</a><div class="wrap nav-inner"><a class="brand" href="index.html">' + brand + '</a><nav aria-label="Main navigation">' +
  nav.map(([label, url, key]) => '<a href="' + url + '"' + ((page === key || (page === "project" && key === "projects")) ? ' aria-current="page"' : '') + '>' + label + '</a>').join("") + '</nav></div>';
const gitIcon = '<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .9a11.1 11.1 0 0 0-3.5 21.6c.55.1.75-.24.75-.53v-2c-3.08.67-3.73-1.31-3.73-1.31-.5-1.28-1.23-1.62-1.23-1.62-1.01-.7.07-.69.07-.69 1.12.08 1.7 1.14 1.7 1.14 1 .17 1.87 1.72 3.2.8.1-.72.4-1.21.7-1.48-2.46-.28-5.04-1.23-5.04-5.48 0-1.22.43-2.22 1.14-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.14a10.5 10.5 0 0 1 5.55 0c2.12-1.44 3.05-1.14 3.05-1.14.61 1.54.23 2.68.11 2.96.71.78 1.14 1.78 1.14 3 0 4.26-2.59 5.2-5.06 5.47.4.35.75 1.02.75 2.06v3.11c0 .3.2.64.76.53A11.1 11.1 0 0 0 12 .9Z"/></svg>';
const repository = portfolio.repository
  ? '<a class="repo" href="' + portfolio.repository + '" aria-label="GitHub repository">' + gitIcon + '</a>'
  : '<span class="repo unavailable" role="img" aria-label="GitHub repository URL pending" title="GitHub repository URL pending">' + gitIcon + '</span>';
document.querySelector("#site-footer").innerHTML = '<div class="wrap footer-inner"><a class="brand" href="index.html">' + brand + '</a><p>' + portfolio.name + ' · ' + portfolio.degree + '</p>' + repository + '</div>';
const projectURL = project => "project.html?id=" + encodeURIComponent(project.id);
const picture = project => '<figure class="project-picture"><img src="' + project.art + '" alt="' + project.caption + '"><figcaption>' + project.caption + '</figcaption></figure>';
const projectDetails = project => [
  ["What we built", project.team],
  ["My contribution", project.contribution],
  ["Tools", project.tools.join(", ")]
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
  '<article class="card ' + project.theme + '"><a class="card-image" href="' + projectURL(project) + '" tabindex="-1" aria-hidden="true"><img src="' + project.art + '" alt=""></a><div class="card-body"><p class="eyebrow">' + project.category + '</p><h3>' + project.title + '</h3><p>' + project.summary + '</p><a class="text-link" href="' + projectURL(project) + '">View project <span aria-hidden="true">↗</span></a></div></article>'
).join("");
const about = document.querySelector("#about-content");
const aboutText = () => '<p class="lede">' + portfolio.about + '</p><div class="about-grid"><section><h2>Education</h2><p>' + portfolio.degree + '</p></section><section><h2>Activities &amp; qualifications</h2><ul>' + portfolio.credentials.map(item => '<li>' + item + '</li>').join("") + '</ul></section><section><h2>Languages</h2><p>' + portfolio.languages.join(", ") + '</p></section></div>';
if (about) about.innerHTML = '<p class="eyebrow">✿ SAKURA COURTYARD</p><h1>' + portfolio.name + '</h1>' + aboutText() + '<a class="button primary" href="projects.html">Explore my projects <span aria-hidden="true">↗</span></a>';
const projectGallery = project => project.gallery.length
  ? '<section><h2>Project gallery</h2><div class="gallery">' + project.gallery.map(item => '<figure><img src="' + item.src + '" alt="' + item.alt + '" loading="lazy"><figcaption>' + item.caption + '</figcaption></figure>').join("") + '</div></section>'
  : '';
const detail = document.querySelector("#project-content");
if (detail) {
  const project = portfolio.projects.find(item => item.id === new URLSearchParams(location.search).get("id"));
  if (project) {
    document.title = project.title + " · " + portfolio.name;
    detail.innerHTML = '<a class="text-link back" href="projects.html">← All projects</a><p class="eyebrow">' + project.category + '</p><h1>' + project.title + '</h1><p class="lede">' + project.summary + '</p>' + videoSection(project) + '<div class="details">' + projectDetails(project) + '</div>' + picture(project) + projectGallery(project) + '<div class="project-actions"><a class="button primary" href="play.html?mode=tour&amp;stop=' + project.id + '">Try the garden activity <span aria-hidden="true">↗</span></a>' + '</div>';
  } else {
    detail.innerHTML = '<h1>Project unavailable</h1><a class="text-link" href="projects.html">Browse all projects →</a>';
  }
}
