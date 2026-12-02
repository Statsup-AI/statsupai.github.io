// Both tracks remain readable when scripting is unavailable.
const picker = document.querySelector('#track-picker');
const tabs = Array.from(picker.querySelectorAll('a'));
const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));

picker.setAttribute('role', 'tablist');
picker.setAttribute('aria-label', 'Award track participation rules');
tabs.forEach((tab, index) => {
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panels[index].id);
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].tabIndex = 0;
});

function showTrack(index) {
  tabs.forEach((tab, i) => {
    const selected = i === index;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[i].hidden = !selected;
  });
}

function followSection() {
  if (location.hash === '#stock-list') {
    location.replace('challenge-stock-list.html#stock-list');
    return;
  }
  const target = document.getElementById(location.hash.slice(1));
  const index = panels.indexOf(target?.closest('.track-panel'));
  if (index !== -1) {
    showTrack(index);
    target.scrollIntoView();
  }
}

function selectTab(index) {
  showTrack(index);
  if (location.hash !== tabs[index].hash) {
    history.pushState(null, '', tabs[index].hash);
  }
  tabs[index].focus({ preventScroll: true });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectTab(index);
  });
  tab.addEventListener('keydown', event => {
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    selectTab(next);
  });
});

showTrack(0);
followSection();
window.addEventListener('hashchange', followSection);
