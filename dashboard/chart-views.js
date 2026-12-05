'use strict';

const chartViews = {
  counts: {
    title: 'Количество по сегментам',
    content: `
      <p class="sub">Дни от регистрации до первого входа</p>
      <div id="activation-bars" class="count-chart"></div>
    `,
  },
  shares: {
    title: 'Доли сегментов',
    content: `
      <p class="sub">От всех зарегистрированных пользователей</p>
      <div class="donut-layout">
      <div class="donut" id="donut" aria-hidden="true"><div class="donut-center"><strong></strong><span>пользователей</span></div></div>
      <ul id="shares" class="shares"></ul>
      </div>
    `,
  },
  trend: {
    title: 'Динамика rolling retention',
    content: `
      <p class="sub" id="trend-summary">Доля вернувшихся в указанный день или позже</p>
      <div class="trend" id="trend"></div>
      <p class="axis-label">Дни после первого входа</p>
    `,
  },
  comparison: {
    title: 'Сравнение D7 и D30',
    content: `
      <p class="sub">Доля вернувшихся внутри сегмента</p>
      <div class="series-key"><span data-series="d7"><i class="d7"></i>D7 и позже</span><span data-series="d30"><i class="d30"></i>D30 и позже</span></div>
      <div id="comparison" class="comparison"></div>
    `,
  },
  table: {
    title: 'Таблица удержания',
    content: `
      <p class="sub">Доля и число вернувшихся</p>
      <table>
      <thead><tr><th scope="col">Первый вход</th><th scope="col"><button class="sort" type="button" data-sort="users" aria-label="Сортировать по числу пользователей">Всего</button></th><th scope="col"><button class="sort" type="button" data-sort="d7" aria-label="Сортировать по доле D7">D7</button></th><th scope="col"><button class="sort" type="button" data-sort="d30" aria-label="Сортировать по доле D30">D30</button></th></tr></thead>
      <tbody id="segment-table"></tbody>
      </table>
    `,
  },
};
