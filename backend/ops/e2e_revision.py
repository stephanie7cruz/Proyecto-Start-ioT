"""E2E de registro y privacidad: Chrome + Angular compilado -> API HTTP real aislada.

  python ops/e2e_revision.py docker   <evidencias>
  python ops/e2e_revision.py cloudrun <evidencias> [validar] [solo-verificada]

Requiere `mvnw test-compile`, `ng build` y playwright. No publica imagen: toma de IMAGEN solo la JRE y las
dependencias, y recibe las clases de este commit por variables de entorno. En Cloud Run crea dos servicios
PRIVADOS propios (alta anterior y verificada), facturados por petición, sin secretos ni VPC, y los borra al final.
No toca startiot-api-staging. Datos @example.invalid, H2 en memoria y correo simulado.
"""
import base64, hashlib, http.client, io, json, os, re, secrets, subprocess, sys, tarfile, threading, time
import urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

MODO, SALIDA = sys.argv[1], Path(sys.argv[2]).resolve()
RAIZ = Path(__file__).resolve().parents[2]
UI = RAIZ / 'frontend/dist/start-io/browser'
IMAGEN = 'us-central1-docker.pkg.dev/startiot-staging/startiot/api@sha256:b64c0cca24acaa364acd85ac60d945a18cf0f483cad9c69f041f90a34a507339'
RUN = 'https://run.googleapis.com/v2/'
PADRE = 'projects/startiot-staging/locations/us-central1'
ARRANQUE = ('cd /tmp && mkdir o && printf %s "$OV0$OV1$OV2$OV3$OV4$OV5$OV6$OV7" | base64 -d | tar xz -C o && '
            'java -Djarmode=tools -jar /app/app.jar extract --destination x >/dev/null && '
            'exec java -cp "o:x/lib/*" revision.RevisionE2E')
CLAVE = 'clave-ficticia-e2e'
ARRANCANDO = threading.Lock()
TOPE = 512 * 1024  # bytes de respuesta por servicio: corta la prueba antes de generar más tráfico de salida
SALIDA.mkdir(parents=True, exist_ok=True)


def paquete():
    datos = io.BytesIO()
    with tarfile.open(fileobj=datos, mode='w:gz') as t:
        t.add(RAIZ / 'backend/target/classes', '.')
        for clase in (RAIZ / 'backend/target/test-classes/revision').glob('*.class'):
            t.add(clase, 'revision/' + clase.name)
    b = base64.b64encode(datos.getvalue()).decode()
    trozos = [b[i:i + 30000] for i in range(0, len(b), 30000)]
    assert len(trozos) <= 8, 'ampliar ARRANQUE'
    return {f'OV{i}': t for i, t in enumerate(trozos)}


def gcloud(*a):
    return subprocess.check_output(['gcloud.cmd' if os.name == 'nt' else 'gcloud', *a], text=True).strip()


class Entorno:
    """Un API aislado y un relé local que solo añade la credencial de Cloud Run y anota estado y bytes."""

    def __init__(self, verificada, puerto):
        self.verificada, self.puerto = verificada, puerto
        self.nombre = 'e2e-stg36-' + ('verificada' if verificada else 'anterior')
        self.api, self.web = f'http://127.0.0.1:{puerto}', f'http://127.0.0.1:{puerto + 1}'
        self.interno, self.traza, self.bytes, self.servidores = secrets.token_hex(24), [], 0, []
        self.creado, self.cred = False, {}
        self.env = {**paquete(), 'INTERNAL_TOKEN': self.interno, 'JWT_SECRET': secrets.token_hex(48),
                    'CORS_ORIGINS': self.web, 'ALTA_VERIFICADA': str(verificada).lower()}
        self.visitante = '203.0.113.7'
        if MODO == 'docker': self.env['K_SERVICE'] = self.nombre  # Cloud Run la define siempre

    def rest(self, metodo, ruta, cuerpo=None):
        r = urllib.request.Request(RUN + ruta, json.dumps(cuerpo).encode() if cuerpo else None, method=metodo,
                                   headers={'Authorization': 'Bearer ' + self.acceso, 'Content-Type': 'application/json'})
        for intento in range(6):  # solo se repite lo idempotente; crear nunca
            try:
                with urllib.request.urlopen(r, timeout=40) as x:
                    return json.load(x)
            except urllib.error.HTTPError as x:
                if metodo == 'DELETE' and x.code == 404: return {'done': True}
                raise
            except OSError:
                if metodo == 'POST' or intento == 5: raise
                time.sleep(3)

    def esperar(self, op):
        fin = time.time() + 240
        while not op.get('done'):
            if time.time() > fin: raise TimeoutError(op['name'])
            time.sleep(2)
            op = self.rest('GET', op['name'])
        if 'error' in op: raise RuntimeError(op['error'])

    def abrir(self):
        if MODO == 'docker':
            fichero = SALIDA / (self.nombre + '.env')
            fichero.write_text(''.join(f'{k}={v}\n' for k, v in self.env.items()))
            self.creado = True
            try:
                subprocess.run(['docker', 'run', '-d', '--pull=never', '--name', self.nombre, '--cpus=1', '--memory=1g',
                                '--env-file', str(fichero), '-p', f'127.0.0.1:{self.puerto + 2}:8080', '--entrypoint', 'sh',
                                IMAGEN, '-c', ARRANQUE], check=True, stdout=subprocess.DEVNULL)
            finally:
                fichero.unlink()
            self.destino = ('http', f'127.0.0.1:{self.puerto + 2}')
        else:
            self.acceso = gcloud('auth', 'print-access-token')
            salud = {'path': '/actuator/health/readiness', 'port': 8080}
            cuerpo = {'labels': {'uso': 'e2e-stg36'}, 'template': {
                'maxInstanceRequestConcurrency': 40, 'timeout': '60s', 'scaling': {'minInstanceCount': 0, 'maxInstanceCount': 1},
                'containers': [{'image': IMAGEN, 'command': ['sh', '-c'], 'args': [ARRANQUE], 'ports': [{'containerPort': 8080}],
                                'env': [{'name': k, 'value': v} for k, v in self.env.items()],
                                'resources': {'limits': {'cpu': '1', 'memory': '1Gi'}, 'cpuIdle': True, 'startupCpuBoost': False},
                                'startupProbe': {'httpGet': salud, 'periodSeconds': 5, 'timeoutSeconds': 2, 'failureThreshold': 36}}]}}
            if 'validar' in sys.argv:  # no crea nada
                self.rest('POST', f'{PADRE}/services?validateOnly=true&serviceId={self.nombre}', cuerpo)
                raise SystemExit
            try:
                op = self.rest('POST', f'{PADRE}/services?serviceId={self.nombre}', cuerpo)
            except urllib.error.HTTPError:
                raise  # 409 si ya existe: nunca se pisa ni se borra
            except OSError:
                self.creado = True  # pudo crearse aunque se cortara la respuesta
                raise
            self.creado = True
            self.esperar(op)
            s = self.rest('GET', f'{PADRE}/services/{self.nombre}')
            self.revision = s['latestReadyRevision'].split('/')[-1]
            self.destino = ('https', s['uri'].split('//')[1])
            try:
                urllib.request.urlopen(s['uri'] + '/actuator/health', timeout=20)
                raise AssertionError('el servicio quedó público')
            except urllib.error.HTTPError as e:
                self.sin_credencial = e.code
            self.cred = {'X-Serverless-Authorization': 'Bearer ' + gcloud('auth', 'print-identity-token')}
        self.servir()
        fin = time.time() + 120
        while True:
            try:
                if self.pedir('GET', '/actuator/health')[0] == 200: break
            except Exception: pass
            if time.time() > fin: raise TimeoutError('API sin salud')
            time.sleep(1)
        self.traza.clear()

    def servir(self):
        yo = self

        class Rele(SimpleHTTPRequestHandler):
            def log_message(self, *a): pass

            def pasar(self):
                if yo.bytes > TOPE: return self.send_error(502, 'tope de trafico')
                cuerpo = self.rfile.read(int(self.headers.get('Content-Length') or 0))
                cab = {k: v for k, v in self.headers.items() if k.lower() not in ('host', 'connection', 'content-length')}
                if MODO == 'docker':  # como Cloud Run: añade al final la dirección que ve
                    previa = cab.pop(next((k for k in cab if k.lower() == 'x-forwarded-for'), ''), None)
                    cab['X-Forwarded-For'] = f'{previa}, {yo.visitante}' if previa else yo.visitante
                con = (http.client.HTTPSConnection if yo.destino[0] == 'https' else http.client.HTTPConnection)(yo.destino[1], timeout=60)
                try:
                    con.request(self.command, self.path, cuerpo or None, {**cab, **yo.cred})
                    r = con.getresponse()
                    datos = r.read()
                except OSError:
                    return self.send_error(502)
                finally:
                    con.close()
                yo.bytes += len(datos) + len(str(r.headers))
                if '/internal/' not in self.path: yo.traza.append([self.command, self.path.split('?')[0], r.status])
                self.send_response(r.status)
                for k, v in r.getheaders():
                    if k.lower() not in ('transfer-encoding', 'connection', 'content-length', 'date', 'server'): self.send_header(k, v)
                self.send_header('Content-Length', str(len(datos)))
                self.end_headers()
                if self.command != 'HEAD': self.wfile.write(datos)
            do_GET = do_POST = do_OPTIONS = pasar

        class Web(SimpleHTTPRequestHandler):
            def __init__(self, *a): super().__init__(*a, directory=str(UI))
            def log_message(self, *a): pass

            def do_GET(self):
                f = UI / self.path.split('?')[0].lstrip('/')
                if not f.is_file(): self.path, f = '/index.csr.html', UI / 'index.csr.html'
                if f.suffix != '.js': return super().do_GET()
                datos = f.read_bytes().replace(b'https://api.startiot.co', yo.api.encode())
                self.send_response(200)
                self.send_header('Content-Type', 'text/javascript')
                self.end_headers()
                self.wfile.write(datos)

        for p, h in ((self.puerto, Rele), (self.puerto + 1, Web)):
            s = ThreadingHTTPServer(('127.0.0.1', p), h)
            s.daemon_threads = True
            self.servidores.append(s)
            threading.Thread(target=s.serve_forever, daemon=True).start()

    def pedir(self, metodo, ruta, cuerpo=None, **cab):
        cab = {k.replace('_', '-'): v for k, v in cab.items()}
        r = urllib.request.Request(self.api + ruta, json.dumps(cuerpo).encode() if cuerpo is not None else None, method=metodo,
                                   headers={'Content-Type': 'application/json', **cab})
        try:
            with urllib.request.urlopen(r, timeout=65) as x: return x.status, x.read().decode(), dict(x.headers)
        except urllib.error.HTTPError as e:
            return e.code, e.read().decode(), dict(e.headers)

    def interna(self, metodo, ruta):
        estado, cuerpo, _ = self.pedir(metodo, '/internal/e2e' + ruta, X_Internal_Token=self.interno)
        assert estado == 200, (ruta, estado)
        return json.loads(cuerpo)

    def buzon(self, correo): return self.interna('GET', '/buzon?correo=' + urllib.parse.quote(correo))

    def cerrar(self):
        for s in self.servidores:
            s.shutdown(); s.server_close()
        if not self.creado: return
        if MODO == 'docker':
            log = subprocess.run(['docker', 'logs', self.nombre], capture_output=True)
            (SALIDA / (self.nombre + '.log')).write_bytes(log.stdout + log.stderr)
            subprocess.run(['docker', 'rm', '-f', self.nombre], check=True, stdout=subprocess.DEVNULL)
        else:
            self.esperar(self.rest('DELETE', f'{PADRE}/services/{self.nombre}'))


def probar(e):
    inicio, pruebas, codigos = time.time(), [], []

    def ok(nombre, cond, detalle=''):
        pruebas.append([nombre, bool(cond), str(detalle)])
        print('PASS' if cond else 'FALLA', e.nombre, nombre, detalle, flush=True)

    def crear(correo, desde=None, **c):
        cab = {'X_Forwarded_For': desde} if desde else {}
        return e.pedir('POST', '/usuarios/crear', {'correo': correo, 'aceptaDatos': True, **c}, **cab)
    def verificar(correo, codigo): return e.pedir('POST', '/usuarios/verificar', {'correo': correo, 'codigo': codigo})
    def completar(correo, permiso):
        return e.pedir('POST', '/usuarios/completar', {'correo': correo, 'permiso': permiso, 'nombre': 'Prueba', 'contrasena': CLAVE, 'aceptaDatos': True})
    def login(correo, clave): return e.pedir('POST', '/usuarios/login', {'correo': correo, 'contrasena': clave})
    def ultimo(correo):
        codigos.append(e.buzon(correo)[-1])
        return codigos[-1]

    with sync_playwright() as pw:
        with ARRANCANDO:  # dos Chrome lanzados a la vez se cierran entre sí en Windows
            nav = pw.chromium.launch(channel='chrome', headless=True, args=[
                '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        ctx = nav.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
        p = ctx.new_page()
        p.set_default_timeout(20000)
        enviar, alerta = p.locator('form button[type=submit]'), p.locator('form [role=alert]')

        def pulsar(ruta):
            with p.expect_response(lambda r: r.url == e.api + ruta and r.request.method == 'POST') as r: enviar.click()
            p.wait_for_function("!document.querySelector('form button[type=submit]')?.disabled")
            return r.value
        def modo(texto): p.get_by_role('radio', name=texto).or_(p.get_by_role('tab', name=texto)).or_(p.get_by_role('button', name=texto, exact=True)).first.click()
        def foto(n): p.screenshot(path=str(SALIDA / f'{MODO}-{e.nombre}-{n}.png'))
        def salir():
            p.get_by_role('button', name='Salir').click()
            p.locator('#c-correo').wait_for()
        casilla = p.locator('app-autoriza-datos input[type=checkbox]')

        def consentir():
            ok('UI: casilla de cuenta sin premarcar', not casilla.is_checked())
            antes = len(e.traza)
            enviar.click()
            alerta.wait_for()
            ok('UI: cuenta sin autorización no se envía', len(e.traza) == antes and 'autorización de datos' in alerta.inner_text())
            foto('cuenta-escritorio')
            for ancho in (390, 320):
                p.set_viewport_size({'width': ancho, 'height': 844})
                foto(f'cuenta-{ancho}')
                ok(f'UI: sin desborde a {ancho} px', p.evaluate('document.documentElement.scrollWidth <= innerWidth'))
            p.set_viewport_size({'width': 1280, 'height': 900})
            casilla.focus(); p.keyboard.press('Space')
            ok('UI: se marca con teclado', casilla.is_checked())

        def dentro(): p.locator('h1').filter(has_text='Hola').wait_for()

        p.goto(e.web + '/cuenta', wait_until='networkidle')
        modo('Crear cuenta')
        if e.verificada:
            correo = 'falla-nueva@example.invalid'
            p.fill('#c-correo', correo)
            consentir()
            r = pulsar('/usuarios/crear')
            ok('UI: el correo no sale y se avisa', r.status == 503 and 'Intenta más tarde' in alerta.inner_text(), r.status)
            r = pulsar('/usuarios/crear')
            p.locator('#c-codigo').wait_for()
            ok('UI: reintento aceptado', r.status == 202 and len(e.buzon(correo)) == 1, r.status)
            ok('UI: no pide contraseña antes de verificar', p.locator('#c-clave').count() == 0)
            p.fill('#c-codigo', 'incorrecto')
            r = pulsar('/usuarios/verificar')
            ok('UI: código incorrecto', r.status == 400 and 'inválido o vencido' in alerta.inner_text(), r.status)
            viejo = ultimo(correo)
            e.interna('POST', '/vencer')
            p.fill('#c-codigo', viejo)
            r = pulsar('/usuarios/verificar')
            ok('UI: código vencido', r.status == 400 and 'inválido o vencido' in alerta.inner_text(), r.status)
            foto('codigo-vencido')
            p.get_by_role('button', name='solicitar otro código').click()
            ok('UI: al empezar de nuevo la casilla vuelve sin marcar', not casilla.is_checked())
            casilla.check()
            pulsar('/usuarios/crear')
            p.locator('#c-codigo').wait_for()
            anterior = ultimo(correo)
            crear(correo)
            nuevo = ultimo(correo)
            p.fill('#c-codigo', anterior)
            r = pulsar('/usuarios/verificar')
            ok('UI: código sustituido por uno más nuevo', r.status == 400, r.status)
            p.fill('#c-codigo', nuevo)
            r = pulsar('/usuarios/verificar')
            permiso = r.json()['permiso']
            codigos.append(permiso)
            ok('UI: código vigente', r.status == 200 and list(r.json()) == ['permiso'], r.status)
            r = verificar(correo, nuevo)
            ok('API: código reutilizado', r[0] == 400, r[0])
        else:
            correo = 'anterior@example.invalid'
            p.fill('#c-correo', correo)
            consentir()
            r = pulsar('/usuarios/crear')
            ok('UI: alta directa sin código', r.status == 200 and r.json() == {'estado': 'directo'}, r.status)
        p.fill('#c-nombre', 'Prueba')
        p.fill('#c-clave', 'corta')
        antes = len(e.traza)
        enviar.click()
        alerta.wait_for()
        ok('UI: contraseña corta no se envía', len(e.traza) == antes)
        p.fill('#c-clave', CLAVE)
        p.fill('#c-tel', '3000000000')
        with p.expect_response(lambda r: '/usuarios/' in r.url and r.request.method == 'POST') as r: enviar.click()
        dentro()
        ok('UI: cuenta creada con sesión', r.value.status == 201 and r.value.json()['rol'] == 'CLIENTE', r.value.status)
        token = r.value.json()['token']
        p.get_by_text('Aún no tienes pedidos').wait_for()
        ok('UI: pedidos de la cuenta', ['GET', '/api/cuenta/pedidos', 200] in e.traza, 200)
        foto('sesion')
        p.reload(wait_until='networkidle')
        dentro()
        ok('UI: la sesión sobrevive a recargar', True)
        salir()
        p.goto(e.web + '/pedido', wait_until='networkidle')
        ok('UI: ruta protegida pide ingresar', '/cuenta?volver=' in p.url)
        p.fill('#c-correo', correo); p.fill('#c-clave', 'otra-clave-errada')
        r = pulsar('/usuarios/login')
        ok('UI: contraseña errada', r.status == 401 and alerta.inner_text() == 'Correo o contraseña incorrectos.', r.status)
        p.goto(e.web + '/cuenta', wait_until='networkidle')
        p.fill('#c-correo', correo.upper()); p.fill('#c-clave', CLAVE)
        with p.expect_response(lambda r: r.url.endswith('/usuarios/login')) as r: enviar.click()
        dentro()
        ok('UI: ingreso posterior', r.value.status == 200, r.value.status)
        salir()

        modo('Crear cuenta')
        p.fill('#c-correo', correo)
        casilla.check()
        pulsar('/usuarios/crear')
        usuarios = e.interna('GET', '/estado')['usuarios']
        if e.verificada:
            p.locator('#c-codigo').wait_for()
            p.fill('#c-codigo', ultimo(correo))
            r = pulsar('/usuarios/verificar')
            alerta.wait_for()
            ok('UI: cuenta existente solo se revela tras probar el correo', r.json() == {'estado': 'ingresar'} and 'ya tiene cuenta' in alerta.inner_text(), r.status)
        else:
            p.locator('#c-nombre').wait_for()
            p.fill('#c-nombre', 'Duplicada'); p.fill('#c-clave', 'clave-ficticia-otra')
            r = pulsar('/usuarios/crear')
            ok('UI: duplicado conserva el 409 anterior', r.status == 409 and 'ya está registrado' in alerta.inner_text(), r.status)
        foto('existente')
        ok('Sin usuario duplicado', e.interna('GET', '/estado')['usuarios'] == usuarios == 1, usuarios)

        # Consentimiento: cada modo cubre una de las dos líneas.
        linea, ruta = ('agentwallet', '/soluciones/edifica') if e.verificada else ('driveflow', '/soluciones/driveflow')
        p.goto(e.web + ruta, wait_until='networkidle')
        boton = p.locator('app-registro-form button[type=submit]')
        p.fill(f'#{linea}-n', 'Prueba'); p.fill(f'#{linea}-e', 'lista@example.invalid')
        antes = [t for t in e.traza if t[1] == '/api/registros']
        boton.click()
        p.locator('app-registro-form [role=alert]').wait_for()
        ok('UI: sin autorización no se envía', antes == [t for t in e.traza if t[1] == '/api/registros'])
        p.locator('app-registro-form input[type=checkbox]').check()
        with p.expect_response(lambda r: r.url.endswith('/api/registros') and r.request.method == 'POST') as r: boton.click()
        p.locator('app-registro-form [role=status]').wait_for()
        primera = r.value.text()
        ok('UI: con autorización se registra', r.value.status == 200, r.value.status)
        foto('consentimiento')
        cuerpo = {'linea': linea, 'nombre': 'Prueba', 'email': 'lista@example.invalid'}
        r = e.pedir('POST', '/api/registros', {**cuerpo, 'aceptaDatos': False}); s = e.pedir('POST', '/api/registros', cuerpo)
        ok('API: sin consentimiento o ausente', r[0] == s[0] == 400, f'{r[0]}/{s[0]}')
        r = e.pedir('POST', '/api/registros', {**cuerpo, 'aceptaDatos': True})
        ok('API: repetir no revela registro previo', r[0] == 200 and r[1] == primera and 'REG-' not in primera and 'nuevo' not in primera, r[0])
        version = nav.version
        nav.close()

    # Privacidad y autenticación por HTTP directo.
    a, b = login(correo, 'otra-clave-errada'), login('nadie@example.invalid', 'otra-clave-errada')
    ok('API: ingreso no distingue si la cuenta existe', a[:2] == b[:2] and a[0] == 401, a[0])
    r = e.pedir('GET', '/api/cuenta/pedidos'); s = e.pedir('GET', '/api/cuenta/pedidos', Authorization='Bearer ' + token[:-4] + 'AAAA')
    ok('API: sin token o alterado', r[0] == s[0] == 401, f'{r[0]}/{s[0]}')
    r = e.pedir('GET', '/api/admin/resumen', Authorization='Bearer ' + token)
    ok('API: cliente no entra a administración', r[0] == 403, r[0])
    r = e.pedir('GET', '/internal/e2e/buzon?correo=x')
    ok('API: buzón simulado protegido', r[0] == 401, r[0])
    pre = {'Access_Control_Request_Method': 'POST', 'Access_Control_Request_Headers': 'content-type'}
    r = e.pedir('OPTIONS', '/usuarios/crear', Origin=e.web, **pre); s = e.pedir('OPTIONS', '/usuarios/crear', Origin='https://ajeno.invalid', **pre)
    ok('CORS: origen propio sí, ajeno no', r[0] == 200 and s[0] == 403, f'{r[0]}/{s[0]}')
    r = e.pedir('POST', '/usuarios/crear', {'correo': 'no-es-correo'})
    ok('API: correo inválido', r[0] == 400, r[0])
    if e.verificada:
        r = completar(correo, permiso)
        ok('API: permiso reutilizado', r[0] == 400, r[0])
        a, b = crear(correo), crear('desconocida@example.invalid')
        ok('API: solicitar no distingue si la cuenta existe', a[:2] == b[:2] and a[0] == 202, a[0])
        c = 'permiso@example.invalid'
        crear(c); per = json.loads(verificar(c, ultimo(c))[1])['permiso']; codigos.append(per)
        r = completar('otra@example.invalid', per)
        ok('API: permiso de otro correo', r[0] == 400, r[0])
        e.interna('POST', '/vencer')
        r = completar(c, per)
        ok('API: permiso vencido', r[0] == 400, r[0])
        crear(c); per = json.loads(verificar(c, ultimo(c))[1])['permiso']; codigos.append(per)
        with ThreadPoolExecutor(2) as x: r = sorted(f.result()[0] for f in [x.submit(completar, c, per) for _ in range(2)])
        ok('API: doble envío simultáneo crea una cuenta', r == [201, 400], r)
        c = 'tope@example.invalid'
        r = {crear(c)[:2] for _ in range(6)}
        ok('API: sexto correo no sale y responde igual', len(r) == 1 and len(e.buzon(c)) == 5, f'enviados {len(e.buzon(c))}')
        for sin in ({'aceptaDatos': None}, {'aceptaDatos': False}):
            r = crear('sinpermiso@example.invalid', **sin)
            ok(f"API: solicitar con aceptaDatos {sin['aceptaDatos']}", r[0] == 400 and not e.buzon('sinpermiso@example.invalid'), r[0])
        for i in range(30): r = crear(f'ip{i}@example.invalid')
        ok('API: tope por origen responde igual', r[0] == 202 and not e.buzon('ip29@example.invalid'), r[0])
        r = [crear(f'falsa{i}@example.invalid', desde=x)[0] for i, x in enumerate(('198.51.100.9', '198.51.100.9, 192.0.2.4'))]
        ok('API: cabecera falsificada no da otro cupo', r == [202, 202] and not any(e.buzon(f'falsa{i}@example.invalid') for i in (0, 1)), r)
        if MODO == 'docker':
            e.visitante = '198.51.100.9'
            r = crear('vecino@example.invalid')
            ok('API: otro visitante conserva su cupo', r[0] == 202 and len(e.buzon('vecino@example.invalid')) == 1, r[0])
        else:
            sondear_cloudrun(e, ok)
    else:
        r = verificar(correo, 'x'); s = completar(correo, 'x')
        ok('API: rutas verificadas apagadas', r[0] == s[0] == 404, f'{r[0]}/{s[0]}')
        r = crear('corta@example.invalid', nombre='Prueba', contrasena='corta')
        ok('API: contraseña corta', r[0] == 400, r[0])
        r = crear('negativa@example.invalid', nombre='Prueba', contrasena=CLAVE, aceptaDatos=False)
        ok('API: negativa expresa', r[0] == 400, r[0])
        r = e.pedir('POST', '/usuarios/crear', {'correo': 'web-publicada@example.invalid', 'nombre': 'Prueba', 'contrasena': CLAVE})
        ok('API: la web publicada, que no envía el campo, sigue creando cuentas', r[0] == 201, r[0])
    estado = e.interna('GET', '/estado')
    ok('Evidencia: una fila por cada alta autorizada', estado['autorizadas'] == (2 if e.verificada else 1), estado['autorizadas'])
    ok('Base desechable y CRM sin envíos', estado['base'].startswith('jdbc:h2:mem:') and estado['enviados'] == 0, estado)
    return {'servicio': e.nombre, 'revision': getattr(e, 'revision', None), 'sin_credencial': getattr(e, 'sin_credencial', None),
            'chrome': version, 'segundos': round(time.time() - inicio, 1), 'bytes_respuesta': e.bytes, 'pruebas': pruebas,
            'traza': e.traza, '_secretos': codigos + [token, e.interno]}


def tapar(x):
    """Oculta las direcciones propias en las evidencias; deja las de documentación (RFC 5737)."""
    return re.sub(r'\b(?!198\.51\.100\.|192\.0\.2\.|203\.0\.113\.)\d{1,3}(\.\d{1,3}){3}\b|\b[0-9a-f]{1,4}(:[0-9a-f]{0,4}){2,7}(/64)?',
                  '<propia>', str(x))


def sondear_cloudrun(e, ok):
    """Peticiones directas a Cloud Run por IPv4 y por IPv6 (dos visitantes reales), sin el relé, con 0, 1 o 2 líneas
    de X-Forwarded-For. El relé usa una de las dos familias y ya agotó su cupo de 30 en la prueba anterior."""
    def curl(familia, ruta, cuerpo=None, xff=()):
        a = ['curl.exe' if os.name == 'nt' else 'curl', '-s', '--http1.1', familia, '-m', '40', '-w', '\n%{http_code}',
             '-H', 'X-Serverless-Authorization: ' + e.cred['X-Serverless-Authorization'], '-H', 'X-Internal-Token: ' + e.interno]
        for v in xff: a += ['-H', 'X-Forwarded-For: ' + v]
        if cuerpo is not None: a += ['-H', 'Content-Type: application/json', '--data-binary', json.dumps(cuerpo)]
        salida = subprocess.run(a + [f'https://{e.destino[1]}{ruta}'], capture_output=True, text=True).stdout
        e.bytes += len(salida)
        cuerpo, _, estado = salida.rpartition('\n')
        return int(estado or 0), cuerpo
    def sonda(familia, *xff):
        r = curl(familia, '/internal/e2e/origen', xff=xff)
        assert r[0] == 200, r
        return json.loads(r[1])
    v4, v6 = sonda('-4'), sonda('-6')
    ok('Cloud Run: IPv4 e IPv6 son visitantes distintos con una sola línea', v4['origen'] != v6['origen']
       and len(v4['lineas']) == len(v6['lineas']) == 1 and v4['origen'] != 'varias-cabeceras', tapar([v4, v6]))
    una = sonda('-4', '198.51.100.9')
    ok('Cloud Run: con una línea falsa, la plataforma añade la real al final', una['origen'] == v4['origen'], tapar(una))
    dos = sonda('-4', '198.51.100.9', '192.0.2.4')
    ok('Cloud Run: con dos líneas falsas no cuenta un valor falso', dos['origen'] in (v4['origen'], 'varias-cabeceras'), tapar(dos))
    rele = e.interna('GET', '/origen')['origen']
    agotada, libre = ('-4', '-6') if rele == v4['origen'] else ('-6', '-4')
    def crear(familia, correo, *xff): return curl(familia, '/usuarios/crear', {'correo': correo, 'aceptaDatos': True}, xff)[0]
    r = crear(libre, 'vecino@example.invalid')
    ok(f'Cloud Run: otro visitante real ({libre}) conserva su cupo', r == 202 and len(e.buzon('vecino@example.invalid')) == 1, r)
    for i, xff in enumerate([(), ('198.51.100.77',), ('198.51.100.78', '192.0.2.5'), ('198.51.100.79, 192.0.2.6',)]):
        c = f'evasion{i}@example.invalid'
        r = crear(agotada, c, *xff)
        ok(f'Cloud Run: el visitante agotado ({agotada}) no evade el cupo con {len(xff)} línea(s) {xff}', r == 202 and not e.buzon(c), r)


def ciclo(e):
    try:
        e.abrir()
        return probar(e)
    except SystemExit:
        print('VALIDADO sin crear', e.nombre)
        return {'servicio': e.nombre, 'pruebas': [], 'traza': []}
    except Exception as x:
        print('ERROR', e.nombre, type(x).__name__, str(x)[:900], flush=True)
        return {'servicio': e.nombre, 'error': type(x).__name__ + ': ' + str(x)[:900], 'pruebas': [], 'traza': e.traza}
    finally:
        try: e.cerrar()
        except Exception as x: print('LIMPIEZA PENDIENTE', e.nombre, type(x).__name__, x, flush=True)


if __name__ == '__main__':
    t0 = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    with ThreadPoolExecutor(2) as x: res = list(x.map(ciclo, [Entorno(v, 18470 + 10 * v) for v in (False, True)
                                                               if 'solo-verificada' not in sys.argv or v]))
    for r in res:
        sec = r.pop('_secretos', [])
        if MODO == 'docker' and sec:
            log = (SALIDA / (r['servicio'] + '.log')).read_text('utf-8', 'replace')
            limpio = 'example.invalid' not in log and not any(s in log for s in sec)
            r['pruebas'].append(['Registros sin correos, códigos ni tokens', limpio, ''])
            print('PASS' if limpio else 'FALLA', r['servicio'], 'registros sin datos')
        r['huellas_secretas'] = [hashlib.sha256(s.encode()).hexdigest()[:12] for s in sec]
    commit = subprocess.check_output(['git', '-C', str(RAIZ), 'rev-parse', 'HEAD'], text=True).strip()
    (SALIDA / f'resultado-{MODO}.json').write_text(json.dumps(
        {'inicio': t0, 'commit': commit, 'imagen_base': IMAGEN, 'escenarios': res}, ensure_ascii=False, indent=1), 'utf-8')
    bien = sum(q[1] for r in res for q in r['pruebas']); total = sum(len(r['pruebas']) for r in res)
    print(f'{bien}/{total}', [r.get('error') for r in res])
    sys.exit(bien != total or any('error' in r for r in res))
