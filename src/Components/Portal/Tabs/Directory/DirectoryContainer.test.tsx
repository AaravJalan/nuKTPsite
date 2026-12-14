import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import DirectoryContainer from './DirectoryContainer';
import { ActiveProfileContext } from '../../Framework/ActiveProfileContext';
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const profiles = {
  me: { name: 'Current Member', role: 'Member', major: 'Computer Science', year: 'Junior', about: 'Member biography' },
  a: { name: 'Alum Alpha', role: 'Alumni', graduation_year: '2024', majors: ['Data Science'], workplace: 'Acme Labs', instagram: 'alpha', linkedin: 'alpha', about: 'Hidden alumni bio', internships: 'Old internship', email: 'alpha@example.test', resume_link: 'https://example.test/resume', leetcode: { username: 'alpha' } },
  b: { name: 'Alum Beta', role: 'Alumni', graduation_year: '2023', major: 'Economics', workplace: 'Beta Studio', linkedin: 'https://www.linkedin.com/in/beta-user/', instagram: 'https://www.instagram.com/beta-ig/', personal_email: 'beta@personal.test' },
};
let container, root;
beforeEach(() => { HTMLElement.prototype.scrollTo = vi.fn(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); });
function Harness({ population, initialProfileUid, directory = profiles }) {
  const [activeProfile, setActiveProfile] = useState('me');
  return <ActiveProfileContext.Provider value={{ activeProfile, setActiveProfile }}><DirectoryContainer population={population} fullPubDir={directory} uid="me" initialProfileUid={initialProfileUid} /></ActiveProfileContext.Provider>;
}
test('alumni directory cannot render members and exposes only requested alumni information', () => {
  act(() => root.render(<Harness population="alumni" />));
  expect(container.textContent).toContain('Alumni Directory');
  expect(container.textContent).toContain('Acme Labs');
  expect(container.textContent).toContain('2024');
  expect(container.querySelector('.portal-directory-role[data-role=alumni]').textContent).toBe('2024');
  expect(container.textContent).not.toContain('Current Member');
  for (const hidden of ['Hidden alumni bio', 'Old internship', 'Class Standing', 'Relevant Internships', 'Email', 'Leetcode']) expect(container.textContent).not.toContain(hidden);
  expect(container.querySelector('a[href="https://linkedin.com/in/alpha"]')).not.toBeNull();
  expect(container.querySelector('a[href="https://instagram.com/alpha"]')).not.toBeNull();
  expect(container.querySelector('a[href="https://example.test/resume"]')).not.toBeNull();
  expect(container.textContent).toContain('Resume');
});
test('members directory contains no alumni', () => {
  act(() => root.render(<Harness population="members" />));
  expect(container.textContent).toContain('Current Member');
  expect(container.textContent).not.toContain('Alum Alpha');
  expect(container.textContent).toContain('Member biography');
});
test('alumni search finds workplace and profile selection works after opening a targeted profile', () => {
  act(() => root.render(<Harness population="alumni" initialProfileUid="a" />));
  act(() => [...container.querySelectorAll('.portal-directory-member')].find(b => b.textContent.includes('Alum Beta')).click());
  expect(container.querySelector('article h1').textContent).toBe('Alum Beta');
  expect(container.querySelector('a[href="https://linkedin.com/in/beta-user"]')).not.toBeNull();
  expect(container.querySelector('a[href="https://instagram.com/beta-ig"]')).not.toBeNull();
  expect(container.textContent).toContain('Email');
  expect(container.querySelector('.portal-profile-avatar .portal-avatar-placeholder').textContent).toBe('A');
  const search = container.querySelector('input[type=search]');
  act(() => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(search, 'Acme'); search.dispatchEvent(new Event('input', { bubbles: true })); });
  expect(container.querySelectorAll('.portal-directory-member')).toHaveLength(1);
  expect(container.querySelector('.portal-directory-member').textContent).toContain('Alum Alpha');
});
test('an empty alumni population gives an empty state instead of a loading screen', () => {
  act(() => root.render(<Harness population="alumni" directory={{ me: profiles.me }} />));
  expect(container.querySelector('[role=status]').textContent).toBe('No alumni to display.');
});

test('switching profiles immediately replaces the old photo and keeps the preview if the large photo fails', () => {
  const directory = {
    me: { name: 'Alice', pfp_thumb_link: '/a-small', pfp_large_link: '/a-large' },
    other: { name: 'Bob', pfp_thumb_link: '/b-small', pfp_large_link: '/b-large' },
  };
  act(() => root.render(<Harness population="members" directory={directory} />));
  const avatar = container.querySelector('.portal-profile-avatar');
  const previous = avatar.querySelector('img[src="/a-large"]');
  act(() => container.querySelectorAll('.portal-directory-member')[1].click());
  expect(avatar.contains(previous)).toBe(false);
  const preview = avatar.querySelector('img[src="/b-small"]');
  const photo = avatar.querySelector('img[src="/b-large"]');
  act(() => preview.dispatchEvent(new Event('load')));
  expect(preview.style.opacity).toBe('1');
  expect(photo.style.opacity).toBe('0');
  act(() => {
    previous.dispatchEvent(new Event('load'));
    photo.dispatchEvent(new Event('error'));
  });
  expect(avatar.querySelector('img[src="/a-large"]')).toBeNull();
  expect(preview.style.opacity).toBe('1');
  expect(photo.style.opacity).toBe('0');
});

test.each(['members', 'alumni'])('eagerly loads only %s photos, including offscreen profiles', population => {
  const directory = {};
  for (const group of ['members', 'alumni']) {
    for (const name of 'ABCDEFGHIJK') {
      const uid = group + name;
      directory[uid] = {
        name, role: group === 'alumni' ? 'Alumni' : 'Member',
        pfp_thumb_link: '/' + uid + '-small', pfp_large_link: '/' + uid + '-large',
        profile_pic_link: '/original',
      };
    }
  }
  act(() => root.render(<Harness population={population} directory={directory} />));
  const icons = [...container.querySelectorAll('.portal-directory-member img')];
  expect(icons).toHaveLength(22);
  for (const icon of icons) {
    expect(icon.getAttribute('loading')).toBe('eager');
    expect(icon.getAttribute('src')).toMatch(new RegExp('^/' + population));
  }
  expect(icons.at(-1).getAttribute('src')).toBe('/' + population + 'K-large');
  expect(container.querySelector('img[src="/original"]')).toBeNull();
});

test('uses a single photo when a resized version is missing or the two URLs match', () => {
  const directory = {
    me: { name: 'Anna', pfp_thumb_link: '/small', profile_pic_link: '/original' },
    other: { name: 'Ben', pfp_thumb_link: '/same', pfp_large_link: '/same' },
    legacy: { name: 'Cal', profile_pic_link: '/legacy' },
  };
  act(() => root.render(<Harness population="members" directory={directory} />));
  const icons = [...container.querySelectorAll('.portal-directory-member img')];
  expect(icons.map(img => img.getAttribute('src'))).toEqual(['/small', '/same', '/legacy']);
});
