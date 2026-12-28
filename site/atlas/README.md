## Карты «Я.Робот»

Для Москвы, Владивостока, Новосибирска и режима «Свой район» используются [OpenFreeMap](https://openfreemap.org/), [© OpenMapTiles](https://openmaptiles.org/) и [© участники OpenStreetMap](https://www.openstreetmap.org/copyright). Обработка в браузере — [geo](../geo/). Для неразмеченных тротуаров вдоль улиц строятся смещённые линии. Базы и адреса — игровые точки. Локальная проекция новых карт центрирована на (720, 392) м.

© [Участники OpenStreetMap](https://www.openstreetmap.org/copyright). Производная база геоданных в этом каталоге доступна по [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Границы и линии упрощены, часть дворовых тротуаров смоделирована. Игровые точки, маршруты и ремонты условны.

Каждый модуль содержит один объект JSON после `export default`. В `primorsky.js` и `kurchatov.js` шаг координат 0,5 м. Декодер слоёв — [layout.js](../graphics/layout.js). В `walks.js` шаг 0,1 м, порядок районов тот же. `p` — пары x, y. В `links` идут индексы начала и конца, признак перехода и промежуточные пары координат.

В `arbat.js`, `vladivostok.js` и `novosibirsk.js` лежат слои карты, в `campaign.js` — графы в том же порядке и формате. Источник — векторные тайлы OpenFreeMap от 20.12.2026, z14. Проекция [tiles.js](../geo/tiles.js) с центрами (55.7500, 37.5870), (43.1160, 131.8825) и (55.03045, 82.92072).

Для двух исходных карт локальные метры для широты и долготы в градусах вычисляются как `x = x0 + (lon - lon0) × 111480 × cos(lat0°)`, `y = y0 + (lat0 - lat) × 111420`.

| Район | lat0 | lon0 | x0 | y0 |
| --- | ---: | ---: | ---: | ---: |
| Приморский, Санкт-Петербург | 60.017 | 30.261 | 893 | 298 |
| Курчатовский, Челябинск | 55.195 | 61.334 | 796 | 77 |

## Климат своего района

`climate.bin` и `climate-low.bin` — отдельный слой по [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [ECMWF, Copernicus Climate Data Store](https://cds.climate.copernicus.eu/) · ERA5, обработка [World Bank Climate Change Knowledge Portal](https://climateknowledgeportal.worldbank.org/). World Bank Climate Change Knowledge Portal (CCKP) was accessed on 2026-12-28 from https://registry.opendata.aws/wbg-cckp/.

[Упаковка](../../scripts/climate.py) среднемесячных норм 1991–2020 на сетке 0,25°. Температура округлена до градуса, осадки разделены на пять групп с границами 12, 35, 85 и 155 мм в месяц. В точке игры применяется билинейная интерполяция. Если браузер не может распаковать основной файл, используется несжатая резервная сетка с шагом 5°. Погода в игре условная.
