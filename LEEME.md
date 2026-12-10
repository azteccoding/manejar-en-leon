# León al Volante

Juego de manejo en León, Guanajuato. Funciona con el control de Xbox o con el teclado, en la PC y en la Raspberry Pi 4.

## Cómo jugar
- **Windows:** doble clic en `index.html`, o en `jugar.bat` si tienes Python.
- **Raspberry Pi 4:** `./jugar.sh` (abre Chromium a pantalla completa). La calidad "Ligera" se pone sola; se cambia en la pausa.
- Conecta el control **antes** de abrir el juego y aprieta cualquier botón para que el navegador lo detecte.

## Controles (Xbox)
- **RT** acelerar · **LT** frenar · **B** freno de mano.
- **RB** cambio. En automático pasa de N a D y de D a N. En manual, un toque sube la velocidad y mantenerlo 0.4 s la baja. El tipo de transmisión se elige en la pausa.
- **Cruceta abajo** te lleva a reversa: desde D baja a N y otro toque abajo mete la R (cruceta arriba regresa a N y luego a D). También **LB + A** mete la reversa (o la saca). Detenido no pasa nada; si lo haces andando, se daña la transmisión: el auto pierde fuerza y velocidad máxima. Se repara en la pausa. En reversa, **RT** te lleva hacia atrás. Para volver a avanzar: LB + A otra vez, o RB.
- **LB** solo prende y apaga las luces del auto (faros que iluminan el camino y calaveras).

## Día y noche
El juego empieza a mediodía y **cada minuto real es una hora**: atardece, se hace de noche (se prenden los postes de luz y los faros del tráfico) y vuelve a amanecer. La hora sale arriba a la derecha. Al oscurecer te avisa para que prendas tus luces con LB.
- **A** alterna el volante entre suave (el que viene puesto, ahora más lento) y rápido (lo que antes era el suave).
- **L3** (presionar el stick izquierdo) deja el acelerador fijo. Se quita al frenar con LT, con el freno de mano o con otro L3.
- **Stick izquierdo** volante · **stick derecho** mirar alrededor (hasta abajo = mirar atrás) · **X** claxon · **Y** cámara · **R3** volver al camino · **Back/View** mapa grande · **Start** pausa · **cruceta ↑↓** palanca: R ⇄ N ⇄ D (en manual R ⇄ N ⇄ 1ª ⇄ 2ª…) · **cruceta ←→** zoom del minimapa.
- **Pitazos:** si estorbas a un auto (parado enfrente de él) te pita. Si tú le pitas a uno que te estorba: 1 de cada 3 se echa para atrás, 1 de cada 3 te pita de vuelta más fuerte y 1 de cada 3 te avienta el carro para pasar él.
- **Glorieta del ovni:** la isla no tiene barda; despacio la banqueta te detiene, pero a más de unos 30 km/h la brincas y entras al pasto. Los camiones ya no paran en la glorieta: paran frente a la Primaria Miguel Hidalgo, sobre el Cañaveral.
- **Teclado:** W acelerar · S frenar · X meter/sacar reversa · L luces · A/D volante · Espacio freno de mano · G cambio (V baja en manual) · T volante · C cámara · H claxon · R volver al camino · M mapa · + / − zoom del minimapa · F10, P o Esc pausa (la pausa muestra la guía de comandos).

Hay una imagen con los controles: `CONTROLES.png`.

## Tu auto
En el menú de inicio o en la pausa eliges entre el **Bugatti Taxi** y el **Attitude de Jorge** (color vino).

## Choques y daños
- Tu auto se va dañando con cada choque: pierde fuerza, se oscurece y saca humo (gris y luego negro). Con 0 % ya no avanza. Se repara en la pausa.
- Con suficiente fuerza tumbas árboles y postes.
- Los otros autos también se dañan, sacan humo y pueden volcarse. Después de un rato llega la grúa y se los lleva.

## Recorrido
Centro (Plaza Principal, Fuente de los Leones, Palacio Municipal, portales, Catedral, Mercado Hidalgo, Teatro Manuel Doblado) → Calle 5 de Febrero con el Templo Expiatorio → Arco de la Calzada, en la Y donde se abren Calle Prado y Calle Juan Valle → Calzada de los Héroes (peatonal) → Puente del Amor (malecón) → Boulevard López Mateos con el carril confinado del Optibús → Estadio León y Plaza Stadium → Zona Piel (Boulevard Hilario Medina) → Poliforum → Zona de la Feria → Altacia, con el paso elevado de Altacia (puente de autos que sube hacia Juan Alonso de Torres) → Vía Alta → Puerta del Milenio (torre blanca con el "huevo" plateado) junto al puente peatonal blanco del Milenio → Boulevard Aeropuerto, que sube al norte y se une con el Boulevard Milenio → Boulevard Cañaveral en diagonal hasta la glorieta del ovni de agua (se maneja dándole la vuelta; de ella salen el Cañaveral al noreste y al suroeste y la Calle San Nicolás al noroeste y al sureste; junto a la glorieta, el GYM 360 de frente al ovni y el OXXO Glorieta Cañaveral) → Boulevard Cañaveral al noreste: a la derecha sale la Calle del Hambre (Héroes de la Alhóndiga, con puestos de comida y la Tienda 3B en la esquina) → colonia Héroes de León → Eje Metropolitano → de regreso a López Mateos.

Las distancias están compactadas para que el recorrido sea ágil.

## Arte
Ver `ARTE-MANEJO-LEON.md`. Las imágenes van en `arte/` y luego se corre `meter-arte.bat`.

## Archivos
`index.html` · `js/base.js` (render, texturas, colisiones) · `js/caminos.js` (calles, carriles, semáforos) · `js/mundo.js` (mapa, edificios, monumentos) · `js/vehiculos.js` (autos y tráfico) · `js/danos.js` (daños, humo, volcaduras) · `js/noche.js` (día y noche, luces) · `js/juego.js` (tu auto, control, cámara, HUD, sonido) · `three.min.js` · `arte.js`.
