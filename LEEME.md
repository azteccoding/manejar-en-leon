# León al Volante

Juego de manejo en León, Guanajuato. Funciona con el control de Xbox o con el teclado, en la PC y en la Raspberry Pi 4.

## Cómo jugar
- **Windows:** doble clic en `index.html`, o en `jugar.bat` si tienes Python.
- **Raspberry Pi 4:** `./jugar.sh` (abre Chromium a pantalla completa). La calidad "Ligera" se pone sola; se cambia en la pausa.
- Conecta el control **antes** de abrir el juego y aprieta cualquier botón para que el navegador lo detecte.

## Controles (Xbox)
- **RT** acelerar · **LT** frenar · **B** freno de mano con volantazo en el stick izquierdo. En modo volantazo, mueve ambos sticks al mismo lado para girar al máximo.
- **RB** cambio. En automático pasa de N a D y de D a N. En manual, un toque sube la velocidad y mantenerlo 0.4 s la baja. El tipo de transmisión se elige en la pausa.
- **Cruceta abajo** te lleva a reversa: desde D baja a N y otro toque abajo mete la R (cruceta arriba regresa a N y luego a D). También **LB + A** mete la reversa (o la saca). Detenido no pasa nada; si lo haces andando, se daña la transmisión: el auto pierde fuerza y velocidad máxima. Se repara en la pausa. En reversa, **RT** te lleva hacia atrás. Para volver a avanzar: LB + A otra vez, o RB.
- **LB** solo prende y apaga las luces del auto (faros que iluminan el camino y calaveras).

## Día y noche
El juego empieza a mediodía y **cada minuto real es una hora**: atardece, se hace de noche (se prenden los postes de luz y los faros del tráfico) y vuelve a amanecer. La hora sale arriba a la derecha. Al oscurecer te avisa para que prendas tus luces con LB.
- **A** o **Enter** acepta misiones. Las luces naranjas inician contrarrelojes. La dirección se ajusta automáticamente a la velocidad.
- **L3** (presionar el stick izquierdo) deja el acelerador fijo. Se quita al frenar con LT, con el freno de mano o con otro L3.
- **Stick izquierdo** volante · **stick derecho** volantazo · **pulsa R3** para alternar entre vista y volantazo · **X** claxon · **Y** cámara · **Back/View** mapa grande · **Start** pausa · **cruceta ↑↓** palanca: R ⇄ N ⇄ D (en manual R ⇄ N ⇄ 1ª ⇄ 2ª…) · **cruceta ←→** zoom del minimapa.
- **Pitazos:** si estorbas a un auto (parado enfrente de él) te pita. Si tú le pitas a uno que te estorba: 1 de cada 3 se echa para atrás, 1 de cada 3 te pita de vuelta más fuerte y 1 de cada 3 te avienta el carro para pasar él.
- **Glorieta del ovni:** la isla no tiene barda; despacio la banqueta te detiene, pero a más de unos 30 km/h la brincas y entras al pasto. Los camiones ya no paran en la glorieta: paran frente a la Primaria Miguel Hidalgo, sobre el Cañaveral.
- **Teclado:** W acelerar · S frenar · X meter/sacar reversa · L luces · A/D volante · Espacio freno de mano · G cambio (V baja en manual) · C cámara · H claxon · R volver al camino · M mapa · + / − zoom del minimapa · F10, P o Esc pausa (la pausa muestra la guía de comandos).

Hay una imagen con los controles: `CONTROLES.png`.

## Tu auto
En el menú de inicio o en la pausa eliges entre el **Bugatti Taxi** y el **Attitude de Jorge** (color vino).

## Choques y daños
- Tu auto se va dañando con cada choque: pierde fuerza, se oscurece y saca humo (gris y luego negro). Con 0 % ya no avanza. Se repara en la pausa.
- Con suficiente fuerza tumbas árboles y postes.
- Los otros autos también se dañan, sacan humo y pueden volcarse. Después de un rato llega la grúa y se los lleva.

## Recorrido
Centro (Plaza Principal con su kiosco, Palacio Municipal, portales, Plaza Fundadores con la Fuente de los Leones, Teatro Manuel Doblado, Catedral Basílica, Mercado Aldama) → Calle Madero con el Templo Expiatorio → Calle 5 de Febrero y el Arco de la Calzada, en la Y donde se abren Calle Prado y Calle Juan Valle → Calzada de los Héroes (arroyo a cada lado y paseo de cantera al centro) → **Puente del Amor** sobre el **Malecón del Río de los Gómez** → Boulevard López Mateos: Malecón → Zona Piel (Boulevard Hilario Medina) → Forum Cultural (MAHG) → Estadio León → Boulevard Francisco Villa (Parque Explora) → Poliforum → Feria → Altacia → Vía Alta → Puerta del Milenio → Boulevard Aeropuerto → Boulevard Milenio → glorieta del ovni → Boulevard Cañaveral → Eje Metropolitano.

### Río de los Gómez y Puente del Amor
- El río va hundido en su canal (agua, taludes de pasto y concreto, pretil de cantera). No te puedes caer: el pretil y los barandales de los puentes detienen el auto.
- En cada orilla hay una calle: **Vialidad Inferior** (del lado del Arco) y **Malecón del Río de los Gómez** (del otro). En las puntas el río se entuba y las dos calles se unen para dar la vuelta.
- La Calzada cruza el río en puente (barandal de cantera con faroles). Al centro, el paseo peatonal sube en arco: ese es el **Puente del Amor** (arco rojo, corazón y candados) y pasa sobre los dos malecones y sobre el río.
- Semáforos en Calzada/Malecón, López Mateos/Malecón y donde la Calzada llega a López Mateos. También cruzan el río Calle Juan Valle y Calle Prado.
- En el menú: "Empezar en el Puente del Amor".

### Guías y monumentos
- Cada monumento tiene su placa, su marcador en el minimapa (círculo de color) y una **etiqueta flotante** que se ve desde lejos para orientarte (las 8 más cercanas; 6 en calidad Ligera). De noche se iluminan.

### Cambios al mapa para que coincida con León (10-dic)
| Cambio | Por qué |
|---|---|
| El canal que estaba al sur de López Mateos se quitó; el río cruza la Calzada entre el Arco y López Mateos | El Puente del Amor está sobre la Calzada, donde cruza el Malecón del Río de los Gómez (mapa de Jorge) |
| La Calzada es manejable, con paseo peatonal al centro | Así es: arroyo vehicular a cada lado del paseo |
| La Fuente de los Leones pasó a la **Plaza Fundadores** (junto a la Plaza Principal); en la Plaza Principal va el kiosco | La fuente está en la Plaza Fundadores; la Plaza Principal tiene kiosco y laureles |
| Catedral en Álvaro Obregón esq. Hidalgo, con la fachada a Obregón | Ubicación real (antes estaba pegada a la plaza) |
| Teatro Manuel Doblado en Pedro Moreno esq. Hermanos Aldama, a cuadra y media de la plaza | Ubicación real (antes estaba camino al Expiatorio) |
| Calles del Centro: Madero, Pedro Moreno, Álvaro Obregón y Belisario Domínguez paralelas; Hidalgo y Hermanos Aldama las cruzan | Madero y Pedro Moreno son paralelas y van hacia el Arco; el Expiatorio está sobre Madero |
| "Mercado Hidalgo" ahora es **Mercado Aldama** | El Mercado Hidalgo es de Guanajuato capital; el del centro de León es el Aldama |
| Sobre López Mateos: Malecón → Zona Piel (Hilario Medina) → Estadio → Francisco Villa → Poliforum | Es el orden real; antes el estadio quedaba antes de la Zona Piel |
| "Calle del Poliforum" ahora es **Boulevard Francisco Villa**, entre el Estadio y el Poliforum; ahí está Explora | Nombre y lugar reales |
| Nuevos: Forum Cultural Guanajuato (MAHG y Teatro del Bicentenario) junto al estadio, y Parque Explora | Estaban faltando como referencias |

Las distancias están compactadas para que el recorrido sea ágil.

## Arte
Ver `ARTE-MANEJO-LEON.md`. Las imágenes van en `arte/` y luego se corre `meter-arte.bat`. Para los monumentos vistos desde el auto (frente, 3/4, lado y atrás) ver `GUIA-ARTE-MONUMENTOS.md`.

## Archivos
`index.html` · `js/base.js` (render, texturas, colisiones) · `js/caminos.js` (calles, carriles, semáforos) · `js/mundo.js` (mapa, edificios, monumentos) · `js/rio.js` (Río de los Gómez, malecón, puentes, Puente del Amor) · `js/hitos.js` (Catedral, Teatro, museos, guías flotantes) · `js/vehiculos.js` (autos y tráfico) · `js/danos.js` (daños, humo, volcaduras) · `js/noche.js` (día y noche, luces) · `js/juego.js` (tu auto, control, cámara, HUD, sonido) · `three.min.js` · `arte.js`.
