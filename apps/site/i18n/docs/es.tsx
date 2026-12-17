import { GITHUB } from '../config';
import { CaddyBlock, CurlBlock, GlobalInstallBlock, LINUX_UNIT, MAC_AGENT, NpxBlock, PsBlock, ServiceBlock } from './shared';
import type { DocsContent } from './types';

const toc: DocsContent['toc'] = {
  install: 'Instalación',
  desktop: 'App de escritorio',
  'first-run': 'Primer arranque',
  onboarding: 'Configuración inicial',
  using: 'Usar CloudCC',
  remote: 'Acceso remoto',
  service: 'Servicio en segundo plano',
  cli: 'Referencia de la CLI',
  security: 'Modelo de seguridad',
  troubleshooting: 'Solución de problemas',
  faq: 'Preguntas frecuentes',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentación',
    description: 'Instala CloudCC, configúralo, accede desde cualquier lugar y ejecútalo como servicio en segundo plano en macOS, Windows y Linux.',
  },
  eyebrow: 'Documentación',
  title: 'Documentación de CloudCC',
  onThisPage: 'En esta página',
  backHome: 'Volver al inicio',
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC es un pequeño servidor que se ejecuta en tu ordenador y te da una interfaz web completa para Claude Code:
        proyectos, chats, sesiones en vivo, una terminal real, archivos y Git. Lo abres desde el móvil, el portátil o tu propio dominio.
      </p>

      <h2 id="install">{toc.install}</h2>
      <p>
        Necesitas <strong>Claude Code instalado y con la sesión iniciada</strong> en el mismo ordenador (ejecuta <code>claude</code> una
        vez en una terminal). Elige una de estas opciones:
      </p>
      <h3>npx (recomendado)</h3>
      <NpxBlock />
      <p>Requiere Node.js 22 o posterior. Ejecuta la última versión sin instalar nada de forma global.</p>
      <h3>Script para macOS / Linux</h3>
      <CurlBlock />
      <p>Comprueba que tienes Node.js 22+, instala el paquete <code>cloudcc</code> de forma global con npm y lo inicia.</p>
      <h3>Windows (PowerShell)</h3>
      <PsBlock />
      <p>Instala Node.js con winget si falta y después CloudCC. CloudCC no necesita permisos de administrador.</p>
      <h3>Instalación global</h3>
      <GlobalInstallBlock />

      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        CloudCC también está disponible como app para macOS, Windows y Linux: una ventana nativa y un icono en la bandeja
        sobre el servicio en segundo plano. Descárgala en la <a href="/es/download/">página de descargas</a>.
      </p>
      <ul>
        <li><strong>Sin CloudCC todavía:</strong> la app instala el servicio en segundo plano con su propia copia de CloudCC y abre la configuración en su ventana. No necesitas Node.js.</li>
        <li><strong>CloudCC ya instalado con npm:</strong> la app encuentra el servicio en marcha y se conecta a él.</li>
        <li><strong>Cerrar la ventana</strong> deja CloudCC en la bandeja (la barra de menús en macOS), así que tu móvil puede seguir llegando a tu ordenador.</li>
      </ul>
      <h3>Primer inicio</h3>
      <p>La app aún no está firmada, así que tu sistema pregunta una vez antes de abrirla:</p>
      <ul>
        <li><strong>macOS:</strong> haz clic derecho en CloudCC en Aplicaciones › Abrir y luego Abrir otra vez. O ábrela una vez y ve a Ajustes del Sistema › Privacidad y seguridad › Abrir igualmente.</li>
        <li><strong>Windows:</strong> si SmartScreen dice &quot;Windows protegió su PC&quot;, haz clic en Más información › Ejecutar de todas formas.</li>
        <li><strong>Linux:</strong> haz ejecutable el AppImage (<code>chmod +x CloudCC-linux-x86_64.AppImage</code>) y ábrelo, o instala el deb (<code>sudo apt install ./CloudCC-linux-amd64.deb</code>).</li>
      </ul>

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>
        Cuando el servidor está listo, CloudCC <strong>abre tu navegador por sí solo</strong> en{' '}
        <code>http://localhost:4317/setup?token=…</code>. El token aparece en tu terminal y solo sirve una vez: nadie más en tu
        red puede adelantarse y reclamar la configuración.
      </p>
      <p>
        En una máquina sin pantalla (por ejemplo, por SSH) el navegador no puede abrirse, así que el enlace de configuración solo se
        muestra en la terminal. Ábrelo desde otro dispositivo con un túnel SSH: <code>ssh -L 4317:localhost:4317 your-machine</code>.
      </p>

      <h2 id="onboarding">{toc.onboarding}</h2>
      <ol>
        <li><strong>Cuenta</strong>: usuario y contraseña (12 caracteres o más, que no sea una contraseña común ni filtrada y distinta de tu usuario). Se guarda como hash Argon2.</li>
        <li><strong>Doble factor</strong> (opcional): una app de autenticación con códigos de 6 dígitos. Puedes saltarlo y activarlo más tarde en Ajustes.</li>
        <li><strong>Perfiles de Claude</strong>: cada carpeta <code>~/.claude*</code> con sesiones es una cuenta. Elige cuáles mostrar y ponles nombre. Con un solo perfil, el selector de perfiles queda oculto.</li>
        <li><strong>Cuenta de Git</strong>: CloudCC lee tu identidad local de Git y la sesión de la CLI de GitHub/GitLab (<code>gh</code>, <code>glab</code>).</li>
        <li><strong>Siempre activo</strong>: arranca con el ordenador, mantenlo despierto mientras Claude trabaja y elige el acceso remoto. El sistema operativo se detecta en la propia máquina, así que se instala el servicio adecuado.</li>
        <li><strong>Listo</strong>: escanea el código QR para abrir CloudCC en tu móvil.</li>
      </ol>

      <h2 id="using">{toc.using}</h2>
      <ul>
        <li>Los <strong>proyectos</strong> son carpetas que parecen código (una carpeta <code>.git</code>, <code>package.json</code>, <code>CLAUDE.md</code>…). Tienen chats, archivos y control de versiones.</li>
        <li>Los <strong>chats</strong> son sesiones iniciadas en cualquier otro sitio (tu carpeta personal, Descargas, carpetas temporales).</li>
        <li><strong>En curso</strong> muestra las sesiones iniciadas en CloudCC y las que se ejecutan en una terminal o IDE del mismo ordenador.</li>
        <li><strong>Archivo</strong> oculta sesiones de las vistas principales. Los archivos <code>.jsonl</code> originales nunca se modifican.</li>
        <li>Dentro de una sesión cambias entre <strong>Chat</strong> (modelo, razonamiento, modo de permisos, adjuntos, comandos con barra, aprobaciones), <strong>Terminal</strong> (una terminal real), <strong>Archivos</strong> y <strong>Git</strong>.</li>
      </ul>

      <h2 id="remote">{toc.remote}</h2>
      <p>Por defecto, CloudCC escucha en <code>127.0.0.1:4317</code>. Elige una forma de acceder desde fuera:</p>
      <table>
        <thead><tr><th>Opción</th><th>Qué necesitas</th><th>Ideal para</th></tr></thead>
        <tbody>
          <tr><td>Red local</td><td>Nada</td><td>Un móvil en la misma Wi-Fi</td></tr>
          <tr><td>Tailscale</td><td>La app de Tailscale en cada dispositivo</td><td>Acceso privado, sin dominio</td></tr>
          <tr><td>Cloudflare Tunnel</td><td>Un dominio con DNS en Cloudflare</td><td>Tu propia dirección desde cualquier navegador</td></tr>
          <tr><td>Avanzado</td><td>Tu propio proxy inverso</td><td>Un VPS que ya tengas, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Cloudflare Tunnel (guiado)</h3>
      <ol>
        <li>Instala <code>cloudflared</code> (<code>brew install cloudflared</code>, <code>winget install Cloudflare.cloudflared</code> o el gestor de paquetes de tu Linux).</li>
        <li>En Ajustes › Acceso remoto, elige <strong>Dominio propio</strong> e inicia sesión en Cloudflare. Selecciona el dominio.</li>
        <li>Escribe la dirección que quieras, por ejemplo <code>claude.yourdomain.com</code>. CloudCC crea el túnel y el registro DNS, y lo pone en marcha.</li>
      </ol>
      <p>
        <strong>Servidores de nombres:</strong> el plan gratuito de Cloudflare necesita que el DNS de tu dominio esté en Cloudflare.
        Tu dominio sigue registrado donde está (Hostinger, GoDaddy…); solo cambias sus servidores de nombres. Cloudflare importa
        tus registros DNS existentes, pero comprueba que se hayan copiado los de tu web y tu correo.
      </p>
      <h3>Tailscale</h3>
      <p>
        Instala Tailscale en el ordenador y en el móvil e inicia sesión con la misma cuenta. En Ajustes › Acceso remoto elige{' '}
        <strong>Tailscale</strong>: CloudCC ejecuta <code>tailscale serve</code> y te da una dirección HTTPS como{' '}
        <code>my-pc.tail1234.ts.net</code>.
      </p>
      <h3>Avanzado: usa tu propio proxy</h3>
      <p>Apunta cualquier proxy inverso al puerto local y pega la dirección pública en <strong>URL pública</strong>. Con Caddy:</p>
      <CaddyBlock />
      <p>Asegúrate de que el proxy reenvía WebSockets (Caddy y las versiones recientes de nginx lo hacen).</p>

      <h2 id="service">{toc.service}</h2>
      <p>CloudCC se instala solo para tu usuario, así que nunca te pide la contraseña de administrador.</p>
      <table>
        <thead><tr><th>Sistema</th><th>Cómo arranca</th><th>Lo mantiene despierto con</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent en <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tarea <code>CloudCC</code> del Programador de tareas al iniciar sesión</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unidad de usuario de systemd <code>{LINUX_UNIT}</code> + <code>loginctl enable-linger</code></td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Comando</th><th>Qué hace</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc start [--port 4317] [--host 127.0.0.1] [--no-open]</code></td><td>Inicia el servidor (comando por defecto).</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Muestra un nuevo enlace de configuración de un solo uso.</td></tr>
          <tr><td><code>cloudcc service install|uninstall|status</code></td><td>Gestiona el servicio en segundo plano.</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Define una nueva contraseña desde la terminal.</td></tr>
          <tr><td><code>cloudcc --version</code></td><td>Muestra la versión.</td></tr>
        </tbody>
      </table>
      <p>Los datos se guardan en <code>~/.cloudcc</code> (configuración, índice de sesiones, logs).</p>

      <h2 id="security">{toc.security}</h2>
      <ul>
        <li>Cualquiera con la sesión iniciada puede ejecutar comandos en tu ordenador. Trata tu contraseña como una clave SSH.</li>
        <li>Por defecto, solo localhost. La red local y los túneles se activan de forma explícita.</li>
        <li>Las contraseñas se guardan con hash Argon2; el inicio de sesión se bloquea 15 minutos tras 5 intentos fallidos.</li>
        <li>Doble factor TOTP opcional y sesiones por dispositivo que puedes cerrar a distancia.</li>
        <li>El gestor de archivos solo abre carpetas de proyectos conocidos.</li>
        <li>Los modos de permisos de Claude Code y las reglas de tu <code>settings.json</code> se siguen aplicando; las aprobaciones aparecen en el navegador.</li>
      </ul>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>«Claude Code no tiene la sesión iniciada»</h3>
      <p>Ejecuta <code>claude</code> en una terminal del mismo ordenador e inicia sesión. Después recarga CloudCC.</p>
      <h3>El puerto 4317 está ocupado</h3>
      <p>Arranca en otro puerto: <code>cloudcc start --port 4400</code>.</p>
      <h3>El móvil no llega a la dirección de la red local</h3>
      <p>Activa Red local en Ajustes, comprueba que ambos dispositivos están en la misma Wi-Fi y permite Node.js en tu cortafuegos.</p>
      <h3>La terminal no se abre en macOS</h3>
      <p>Reinstala con <code>npm i -g cloudcc</code>; CloudCC repara los permisos del asistente de terminal al arrancar.</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>¿Es un producto oficial de Anthropic?</h3>
      <p>No. CloudCC es un proyecto de la comunidad y no está afiliado con Anthropic.</p>
      <h3>¿Mi código sale de mi ordenador?</h3>
      <p>Solo lo que Claude Code ya envía a Anthropic. CloudCC se ejecuta en local; con un túnel, el tráfico pasa por tu propia cuenta de Cloudflare o Tailscale.</p>
      <h3>¿Funciona con varias cuentas de Claude?</h3>
      <p>Sí. Cada carpeta <code>~/.claude*</code> es un perfil, y las sesiones nuevas usan el perfil que elijas.</p>
      <h3>¿Dónde informo de errores?</h3>
      <p>
        Abre un issue en <a href={GITHUB}>GitHub</a>.
      </p>
    </>
  ),
};

export default docs;
