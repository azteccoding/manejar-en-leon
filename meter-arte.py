# Mete todas las imágenes de la carpeta "arte" dentro de arte.js
# (así el juego funciona sin servidor, con doble clic en index.html).
# Uso:  python meter-arte.py      (o doble clic en meter-arte.bat)
# El nombre del archivo SIN extensión es la clave: arco-calzada-frente.png -> 'arco-calzada-frente'
import base64, json, os, sys
aqui = os.path.dirname(os.path.abspath(__file__))
carpeta = os.path.join(aqui, 'arte')
tipos = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp'}
arte, total = {}, 0
if os.path.isdir(carpeta):
    for f in sorted(os.listdir(carpeta)):
        nombre, ext = os.path.splitext(f)
        if ext.lower() not in tipos:
            continue
        clave = nombre.strip().lower().replace(' ', '-').replace('_', '-')
        datos = open(os.path.join(carpeta, f), 'rb').read()
        total += len(datos)
        arte[clave] = 'data:%s;base64,%s' % (tipos[ext.lower()], base64.b64encode(datos).decode('ascii'))
        print('  +', clave, '(%d KB)' % (len(datos) // 1024))
with open(os.path.join(aqui, 'arte.js'), 'w', encoding='utf-8') as s:
    s.write('// Generado por meter-arte.py. No editar a mano.\nwindow.ARTE = ')
    s.write(json.dumps(arte, indent=0))
    s.write(';\n')
print('Listo: %d imágenes, %.1f MB en arte.js' % (len(arte), total / 1048576))
