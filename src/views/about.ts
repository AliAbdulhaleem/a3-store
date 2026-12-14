import { navigate } from '../router.ts';
import { createMobileTopBar } from '../components/chrome.ts';

export function renderAboutView(): HTMLElement {
  const container = document.createElement('div');
  container.className = 'view view-about';

  container.append(
    createMobileTopBar({
      title: 'About & Privacy',
      backLabel: 'Settings',
      onBack: () => navigate({ name: 'settings' }),
    })
  );

  const heading = document.createElement('h1');
  heading.className = 'page-title desktop-only-title';
  heading.textContent = 'About & Privacy';
  container.append(heading);

  const card = document.createElement('section');
  card.className = 'card detail-card';

  const ownerTitle = document.createElement('h2');
  ownerTitle.className = 'card-title';
  ownerTitle.textContent = 'Owner';

  const ownerCopy = document.createElement('p');
  ownerCopy.className = 'detail-body';
  ownerCopy.textContent = 'Published and maintained by AliAbdulhaleem. ';

  const profileLink = document.createElement('a');
  profileLink.className = 'inline-link';
  profileLink.href = 'https://github.com/AliAbdulhaleem';
  profileLink.target = '_blank';
  profileLink.rel = 'noopener noreferrer';
  profileLink.textContent = 'github.com/AliAbdulhaleem';
  ownerCopy.append(profileLink);

  const repoTitle = document.createElement('h3');
  repoTitle.className = 'detail-subhead';
  repoTitle.textContent = 'Source & Releases';

  const repoCopy = document.createElement('p');
  repoCopy.className = 'detail-body';
  repoCopy.textContent = 'Hosted on GitHub Pages with releases served from ';

  const repoLink = document.createElement('a');
  repoLink.className = 'inline-link';
  repoLink.href = 'https://github.com/AliAbdulhaleem/a3-store';
  repoLink.target = '_blank';
  repoLink.rel = 'noopener noreferrer';
  repoLink.textContent = 'github.com/AliAbdulhaleem/a3-store';
  repoCopy.append(repoLink, '.');

  const privacyTitle = document.createElement('h3');
  privacyTitle.className = 'detail-subhead';
  privacyTitle.textContent = 'Privacy';

  const privacyCopy = document.createElement('p');
  privacyCopy.className = 'detail-body';
  privacyCopy.textContent =
    'A³ Store collects no personal data. There are no accounts, no analytics, no cookies, no ads, and no third-party tracking. Your theme and logo background choices are stored only on your device in localStorage.';

  card.append(ownerTitle, ownerCopy, repoTitle, repoCopy, privacyTitle, privacyCopy);
  container.append(card);
  return container;
}
