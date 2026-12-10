#!/usr/bin/env python3
# ============================================================
#  Genera js/trazo.js: el trazo REAL de León (calles, ejes de boulevares, río y lugares), del Centro hasta
#  el Boulevard Paseo de Jerez, a partir de extractos de OpenStreetMap (formato OSM XML, API 0.6).
#
#  Uso:  python3 -I herramientas/osm_trazo.py centro.osm forum.osm > js/trazo.js
#        python3 -I herramientas/osm_trazo.py centro.osm forum.osm --croquis plan.png   (dibuja el plan; necesita Pillow)
#
#  Proyección (equirectangular alrededor de LAT0, LON0), escala 1:1:
#     x del juego = este + DX        z del juego = DZ - norte        (x = oriente, z = sur)
#  DX y DZ se eligieron para que el cruce real de López Mateos con Vasco de Quiroga caiga en (1797, ~1000).
#  López Mateos sigue con su geometría real (baja al sureste) hasta donde alcanzan los datos del extracto del Estadio;
#  de ahí en adelante empieza el "mapa de Jorge" (Altacia, Vía Alta, Puerta del Milenio, Aeropuerto, Milenio, Cañaveral, ovni,
#  Héroes de León), que no está en los extractos: se conserva tal cual y sólo se desplaza (ORI_DX, ORI_DZ) para colgarlo
#  del final del boulevard real con una curva suave (ver 'oriente' en la salida).
# ============================================================
import sys, math, json, xml.etree.ElementTree as ET

LAT0, LON0 = 21.1190, -101.6750
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110574
DX, DZ = 134, 813
ORI_DX, ORI_DZ = 2800, 3500   # desplazamiento del mapa de Jorge (múltiplos de 700 m = tamaño de las losas del juego)
ORI_LM = (3880, 1015)         # punto del López Mateos del mapa de Jorge (antes de desplazarlo) donde se une el trazo real
VIA_RIO = 23          # distancia del eje del río al eje de cada malecón (igual que RIO.VIA en js/rio.js)

def carga(paths):
    nodos, vias = {}, {}
    for p in paths:
        root = ET.parse(p).getroot()
        for n in root.iter('node'):
            nodos[n.get('id')] = ((float(n.get('lon')) - LON0) * KX, (float(n.get('lat')) - LAT0) * KY, {t.get('k'): t.get('v') for t in n.findall('tag')})
        for w in root.iter('way'):
            vias[w.get('id')] = ([r.get('ref') for r in w.findall('nd') if r.get('ref') in nodos or True], {t.get('k'): t.get('v') for t in w.findall('tag')})
    return nodos, vias

NO_CALLE = ('footway', 'service', 'steps', 'cycleway', 'path', 'construction', 'proposed')

# ---------- geometría ----------
def dist(a, b): return math.hypot(a[0] - b[0], a[1] - b[1])
def largo(p): return sum(dist(a, b) for a, b in zip(p, p[1:]))
def proy_seg(p, a, b):
    sx, sy = b[0] - a[0], b[1] - a[1]; l2 = sx * sx + sy * sy or 1e-9
    t = max(0, min(1, ((p[0] - a[0]) * sx + (p[1] - a[1]) * sy) / l2))
    q = (a[0] + sx * t, a[1] + sy * t); return q, dist(p, q), t
def proy_poli(p, poli):
    """punto más cercano de la polilínea: (q, d, i, t, lado)"""
    best = None
    for i in range(len(poli) - 1):
        q, d, t = proy_seg(p, poli[i], poli[i + 1])
        if best is None or d < best[1]:
            a, b = poli[i], poli[i + 1]
            lado = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
            best = (q, d, i, t, 1 if lado >= 0 else -1)
    return best
def remuestrea(p, paso):
    out = [p[0]]; acum = 0
    for a, b in zip(p, p[1:]):
        l = dist(a, b)
        while acum + l >= paso:
            f = (paso - acum) / l; a = (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); out.append(a); l = dist(a, b); acum = 0
        acum += l
    if dist(out[-1], p[-1]) > paso * .3: out.append(p[-1])
    else: out[-1] = p[-1]
    return out
def simplifica(p, tol, fijos=()):
    """Douglas-Peucker conservando los índices 'fijos' (cruces con otras calles)."""
    if len(p) < 3: return list(range(len(p)))
    keep = {0, len(p) - 1} | set(fijos)
    def rec(i, j):
        if j <= i + 1: return
        md, mk = 0, -1
        for k in range(i + 1, j):
            d = proy_seg(p[k], p[i], p[j])[1]
            if d > md: md, mk = d, k
        if md > tol: keep.add(mk); rec(i, mk); rec(mk, j)
    ks = sorted(keep)
    for a, b in zip(ks, ks[1:]): rec(a, b)
    return sorted(keep)

class Mapa:
    def __init__(self, paths):
        self.nodos, self.vias = carga(paths)
    def P(self, nid): n = self.nodos[nid]; return (n[0], n[1])
    def con_nombre(self, nombres, tipos=None):
        out = []
        for nds, t in self.vias.values():
            if t.get('name') in nombres and 'highway' in t and t['highway'] not in NO_CALLE and (tipos is None or t['highway'] in tipos):
                out.append([n for n in nds if n in self.nodos])
        return out
    # eje de un boulevard de dos cuerpos: sobre una guía a mano, se promedian los cruces de la perpendicular con cada cuerpo
    def eje(self, nombres, guia, tipos=None, medio=48, paso=20, puntas=(True, True), marca=False):
        segs = []
        for nds in self.con_nombre(nombres, tipos):
            pts = [self.P(n) for n in nds]; segs += list(zip(pts, pts[1:]))
        g = remuestrea(guia, paso); out = []
        for i, p in enumerate(g):
            a, b = g[max(0, i - 1)], g[min(len(g) - 1, i + 1)]; l = dist(a, b) or 1
            tx, ty = (b[0] - a[0]) / l, (b[1] - a[1]) / l; nx, ny = -ty, tx
            us = []
            for s0, s1 in segs:      # cruce de la recta p + u*n con el segmento
                ex, ey = s1[0] - s0[0], s1[1] - s0[1]; den = nx * ey - ny * ex
                if abs(den) < 1e-9: continue
                u = ((s0[0] - p[0]) * ey - (s0[1] - p[1]) * ex) / den
                v = ((s0[0] - p[0]) * ny - (s0[1] - p[1]) * nx) / den
                if -1e-6 <= v <= 1 + 1e-6 and abs(u) <= medio and all(abs(u - q) > 2 for q in us): us.append(u)
            if len(us) >= 2: u = (min(us) + max(us)) / 2; out.append((p[0] + nx * u, p[1] + ny * u, 2))
            elif len(us) == 1: out.append((p[0] + nx * us[0], p[1] + ny * us[0], 1))
            else: out.append((p[0], p[1], 0))
        # donde sólo se halló un cuerpo (o ninguno) se interpola entre vecinos buenos; las puntas respetan la guía
        buenos = [i for i, q in enumerate(out) if q[2] == 2]
        res = []
        for i, q in enumerate(out):
            if q[2] == 2 or not buenos: res.append((q[0], q[1])); continue
            ant = max([k for k in buenos if k < i], default=None); sig = min([k for k in buenos if k > i], default=None)
            if ant is None or sig is None: res.append(g[i]); continue
            f = (i - ant) / (sig - ant); res.append((out[ant][0] + (out[sig][0] - out[ant][0]) * f, out[ant][1] + (out[sig][1] - out[ant][1]) * f))
        if puntas[0]: res[0] = g[0]
        if puntas[1]: res[-1] = g[-1]
        if marca:      # se corta en el último punto donde se hallaron los dos cuerpos (fin de los datos)
            while len(res) > 2 and out[len(res) - 1][2] != 2: res.pop()
        return res
    # calle de un solo cuerpo: une sus tramos y devuelve la cadena más larga de nodos (ids)
    def cadena(self, nombres, dentro, tipos=None):
        ady = {}
        for nds in self.con_nombre(nombres, tipos):
            for a, b in zip(nds, nds[1:]):
                pa, pb = self.P(a), self.P(b)
                if not (dentro(pa) and dentro(pb)): continue
                ady.setdefault(a, {})[b] = dist(pa, pb); ady.setdefault(b, {})[a] = dist(pa, pb)
        if not ady: return []
        def lejos(o):   # recorrido más largo desde o (árbol): devuelve (nodo, camino)
            mejor = (0, o, [o]); pila = [(o, None, 0, [o])]
            while pila:
                n, ant, d, cam = pila.pop()
                if d > mejor[0]: mejor = (d, n, cam)
                for m, l in ady[n].items():
                    if m != ant and m not in cam: pila.append((m, n, d + l, cam + [m]))
            return mejor
        ini = max(ady, key=lambda n: self.P(n)[0] * 0 + len(ady[n]) * -1)   # un extremo (grado 1) cualquiera
        _, a, _ = lejos(ini); _, b, cam = lejos(a)
        return cam

# ============================================================
#  Selección de calles (nombres de OSM) y guías de los ejes (este, norte en m respecto de LAT0, LON0)
# ============================================================
G_LM = [(-1305, 1150), (-1280, 1060), (-1250, 985), (-1200, 930), (-1140, 895), (-1090, 868), (-942, 800), (-211, 500), (-117, 480), (180, 345), (530, 208), (840, 82), (1010, 30), (1270, -50), (1400, -92), (1600, -162), (1663, -187)]
G_RIO = [(148, 445), (165, 410), (225, 330), (265, 250), (340, 165), (430, 110), (560, 50), (665, 5), (740, -95), (800, -160), (850, -250), (880, -305), (898, -345), (916, -388)]
G_CALZ = [(285, 2), (316, -15), (500, -79), (727, -155), (800, -160), (1100, -167), (1400, -169), (1600, -178), (1663, -187)]
G_VASCO = [(1663, -187), (1635, -240), (1620, -330), (1600, -425), (1585, -560), (1578, -640)]
G_HILARIO = [(1268, -50), (1285, 30), (1308, 135), (1338, 268), (1357, 345), (1372, 430)]
G_ALEMAN = [(-1190, 870), (-1180, 700), (-1150, 520), (-1120, 300), (-1105, 170)]

def GJ(*pts): return [(x - DX, DZ - z) for x, z in pts]   # guía escrita en coordenadas del juego (x, z) → (este, norte)
# López Mateos al oriente de Vasco de Quiroga: baja al sureste por el Estadio, la Feria, Francisco Villa, Barrio de Guadalupe, San Pedro y Paseo de Jerez
G_LM_ESTE = GJ((2030, 1105), (2394, 1278), (2645, 1425), (3037, 1722), (3470, 2073), (3815, 2350), (4204, 2672))
G_VILLA = GJ((2590, 880), (2520, 1010), (2410, 1270), (2330, 1445), (2260, 1590), (2160, 1760), (2075, 1905), (2020, 2000))       # de norte a sur; cruza López Mateos
G_NINOS = GJ((1712, 1453), (1760, 1458), (1850, 1500), (1895, 1530), (1910, 1557), (1905, 1582), (1860, 1680), (1825, 1760), (1823, 1785), (1840, 1800), (1900, 1830), (2000, 1875), (2075, 1905))
G_GUADALUPE = GJ((3040, 1716), (3120, 1560), (3200, 1400), (3235, 1330))      # sale de López Mateos al norte
G_PRADERA = GJ((3036, 1722), (3020, 1800), (2990, 1950), (2975, 2040))        # sale de López Mateos al sur
G_SANPEDRO = GJ((3478, 2066), (3400, 2200), (3330, 2300), (3300, 2330))       # sale de López Mateos al sur
G_JEREZ = GJ((4130, 1960), (4000, 2110), (3900, 2230), (3812, 2338), (3790, 2380), (3762, 2468))   # de norte a sur; cruza López Mateos
EJES_ESTE = [   # (clave, nombre en el juego, [nombres en OSM], guía, perfil del juego, medio ancho de búsqueda)
    ('villa', 'Boulevard Francisco Villa', ['Boulevard General Francisco Villa'], G_VILLA, 'blvd', 30),
    ('ninos', 'Boulevard Paseo de los Niños', ['Bulevar Paseo de los Niños'], G_NINOS, 'avenida', 22),
    ('guadalupe', 'Avenida Barrio de Guadalupe', ['Avenida Barrio de Guadalupe'], G_GUADALUPE, 'avenida', 24),
    ('pradera', 'Avenida Pradera', ['Avenida Pradera'], G_PRADERA, 'avenida', 24),
    ('sanPedro', 'Boulevard San Pedro', ['Boulevard San Pedro', 'Avenida San Pedro'], G_SANPEDRO, 'avenida', 24),
    ('jerez', 'Boulevard Paseo de Jerez', ['Boulevard Paseo de Jerez Norte', 'Boulevard Paseo de Jerez'], G_JEREZ, 'blvd', 30),
]

CALLES = [   # (nombre en el juego, [nombres en OSM], perfil)
    ('Calle Francisco I. Madero', ['Calle Francisco I. Madero', 'Francisco I Madero'], 'calle'),
    ('Calle 5 de Febrero', ['Calle 5 de Febrero'], 'calle'),
    ('Calle Pedro Moreno', ['Calle Pedro Moreno'], 'calle'),
    ('Calle Álvaro Obregón', ['Calle Álvaro Obregón'], 'calle'),
    ('Calle Belisario Domínguez', ['Calle Belisario Domínguez'], 'calle'),
    ('Calle Justo Sierra', ['Calle Justo Sierra'], 'calle'),
    ('Avenida Benito Juárez', ['Avenida Benito Juárez'], 'calle'),
    ('Avenida 20 de Enero', ['Avenida 20 de Enero'], 'calle'),
    ('Calle Pino Suárez', ['Calle Pino Suárez'], 'calle'),
    ('Avenida Hidalgo', ['Avenida Hidalgo'], 'calle'),
    ('Calle Emiliano Zapata', ['Calle Emiliano Zapata'], 'calle'),
    ('Calle 5 de Mayo', ['Calle 5 de Mayo'], 'calle'),
    ('Calle Independencia', ['Calle Independencia'], 'calle'),
    ('Calle Hermanos Aldama', ['Calle Hermanos Aldama'], 'calle'),
    ('Calle Donato Guerra', ['Calle Donato Guerra'], 'calle'),
    ('Calle La Paz', ['Calle La Paz'], 'calle'),
    ('Calle Libertad', ['Calle Libertad'], 'calle'),
    ('Calle Gral. I. Zaragoza', ['Calle General Ignacio Zaragoza'], 'calle'),
    ('Calle 13 de Septiembre', ['Calle 13 de Septiembre'], 'calle'),
    ('Calle Juan Valle', ['Calle Juan Valle'], 'calle'),
    ('Calle Progreso', ['Calle Progreso'], 'calle'),
    ('Calle Prado', ['Calle Prado'], 'calle'),
    ('Calle Dr. Hernández Álvarez', ['Calle Doctor Hernández Álvarez'], 'calle'),
    ('Avenida La Tota Carbajal', ['Avenida La Tota Carbajal'], 'calle'),
    ('Calle San Francisco', ['Calle San Francisco'], 'calle'),
    ('Calle San Cristóbal', ['Calle San Cristóbal'], 'calle'),
    ('Calle Olimpo', ['Calle Olimpo'], 'calle'),
]
LUGARES = {   # clave: (nombre en OSM, 'via' o 'nodo')
    'plaza': ('Plaza de los Mártires', 'via'), 'fundadores': ('Plaza Fundadores', 'via'), 'palacio': ('Presidencia Municipal de León', 'nodo'),
    'catedral': ('Catedral De Leon', 'nodo'), 'teatroDoblado': ('Teatro Manuel Doblado', 'nodo'), 'mercadoAldama': ('Mercado Aldama', 'via'),
    'expiatorio': ('Templo Expiatorio del Sagrado Corazón de Jesús', 'via'), 'plazaExpiatorio': ('Plaza Expiatorio', 'via'),
    'arco': ('Arco Triunfal de la Calzada de los Héroes', 'nodo'), 'panteonTaurino': ('Museo Panteón Taurino', 'nodo'),
    'gaucho': ('El Gaucho Tradicional', 'via'), 'estancia': ('La Estancia Argentina', 'via'), 'plazaZapato': ('Plaza del Zapato', 'via'), 'plazaPiel': ('Plaza Piel', 'via'),
    'mahg': ('Museo de Artes e Historia', 'via'), 'biblioteca': ('Biblioteca Central Estatal Wigberto Jiménez Moreno', 'via'), 'teatroBicentenario': ('Teatro del Bicentenario', 'via'),
    'calzadaArtes': ('Calzada de las Artes', 'via'), 'estanque': ('estanque de la biblioteca', 'via'),
    'estadio': ('Estadio León', 'via'), 'hotelStadium': ('Hotel Plaza Stadium', 'via'), 'explora': ('Centro de Ciencias Explora', 'via'), 'poliforum': ('Polifórum León', 'via'),
    'feria': ('Entrada Principal Feria de León', 'via'), 'domoFeria': ('Domo de la Feria', 'via'), 'feriaJuegos': ('Area de Juegos Feria de León', 'via'), 'palenque': ('Palenque De La Feria', 'via'),
    'feriaBares': ('Edificio de Bares y Restaurantes Feria de León', 'via'), 'foroMazda': ('Foro Mazda', 'via'), 'marriott': ('Marriott Courtyard Poliforum', 'via'), 'chedraui': ('Chedraui', 'via'),
    'cityExpress': ('City Express', 'via'), 'realMinas': ('Real de Minas Poliforum', 'nodo'),
}

def genera(paths):
    M = Mapa(paths)
    ejes = {
        'lm': M.eje(['Boulevard Adolfo López Mateos', 'Boulevard Adolfo López Mateos Poniente'], G_LM + G_LM_ESTE, puntas=(True, False), marca=True),
        'rio': M.eje(['Avenida Malecón del Río de los Gómez'], G_RIO, tipos=('primary',), medio=44, paso=15),
        'calzada': M.eje(['Calzada de los Niños Héroes', 'Prolongación Calzada de los Niños Héroes'], G_CALZ, medio=30),
        'vasco': M.eje(['Boulevard Vasco de Quiroga'], G_VASCO, medio=30),
        'hilario': M.eje(['Boulevard Hilario Medina'], G_HILARIO, medio=30),
    }
    for clave, nom, osm, guia, perfil, medio in EJES_ESTE: ejes[clave] = M.eje(osm, guia, medio=medio, paso=15, puntas=(False, False))
    ejes['vasco'][0] = proy_poli(G_VASCO[0], ejes['lm'])[0]; ejes['hilario'][0] = proy_poli(G_HILARIO[0], ejes['lm'])[0]
    ejes['ninos'][0] = ejes['vasco'][-1]                                            # Vasco de Quiroga se vuelve Paseo de los Niños
    ejes['ninos'][-1] = proy_poli(ejes['ninos'][-1], ejes['villa'])[0]              # y Paseo de los Niños termina en Francisco Villa
    for k in ('guadalupe', 'pradera', 'sanPedro'): ejes[k][0] = proy_poli(ejes[k][0], ejes['lm'])[0]   # entronques en T sobre el eje de López Mateos
    for k in ('guadalupe', 'pradera', 'sanPedro'): ejes[k] = [ejes[k][0]] + [q for q in ejes[k][1:] if dist(q, ejes[k][0]) > (90 if k == 'pradera' else 30)]
    ejes['ninos'] = [q for q in ejes['ninos'][:-1] if dist(q, ejes['ninos'][-1]) > 30] + [ejes['ninos'][-1]]
    # la Calzada termina sobre Vasco de Quiroga, unos metros al sur de López Mateos (como en el mapa)
    fin = remuestrea(ejes['vasco'], 32)[1]
    ejes['calzada'] = [q for q in ejes['calzada'] if dist(q, fin) > 70] + [fin]
    ejes['calzada'][0] = G_CALZ[0]
    for k in ('vasco', 'hilario'): ejes[k] = [ejes[k][0]] + [q for q in ejes[k][1:] if dist(q, ejes[k][0]) > 30]
    # Puente del Amor: donde la Calzada cruza el eje del río
    puente = None
    for a, b in zip(ejes['calzada'], ejes['calzada'][1:]):
        for c, d in zip(ejes['rio'], ejes['rio'][1:]):
            den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])
            if abs(den) < 1e-9: continue
            t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den; u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den
            if 0 <= t <= 1 and 0 <= u <= 1: puente = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    lm = ejes['lm']
    def n_lm(e):   # norte del eje de López Mateos a esa longitud (para cortar las calles del Centro en el boulevard)
        for a, b in zip(lm, lm[1:]):
            if a[0] <= e <= b[0] and b[0] > a[0]: return a[1] + (b[1] - a[1]) * (e - a[0]) / (b[0] - a[0])
        return 1e9
    def dentro(p): return p[1] > -175 and p[0] > -1290 and (p[1] < n_lm(p[0]) + 2 or p[0] > 1700)
    cadenas = {}
    for nom, osm, perfil in CALLES:
        d = dentro
        if nom in ('Calle San Francisco', 'Calle San Cristóbal', 'Calle Olimpo', 'Avenida La Tota Carbajal'): d = lambda p: p[0] < 1700
        if nom == 'Calle Juan Valle': d = lambda p: p[1] > -175
        c = M.cadena(osm, d)
        if len(c) > 1: cadenas[nom] = c
    # nodos compartidos entre calles: se conservan al simplificar para que las curvas se toquen justo ahí
    uso = {}
    for nom, c in cadenas.items():
        for n in set(c): uso.setdefault(n, set()).add(nom)
    calles = {}
    for nom, osm, perfil in CALLES:
        if nom not in cadenas: continue
        c = cadenas[nom]; pts = [M.P(n) for n in c]
        fijos = [i for i, n in enumerate(c) if len(uso[n]) > 1]
        ks = simplifica(pts, 2.5, fijos); pts = [pts[k] for k in ks]
        # puntas: si quedan junto al eje de un boulevard o a un malecón, se llevan hasta ese eje (entronque en T)
        for fin in (0, -1):
            if len(uso[c[fin]]) > 1: continue          # la punta ya es esquina con otra calle
            p = pts[fin]; mejor = None
            for k in ('lm', 'calzada', 'vasco', 'hilario'):
                q, dd, *_ = proy_poli(p, ejes[k])
                if dd < 34 and (mejor is None or dd < mejor[1]): mejor = (q, dd)
            q, dd, i, t, lado = proy_poli(p, ejes['rio'])
            if mejor is None and dd < VIA_RIO + 30:
                a, b = ejes['rio'][i], ejes['rio'][i + 1]; l = dist(a, b) or 1; nx, ny = -(b[1] - a[1]) / l, (b[0] - a[0]) / l
                mejor = ((q[0] + nx * lado * (VIA_RIO + 1.5), q[1] + ny * lado * (VIA_RIO + 1.5)), abs(dd - VIA_RIO))
            if mejor and mejor[1] > .5:
                if dist(mejor[0], p) < 6: pts[fin] = mejor[0]
                elif fin == 0: pts.insert(0, mejor[0])
                else: pts.append(mejor[0])
        calles[nom] = pts
    lugares = {}
    for clave, (nom, tipo) in LUGARES.items():
        if tipo == 'nodo':
            for n in M.nodos.values():
                if n[2].get('name') == nom: lugares[clave] = {'c': (n[0], n[1])}; break
        else:
            for nds, t in M.vias.values():
                if t.get('name') == nom and 'highway' not in t:
                    p = [M.P(n) for n in nds if n in M.nodos]
                    q = p[:-1] if p[0] == p[-1] and len(p) > 2 else p
                    lugares[clave] = {'c': (sum(a for a, b in q) / len(q), sum(b for a, b in q) / len(q)), 'caja': (min(a for a, b in p), min(b for a, b in p), max(a for a, b in p), max(b for a, b in p)), 'contorno': p}; break
    if puente: lugares['puenteAmor'] = {'c': puente}
    def cruce(p1, p2):   # punto donde se cortan dos ejes
        for a, b in zip(p1, p1[1:]):
            for c, d in zip(p2, p2[1:]):
                den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])
                if abs(den) < 1e-9: continue
                t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den; u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den
                if 0 <= t <= 1 and 0 <= u <= 1: return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    for clave, k in (('cruceVilla', 'villa'), ('cruceJerez', 'jerez')):
        q = cruce(ejes['lm'], ejes[k])
        if q: lugares[clave] = {'c': q}
    for clave, k in (('cruceGuadalupe', 'guadalupe'), ('cruceSanPedro', 'sanPedro')): lugares[clave] = {'c': ejes[k][0]}
    # semáforos reales: nodos highway=traffic_signals sobre las calles elegidas o sobre los boulevares
    nombres = {n for _, osm, _ in CALLES for n in osm} | {'Boulevard Adolfo López Mateos', 'Boulevard Adolfo López Mateos Poniente', 'Calzada de los Niños Héroes', 'Prolongación Calzada de los Niños Héroes', 'Boulevard Vasco de Quiroga', 'Boulevard Hilario Medina', 'Avenida Malecón del Río de los Gómez'} | {n for e in EJES_ESTE for n in e[2]}
    sem = []
    for nds, t in M.vias.values():
        if t.get('name') in nombres and 'highway' in t:
            for n in nds:
                if n in M.nodos and M.nodos[n][2].get('highway') == 'traffic_signals':
                    q = M.P(n)
                    if (q[1] > -700 or q[0] > 1720) and all(dist(q, o) > 30 for o in sem): sem.append(q)
    # ---- unión del López Mateos real con el del mapa de Jorge (desplazado): arco tangente a la última recta real y a la recta oriente-poniente del juego
    fin = lm[-1]; k = len(lm) - 1
    while k > 0 and dist(lm[k], fin) < 150: k -= 1
    l = dist(lm[k], fin); ux, uy = (fin[0] - lm[k][0]) / l, (fin[1] - lm[k][1]) / l                 # rumbo final del boulevard real (este, norte)
    Q = (ORI_LM[0] + ORI_DX - DX, DZ - (ORI_LM[1] + ORI_DZ))                                          # punto de unión del mapa de Jorge, en (este, norte)
    t = (Q[1] - fin[1]) / uy; I = (fin[0] + ux * t, Q[1])                                             # donde la recta real corta el paralelo de Q
    ang = math.acos(max(-1, min(1, ux))); T = min(dist(fin, I), Q[0] - I[0] - 20); R = T / math.tan(ang / 2)
    assert t > 0 and T > 40, 'la unión no cabe: revisar ORI_DX / ORI_DZ'
    A = (I[0] - ux * T, I[1] - uy * T); cx, cy = A[0] - uy * R * (1 if uy < 0 else -1), A[1] + ux * R * (1 if uy < 0 else -1)   # centro del arco (del lado hacia donde dobla)
    union = []
    a0 = math.atan2(A[1] - cy, A[0] - cx); sent = 1 if uy < 0 else -1
    for j in range(1, 5): a = a0 + sent * ang * j / 4; union.append((cx + R * math.cos(a), cy + R * math.sin(a)))
    union.append(Q)
    if dist(A, fin) > 15: union.insert(0, A)
    oriente = {'fin': fin, 'union': union, 'radio': R}
    return M, ejes, calles, lugares, sem, oriente

def J(p): return [round(p[0] + DX, 1), round(DZ - p[1], 1)]   # (este, norte) → (x, z) del juego

def escribe(ejes, calles, lugares, sem, oriente):
    simp = lambda p, tol: [p[k] for k in simplifica(p, tol)]
    o = ["'use strict';", '// ============================================================',
         '//  TRAZO REAL de León: el Centro, la Calzada, el Malecón del Río de los Gómez y López Mateos hasta pasar el Boulevard Paseo de Jerez',
         '//  (Estadio, Feria, Poliforum, Francisco Villa, Paseo de los Niños / Explora, Barrio de Guadalupe, San Pedro).',
         '//  ARCHIVO GENERADO por herramientas/osm_trazo.py a partir de OpenStreetMap: no editar a mano (cambiar el script y regenerar).',
         '//  Coordenadas del juego en metros: x = oriente, z = sur. Proyección: x = este + ' + str(DX) + ', z = ' + str(DZ) + ' - norte,',
         '//  con (este, norte) medidos desde lat ' + str(LAT0) + ', lon ' + str(LON0) + ' (escala 1:1).',
         '// ============================================================', 'const TRAZO = {',
         '  proy: ' + json.dumps({'lat0': LAT0, 'lon0': LON0, 'kx': round(KX, 1), 'ky': KY, 'dx': DX, 'dz': DZ}) + ',', '  ejes: {']
    tol = {'lm': 2.0, 'rio': 1.2, 'calzada': 1.2, 'vasco': 1.5, 'hilario': 1.5, 'villa': 2.0, 'ninos': 1.5, 'guadalupe': 3.0, 'pradera': 9.0, 'sanPedro': 5.0, 'jerez': 4.0}
    for k, p in ejes.items(): o.append('    ' + k + ': ' + json.dumps([J(q) for q in simp(p, tol[k])]) + ',')
    o.append('  },'); o.append('  calles: {')
    for nom, p in calles.items(): o.append('    ' + json.dumps(nom, ensure_ascii=False) + ': ' + json.dumps([J(q) for q in p]) + ',')
    o.append('  },'); o.append('  lugares: {')
    for k, l in lugares.items():
        d = {'c': J(l['c'])}
        if 'caja' in l: a, b = J((l['caja'][0], l['caja'][3])), J((l['caja'][2], l['caja'][1])); d['caja'] = a + b   # [x0, z0, x1, z1]
        if k in ('expiatorio', 'plazaExpiatorio', 'plaza', 'mahg', 'teatroBicentenario', 'biblioteca', 'estanque', 'calzadaArtes'): d['contorno'] = [J(q) for q in simp(l['contorno'], 1.5)]
        o.append('    ' + k + ': ' + json.dumps(d) + ',')
    o.append('  },')
    o.append('  // calles del oriente (entre Vasco de Quiroga y Paseo de Jerez): clave del eje → [nombre, perfil del juego]')
    o.append('  ejesEste: ' + json.dumps({e[0]: [e[1], e[4]] for e in EJES_ESTE}, ensure_ascii=False) + ',')
    o.append('  // unión con el mapa de Jorge (Altacia, Vía Alta, Milenio, Cañaveral, ovni, Héroes de León): todo ese mapa se desplaza (dx, dz);')
    o.append('  // fin = último punto real de López Mateos, union = curva (radio ' + str(round(oriente['radio'])) + ' m) hasta el López Mateos del mapa de Jorge')
    o.append('  oriente: ' + json.dumps({'dx': ORI_DX, 'dz': ORI_DZ, 'fin': J(oriente['fin']), 'union': [J(q) for q in oriente['union']]}) + ',')
    o.append('  semaforos: ' + json.dumps([[round(v) for v in J(q)] for q in sem]) + ','); o.append('};')
    return '\n'.join(o) + '\n'

def croquis(M, ejes, calles, lugares, oriente, salida):
    from PIL import Image, ImageDraw, ImageFont
    X0, Z0, X1, Z1, E = -1350, -450, 4900, 2950, .5
    W, H = int((X1 - X0) * E), int((Z1 - Z0) * E)
    im = Image.new('RGB', (W, H), '#f4f1ea'); d = ImageDraw.Draw(im)
    try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15); fb = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17); ft = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
    except Exception: f = fb = ft = ImageFont.load_default()
    S = lambda x, z: ((x - X0) * E, (z - Z0) * E)
    SJ = lambda p: S(p[0] + DX, DZ - p[1])
    for nds, t in M.vias.values():   # fondo: todas las calles reales
        if 'highway' in t and t['highway'] not in NO_CALLE:
            p = [SJ(M.P(n)) for n in nds if n in M.nodos]
            if len(p) > 1: d.line(p, fill='#cfcabd', width=2 if t['highway'] in ('residential', 'unclassified', 'pedestrian', 'living_street') else 4)
    for k, l in lugares.items():      # huellas reales de los lugares
        if 'contorno' in l and len(l['contorno']) > 2: d.polygon([SJ(q) for q in l['contorno']], outline='#3d8b4f', fill='#cfe6c8')
    def linea(p, col, w): d.line([SJ(q) for q in p], fill=col, width=w, joint='curve')
    # unión con el mapa de Jorge (desplazado): curva y arranque del López Mateos del juego
    linea([oriente['fin']] + oriente['union'], '#e07a1c', 9)
    for e in EJES_ESTE: linea(ejes[e[0]], '#8a6d1c', 7 if e[4] == 'blvd' else 5)
    rio = ejes['rio']; linea(rio, '#3f8fc4', 12)
    for nom, p in calles.items(): linea(p, '#444444', 4)
    linea(ejes['calzada'], '#b5522d', 8); linea(ejes['vasco'], '#8a6d1c', 7); linea(ejes['hilario'], '#8a6d1c', 7); linea(ejes['lm'], '#d99a1c', 9)
    for nom, p in calles.items():
        m = p[len(p) // 2]; x, y = SJ(m); d.text((x + 4, y - 8), nom.replace('Calle ', '').replace('Avenida ', 'Av. '), fill='#222', font=f)
    def marca(p, txt, col='#b3261e', dx=8, dy=-10):
        x, y = SJ(p); d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=col, outline='#fff'); d.text((x + dx, y + dy), txt, fill=col, font=fb)
    nombres = {'plaza': 'Plaza Principal', 'fundadores': 'Plaza Fundadores', 'palacio': 'Palacio Municipal', 'catedral': 'Catedral', 'teatroDoblado': 'Teatro Doblado', 'mercadoAldama': 'Mercado Aldama',
               'expiatorio': 'Templo Expiatorio', 'arco': 'ARCO DE LA CALZADA', 'panteonTaurino': 'Panteón Taurino (OSM)', 'gaucho': 'El Gaucho', 'estancia': 'La Estancia', 'plazaZapato': 'Plaza del Zapato (Zona Piel)',
               'mahg': 'MAHG', 'biblioteca': 'Biblioteca', 'teatroBicentenario': 'Teatro del Bicentenario', 'estadio': 'Estadio León', 'hotelStadium': 'Hotel Plaza Stadium', 'explora': 'Explora', 'poliforum': 'Poliforum', 'feria': 'Feria (entrada)', 'feriaJuegos': 'Feria (juegos)', 'palenque': 'Palenque', 'chedraui': 'Chedraui'}
    for k, t in nombres.items():
        if k in lugares: marca(lugares[k]['c'], t)
    if 'puenteAmor' in lugares: marca(lugares['puenteAmor']['c'], 'Puente del Amor', '#d62839', 8, 6)
    d.text((16, 12), 'Plan Centro de León: fondo gris = calles reales (OSM), color = trazo del juego. Norte arriba, oriente a la derecha.', fill='#111', font=ft)
    d.text((16, 46), 'Café = Calzada · amarillo = López Mateos · azul = Río de los Gómez (malecones a ±23 m) · verde = huellas reales · rojo = lugares', fill='#333', font=fb)
    for x in range(-1000, 4900, 500): a, b = S(x, Z1); d.line([a, b - 14, a, b], fill='#666'); d.text((a + 3, b - 20), 'x=' + str(x), fill='#666', font=f)
    for z in range(0, 2950, 500): a, b = S(X0, z); d.line([a, b, a + 14, b], fill='#666'); d.text((a + 16, b - 8), 'z=' + str(z), fill='#666', font=f)
    im.save(salida)

if __name__ == '__main__':
    args = sys.argv[1:]; sal = None
    if '--croquis' in args: i = args.index('--croquis'); sal = args[i + 1]; del args[i:i + 2]
    M, ejes, calles, lugares, sem, oriente = genera(args)
    if sal: croquis(M, ejes, calles, lugares, oriente, sal)
    else: sys.stdout.write(escribe(ejes, calles, lugares, sem, oriente))
