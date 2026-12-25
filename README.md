# MelTkoN Sandbox

Drive a small robot through two rooms in your browser. Compare the overhead map with its camera view and watch the rear extension during turns.

[Project](https://meltkon.com/en/) · [Проект](https://meltkon.com/)

## Run locally

Run `python -m http.server 8080 --bind 127.0.0.1` in this folder and open http://127.0.0.1:8080/ in a modern browser. No packages, accounts or hardware required. Run checks with `node --test lab-world.test.mjs` on Node 24.

## Try it

- **Демо-маршрут** resets the map and runs a scripted trip through the doorway and back.
- **Вперёд / Назад** move 18 cm. **Влево / Вправо** turn the chassis 30 degrees. Try looking sideways before driving forward.
- **На зарядку** retraces the route. **Стоп** pauses the run. **Сбросить мир** resets the experiment.

Each attempted action costs 0.1 percentage points. Automatic return starts when the remaining budget covers the route plus five actions. The controller reverses successful movements and removes loops. It does not plan a shortest path.

## По-русски

Запусти сервер из папки проекта командой выше. Нажми «Демо-маршрут» или попробуй самостоятельно проехать к шкафу. Сектор показывает направление взгляда, стрелка показывает курс корпуса. Следи за хвостом при повороте. Можно остановить поездку и вернуться на зарядку.

## Scope

The public demo uses deterministic controls with no AI calls or persistent memory. Geometry, visibility and energy use are approximations. No hardware commands are sent.
