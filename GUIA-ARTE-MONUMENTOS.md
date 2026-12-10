# Arte de monumentos y edificios icónicos: vistas desde el auto

Esta guía explica cómo hacer con ChatGPT las imágenes de los monumentos **vistos desde el auto** (frente, 3/4, lado, 3/4 de atrás y atrás) y cómo meterlas al juego. El juego cambia solo de imagen según desde dónde lo veas.

## Cómo se coloca (4 pasos)

1. Genera la imagen con el prompt de abajo. **Primero la `-frente`**. Las demás, en el MISMO chat de ChatGPT, adjuntando la `-frente` para que sea el mismo edificio.
2. Guárdala en la carpeta `arte/` del juego con el **nombre exacto** (por ejemplo `arte/catedral-basilica-3-4.png`). Puede ser PNG, JPG o WEBP. Las mayúsculas, los espacios y los `_` se convierten solos en minúsculas y `-`.
3. Doble clic en `meter-arte.bat` (o `python meter-arte.py`). Eso mete todo `arte/` dentro de `arte.js`.
4. Recarga el juego con **Ctrl+F5**. Para que salga en Netlify, sube `arte.js` a GitHub (commit + push a main).

Si una imagen no te gusta, bórrala de `arte/` y vuelve a correr `meter-arte.bat`. Esa parte regresa al modelo hecho con código.

## Qué vista usa el juego según dónde estés

```
                 FRENTE  (-frente)
          3/4 (-3-4)  \   |   /  3/4 en espejo
   LADO IZQ. (-perfil) ---[ ]--- lado der. = perfil en espejo
 3/4 atrás (-3-4-atras) /   |   \  3/4 atrás en espejo
                  ATRÁS  (-atras)
```

- **Mínimo para que cambie el modelo:** `-frente` (y `-perfil` en los que dicen "perfil obligatorio").
- **El lado derecho no se pide:** el juego usa la imagen del lado izquierdo en espejo.
- **Sin `-atras` ni `-3-4-atras`:** por detrás se ve la imagen de frente en espejo. Funciona, pero con la de atrás se ve mucho mejor.
- **Fondo:** blanco liso. El juego quita el blanco y recorta solo al edificio. Que no haya árboles, postes ni autos delante, porque se quedan pegados a la imagen.
- **Proporción:** da igual. El juego respeta el ancho y alto de la imagen y la pone a la altura del monumento (columna "Alto").
- **Vista desde el auto:** a la altura de los ojos, desde lejos y con zoom. Con poca perspectiva el edificio no se ve "chueco" cuando el juego lo gira hacia ti.

## Monumentos que ya aceptan las 5 vistas

| Clave | Monumento | Alto en el juego | Dónde está | Cuál es el frente |
|---|---|---|---|---|
| `arco-calzada` | Arco de la Calzada | 33 m | entrada de la Calzada de los Héroes | el lado que mira al Centro |
| `teatro-manuel-doblado` | Teatro Manuel Doblado | 30 m | Calle Pedro Moreno, Centro | la fachada del pórtico |
| `templo-expiatorio` | Templo Expiatorio | 70 m | Calle Madero, entre Zaragoza y 13 de Septiembre | la fachada de las dos torres (da a la Calle Madero; la Plaza Expiatorio queda a su izquierda) |
| `catedral-basilica` | Catedral Basílica | 60 m | Centro, hacia Álvaro Obregón | la fachada con las dos torres |
| `fuente-leones` | Fuente de los Leones | 8 m | Plaza Fundadores | cualquier lado (es redonda) |
| `kiosco-plaza-principal` | Kiosco de la Plaza Principal | 11 m | Plaza Principal | cualquier lado |
| `mahg` | MAHG (Forum Cultural) | 34 m | López Mateos, Forum Cultural | la entrada principal |
| `explora` | Parque Explora | 34 m | junto al Boulevard Francisco Villa | la entrada con el domo IMAX |
| `estadio-leon` | Estadio León (Nou Camp) | 46 m | López Mateos | la tribuna principal |
| `puerta-milenio` | Puerta del Milenio | 47 m | López Mateos, frente a Vía Alta | la cara que mira a López Mateos |
| `ovni-agua` | Ovni de agua (Héroes de León) | 34 m | glorieta del Cañaveral | cualquier lado |

Perfil obligatorio (sin `-perfil` se queda el modelo de código): Templo Expiatorio, Arco, Teatro, Catedral, MAHG, Explora, Estadio.

## Otros edificios icónicos (imagen pegada en la fachada)

Estos no giran: la imagen se pega sobre la cara del edificio. Van **de frente, sin perspectiva** (ortográficos), con los prompts que ya están en `PROMPTS-MONUMENTOS.md` y en `ARTE-MANEJO-LEON.md`:

- **Palacio Municipal:** `palacio-municipal-frente`, `-perfil`, `-centro`
- **Poliforum:** `poliforum-frente`, `-perfil`, `poliforum-entrada`
- **Entradas y arcos:** `zona-piel-arco`, `plaza-stadium-entrada`, `via-alta-entrada`, `feria-arco-entrada`, `heroes-de-leon-entrada`, `mercado-aldama-entrada`
- **Otros:** `puente-amor-lado`, `bota-gigante`

¿Quieres otro edificio con vistas desde el auto (por ejemplo el Santuario de Guadalupe o el Templo de la Compañía)? Dime dónde va en el mapa y le hago su modelo y sus prompts.

---
---

## Altacia (arte de ChatGPT, actualizado 10-dic)

Altacia ya no es una caja: es el edificio de tus fotos (marquesina blanca ondulada, terrazas, muro cobre con ALTACIA, palmeras, Liverpool en la punta). Si quieres que se vea todavía más real, pide UNA imagen de la fachada completa y el juego la pega de frente, delante del modelo:

**altacia-frente.png**
```
Straight-on orthographic front elevation (no perspective) of the Altacia shopping mall on Boulevard Adolfo López Mateos in León, Guanajuato, Mexico, seen from its parking lot: a long three-level modern mall about 330 m wide and 20 m tall; a huge white wavy cantilevered roof canopy floating over the whole facade on thin grey columns; open terraces on three levels with white slabs and glass railings, restaurant and shop fronts behind; on the left a curved copper-brown wall with large white letters ALTACIA partly behind a row of tall palm trees; a dark glass box tower in front; on the far right the Liverpool department store anchor (rust-red block and white block with the pink 'liverpool' logo); a drop-off lane with orange and black stripes in front. Pure flat white background (#FFFFFF): no sky, no ground, no cars, no people, no cast shadows. Soft even daylight. Realistic, highly detailed, photographic quality.
```

La Central de Autobuses (media luna) no lleva imagen: es curva y se ve mejor con el modelo.

---

## Héroes de León: con FOTOS REALES, no con ChatGPT (Jorge, 10-dic)

Todo lo que está de la **Puerta del Milenio hacia Héroes de León** (Cañaveral, ovni, UG, hospitales, tiendas) se hace con **fotos tuyas**. El juego ya tiene el lugar preparado para cada una: nada más guárdala en `arte/` con el nombre exacto, corre `meter-arte.bat` y recarga con Ctrl+F5.

**Cómo tomar la foto para que se vea bien en el juego:**
- **De frente:** párate enfrente del local, con la fachada derecha, no de lado.
- **Que salga toda la fachada,** de orilla a orilla, con muy poco cielo arriba y muy poco piso abajo. Recórtala en el celular si sobra.
- **Sin autos ni gente delante,** si se puede. Lo que salga delante se queda pegado a la fachada.
- **Tamaño:** 1500 px de ancho máximo. Más grande no se ve mejor y hace pesado el juego.
- **El nombre empieza con `foto-`.** Así el juego NO le quita el blanco (en las fotos las paredes blancas se borrarían) y la pega tal cual.

| Lugar | Nombre del archivo | Qué foto |
|---|---|---|
| Universidad de Guanajuato, Campus León | `foto-ug-campus-leon.jpg` | Edificio principal, de frente desde el Boulevard Milenio |
| Hospital Regional de Alta Especialidad del Bajío | `foto-hospital-regional-alta-especialidad.jpg` | Fachada completa desde el Milenio |
| Hospital General de León | `foto-hospital-general-leon.jpg` | Fachada completa desde el Milenio |
| Caja Popular Mexicana | `foto-caja-popular-milenio.jpg` | El local de frente |
| Banco BBVA (Cañaveral) | `foto-bbva-canaveral.jpg` | El local de frente |
| Bodega Aurrerá Express Izúcar | `foto-bodega-aurrera-izucar.jpg` | El local de frente, desde la esquina con Camino a Pirules |
| Farmacia Guadalajara (Izúcar) | `foto-farmacia-guadalajara-izucar.jpg` | El local de frente |
| Taquería Arandas Jalisco | `foto-taqueria-arandas-jalisco.jpg` | El local de frente |
| Escuela Primaria Miguel Hidalgo | `foto-primaria-miguel-hidalgo.jpg` | La barda con el nombre y la entrada |

**Los monumentos que giran (ovni, Puerta del Milenio)** no sirven con foto normal, porque el cielo de atrás se vería como un cuadro. Para esos, quítale el fondo a la foto (que quede blanco liso o transparente; el celular o remove.bg lo hacen) y guárdala con el nombre SIN `foto-`, por ejemplo `ovni-agua-frente.png`, `ovni-agua-perfil.png`. Las vistas son las mismas de la tabla de arriba: frente, 3/4, perfil (lado izquierdo), 3/4 de atrás y atrás. Los prompts de ChatGPT de esos dos monumentos (abajo y arriba en esta guía) quedan sólo como respaldo.

¿Otro local de esa zona? Mándame la foto y dime dónde está; le preparo su lugar en el juego y lo agrego a esta tabla.

---

## Templo Expiatorio (la joya del juego)

Está sobre la Calle Madero, entre Calle Gral. I. Zaragoza y Calle 13 de Septiembre. Según el contorno real (OpenStreetMap), **la fachada de las dos torres da a la Calle Madero**; la nave corre hacia el norte y el ábside y las Criptas quedan atrás. La Plaza Expiatorio es la explanada del costado poniente. El "lado izquierdo" es el costado de la plaza (el que más se ve); el costado de 13 de Septiembre sale solo, en espejo.

**templo-expiatorio-frente.png**
```
Seen from the street straight in front of its main front (the facade with the two towers): the Templo Expiatorio del Sagrado Corazón de Jesús in León, Guanajuato, Mexico: a large neo-gothic church built of pale grey-white cantera stone; its main facade has three deep pointed-arch portals with stepped archivolts and triangular gablets, a gallery of small pointed arches, a big stained-glass rose window and a pointed gable with a cross, flanked by two very tall identical towers (about 65 m) with corner buttresses, paired lancet stained-glass windows, a clock on each tower, a louvered belfry, corner pinnacles, an octagonal lantern and a slender stone spire topped by a golden cross; behind the facade a long nave with a steep slate-grey gabled roof, side aisles with tall lancet stained-glass windows, buttresses with pinnacles and flying buttresses, a transept with rose windows, an octagonal crossing tower with a slate spire, and a rounded apse with an ambulatory and five small radiating chapels. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**templo-expiatorio-3-4.png**
```
Seen from the plaza at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the Templo Expiatorio del Sagrado Corazón de Jesús in León, Guanajuato, Mexico: a large neo-gothic church built of pale grey-white cantera stone; its main facade has three deep pointed-arch portals with stepped archivolts and triangular gablets, a gallery of small pointed arches, a big stained-glass rose window and a pointed gable with a cross, flanked by two very tall identical towers (about 65 m) with corner buttresses, paired lancet stained-glass windows, a clock on each tower, a louvered belfry, corner pinnacles, an octagonal lantern and a slender stone spire topped by a golden cross; behind the facade a long nave with a steep slate-grey gabled roof, side aisles with tall lancet stained-glass windows, buttresses with pinnacles and flying buttresses, a transept with rose windows, an octagonal crossing tower with a slate spire, and a rounded apse with an ambulatory and five small radiating chapels. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**templo-expiatorio-perfil.png**
```
Seen from the plaza exactly from its LEFT side (90 degrees from the front; towers at the right end of the picture, apse at the left end), the same monument as in the reference image: the Templo Expiatorio del Sagrado Corazón de Jesús in León, Guanajuato, Mexico: a large neo-gothic church built of pale grey-white cantera stone; its main facade has three deep pointed-arch portals with stepped archivolts and triangular gablets, a gallery of small pointed arches, a big stained-glass rose window and a pointed gable with a cross, flanked by two very tall identical towers (about 65 m) with corner buttresses, paired lancet stained-glass windows, a clock on each tower, a louvered belfry, corner pinnacles, an octagonal lantern and a slender stone spire topped by a golden cross; behind the facade a long nave with a steep slate-grey gabled roof, side aisles with tall lancet stained-glass windows, buttresses with pinnacles and flying buttresses, a transept with rose windows, an octagonal crossing tower with a slate spire, and a rounded apse with an ambulatory and five small radiating chapels. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**templo-expiatorio-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (apse and left side both visible, the two towers rising behind), the same monument as in the reference image: the Templo Expiatorio del Sagrado Corazón de Jesús in León, Guanajuato, Mexico: a large neo-gothic church built of pale grey-white cantera stone; its main facade has three deep pointed-arch portals with stepped archivolts and triangular gablets, a gallery of small pointed arches, a big stained-glass rose window and a pointed gable with a cross, flanked by two very tall identical towers (about 65 m) with corner buttresses, paired lancet stained-glass windows, a clock on each tower, a louvered belfry, corner pinnacles, an octagonal lantern and a slender stone spire topped by a golden cross; behind the facade a long nave with a steep slate-grey gabled roof, side aisles with tall lancet stained-glass windows, buttresses with pinnacles and flying buttresses, a transept with rose windows, an octagonal crossing tower with a slate spire, and a rounded apse with an ambulatory and five small radiating chapels. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**templo-expiatorio-atras.png**
```
Seen from the street straight from behind (the rounded apse with its radiating chapels in front, the crossing spire and the two towers rising behind it), the same monument as in the reference image: the Templo Expiatorio del Sagrado Corazón de Jesús in León, Guanajuato, Mexico: a large neo-gothic church built of pale grey-white cantera stone; its main facade has three deep pointed-arch portals with stepped archivolts and triangular gablets, a gallery of small pointed arches, a big stained-glass rose window and a pointed gable with a cross, flanked by two very tall identical towers (about 65 m) with corner buttresses, paired lancet stained-glass windows, a clock on each tower, a louvered belfry, corner pinnacles, an octagonal lantern and a slender stone spire topped by a golden cross; behind the facade a long nave with a steep slate-grey gabled roof, side aisles with tall lancet stained-glass windows, buttresses with pinnacles and flying buttresses, a transept with rose windows, an octagonal crossing tower with a slate spire, and a rounded apse with an ambulatory and five small radiating chapels. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## Arco de la Calzada

**arco-calzada-frente.png**
```
Seen from the street straight in front of its main front: the Arco Triunfal de la Calzada de los Héroes in León, Guanajuato, Mexico (built 1893): a neoclassical triumphal arch of pink cantera stone with one large round central arch opening (the opening is empty, you can see through it to the white background), two massive piers each decorated with paired engaged columns on pedestals, a strong cornice, a rectangular attic on top, and a big bronze lion lying on the attic (sculpture by Humberto Peraza, 1958). Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**arco-calzada-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the Arco Triunfal de la Calzada de los Héroes in León, Guanajuato, Mexico (built 1893): a neoclassical triumphal arch of pink cantera stone with one large round central arch opening (the opening is empty, you can see through it to the white background), two massive piers each decorated with paired engaged columns on pedestals, a strong cornice, a rectangular attic on top, and a big bronze lion lying on the attic (sculpture by Humberto Peraza, 1958). Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**arco-calzada-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the Arco Triunfal de la Calzada de los Héroes in León, Guanajuato, Mexico (built 1893): a neoclassical triumphal arch of pink cantera stone with one large round central arch opening (the opening is empty, you can see through it to the white background), two massive piers each decorated with paired engaged columns on pedestals, a strong cornice, a rectangular attic on top, and a big bronze lion lying on the attic (sculpture by Humberto Peraza, 1958). Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**arco-calzada-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the Arco Triunfal de la Calzada de los Héroes in León, Guanajuato, Mexico (built 1893): a neoclassical triumphal arch of pink cantera stone with one large round central arch opening (the opening is empty, you can see through it to the white background), two massive piers each decorated with paired engaged columns on pedestals, a strong cornice, a rectangular attic on top, and a big bronze lion lying on the attic (sculpture by Humberto Peraza, 1958). Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**arco-calzada-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the Arco Triunfal de la Calzada de los Héroes in León, Guanajuato, Mexico (built 1893): a neoclassical triumphal arch of pink cantera stone with one large round central arch opening (the opening is empty, you can see through it to the white background), two massive piers each decorated with paired engaged columns on pedestals, a strong cornice, a rectangular attic on top, and a big bronze lion lying on the attic (sculpture by Humberto Peraza, 1958). Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## Teatro Manuel Doblado

**teatro-manuel-doblado-frente.png**
```
Seen from the street straight in front of its main front: the Teatro Manuel Doblado in León, Guanajuato, Mexico (19th century): a neoclassical theater facade of carved light pink-grey cantera stone, ground floor with three tall round-arched entrances between pilasters, upper floor with tall windows with small balconies and columns, a cornice with a stone balustrade, and a central crowning section with the name 'TEATRO MANUEL DOBLADO' carved in stone. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**teatro-manuel-doblado-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the Teatro Manuel Doblado in León, Guanajuato, Mexico (19th century): a neoclassical theater facade of carved light pink-grey cantera stone, ground floor with three tall round-arched entrances between pilasters, upper floor with tall windows with small balconies and columns, a cornice with a stone balustrade, and a central crowning section with the name 'TEATRO MANUEL DOBLADO' carved in stone. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**teatro-manuel-doblado-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the Teatro Manuel Doblado in León, Guanajuato, Mexico (19th century): a neoclassical theater facade of carved light pink-grey cantera stone, ground floor with three tall round-arched entrances between pilasters, upper floor with tall windows with small balconies and columns, a cornice with a stone balustrade, and a central crowning section with the name 'TEATRO MANUEL DOBLADO' carved in stone. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**teatro-manuel-doblado-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the Teatro Manuel Doblado in León, Guanajuato, Mexico (19th century): a neoclassical theater facade of carved light pink-grey cantera stone, ground floor with three tall round-arched entrances between pilasters, upper floor with tall windows with small balconies and columns, a cornice with a stone balustrade, and a central crowning section with the name 'TEATRO MANUEL DOBLADO' carved in stone. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**teatro-manuel-doblado-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the Teatro Manuel Doblado in León, Guanajuato, Mexico (19th century): a neoclassical theater facade of carved light pink-grey cantera stone, ground floor with three tall round-arched entrances between pilasters, upper floor with tall windows with small balconies and columns, a cornice with a stone balustrade, and a central crowning section with the name 'TEATRO MANUEL DOBLADO' carved in stone. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## Catedral Basílica

**catedral-basilica-frente.png**
```
Seen from the street straight in front of its main front: the Catedral Basílica Metropolitana de Nuestra Madre Santísima de la Luz in León, Guanajuato, Mexico: a large baroque-neoclassical cathedral built of ochre-pink cantera stone, main facade with an arched central portal framed by paired columns in two tiers, a choir window and a triangular pediment with a cross, flanked by two tall identical bell towers, each with a plain square base and three stacked belfry tiers with arched openings, corner columns and cornices, topped by a small dome and an iron cross; a long nave with side buttresses and arched windows behind, and a big octagonal drum with a yellow-tiled dome and lantern over the crossing; wrought-iron atrium fence with cantera pillars in front. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**catedral-basilica-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the Catedral Basílica Metropolitana de Nuestra Madre Santísima de la Luz in León, Guanajuato, Mexico: a large baroque-neoclassical cathedral built of ochre-pink cantera stone, main facade with an arched central portal framed by paired columns in two tiers, a choir window and a triangular pediment with a cross, flanked by two tall identical bell towers, each with a plain square base and three stacked belfry tiers with arched openings, corner columns and cornices, topped by a small dome and an iron cross; a long nave with side buttresses and arched windows behind, and a big octagonal drum with a yellow-tiled dome and lantern over the crossing; wrought-iron atrium fence with cantera pillars in front. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**catedral-basilica-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the Catedral Basílica Metropolitana de Nuestra Madre Santísima de la Luz in León, Guanajuato, Mexico: a large baroque-neoclassical cathedral built of ochre-pink cantera stone, main facade with an arched central portal framed by paired columns in two tiers, a choir window and a triangular pediment with a cross, flanked by two tall identical bell towers, each with a plain square base and three stacked belfry tiers with arched openings, corner columns and cornices, topped by a small dome and an iron cross; a long nave with side buttresses and arched windows behind, and a big octagonal drum with a yellow-tiled dome and lantern over the crossing; wrought-iron atrium fence with cantera pillars in front. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**catedral-basilica-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the Catedral Basílica Metropolitana de Nuestra Madre Santísima de la Luz in León, Guanajuato, Mexico: a large baroque-neoclassical cathedral built of ochre-pink cantera stone, main facade with an arched central portal framed by paired columns in two tiers, a choir window and a triangular pediment with a cross, flanked by two tall identical bell towers, each with a plain square base and three stacked belfry tiers with arched openings, corner columns and cornices, topped by a small dome and an iron cross; a long nave with side buttresses and arched windows behind, and a big octagonal drum with a yellow-tiled dome and lantern over the crossing; wrought-iron atrium fence with cantera pillars in front. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**catedral-basilica-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the Catedral Basílica Metropolitana de Nuestra Madre Santísima de la Luz in León, Guanajuato, Mexico: a large baroque-neoclassical cathedral built of ochre-pink cantera stone, main facade with an arched central portal framed by paired columns in two tiers, a choir window and a triangular pediment with a cross, flanked by two tall identical bell towers, each with a plain square base and three stacked belfry tiers with arched openings, corner columns and cornices, topped by a small dome and an iron cross; a long nave with side buttresses and arched windows behind, and a big octagonal drum with a yellow-tiled dome and lantern over the crossing; wrought-iron atrium fence with cantera pillars in front. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## Fuente de los Leones

**fuente-leones-frente.png**
```
Seen from the street straight in front of its main front: the Fuente de los Leones in the Plaza Principal (Plaza de los Fundadores) of León, Guanajuato, Mexico: a round fountain with a low basin of pink cantera stone, a central carved stone pedestal with a basin cup on top, and bronze lion statues sitting around the center facing outward, with streams of water coming out of their mouths into the basin. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**fuente-leones-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the Fuente de los Leones in the Plaza Principal (Plaza de los Fundadores) of León, Guanajuato, Mexico: a round fountain with a low basin of pink cantera stone, a central carved stone pedestal with a basin cup on top, and bronze lion statues sitting around the center facing outward, with streams of water coming out of their mouths into the basin. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**fuente-leones-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the Fuente de los Leones in the Plaza Principal (Plaza de los Fundadores) of León, Guanajuato, Mexico: a round fountain with a low basin of pink cantera stone, a central carved stone pedestal with a basin cup on top, and bronze lion statues sitting around the center facing outward, with streams of water coming out of their mouths into the basin. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**fuente-leones-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the Fuente de los Leones in the Plaza Principal (Plaza de los Fundadores) of León, Guanajuato, Mexico: a round fountain with a low basin of pink cantera stone, a central carved stone pedestal with a basin cup on top, and bronze lion statues sitting around the center facing outward, with streams of water coming out of their mouths into the basin. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**fuente-leones-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the Fuente de los Leones in the Plaza Principal (Plaza de los Fundadores) of León, Guanajuato, Mexico: a round fountain with a low basin of pink cantera stone, a central carved stone pedestal with a basin cup on top, and bronze lion statues sitting around the center facing outward, with streams of water coming out of their mouths into the basin. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## Kiosco de la Plaza Principal

**kiosco-plaza-principal-frente.png**
```
Seen from the street straight in front of its main front: the kiosk (bandstand) of the Plaza Principal (Plaza de los Mártires del 2 de Enero) in León, Guanajuato, Mexico: an octagonal 19th-century bandstand on a pink cantera stone base with a short stairway, eight thin dark-green cast-iron columns with ornate iron railings and brackets, and a low reddish dome roof with a finial. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**kiosco-plaza-principal-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the kiosk (bandstand) of the Plaza Principal (Plaza de los Mártires del 2 de Enero) in León, Guanajuato, Mexico: an octagonal 19th-century bandstand on a pink cantera stone base with a short stairway, eight thin dark-green cast-iron columns with ornate iron railings and brackets, and a low reddish dome roof with a finial. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**kiosco-plaza-principal-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the kiosk (bandstand) of the Plaza Principal (Plaza de los Mártires del 2 de Enero) in León, Guanajuato, Mexico: an octagonal 19th-century bandstand on a pink cantera stone base with a short stairway, eight thin dark-green cast-iron columns with ornate iron railings and brackets, and a low reddish dome roof with a finial. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**kiosco-plaza-principal-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the kiosk (bandstand) of the Plaza Principal (Plaza de los Mártires del 2 de Enero) in León, Guanajuato, Mexico: an octagonal 19th-century bandstand on a pink cantera stone base with a short stairway, eight thin dark-green cast-iron columns with ornate iron railings and brackets, and a low reddish dome roof with a finial. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**kiosco-plaza-principal-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the kiosk (bandstand) of the Plaza Principal (Plaza de los Mártires del 2 de Enero) in León, Guanajuato, Mexico: an octagonal 19th-century bandstand on a pink cantera stone base with a short stairway, eight thin dark-green cast-iron columns with ornate iron railings and brackets, and a low reddish dome roof with a finial. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## MAHG (Forum Cultural)

**mahg-frente.png**
```
Seen from the street straight in front of its main front: the Museo de Arte e Historia de Guanajuato (MAHG) at the Forum Cultural Guanajuato in León, Mexico: a large contemporary museum of clean rectangular volumes clad in pale cream limestone, with a monumental flat-roofed portico held by a row of very tall slender round columns, a fully glazed lobby wall behind the columns, a wide stone esplanade with a shallow reflecting pool, and beside it the Teatro del Bicentenario with a tall rust-red stage tower and glass foyer. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**mahg-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the Museo de Arte e Historia de Guanajuato (MAHG) at the Forum Cultural Guanajuato in León, Mexico: a large contemporary museum of clean rectangular volumes clad in pale cream limestone, with a monumental flat-roofed portico held by a row of very tall slender round columns, a fully glazed lobby wall behind the columns, a wide stone esplanade with a shallow reflecting pool, and beside it the Teatro del Bicentenario with a tall rust-red stage tower and glass foyer. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**mahg-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the Museo de Arte e Historia de Guanajuato (MAHG) at the Forum Cultural Guanajuato in León, Mexico: a large contemporary museum of clean rectangular volumes clad in pale cream limestone, with a monumental flat-roofed portico held by a row of very tall slender round columns, a fully glazed lobby wall behind the columns, a wide stone esplanade with a shallow reflecting pool, and beside it the Teatro del Bicentenario with a tall rust-red stage tower and glass foyer. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**mahg-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the Museo de Arte e Historia de Guanajuato (MAHG) at the Forum Cultural Guanajuato in León, Mexico: a large contemporary museum of clean rectangular volumes clad in pale cream limestone, with a monumental flat-roofed portico held by a row of very tall slender round columns, a fully glazed lobby wall behind the columns, a wide stone esplanade with a shallow reflecting pool, and beside it the Teatro del Bicentenario with a tall rust-red stage tower and glass foyer. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**mahg-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the Museo de Arte e Historia de Guanajuato (MAHG) at the Forum Cultural Guanajuato in León, Mexico: a large contemporary museum of clean rectangular volumes clad in pale cream limestone, with a monumental flat-roofed portico held by a row of very tall slender round columns, a fully glazed lobby wall behind the columns, a wide stone esplanade with a shallow reflecting pool, and beside it the Teatro del Bicentenario with a tall rust-red stage tower and glass foyer. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## Parque Explora

**explora-frente.png**
```
Seen from the street straight in front of its main front: the Centro de Ciencias Explora science museum in León, Guanajuato, Mexico: a playful science-museum complex: a big white hemispherical IMAX dome on a low drum, a row of boxy pavilions painted bright yellow, blue, red and purple with large dark glass windows, a glass entrance under a teal canopy with a big EXPLORA sign, and a slim tower topped by a red sphere with orbit rings like an atom. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**explora-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the Centro de Ciencias Explora science museum in León, Guanajuato, Mexico: a playful science-museum complex: a big white hemispherical IMAX dome on a low drum, a row of boxy pavilions painted bright yellow, blue, red and purple with large dark glass windows, a glass entrance under a teal canopy with a big EXPLORA sign, and a slim tower topped by a red sphere with orbit rings like an atom. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**explora-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the Centro de Ciencias Explora science museum in León, Guanajuato, Mexico: a playful science-museum complex: a big white hemispherical IMAX dome on a low drum, a row of boxy pavilions painted bright yellow, blue, red and purple with large dark glass windows, a glass entrance under a teal canopy with a big EXPLORA sign, and a slim tower topped by a red sphere with orbit rings like an atom. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**explora-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the Centro de Ciencias Explora science museum in León, Guanajuato, Mexico: a playful science-museum complex: a big white hemispherical IMAX dome on a low drum, a row of boxy pavilions painted bright yellow, blue, red and purple with large dark glass windows, a glass entrance under a teal canopy with a big EXPLORA sign, and a slim tower topped by a red sphere with orbit rings like an atom. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**explora-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the Centro de Ciencias Explora science museum in León, Guanajuato, Mexico: a playful science-museum complex: a big white hemispherical IMAX dome on a low drum, a row of boxy pavilions painted bright yellow, blue, red and purple with large dark glass windows, a glass entrance under a teal canopy with a big EXPLORA sign, and a slim tower topped by a red sphere with orbit rings like an atom. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## Estadio León (Nou Camp)

**estadio-leon-frente.png**
```
Seen from the street straight in front of its main front: the Estadio León (Nou Camp) football stadium in León, Guanajuato, Mexico: an oval concrete football stadium with steep green-and-white seating bowls, a pale concrete outer wall with a green band, white cantilevered roofs over the two long stands, four tall floodlight masts at the corners and a large green sign reading ESTADIO LEÓN. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**estadio-leon-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the Estadio León (Nou Camp) football stadium in León, Guanajuato, Mexico: an oval concrete football stadium with steep green-and-white seating bowls, a pale concrete outer wall with a green band, white cantilevered roofs over the two long stands, four tall floodlight masts at the corners and a large green sign reading ESTADIO LEÓN. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**estadio-leon-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the Estadio León (Nou Camp) football stadium in León, Guanajuato, Mexico: an oval concrete football stadium with steep green-and-white seating bowls, a pale concrete outer wall with a green band, white cantilevered roofs over the two long stands, four tall floodlight masts at the corners and a large green sign reading ESTADIO LEÓN. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**estadio-leon-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the Estadio León (Nou Camp) football stadium in León, Guanajuato, Mexico: an oval concrete football stadium with steep green-and-white seating bowls, a pale concrete outer wall with a green band, white cantilevered roofs over the two long stands, four tall floodlight masts at the corners and a large green sign reading ESTADIO LEÓN. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**estadio-leon-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the Estadio León (Nou Camp) football stadium in León, Guanajuato, Mexico: an oval concrete football stadium with steep green-and-white seating bowls, a pale concrete outer wall with a green band, white cantilevered roofs over the two long stands, four tall floodlight masts at the corners and a large green sign reading ESTADIO LEÓN. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## Puerta del Milenio

**puerta-milenio-frente.png**
```
Seen from the street straight in front of its main front: the Puerta del Milenio monument on Boulevard Aeropuerto in León, Guanajuato, Mexico: a tall slender white square tower rising from a white stepped pyramid base with small dark windows, crowned by an open rust-colored steel frame that holds a shiny silver egg-shaped sphere, standing on a round red paved plaza. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**puerta-milenio-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the Puerta del Milenio monument on Boulevard Aeropuerto in León, Guanajuato, Mexico: a tall slender white square tower rising from a white stepped pyramid base with small dark windows, crowned by an open rust-colored steel frame that holds a shiny silver egg-shaped sphere, standing on a round red paved plaza. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**puerta-milenio-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the Puerta del Milenio monument on Boulevard Aeropuerto in León, Guanajuato, Mexico: a tall slender white square tower rising from a white stepped pyramid base with small dark windows, crowned by an open rust-colored steel frame that holds a shiny silver egg-shaped sphere, standing on a round red paved plaza. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**puerta-milenio-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the Puerta del Milenio monument on Boulevard Aeropuerto in León, Guanajuato, Mexico: a tall slender white square tower rising from a white stepped pyramid base with small dark windows, crowned by an open rust-colored steel frame that holds a shiny silver egg-shaped sphere, standing on a round red paved plaza. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**puerta-milenio-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the Puerta del Milenio monument on Boulevard Aeropuerto in León, Guanajuato, Mexico: a tall slender white square tower rising from a white stepped pyramid base with small dark windows, crowned by an open rust-colored steel frame that holds a shiny silver egg-shaped sphere, standing on a round red paved plaza. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

## Ovni de agua (Héroes de León)

**ovni-agua-frente.png**
```
Seen from the street straight in front of its main front: the futuristic elevated water tank nicknamed 'the UFO' at Bulevar Cañaveral, Héroes de León, León, Guanajuato, Mexico: a tall smooth white cylindrical concrete column about 18 m high, crowned by a huge inverted cone (funnel shape, wide at the top, narrow at the bottom) made of a light beige-white geodesic steel lattice of triangles, with a flat round rim at the top; at the base a little lawn with ornamental grasses. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality.
```

**ovni-agua-3-4.png**
```
Seen from the street at a 45 degree angle between its main front and its LEFT side (front and left side both visible), the same monument as in the reference image: the futuristic elevated water tank nicknamed 'the UFO' at Bulevar Cañaveral, Héroes de León, León, Guanajuato, Mexico: a tall smooth white cylindrical concrete column about 18 m high, crowned by a huge inverted cone (funnel shape, wide at the top, narrow at the bottom) made of a light beige-white geodesic steel lattice of triangles, with a flat round rim at the top; at the base a little lawn with ornamental grasses. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**ovni-agua-perfil.png**
```
Seen from the street exactly from its LEFT side (90 degrees from the front), the same monument as in the reference image: the futuristic elevated water tank nicknamed 'the UFO' at Bulevar Cañaveral, Héroes de León, León, Guanajuato, Mexico: a tall smooth white cylindrical concrete column about 18 m high, crowned by a huge inverted cone (funnel shape, wide at the top, narrow at the bottom) made of a light beige-white geodesic steel lattice of triangles, with a flat round rim at the top; at the base a little lawn with ornamental grasses. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**ovni-agua-3-4-atras.png**
```
Seen from the street at a 45 degree angle between its BACK and its LEFT side (back and left side both visible), the same monument as in the reference image: the futuristic elevated water tank nicknamed 'the UFO' at Bulevar Cañaveral, Héroes de León, León, Guanajuato, Mexico: a tall smooth white cylindrical concrete column about 18 m high, crowned by a huge inverted cone (funnel shape, wide at the top, narrow at the bottom) made of a light beige-white geodesic steel lattice of triangles, with a flat round rim at the top; at the base a little lawn with ornamental grasses. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

**ovni-agua-atras.png**
```
Seen from the street straight from behind (its back side), the same monument as in the reference image: the futuristic elevated water tank nicknamed 'the UFO' at Bulevar Cañaveral, Héroes de León, León, Guanajuato, Mexico: a tall smooth white cylindrical concrete column about 18 m high, crowned by a huge inverted cone (funnel shape, wide at the top, narrow at the bottom) made of a light beige-white geodesic steel lattice of triangles, with a flat round rim at the top; at the base a little lawn with ornamental grasses. Photo taken from a car on the street: camera at driver eye level (1.2 m above the road), far enough away that the WHOLE monument fits in the picture with a small margin, long telephoto lens so perspective is mild and vertical lines stay straight. Pure flat white background (#FFFFFF): no sky, no ground, no road, no cast shadows, no people, no cars, no trees or poles in front. Soft even daylight. Realistic, highly detailed, photographic quality. Attach the -frente image as reference: it must be EXACTLY the same monument, same colors, same materials, same details and same proportions; only the camera position changes.
```

