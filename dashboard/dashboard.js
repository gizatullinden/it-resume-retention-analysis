'use strict';

// Labels and colors for the activation segments in the portfolio.
const segments = [
  { id: 'day-0', label: 'В день регистрации', color: 'var(--activation-day-0)' },
  { id: 'days-1-3', label: 'Через 1-3 дня', color: 'var(--activation-days-1-3)' },
  { id: 'days-4-7', label: 'Через 4-7 дней', color: 'var(--activation-days-4-7)' },
  { id: 'after-7', label: 'Позже 7 дней', color: 'var(--activation-after-7)' },
  { id: 'no-entry', label: 'Не вошли', color: 'var(--activation-no-entry)' },
];
const horizons = [1, 3, 7, 14, 30];
const period = { start: '2021-12-01', end: '2022-04-21' };
const chartDetail = document.querySelector('#chart-detail');
const query = new URLSearchParams(location.search);
const requestedCard = query.get('card');
const detailCard = chartDetail
  ? (Object.hasOwn(chartViews, requestedCard) ? requestedCard : 'counts')
  : null;
const overviewQuery = detailCard ? new URLSearchParams(query.get('overview') || '') : null;
const initialQuery = detailCard && !query.has('from') ? overviewQuery : query;
const activationCards = ['counts', 'shares'];
const detailOptions = {
  counts: { label: 'Порядок сегментов', values: [['default', 'По сроку активации'], ['size', 'По числу пользователей']] },
  shares: { label: 'Порядок сегментов', values: [['default', 'По сроку активации'], ['size', 'По доле сегмента']] },
  trend: { label: 'Дни после входа', values: [['30', 'До D30'], ['14', 'До D14'], ['7', 'До D7']] },
  comparison: { label: 'Показатели', values: [['both', 'D7 и D30'], ['d7', 'Только D7'], ['d30', 'Только D30']] },
};
const chartOption = document.querySelector('#chart-option');

if (detailCard) {
  const view = chartViews[detailCard];
  document.querySelector('#card-title').textContent = view.title;
  document.title = view.title + ' | IT Resume';
  chartDetail.dataset.card = detailCard;
  chartDetail.innerHTML = view.content;
} else {
  for (const card of document.querySelectorAll('[data-card]')) {
    const name = card.dataset.card;
    const view = chartViews[name];
    card.innerHTML = '<h3><a class="card-link" data-open-card="' + name + '" href="./chart.html?card=' + name +
      '"><span>' + view.title + '</span><span class="card-action">Настроить</span></a></h3>' + view.content;
  }
}

const filterForm = document.querySelector('#filters');
const startInput = document.querySelector('#date-start');
const endInput = document.querySelector('#date-end');
const status = document.querySelector('#filter-status');
const integer = new Intl.NumberFormat('ru-RU');
const decimal = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeZone: 'UTC' });
const displayDate = date => dateFormat.format(new Date(date + 'T00:00:00Z'));
const percent = (users, total) => total ? users / total * 100 : 0;
const rateLabel = (users, total) => decimal.format(percent(users, total)) + '%';
const select = document.querySelector('#segment');
const tooltip = document.querySelector('#tooltip');
const sortButtons = [...document.querySelectorAll('[data-sort]')];
const activationBars = document.querySelector('#activation-bars');
const donut = document.querySelector('#donut');
const trend = document.querySelector('#trend');
const comparison = document.querySelector('#comparison');
const segmentTable = document.querySelector('#segment-table');
const sampleNote = document.querySelector('#sample-note');
let currentSegments = [];
let currentPeriod = { ...period };
let sort = { key: null, descending: true };
let activeDatum = null;

const axis = values => '<span class="count-axis" aria-hidden="true">' +
  values.map((value, index) => '<span style="--tick:' + index / (values.length - 1) * 100 +
    '%">' + value + '</span>').join('') + '</span>';

const tooltipAttributes = label => 'aria-label="' + label + '" data-tooltip="' + label + '"';

function aggregateForPeriod({ start, end }) {
  const grouped = new Map(segments.map(segment => [segment.id, {
    ...segment, users: 0, d1: 0, d3: 0, d7: 0, d14: 0, d30: 0,
  }]));
  for (const [date, id, users, ...returned] of dailyAggregates) {
    if (date < start || date > end) continue;
    const segment = grouped.get(id);
    segment.users += users;
    horizons.forEach((day, index) => { segment['d' + day] += returned[index]; });
  }
  return [...grouped.values()];
}

function filterAttributes(segment) {
  return detailCard || segment.id === 'no-entry' ? '' : ' data-segment="' + segment.id + '" aria-pressed="false"';
}

function renderActivation() {
  const totalUsers = currentSegments.reduce((total, segment) => total + segment.users, 0);
  const ordered = chartOption?.value === 'size'
    ? [...currentSegments].sort((a, b) => b.users - a.users)
    : currentSegments;
  if (activationBars) renderActivationCounts(ordered, totalUsers);
  if (donut) renderActivationShares(ordered, totalUsers);
}

function renderActivationCounts(ordered, totalUsers) {
  const maxCount = Math.max(5, ...ordered.map(segment => segment.users));
  const rawStep = maxCount / 5;
  const power = 10 ** Math.floor(Math.log10(rawStep));
  const multiplier = [1, 2, 2.5, 5, 10].find(candidate => candidate * power >= rawStep);
  const step = Math.ceil(multiplier * power);
  const ticks = Array.from({ length: 6 }, (_, index) => integer.format(index * step));
  activationBars.innerHTML = ordered.map(segment => {
    const count = integer.format(segment.users);
    const label = segment.label + ': ' + count + ' из ' + integer.format(totalUsers) +
      ' · ' + rateLabel(segment.users, totalUsers);
    return '<div class="count-row" style="--tone:' + segment.color + '">' +
      '<span>' + segment.label + '</span><button type="button" class="datum track" ' +
      tooltipAttributes(label) + filterAttributes(segment) + '><i style="--width:' + percent(segment.users, step * 5) +
      '%"></i></button><strong>' + count + '</strong></div>';
  }).join('') + '<div class="count-row"><span></span>' + axis(ticks) +
    '</div><p class="count-axis-label">Пользователи</p>';
}

function renderActivationShares(ordered, totalUsers) {
  let start = 0;
  const slices = ordered.map(segment => {
    const end = start + percent(segment.users, totalUsers);
    const slice = segment.color + ' ' + start + '% ' + end + '%';
    start = end;
    return slice;
  });
  donut.style.background = totalUsers
    ? 'conic-gradient(' + slices.join(',') + ')' : 'var(--chart-grid)';
  donut.querySelector('strong').textContent = integer.format(totalUsers);
  document.querySelector('#shares').innerHTML = ordered.map(segment => {
    const share = totalUsers ? rateLabel(segment.users, totalUsers) : 'Нет данных';
    const label = totalUsers ? segment.label + ': ' + integer.format(segment.users) + ' из ' +
      integer.format(totalUsers) + ' · ' + share : segment.label + ': нет регистраций за этот период';
    return '<li><button type="button" class="datum share" style="--tone:' + segment.color + '" ' +
      tooltipAttributes(label) + filterAttributes(segment) + '><i aria-hidden="true"></i><span>' + segment.label +
      '</span><strong>' + share + '</strong></button></li>';
  }).join('');
}

function renderTrend(visible) {
  const summary = document.querySelector('#trend-summary');
  const totalActivated = visible.reduce((total, segment) => total + segment.users, 0);
  if (!totalActivated) {
    summary.textContent = 'Доля вернувшихся в указанный день или позже';
    trend.innerHTML = '<p class="empty">В выбранных данных нет активированных пользователей.</p>';
    return;
  }
  const throughDay = detailCard === 'trend' ? Number(chartOption.value) : horizons.at(-1);
  const values = horizons.filter(day => day <= throughDay).map(day => ({
    day, users: visible.reduce((total, segment) => total + segment['d' + day], 0),
  }));
  summary.textContent = 'Вернулись в указанный день или позже · ' + integer.format(totalActivated) +
    ' активированных';
  const highRange = percent(values[0].users, totalActivated) > 40;
  const yMax = highRange ? 110 : 45;
  const points = values.map(point => ({
    ...point,
    x: point.day / throughDay * 100,
    y: 100 - percent(point.users, totalActivated) / yMax * 100,
  }));
  const line = points.map(point => point.x + ',' + point.y).join(' ');
  const area = points[0].x + ',100 ' + line + ' 100,100';
  const gridSteps = highRange ? [100, 75, 50, 25, 0] : [40, 30, 20, 10, 0];
  const grid = gridSteps.map(value =>
    '<div class="grid-line" aria-hidden="true" style="--y:' + (100 - value / yMax * 100) +
    '%"><span>' + value + '%</span></div>').join('');
  const markers = points.map(point => {
    const label = 'D' + point.day + ' и позже: ' + integer.format(point.users) + ' из ' +
      integer.format(totalActivated) + ' · ' + rateLabel(point.users, totalActivated);
    const position = ' style="--x:' + point.x + '%;--y:' + point.y + '%"';
    return '<button type="button" class="datum plot-point" data-horizon="' + point.day + '"' + position + ' ' + tooltipAttributes(label) +
      '><span class="plot-value">' + rateLabel(point.users, totalActivated) +
      '</span></button><span class="plot-day" data-day="' + point.day + '" aria-hidden="true"' +
      position + '>D' + point.day + '</span>';
  }).join('');
  trend.innerHTML = '<div class="plot">' + grid +
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<polygon class="retention-fill" points="' + area + '"/><polyline class="retention-line" points="' + line +
    '" fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>' +
    '</svg>' + markers + '</div>';
}

function renderComparison(visible) {
  const selected = detailCard === 'comparison' ? chartOption.value : 'both';
  const days = [{ key: 'd7', label: 'D7' }, { key: 'd30', label: 'D30' }]
    .filter(({ key }) => selected === 'both' || key === selected);
  for (const label of document.querySelectorAll('[data-series]')) {
    label.hidden = !days.some(({ key }) => key === label.dataset.series);
  }
  comparison.innerHTML = visible.map(segment => {
    const rows = days.map(({ key, label }) => {
      const users = segment[key];
      const rate = rateLabel(users, segment.users);
      const description = segment.label + ', ' + label + ' и позже: ' + integer.format(users) +
        ' из ' + integer.format(segment.users) + ' · ' + rate;
      const width = percent(users, segment.users);
      return '<button type="button" class="datum series-row ' + key + '" ' +
        tooltipAttributes(description) + '><span class="track"><i style="--width:' + width +
        '%"></i></span><span class="series-value"><span class="series-day">' + label +
        '</span>' + rate + '</span></button>';
    }).join('');
    return '<div class="pair"><div class="pair-label">' + segment.label +
      '<small>n = ' + integer.format(segment.users) + '</small></div><div>' + rows + '</div></div>';
  }).join('');
  comparison.innerHTML += visible.length
    ? '<div class="compare-axis"><span></span>' + axis(['0%', '20%', '40%', '60%', '80%', '100%']) + '</div>'
    : '<p class="empty">Нет пользователей для сравнения.</p>';
}

function renderTable(visible) {
  const rows = [...visible];
  if (sort.key) {
    const sortValue = segment => sort.key === 'users' ? segment.users : percent(segment[sort.key], segment.users);
    rows.sort((a, b) => (sortValue(a) - sortValue(b)) * (sort.descending ? -1 : 1));
  }
  for (const button of sortButtons) {
    const active = sort.key === button.dataset.sort;
    const header = button.closest('th');
    if (active) header.setAttribute('aria-sort', sort.descending ? 'descending' : 'ascending');
    else header.removeAttribute('aria-sort');
  }
  segmentTable.innerHTML = rows.map(segment =>
    '<tr><th scope="row">' + segment.label + '</th><td>' + integer.format(segment.users) + '</td>' +
    ['d7', 'd30'].map(key => '<td class="retention-value ' + key + '"><strong>' + rateLabel(segment[key], segment.users) + '</strong><small>' +
      integer.format(segment[key]) + ' чел.</small></td>').join('') + '</tr>').join('') ||
    '<tr><td class="empty" colspan="4">Нет пользователей для отображения.</td></tr>';
}

function visibleSegments() {
  return currentSegments.filter(segment => segment.id !== 'no-entry' && segment.users > 0 &&
    (select.value === 'all' || select.value === segment.id));
}

function renderRetention() {
  hideTooltip();
  for (const button of document.querySelectorAll('[data-segment]')) {
    button.setAttribute('aria-pressed', String(select.value === button.dataset.segment));
  }
  const visible = visibleSegments();
  if (trend) renderTrend(visible);
  if (comparison) renderComparison(visible);
  if (segmentTable) renderTable(visible);
  renderSampleNote(visible);
  status.textContent = 'Период с ' + displayDate(currentPeriod.start) + ' по ' + displayDate(currentPeriod.end) +
    (select.value === 'all' ? '' : ' · Удержание: ' + select.selectedOptions[0].textContent);
  saveState();
}

function renderSampleNote(visible) {
  if (activationCards.includes(detailCard)) return;
  const smallGroups = visible.filter(segment => segment.id !== 'day-0' && segment.users <= 20);
  sampleNote.hidden = smallGroups.length === 0;
  if (smallGroups.length) {
    const sizes = smallGroups.map(segment => segment.users);
    const min = Math.min(...sizes);
    const max = Math.max(...sizes);
    sampleNote.textContent = 'Размер малых сегментов поздней активации: ' +
      (min === max ? min : min + '-' + max) +
      ' чел. Один возврат заметно меняет процент удержания.';
  }
}

function saveState() {
  const params = new URLSearchParams();
  if (detailCard) {
    params.set('card', detailCard);
    if (overviewQuery.size) params.set('overview', overviewQuery.toString());
    params.set('from', currentPeriod.start);
    params.set('to', currentPeriod.end);
    if (detailOptions[detailCard]) params.set('option', chartOption.value);
  } else if (currentPeriod.start !== period.start || currentPeriod.end !== period.end) {
    params.set('from', currentPeriod.start);
    params.set('to', currentPeriod.end);
  }
  if (select.value !== 'all') params.set('segment', select.value);
  if (sort.key) params.set('sort', sort.key + (sort.descending ? ':desc' : ':asc'));
  const search = params.size ? '?' + params : '';
  if (location.search !== search) history.replaceState(null, '', location.pathname + search + location.hash);

  if (detailCard) {
    const back = './' + (overviewQuery.size ? '?' + overviewQuery : '');
    for (const link of document.querySelectorAll('[data-overview]')) link.href = back;
    return;
  }
  for (const link of document.querySelectorAll('[data-open-card]')) {
    const cardQuery = new URLSearchParams({ card: link.dataset.openCard });
    if (params.size) cardQuery.set('overview', params.toString());
    link.href = './chart.html?' + cardQuery;
  }
}

function isDateInPeriod(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= period.start && date <= period.end &&
    new Date(date + 'T00:00:00Z').toISOString().slice(0, 10) === date;
}

function readInitialState() {
  const start = initialQuery.get('from');
  const end = initialQuery.get('to');
  if (isDateInPeriod(start) && isDateInPeriod(end) && start <= end) currentPeriod = { start, end };
  const segment = initialQuery.get('segment');
  if (!activationCards.includes(detailCard) && [...select.options].some(option => option.value === segment)) {
    select.value = segment;
  }
  const [sortKey, direction] = (initialQuery.get('sort') || '').split(':');
  if (sortButtons.some(button => button.dataset.sort === sortKey) && ['asc', 'desc'].includes(direction)) {
    sort = { key: sortKey, descending: direction === 'desc' };
  }
}

function applyPeriod(start, end) {
  currentPeriod = { start, end };
  currentSegments = aggregateForPeriod(currentPeriod);
  renderActivation();
  renderRetention();
}

function showTooltip(datum) {
  activeDatum = datum;
  tooltip.hidden = false;
  tooltip.textContent = datum.dataset.tooltip;
  const anchor = datum.getBoundingClientRect();
  const tip = tooltip.getBoundingClientRect();
  const left = Math.min(innerWidth - tip.width - 12, Math.max(12, anchor.left + (anchor.width - tip.width) / 2));
  const top = anchor.top - tip.height - 8;
  tooltip.style.left = left + 'px';
  tooltip.style.top = (top < 8 ? anchor.bottom + 8 : top) + 'px';
}

function hideTooltip() {
  activeDatum = null;
  tooltip.hidden = true;
}

document.addEventListener('pointerover', event => {
  const datum = event.target.closest('[data-tooltip]');
  if (datum && event.pointerType !== 'touch') showTooltip(datum);
});
document.addEventListener('pointerout', event => {
  if (activeDatum && activeDatum.contains(event.target) && !activeDatum.contains(event.relatedTarget) &&
      document.activeElement !== activeDatum) hideTooltip();
});
document.addEventListener('focusin', event => {
  if (event.target.matches('[data-tooltip]') && event.target.matches(':focus-visible')) showTooltip(event.target);
});
document.addEventListener('focusout', event => {
  if (event.target === activeDatum) hideTooltip();
});
document.addEventListener('click', event => {
  const datum = event.target.closest('[data-tooltip]');
  if (datum?.dataset.segment) {
    const id = datum.dataset.segment;
    select.value = select.value === id ? 'all' : id;
    renderRetention();
  }
  if (datum) showTooltip(datum);
  else hideTooltip();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') hideTooltip();
});
window.addEventListener('scroll', hideTooltip, { passive: true });
window.addEventListener('resize', hideTooltip);

for (const segment of segments.filter(segment => segment.id !== 'no-entry')) {
  select.add(new Option(segment.label, segment.id));
}
select.closest('label').hidden = activationCards.includes(detailCard);
select.addEventListener('change', renderRetention);
if (detailOptions[detailCard]) {
  const setting = document.querySelector('#chart-setting');
  const { label, values } = detailOptions[detailCard];
  setting.querySelector('span').textContent = label;
  for (const [value, name] of values) chartOption.add(new Option(name, value));
  const supplied = query.get('option');
  if (values.some(([value]) => value === supplied)) chartOption.value = supplied;
  setting.hidden = false;
  chartOption.addEventListener('change', () => applyPeriod(currentPeriod.start, currentPeriod.end));
}
for (const button of sortButtons) {
  button.addEventListener('click', () => {
    const key = button.dataset.sort;
    sort = { key, descending: sort.key !== key || !sort.descending };
    renderTable(visibleSegments());
    saveState();
  });
}
for (const input of [startInput, endInput]) {
  input.min = period.start;
  input.max = period.end;
  input.addEventListener('input', () => endInput.setCustomValidity(''));
}
readInitialState();
startInput.value = currentPeriod.start;
endInput.value = currentPeriod.end;
filterForm.addEventListener('submit', event => {
  event.preventDefault();
  endInput.setCustomValidity(startInput.value > endInput.value ? 'Конечная дата должна быть не раньше начальной.' : '');
  if (!endInput.reportValidity()) return;
  applyPeriod(startInput.value, endInput.value);
});
filterForm.addEventListener('reset', event => {
  event.preventDefault();
  endInput.setCustomValidity('');
  startInput.value = period.start;
  endInput.value = period.end;
  select.value = 'all';
  sort = { key: null, descending: true };
  if (chartOption) chartOption.selectedIndex = 0;
  applyPeriod(period.start, period.end);
});
applyPeriod(currentPeriod.start, currentPeriod.end);
