# León al Volante
## Guía del jugador y referencia del proyecto

Versión de referencia del juego [eec8a69](https://github.com/azteccoding/manejar-en-leon/commit/eec8a69). La guía sigue el código de esa versión cuando hay diferencias con las instrucciones anteriores.

León al Volante es un juego de conducción 3D ambientado en León, Guanajuato. Puedes recorrer la ciudad, recoger encargos, llevar pasajeros y gastar lo ganado en mantener o pintar el auto. El tráfico, las patrullas y la hora del día cambian las condiciones del recorrido.

## Primera partida

1. Abre [index.html](index.html) en un navegador con WebGL. En Windows también puedes ejecutar `jugar.bat` con Python instalado. En Raspberry Pi 4, `./jugar.sh` abre Chromium. Usa calidad Ligera si baja el rendimiento.
2. Si usas mando, conéctalo y pulsa un botón para que el navegador lo detecte. Elige auto y punto de salida.
3. Si aparece **N**, estás en neutral. Pulsa **RB** o **G** para pasar a **D** en automático. Acelera con **RT** o **W**.
4. Prueba el stick izquierdo en una curva amplia. Para una maniobra repentina mueve el derecho hacia un lado. Para mirar sin dar un volantazo, pulsa R3 una vez y mueve el stick derecho. Pulsa R3 otra vez para volver al volantazo.
5. Abre el mapa con **View** o **M**. Para ganar tus primeras guacamayas busca una luz verde, baja de 18 km/h y pulsa A o Enter para recoger el encargo y sigue la señal hasta su destino.

## Controles

| Acción | Mando Xbox | Teclado |
|---|---|---|
| Acelerar y frenar | RT y LT | W y S o ↑ y ↓ |
| Dirección adaptativa | Stick izquierdo | A y D o ← y → |
| Volantazo | Stick derecho horizontal en modo volantazo | Sin tecla específica |
| Mirar alrededor | Pulsar R3 y mover el stick derecho | Q y E |
| Mirar atrás | En modo vista, mover el stick hacia abajo | B |
| Cambiar cámara | Y | C |
| Freno de mano | Mantén B para derrapar con volantazo en el stick izquierdo | Espacio |
| Giro máximo | Ambos sticks al mismo lado en modo volantazo | — |
| Aceptar misión | A | Enter |
| Cambio automático N ↔ D | RB | G |
| Subir o bajar en manual | Toque de RB o mantenerlo 0.4 s | G y V |
| Seleccionar marcha | Cruceta ↑ y ↓ | G, V y X según el modo |
| Entrar o salir de reversa | LB + A | X |
| Fijar acelerador | L3 | K |
| Luces | LB solo | L |
| Claxon | X | H |
| Volver al camino | Sin botón asignado | R |
| Mapa grande | View | M |
| Ampliar o reducir minimapa | Cruceta → o ← | + o − |
| Pausa y guía | Start / Menu | F10, P o Esc |

Con el mapa grande abierto, el stick derecho o las flechas desplazan el mapa. La cruceta horizontal cambia el zoom. En conducción, cada clic en R3 alterna entre vista y volantazo. Si sales de la vista con el stick inclinado, céntralo antes del siguiente volantazo. En modo volantazo, si ambos sticks salen de su zona muerta hacia el mismo lado, el giro entra más rápido y alcanza un 55 % más de curvatura que con el stick derecho a fondo. Si apuntan en sentidos opuestos, manda el derecho. En modo vista el derecho solo mueve la cámara. Las teclas de dirección tienen prioridad sobre ambos.

El acelerador fijo mantiene la posición del acelerador. La velocidad puede variar. Para cancelarlo, frena, usa el freno de mano o vuelve a pulsar L3 o K.

## Autos y transmisión

Puedes cambiar de vehículo al inicio o en pausa. Los siguientes valores son los límites de cada marcha manual en km/h con el auto sano.

| Auto | Marchas | Límites por marcha | Escala del velocímetro |
|---|---:|---|---:|
| Bugatti Taxi | 7 | 70, 120, 170, 225, 280, 340, 420 | 420 km/h |
| Attitude de Jorge | 5 | 40, 72, 105, 140, 180 | 200 km/h |

El Bugatti acelera con más fuerza. El Attitude permite practicar cambios a velocidades menores. La escala del tablero no garantiza la velocidad que alcanzará el motor. Influyen el arrastre, la marcha, la superficie y los daños.

En automático, desde D pulsa dos veces ↓ para pasar por N y llegar a R. En reversa se acelera con RT o W. Detente antes de invertir el sentido de marcha para evitar daños en la transmisión. En manual, una marcha demasiado alta reduce el empuje.

## Dirección y terreno

La dirección se adapta automáticamente a la velocidad. A baja velocidad permite giros amplios para estacionar. Al pasar por 24 y 170 km/h, la respuesta se ajusta gradualmente para facilitar las correcciones en carretera. El stick derecho permite dar un volantazo sin cambiar la configuración.

El stick derecho usa una respuesta lineal con una tasa de giro de 24 por segundo. A fondo, el ángulo puede aumentar hasta un 65 % sobre el normal de esa velocidad. La zona muerta de los sticks es del 14 %.

Las banquetas cuentan como camino y conservan su resistencia adicional.

**Fuera del camino**, el límite general es de **20 km/h**. Sube a **55 km/h** en la Plaza Expiatorio, el centro (Plaza Principal y Plaza Fundadores), los estacionamientos de Altacia y Vía Alta y la Feria de León (explanada y juegos). Si superas el límite al entrar, el auto pierde velocidad de forma progresiva. La reducción es mayor al principio y se suaviza al acercarte al límite. Para bajar de 100 a 20 km/h tarda unos 4 segundos en línea recta sin frenar. Se aplica en ambos autos, incluso en reversa o derrapando. En cuanto vuelve a detectarse una vía puedes acelerar de nuevo. Una terracería registrada como vía puede seguir contando como camino.

El límite usa la velocidad horizontal total. El tablero muestra la componente longitudinal, así que durante un derrape puede marcar menos. El freno de mano reduce el agarre lateral y aumenta el giro cuando llevas suficiente velocidad.

## Recorrer León

El menú inicial ofrece cinco salidas. En pausa puedes ir directamente a cualquiera de los 13 destinos siguientes.

| Zona o referencia | Disponible al empezar | Qué buscar |
|---|---|---|
| Centro de León | Sí | Plaza Principal y calles del centro |
| Arco de la Calzada | Sí | Calzada y monumento |
| Puente del Amor | Sí | Malecón del Río y reparación de carrocería |
| Boulevard Cañaveral | Sí | Glorieta del ovni y zona escolar |
| Calle del Hambre | Sí | Héroes de la Alhóndiga |
| Templo Expiatorio | En pausa | Templo y entorno |
| Forum Cultural | En pausa | Calzada oriente |
| Estadio León | En pausa | Entorno del estadio |
| Zona Piel | En pausa | Zona comercial |
| Feria y Poliforum | En pausa | Taller de pintura |
| Parque Explora | En pausa | Reparación de transmisión |
| Altacia / Vía Alta | En pausa | Zona de centros comerciales |
| Puerta del Milenio | En pausa | Monumento vial |

Al ir a un destino se recoloca el auto y la transmisión queda en neutral. Si quedas atorado, prueba **R** para regresar a un carril. Las cámaras disponibles son Persecución, Lejana y Cofre.

## Economía, encargos y talleres

Empiezas con dos guacamayas. Una cebadina vale dos guacamayas. Los cobros usan primero una cebadina por cada par de guacamayas. Si pagas una guacamaya con una cebadina, recibes una guacamaya de cambio. El juego representa la guacamaya como una torta y la cebadina como una bebida.

| Trabajo | Cómo empezar | Pago al completar |
|---|---|---|
| Luz naranja del Templo Expiatorio | Pulsa A o Enter en Madero y cruza la luz de la Central de Autobuses en 99 s | 1 cebadina |
| Luz naranja de la Fuente de los Leones | Cruza bajo el Puente del Milenio en 179 s (2 min 59 s). | 2 cebadinas |
| Luz naranja del Ovni | Pulsa A o Enter al sur de la glorieta y cruza la luz frente a Altacia en 130 s | 1 cebadina |
| Encargo verde | Recoge un paquete o mensaje y llévalo a la siguiente señal | 1 guacamaya |
| Encargo morado | Transporta mercancía ilícita. Si una patrulla observa la recogida o entrega, se activa un delito | 3 guacamayas |
| Pasaje | Espera cerca de la Central de Autobuses por debajo de 12 km/h durante dos horas del juego | 2 cebadinas |

Acepta los encargos y el pasaje con A o Enter cuando aparezca el aviso. En las contrarrelojes puedes cruzar la meta sin frenar. El viaje rápido cancela el reto.

La espera de pasaje equivale a unos dos minutos de simulación activa. Si te alejas demasiado de la Central, pierdes la espera acumulada. El destino del pasaje se elige al azar.

| Servicio | Dónde y cómo | Precio base en guacamayas |
|---|---|---:|
| Carrocería | Isla del ovni o plaza del Puente del Amor con el auto dañado | 1 |
| Transmisión | Parque Explora a menos de 30 km/h con daños de transmisión | 2 |
| Pintura | Feria a menos de 20 km/h, hasta cuatro veces por partida | 1 |

De 20:00 a antes de las 06:00 se cobra el doble. Con búsqueda policial activa se cobra el triple. Los factores se multiplican. Por ejemplo, reparar la transmisión de noche durante una persecución cuesta 12 guacamayas, equivalentes a 6 cebadinas.

## Tráfico, daños y policía

- Hay autos, taxis, camiones y unidades del Optibús. El estacionamiento tiene plumas y maniobras de entrada, salida y reversa. Los conductores pueden responder al claxon retrocediendo, pitando o avanzando.
- Los impactos deterioran la carrocería, reducen el rendimiento y pueden producir humo. Con salud cero el motor todavía permite avanzar lentamente. Los daños de transmisión se contabilizan por separado.
- Algunos postes y árboles pueden caer. Los autos del tráfico pueden volcar y ser retirados en grúa. Las camionetas de narcos pueden embestirte y huir. Al volcarlas pueden dejar una cebadina o de una a tres guacamayas.
- Las patrullas vigilan altos, circulación en sentido contrario, banquetas, carriles de la oruga y choques con fuga. Una infracción observada puede terminar en multa al detenerte. Una persecución prolongada puede escalar a delito y después a delito grave, con refuerzos y bloqueos.
- Un arresto por delito puede dejarte en la Fiscalía sin dinero y con una deuda de dos cebadinas. En algunas partidas aparece una manifestación cerca del Centro con calles cerradas. Forzar el paso puede activar delito grave.

## Tiempo, pantalla y opciones

El reloj arranca a mediodía. Cada minuto de simulación equivale a una hora del juego. Al anochecer se encienden luminarias y faros del tráfico. Activa tus luces con LB o L. La pausa detiene el avance del reloj.

El tablero permite consultar velocidad, marcha, ubicación y estado del auto. Desde pausa puedes ajustar vehículo, transmisión, calidad, sonido y tráfico. Varias preferencias se conservan en el almacenamiento local del navegador.

## Referencia para modificar el juego

El proyecto usa HTML, JavaScript y Three.js. Los scripts comparten variables globales y se cargan en el orden de `index.html`. Conserva ese orden al cambiar dependencias.

| Archivos | Responsabilidad |
|---|---|
| [index.html](index.html) | Menús, tablero, estilos y carga de scripts |
| `three.min.js`, `arte.js`, `js/base.js` | Motor gráfico, recursos, texturas y utilidades |
| `js/caminos.js`, `js/trazo.js` | Perfiles viales, trazado y detección de superficie |
| `js/mundo.js`, `js/rio.js`, `js/hitos.js`, `js/expiatorio.js` | Ciudad, Malecón, monumentos y edificios |
| `js/vehiculos.js`, `js/estacionamiento.js` | Modelos, tráfico, carriles y maniobras de estacionamiento |
| `js/danos.js`, `js/noche.js` | Daños, humo, vuelcos, iluminación y ciclo diario |
| `js/policia.js`, `js/manifestacion.js` | Patrullas, persecuciones, talleres y evento del Centro |
| `js/dinero.js` | Saldo, deuda, encargos, pasaje y precios |
| [js/juego.js](js/juego.js) | Entrada, transmisión, dinámica del jugador, cámara, audio, mapa, interfaz y bucle principal |

### Parámetros y funciones útiles

- `DIRECCION` agrupa umbrales, bandas de transición, filtro, giro, retorno, sensibilidad y ajuste de volantazo. `BATALLA` vale 2.7 metros.
- `AUTOS` define aceleración, referencias de velocidad y marchas. Las velocidades físicas están en m/s. Multiplica por 3.6 para obtener km/h.
- `LIMITE_FUERA_KMH` controla el máximo de 20. `factorFueraDelCamino()` escala ambas componentes de velocidad antes de mover el auto y vuelve a limitar después de los impactos.
- `leeEntrada()` combina mando y teclado. `GUIA` y `pintaGuia()` generan la misma tabla para inicio y pausa. Si cambias un botón, actualiza también esa tabla.
- `fisica(dt)` proyecta la velocidad en los ejes del auto, aplica fuerzas y agarre, calcula el giro y resuelve colisiones. `cuadro()` limita el tiempo por cuadro a 0.05 s y lo divide en pasos de hasta 0.02 s. Con menos de 20 FPS sostenidos la simulación puede avanzar más despacio.
- `superficie(x,z,y)` considera el ancho de la vía y la diferencia de altura para distinguir puentes y calles. `JUG.sup` alimenta el nombre de la calle y el límite fuera del camino.
- `DIN`, `PRECIO` y `precio()` controlan saldo y costos. `CICLO` conserva la hora y `POLI.nivel` indica el estado de búsqueda.

### Comprobaciones recomendadas después de editar

1. Ejecuta `node --check js/juego.js` y `git diff --check`. Abre el juego y revisa la consola del navegador.
2. Prueba ambos autos en automático y manual. Comprueba salida desde N, reversa, frenado, retorno al centro y recolocación.
3. Acelera y frena en curva pasando por 10, 24, 60, 120, 170, 200 y 250 km/h con un auto que alcance esas velocidades.
4. Prueba la dirección a distintas velocidades, el volantazo, la vista con R3 y el mapa. Comprueba que el stick derecho no dirija mientras miras y que las dos guías coincidan.
5. Sal del camino a más de 20 km/h, prueba reversa y derrape, y confirma que recuperas la aceleración al volver a una vía.
6. Completa un encargo y comprueba el saldo antes y después de visitar un taller. Repite al cambiar el horario para comprobar los recargos.

Esta lista es un plan de prueba. Las simulaciones de física y de entradas no sustituyen una partida con un mando físico.

