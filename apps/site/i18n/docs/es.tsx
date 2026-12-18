import { GITHUB } from '../config';
import {
  CaddyBlock,
  CLAUDE_CODE_DOCS,
  CLOUDFLARED_LINUX,
  CloudflaredBlock,
  CurlBlock,
  FirstRunBlock,
  GlobalInstallBlock,
  LINUX_UNIT,
  LinuxRunBlock,
  MAC_AGENT,
  MacQuarantineBlock,
  NpxBlock,
  PsBlock,
  SecondProfileBlock,
  ServiceBlock,
  SshTunnelBlock,
  TAILSCALE_DOWNLOAD,
} from './shared';
import type { DocsContent } from './types';

const groups: DocsContent['groups'] = {
  start: 'Primeros pasos',
  use: 'Usar CloudCC',
  anywhere: 'Apps y acceso',
  reference: 'Referencia',
};

const toc: DocsContent['toc'] = {
  install: 'Instalación',
  'first-run': 'Primer arranque',
  'sign-in': 'Iniciar sesión',
  home: 'Proyectos y chats',
  chat: 'El chat',
  terminal: 'Terminales',
  files: 'Archivos',
  git: 'Git',
  plugins: 'Plugins, skills y conectores',
  'chrome-artifacts': 'Claude in Chrome y artefactos',
  accounts: 'Cuentas y uso',
  notifications: 'Notificaciones',
  settings: 'Ajustes e idiomas',
  desktop: 'App de escritorio',
  phone: 'En el móvil',
  remote: 'Acceso remoto',
  service: 'Servicio en segundo plano',
  cli: 'Referencia de la CLI',
  config: 'Configuración y datos',
  security: 'Seguridad',
  troubleshooting: 'Solución de problemas',
  faq: 'Preguntas frecuentes',
};

const docs: DocsContent = {
  meta: {
    title: 'Documentación',
    description:
      'Instala CloudCC, configúralo, usa el chat, los terminales, los archivos y Git, accede desde el móvil o desde tu propio dominio y ejecútalo como servicio en segundo plano en macOS, Windows y Linux.',
  },
  eyebrow: 'Documentación',
  title: 'Documentación de CloudCC',
  onThisPage: 'En esta página',
  backHome: 'Volver al inicio',
  groups,
  toc,
  body: (
    <>
      <p className="text-lg">
        CloudCC es un pequeño servidor que se ejecuta en tu propio ordenador, junto a Claude Code. Lee todas tus carpetas de
        Claude Code (<code>~/.claude</code>, <code>~/.claude-work</code>…), ordena las sesiones en proyectos y chats y te da
        una app web completa: chat, terminales, archivos y Git. Ábrelo en el navegador, en la app de escritorio o en el móvil.
        Tu código y tus conversaciones se quedan en tu ordenador: no hay cuenta de CloudCC ni ningún servidor de CloudCC de
        por medio.
      </p>

      {/* ───────────── Primeros pasos ───────────── */}
      <h2 id="install">{toc.install}</h2>
      <p>
        En el ordenador donde se ejecuta CloudCC necesitas{' '}
        <a href={CLAUDE_CODE_DOCS}>Claude Code</a> <strong>instalado y con la sesión iniciada</strong> (ejecuta{' '}
        <code>claude</code> una vez en un terminal). Después elige una forma de instalar CloudCC.
      </p>
      <h3>App de escritorio (recomendado)</h3>
      <p>
        Descarga la app para macOS, Windows o Linux desde la <a href="/es/download/">página de descargas</a>. Instala todo lo
        que necesita, incluido el propio CloudCC, así que no necesitas Node.js. Consulta{' '}
        <a href="#desktop">App de escritorio</a>.
      </p>
      <h3>Desde el terminal con npx</h3>
      <NpxBlock />
      <p>
        Requiere Node.js 22 o posterior. CloudCC arranca, encuentra tus carpetas de Claude y abre la página de configuración
        en el navegador. Para instalarlo de forma global:
      </p>
      <GlobalInstallBlock />
      <h3>Scripts de instalación</h3>
      <p>macOS y Linux: comprueba que tienes Node.js 22+, instala CloudCC con npm y lo inicia.</p>
      <CurlBlock />
      <p>Windows (PowerShell): instala Node.js con winget si falta y después CloudCC. CloudCC no necesita permisos de administrador.</p>
      <PsBlock />

      <h2 id="first-run">{toc['first-run']}</h2>
      <p>El primer arranque muestra un <strong>enlace de configuración de un solo uso</strong> y lo abre en el navegador:</p>
      <FirstRunBlock />
      <p>
        El token del enlace impide que otra persona de tu red se adueñe de CloudCC antes que tú. ¿Has perdido el enlace?
        Ejecuta <code>cloudcc setup</code>. En un ordenador sin pantalla (por ejemplo, por SSH), abre el enlace desde otro
        dispositivo a través de un túnel SSH:
      </p>
      <SshTunnelBlock />
      <p>La configuración lleva unos dos minutos:</p>
      <ol>
        <li>
          <strong>Cuenta.</strong> Un nombre de usuario y una contraseña de al menos 6 caracteres con una letra, un número y
          un símbolo. No puede ser una contraseña común ni tu nombre de usuario. Se guarda como hash Argon2id.
        </li>
        <li>
          <strong>Seguridad</strong> (opcional). Añade una passkey (Face ID, Touch ID, Windows Hello o una llave de
          seguridad) y/o códigos de doble factor de una app de autenticación como 1Password, Google Authenticator o Authy.
          Con el doble factor recibes códigos de recuperación de un solo uso: guárdalos en un lugar seguro. También puedes
          hacerlo más tarde en Ajustes.
        </li>
        <li>
          <strong>Perfiles de Claude.</strong> Cada carpeta <code>.claude*</code> con sesiones es una cuenta de Claude. Elige
          cuáles mostrar, ponles nombre y elige el predeterminado. Con un solo perfil, el selector de perfiles queda oculto.
        </li>
        <li>
          <strong>Cuenta de Git.</strong> CloudCC muestra la identidad local de Git y la sesión de la CLI de GitHub o GitLab
          (<code>gh</code>, <code>glab</code>) que ha encontrado, para que puedas hacer push, pull y abrir pull requests desde
          cualquier lugar.
        </li>
        <li>
          <strong>Siempre activo.</strong> Inicia CloudCC al iniciar sesión (se instala el servicio adecuado para tu sistema,
          sin contraseña de administrador), mantén el ordenador despierto mientras Claude trabaja y abre el acceso en tu red
          local.
        </li>
        <li>
          <strong>App de escritorio</strong> (opcional, se muestra en navegadores de escritorio). Un enlace para descargar
          la app, que se conecta a este mismo CloudCC.
        </li>
        <li>
          <strong>Listo.</strong> Escanea el código QR con el móvil para abrir CloudCC en él.
        </li>
      </ol>

      <h2 id="sign-in">{toc['sign-in']}</h2>
      <ul>
        <li><strong>Contraseña:</strong> inicia sesión con tu nombre de usuario y tu contraseña.</li>
        <li>
          <strong>Doble factor:</strong> si está activado, CloudCC te pide después el código de 6 dígitos de tu app de
          autenticación. Un código de recuperación también sirve, una vez cada uno.
        </li>
        <li>
          <strong>Passkeys:</strong> elige <strong>Iniciar sesión con una passkey</strong>. Los navegadores solo permiten
          passkeys en direcciones <code>https://</code> y en <code>localhost</code>, y una passkey pertenece a la dirección
          en la que se creó, así que añade una para cada dirección que uses (por ejemplo, tu dirección de Tailscale y tu
          propio dominio). En una dirección LAN con <code>http://</code> sin más, usa tu contraseña.
        </li>
        <li>
          <strong>En la app de escritorio:</strong> la ventana de la app no puede usar las passkeys del sistema, así que{' '}
          <strong>Iniciar sesión con una passkey</strong> abre tu navegador predeterminado, confirmas allí y el navegador
          devuelve a la app un código de un solo uso (válido durante 2 minutos). El navegador en sí queda sin sesión. Añade
          nuevas passkeys desde un navegador.
        </li>
      </ul>
      <p>
        Cada dispositivo tiene su propia sesión durante 30 días. Consulta y cierra la sesión de los dispositivos en{' '}
        <strong>Ajustes › Seguridad</strong>. ¿Olvidaste la contraseña? Ejecuta <code>cloudcc reset-password</code> en el
        ordenador.
      </p>

      {/* ───────────── Usar CloudCC ───────────── */}
      <h2 id="home">{toc.home}</h2>
      <p>
        <strong>Inicio</strong> muestra lo que se está ejecutando ahora (una sesión que te espera aparece destacada), los
        proyectos recientes y los chats recientes. <strong>Proyectos</strong>, <strong>Chats</strong> y{' '}
        <strong>En ejecución</strong> tienen sus propias páginas, y <strong>Cmd/Ctrl+K</strong> lo busca todo.
      </p>
      <ul>
        <li>
          Un <strong>proyecto</strong> es una carpeta que parece código: <code>.git</code>, <code>package.json</code>,{' '}
          <code>pyproject.toml</code>, <code>Cargo.toml</code>, <code>go.mod</code>, <code>CLAUDE.md</code> y similares.
          Las sesiones en worktrees de Claude Code se agrupan bajo su proyecto principal. Puedes fijar, renombrar o
          reclasificar cualquiera de ellos.
        </li>
        <li>Un <strong>chat</strong> es una sesión iniciada en cualquier otro sitio (tu carpeta personal, Descargas, carpetas temporales).</li>
        <li>
          <strong>En ejecución</strong> lista las sesiones iniciadas en CloudCC, las que se ejecutan en un terminal o IDE en
          el mismo ordenador y los terminales que están ejecutando un comando.
        </li>
      </ul>
      <h3>Añadir un proyecto</h3>
      <ul>
        <li><strong>Abrir una carpeta</strong> del ordenador: navega hasta ella o pega una ruta como <code>~/code/app</code>.</li>
        <li>
          <strong>Clonar un repositorio:</strong> elige uno de tus repositorios de GitHub (a través de la CLI de GitHub,
          tras <code>gh auth login</code>) o pega cualquier URL de git, https o ssh.
        </li>
        <li><strong>Nuevo proyecto:</strong> una carpeta vacía, con <code>git init</code> y un README si quieres.</li>
      </ul>
      <p>
        Los proyectos nuevos y los clones van a la <strong>Carpeta de proyectos</strong>, que puedes cambiar en Ajustes.
        Dentro de una sesión, la barra superior alterna entre <strong>Chat</strong>, <strong>Terminal</strong>,{' '}
        <strong>Archivos</strong> y <strong>Git</strong>.
      </p>

      <h2 id="chat">{toc.chat}</h2>
      <p>
        El chat se ve como la extensión de Claude Code para VS Code. Cada turno de Claude se lee como una línea de tiempo de
        filas discretas de herramientas, con diffs que puedes abrir. Las sesiones que inicias aquí son sesiones normales de
        Claude Code, así que también aparecen en la CLI y en tu IDE.
      </p>
      <h3>El cuadro de mensaje</h3>
      <ul>
        <li>
          <strong>Modelo:</strong> <strong>Predeterminado</strong> deja que Claude Code elija el modelo, o elige Opus,
          Fable, Sonnet, Haiku y otros modelos. El mismo menú tiene el control de <strong>esfuerzo</strong> (de Low a Max)
          y <strong>Ultracode</strong>, con el que Claude planifica el trabajo y ejecuta sub-agentes para hacerlo (en los
          modelos compatibles).
        </li>
        <li>
          <strong>Modo:</strong> <strong>Manual</strong> pregunta antes de editar y ejecutar comandos,{' '}
          <strong>Aceptar ediciones</strong> edita los archivos del proyecto sin preguntar, <strong>Planificar</strong>{' '}
          explora y presenta un plan antes de cambiar nada, y <strong>Auto</strong> ejecuta lo que considera de menor riesgo
          y bloquea el resto. Haz clic en el modo o pulsa <strong>Shift+Tab</strong> para cambiarlo.
        </li>
        <li>
          <strong>Menú <code>/</code>:</strong> comandos y skills, con las skills del propio proyecto primero, además de
          adjuntar, compactar la conversación, exportar a Markdown, uso y más.
        </li>
        <li><strong>Menciones con <code>@</code>:</strong> escribe <code>@</code> para mencionar un archivo del proyecto.</li>
        <li><strong>Adjuntos:</strong> adjunta archivos, o pega y arrastra imágenes.</li>
        <li>
          <strong>Dictado por voz:</strong> toca el micrófono para dictar. Elige en Ajustes el dictado de Claude Code o el
          de tu navegador. Los navegadores solo permiten el micrófono en <code>https://</code> o en el ordenador donde se
          ejecuta CloudCC.
        </li>
        <li>Mientras Claude trabaja puedes seguir escribiendo: el mensaje queda en cola. El uso de contexto de la sesión aparece junto al cuadro.</li>
      </ul>
      <h3>Preguntas y aprobaciones</h3>
      <p>
        Cuando Claude hace una pregunta, aparece encima del cuadro de mensaje: elige una o varias respuestas, escribe la
        tuya o añade una nota. Las aprobaciones de herramientas ofrecen <strong>Permitir</strong>,{' '}
        <strong>Permitir siempre</strong> o <strong>Rechazar</strong>. Las reglas de permisos de tu{' '}
        <code>settings.json</code> de Claude Code se siguen aplicando.
      </p>
      <h3>Mapa de agentes y paneles</h3>
      <p>
        El <strong>mapa de agentes</strong> muestra cada sub-agente en directo: qué está haciendo, cuánto ha tardado y los
        tokens que ha usado, además de la lista de tareas de Claude. Otros paneles muestran el uso del plan, el estado de la
        sesión y el <code>CLAUDE.md</code> del proyecto.
      </p>
      <h3>Avisos</h3>
      <p>
        Los avisos en el chat explican los límites (un límite de 5 horas o semanal que está cerca o se ha alcanzado, y cuándo
        se restablece), los errores (Claude Code sin sesión iniciada, sobrecarga, facturación) y por qué se detuvo un turno.
        Si una sesión está abierta en otra app del ordenador, puedes seguirla aquí; al enviar un mensaje, continúa desde
        CloudCC.
      </p>

      <h2 id="terminal">{toc.terminal}</h2>
      <p>
        Cada proyecto tiene sus propios terminales: shells reales (PTY) que viven en el servidor. Ves las mismas pestañas en
        todos los dispositivos y siguen ejecutándose después de cerrar la página. Abre un terminal nuevo, un terminal en una
        carpeta o la CLI de Claude Code.
      </p>
      <p>
        <strong>Abrir este chat en la CLI</strong> continúa el chat actual en una pestaña de terminal. Mientras Claude se
        ejecuta allí, el chat web es de solo lectura y muestra una barra <strong>Ir al Terminal</strong>; vuelve a ser
        editable cuando sales de Claude en el terminal.
      </p>

      <h2 id="files">{toc.files}</h2>
      <p>
        Explora los archivos del proyecto y edítalos con resaltado de sintaxis (<strong>Cmd/Ctrl+S</strong> guarda). Sube,
        descarga, renombra y elimina. El gestor de archivos solo abre rutas dentro del proyecto, enlaces simbólicos
        incluidos.
      </p>

      <h2 id="git">{toc.git}</h2>
      <p>
        Consulta los cambios y los diffs, prepara archivos y haz commit con un mensaje que escribes tú o que escribe Claude
        por ti. Cambia de rama y crea ramas, haz pull y push, lee el historial y abre una pull request. CloudCC usa la
        identidad de Git y la sesión de <code>gh</code> o <code>glab</code> que ya hay en el ordenador.
      </p>

      <h2 id="plugins">{toc.plugins}</h2>
      <p>
        La página <strong>Plugins</strong> gestiona lo que puede usar cada perfil de Claude: plugins instalados, marketplaces
        y su catálogo, skills y conectores MCP con su estado. Actívalos en todas partes o solo para un proyecto. Añade
        conectores personalizados, edita skills o sube una skill como zip. Instalar un plugin o añadir un conector que
        ejecuta código en tu ordenador siempre te pide confirmación antes.
      </p>

      <h2 id="chrome-artifacts">{toc['chrome-artifacts']}</h2>
      <p>
        Los chats pueden usar <strong>Claude in Chrome</strong> para trabajar en tu navegador y publicar{' '}
        <strong>artefactos de Claude</strong> (páginas, diapositivas y pizarras en tu cuenta de claude.ai), igual que en la
        CLI y en la extensión de VS Code. Activa o desactiva cada uno por perfil en{' '}
        <strong>Ajustes › Perfiles de Claude</strong>. Claude in Chrome sigue el ajuste del propio Claude Code salvo que lo
        cambies aquí.
      </p>

      <h2 id="accounts">{toc.accounts}</h2>
      <p>
        Cada carpeta <code>~/.claude*</code> es un perfil, y cada sesión nueva se ejecuta con el perfil que elijas.{' '}
        <strong>Cuenta y uso</strong> muestra los límites de cada plan (de 5 horas y semanal), las mismas cifras que{' '}
        <code>/usage</code> en Claude Code. Para añadir una segunda cuenta, inicia sesión en Claude Code una vez con otra
        carpeta de configuración:
      </p>
      <SecondProfileBlock />

      <h2 id="notifications">{toc.notifications}</h2>
      <p>
        CloudCC te avisa cuando Claude necesita aprobación, hace una pregunta, termina o se detiene con un error y, si quieres,
        cuando termina un sub-agente, acaba un comando largo del terminal o el uso se acerca a un límite. Elige los eventos
        en <strong>Ajustes › Notificaciones</strong> y envía una prueba desde allí.
      </p>
      <ul>
        <li><strong>En la app:</strong> avisos emergentes, un contador de no leídos en el título de la pestaña y un punto en el favicon.</li>
        <li><strong>En el navegador:</strong> notificaciones del sistema mientras la página está oculta.</li>
        <li>
          <strong>Web Push:</strong> se envían desde tu ordenador a tu móvil, incluso con CloudCC cerrado allí. Requiere
          HTTPS y, en iPhone y iPad, funciona en la app añadida a la pantalla de inicio.
        </li>
        <li><strong>App de escritorio:</strong> notificaciones nativas, también con la ventana oculta.</li>
      </ul>

      <h2 id="settings">{toc.settings}</h2>
      <ul>
        <li><strong>Acceso remoto:</strong> red local, Tailscale, dominio propio o tu propio proxy.</li>
        <li><strong>Seguridad:</strong> contraseña, passkeys, doble factor y dispositivos con sesión iniciada.</li>
        <li><strong>Notificaciones:</strong> eventos y dispositivos.</li>
        <li><strong>Perfiles de Claude:</strong> nombres, perfil predeterminado, Claude in Chrome y artefactos.</li>
        <li><strong>Cuentas de Git</strong> y la <strong>Carpeta de proyectos</strong>.</li>
        <li><strong>Siempre activo:</strong> iniciar al iniciar sesión y mantener el ordenador despierto.</li>
        <li><strong>Apariencia:</strong> tema Grafito, Pizarra, Zinc o Claro, color de acento, tamaño de la interfaz y ancho del chat.</li>
        <li><strong>Idioma</strong> y <strong>Dictado</strong>.</li>
      </ul>
      <p>
        CloudCC habla 11 idiomas en la app, en este sitio y en la CLI: inglés, portugués (Portugal y Brasil), español,
        francés, alemán, italiano, japonés, coreano, chino tradicional e indonesio.
      </p>

      {/* ───────────── Apps y acceso ───────────── */}
      <h2 id="desktop">{toc.desktop}</h2>
      <p>
        La app de escritorio para macOS, Windows y Linux es una ventana nativa y un icono en la bandeja (barra de menús)
        sobre el servicio en segundo plano. Nunca ejecuta un segundo servidor. Descárgala en la{' '}
        <a href="/es/download/">página de descargas</a>.
      </p>
      <h3>Este ordenador u otro</h3>
      <p>
        El primer arranque pregunta dónde se ejecuta CloudCC y lo recuerda. Cámbialo después con{' '}
        <strong>Cambiar conexión…</strong> en el menú de la app o en la bandeja.
      </p>
      <ul>
        <li>
          <strong>Usar este ordenador.</strong> Si aún no tienes CloudCC, la app instala el servicio en segundo plano con la
          copia de CloudCC incluida en la app y abre la configuración en su ventana. Si CloudCC ya está instalado con npm,
          la app encuentra el servicio en marcha y se conecta a él, y te pregunta antes de pasarlo a una copia más reciente
          de la app.
        </li>
        <li>
          <strong>Conectar con otro ordenador.</strong> Introduce la dirección de un CloudCC que se ejecuta en otro sitio
          (una dirección de Tailscale, tu propio dominio o una dirección LAN como{' '}
          <code>http://192.168.1.64:4317</code>). La app comprueba que CloudCC responde allí, avisa antes de usar{' '}
          <code>http://</code> sin cifrar por internet, e inicias sesión como en un navegador. No se instala nada en este
          ordenador. Las direcciones recientes se guardan para reutilizarlas con un clic.
        </li>
      </ul>
      <h3>Bandeja y ventana</h3>
      <p>
        <strong>Cerrar la ventana</strong> mantiene la app en la bandeja y el servicio en marcha, para que tu móvil pueda
        seguir llegando al ordenador. La bandeja muestra los chats en ejecución y las aprobaciones pendientes, y te permite
        pausar o reanudar el servicio, abrir al iniciar sesión, buscar actualizaciones, salir de la app, o detener el
        servicio y salir. Las notificaciones son nativas y, al hacer clic en una, vuelve la ventana.
      </p>
      <h3>Actualizaciones</h3>
      <p>
        La app consulta GitHub Releases. En Windows y con la AppImage de Linux se actualiza sola. En macOS la app te avisa
        cuando hay una versión nueva y abre la página de descargas. El servicio sigue funcionando tras una actualización.
      </p>
      <h3>Primer arranque</h3>
      <p>Las compilaciones aún no están firmadas, así que tu sistema pregunta una vez antes de abrir la app:</p>
      <ul>
        <li>
          <strong>macOS:</strong> haz clic derecho en CloudCC en Aplicaciones › Abrir y luego Abrir de nuevo. O intenta
          abrirla y ve a Ajustes del Sistema › Privacidad y seguridad › Abrir igualmente. O ejecuta:
        </li>
      </ul>
      <MacQuarantineBlock />
      <ul>
        <li>
          <strong>Windows:</strong> si SmartScreen dice &quot;Windows protegió su PC&quot;, haz clic en Más información ›
          Ejecutar de todas formas.
        </li>
        <li><strong>Linux:</strong> haz ejecutable la AppImage y ábrela, o instala el deb:</li>
      </ul>
      <LinuxRunBlock />

      <h2 id="phone">{toc.phone}</h2>
      <p>
        No hay app en las tiendas: CloudCC es una Progressive Web App. Abre tu dirección de CloudCC en el móvil y añádela a
        la pantalla de inicio para tener un icono y una app a pantalla completa.
      </p>
      <ul>
        <li><strong>iPhone y iPad:</strong> en Safari, toca Compartir y luego Añadir a pantalla de inicio.</li>
        <li><strong>Android:</strong> en Chrome, abre el menú y toca Instalar aplicación.</li>
      </ul>
      <p>
        Con <code>http://</code> sin cifrar (por ejemplo, una dirección LAN), iPhone y iPad siguen instalando la app, pero
        las notificaciones, las passkeys y el micrófono requieren HTTPS, y Chrome en Android solo añade un acceso directo
        del navegador. Usa <a href="#remote">Tailscale o un dominio propio</a> para tener HTTPS.
      </p>

      <h2 id="remote">{toc.remote}</h2>
      <p>
        CloudCC siempre escucha en <code>127.0.0.1</code>. Elige de qué otras formas accedes a él en{' '}
        <strong>Ajustes › Acceso remoto</strong>:
      </p>
      <table>
        <thead><tr><th>Opción</th><th>Necesitas</th><th>Ideal para</th></tr></thead>
        <tbody>
          <tr><td>Red local</td><td>Nada</td><td>Un móvil en la misma Wi-Fi (código QR)</td></tr>
          <tr><td>Tailscale</td><td>La app de Tailscale en cada dispositivo</td><td>Acceso HTTPS privado, sin dominio</td></tr>
          <tr><td>Dominio propio (Cloudflare Tunnel)</td><td>Un dominio con DNS de Cloudflare</td><td>Tu propia dirección desde cualquier navegador, sin abrir puertos</td></tr>
          <tr><td>Avanzado</td><td>Tu propio proxy inverso</td><td>Un VPS que ya tengas, Caddy, nginx</td></tr>
        </tbody>
      </table>
      <h3>Red local</h3>
      <p>
        Activa <strong>Red local</strong> y CloudCC también escucha en tu dirección LAN (por ejemplo,{' '}
        <code>http://192.168.1.42:4317</code>). Escanea el código QR con el móvil. Localhost sigue funcionando mientras lo
        activas o desactivas.
      </p>
      <h3>Tailscale</h3>
      <p>
        Instala <a href={TAILSCALE_DOWNLOAD}>Tailscale</a> en el ordenador y en el móvil, inicia sesión en ambos con la misma
        cuenta y elige <strong>Tailscale</strong>. CloudCC ejecuta <code>tailscale serve</code> y te da una dirección HTTPS
        como <code>https://my-pc.tail1234.ts.net</code> a la que solo llegan tus dispositivos.
      </p>
      <h3>Dominio propio con Cloudflare Tunnel (guiado)</h3>
      <ol>
        <li>
          Instala <code>cloudflared</code> (en Linux, usa los <a href={CLOUDFLARED_LINUX}>paquetes para Linux</a>):
          <CloudflaredBlock />
        </li>
        <li>
          El DNS de tu dominio debe estar en Cloudflare (basta con el plan gratuito). El dominio sigue registrado donde
          está; solo cambias sus servidores de nombres. Comprueba que los registros de tu web y de tu correo se han
          copiado.
        </li>
        <li>
          En CloudCC, elige <strong>Dominio propio</strong>, inicia sesión en Cloudflare, elige el dominio y escribe un
          nombre de host como <code>claude.example.com</code>.
        </li>
      </ol>
      <p>CloudCC crea el túnel y el registro DNS, y mantiene el túnel en marcha, también después de reiniciar. No se abren puertos en tu router.</p>
      <h3>Avanzado: usa tu propio proxy</h3>
      <p>Apunta cualquier proxy inverso al puerto local e introduce su dirección como <strong>URL pública</strong>. Con Caddy:</p>
      <CaddyBlock />
      <p>Asegúrate de que el proxy reenvía WebSockets: los chats y los terminales los necesitan (Caddy y las versiones recientes de nginx lo hacen).</p>
      <p>
        <strong>Nota:</strong> exponer CloudCC a internet hace pública su página de inicio de sesión. Usa una contraseña
        robusta y añade una passkey o el doble factor.
      </p>

      {/* ───────────── Referencia ───────────── */}
      <h2 id="service">{toc.service}</h2>
      <p>
        CloudCC puede iniciarse al iniciar sesión y reiniciarse si se detiene. La configuración inicial lo ofrece, o ejecuta{' '}
        <code>cloudcc service install</code>. Se instala <strong>solo para tu usuario</strong>, así que nunca pide una
        contraseña de administrador.
      </p>
      <table>
        <thead><tr><th>Sistema</th><th>Cómo se inicia</th><th>Mantiene despierto con</th></tr></thead>
        <tbody>
          <tr><td>macOS</td><td>LaunchAgent <code>{MAC_AGENT}</code></td><td><code>caffeinate</code></td></tr>
          <tr><td>Windows</td><td>Tarea <code>CloudCC</code> del Programador de tareas al iniciar sesión (ventana oculta)</td><td><code>SetThreadExecutionState</code></td></tr>
          <tr><td>Linux</td><td>Unidad de usuario de systemd <code>{LINUX_UNIT}</code> + lingering</td><td><code>systemd-inhibit</code></td></tr>
        </tbody>
      </table>
      <ServiceBlock />
      <p>
        Si iniciaste CloudCC con <code>npx</code>, al instalar el servicio primero se instala CloudCC de forma global, para
        que el servicio no dependa de la caché temporal de npm. Mantener el ordenador despierto se puede desactivar en
        Ajustes.
      </p>
      <h3>Después de reiniciar</h3>
      <p>
        Reiniciar CloudCC (o el ordenador) cierra los chats y terminales que se ejecutan dentro de él. Los chats que estaban
        en mitad de un turno muestran por qué se detuvo Claude y un botón <strong>Continuar</strong>, y un mensaje enviado a
        un chat que el reinicio cerró reanuda la sesión en lugar de fallar.
      </p>

      <h2 id="cli">{toc.cli}</h2>
      <table>
        <thead><tr><th>Comando</th><th>Qué hace</th></tr></thead>
        <tbody>
          <tr><td><code>cloudcc</code></td><td>Inicia CloudCC (igual que <code>cloudcc start</code>). Si ya se está ejecutando en el puerto, simplemente lo abre.</td></tr>
          <tr><td><code>cloudcc start [-p, --port &lt;port&gt;] [--host &lt;host&gt;] [--no-open]</code></td><td>Inicia en un puerto (4317 por defecto) y una dirección (<code>127.0.0.1</code> por defecto, o <code>0.0.0.0</code> con el acceso por red local activado), sin abrir el navegador si quieres.</td></tr>
          <tr><td><code>cloudcc setup</code></td><td>Muestra (y abre) el enlace de configuración de un solo uso.</td></tr>
          <tr><td><code>cloudcc status</code></td><td>Indica si CloudCC se está ejecutando.</td></tr>
          <tr><td><code>cloudcc service install</code></td><td>Instala el servicio en segundo plano y lo inicia.</td></tr>
          <tr><td><code>cloudcc service uninstall</code></td><td>Elimina el servicio en segundo plano.</td></tr>
          <tr><td><code>cloudcc service status [--json]</code></td><td>Muestra el estado del servicio.</td></tr>
          <tr><td><code>cloudcc service start</code></td><td>Inicia el servicio en segundo plano.</td></tr>
          <tr><td><code>cloudcc service stop</code></td><td>Lo detiene (vuelve a iniciarse en tu próximo inicio de sesión).</td></tr>
          <tr><td><code>cloudcc reset-password</code></td><td>Define una contraseña nueva. También desactiva el doble factor y cierra la sesión en todos los dispositivos.</td></tr>
          <tr><td><code>cloudcc help [command]</code></td><td>Ayuda de un comando.</td></tr>
        </tbody>
      </table>
      <h3>Opciones globales</h3>
      <table>
        <thead><tr><th>Opción</th><th>Qué hace</th></tr></thead>
        <tbody>
          <tr><td><code>--lang &lt;code&gt;</code></td><td>Idioma de los mensajes: <code>en</code>, <code>pt-PT</code>, <code>pt-BR</code>, <code>es</code>, <code>fr</code>, <code>de</code>, <code>it</code>, <code>ja</code>, <code>ko</code>, <code>zh-TW</code>, <code>id</code>.</td></tr>
          <tr><td><code>-v, --version</code></td><td>Muestra la versión.</td></tr>
          <tr><td><code>-h, --help</code></td><td>Muestra la ayuda.</td></tr>
        </tbody>
      </table>
      <p>
        Sin <code>--lang</code>, la CLI usa <code>CLOUDCC_LANG</code>, después <code>LC_ALL</code>,{' '}
        <code>LC_MESSAGES</code>, <code>LANG</code> y la configuración regional del sistema.
      </p>

      <h2 id="config">{toc.config}</h2>
      <p>CloudCC guarda sus propios datos en <code>~/.cloudcc</code> (o <code>CLOUDCC_HOME</code>):</p>
      <table>
        <thead><tr><th>Ruta</th><th>Contenido</th></tr></thead>
        <tbody>
          <tr><td><code>config.json</code></td><td>Cuenta (hash Argon2), passkeys, sesiones de dispositivos, perfiles, proyectos guardados y ajustes de acceso remoto. Solo tú puedes leerlo.</td></tr>
          <tr><td><code>meta.json</code></td><td>Fijados, sesiones renombradas y cambios en los proyectos.</td></tr>
          <tr><td><code>notifications.json</code></td><td>Ajustes de notificaciones, suscripciones Web Push y claves VAPID.</td></tr>
          <tr><td><code>interrupted.json</code></td><td>Chats que un reinicio cortó en mitad de un turno.</td></tr>
          <tr><td><code>icons/</code></td><td>Iconos de plugins y conectores en caché.</td></tr>
          <tr><td><code>desktop-token</code></td><td>Token que usa la app de escritorio para leer el estado de la bandeja.</td></tr>
          <tr><td><code>logs/cloudcc.log</code></td><td>Salida del servicio en segundo plano.</td></tr>
        </tbody>
      </table>
      <p>
        CloudCC <strong>lee</strong> los archivos de sesión de Claude Code y nunca los edita; los fijados y los nombres se
        guardan en <code>meta.json</code>.
      </p>
      <h3>Variables de entorno</h3>
      <table>
        <thead><tr><th>Variable</th><th>Por defecto</th><th>Significado</th></tr></thead>
        <tbody>
          <tr><td><code>CLOUDCC_HOME</code></td><td><code>~/.cloudcc</code></td><td>Dónde guarda CloudCC sus datos.</td></tr>
          <tr><td><code>CLOUDCC_SCAN_HOME</code></td><td>Tu carpeta personal</td><td>Carpeta en la que se buscan perfiles <code>.claude*</code>.</td></tr>
          <tr><td><code>CLOUDCC_LANG</code></td><td>Idioma del sistema</td><td>Idioma de la CLI.</td></tr>
          <tr><td><code>CLOUDCC_CLAUDE_BIN</code></td><td>El incluido en el Agent SDK</td><td>Ruta al binario de Claude Code usado para los comandos de plugins.</td></tr>
          <tr><td><code>CLOUDCC_NO_SERVICE</code></td><td>Sin definir</td><td>Impide instalar, iniciar o detener el servicio en segundo plano en esta ejecución.</td></tr>
          <tr><td><code>CLOUDCC_DEBUG</code></td><td>Sin definir</td><td>Muestra los errores del servidor, los de las notificaciones y el stderr de Claude.</td></tr>
        </tbody>
      </table>

      <h2 id="security">{toc.security}</h2>
      <p>CloudCC da a quien inicie sesión un terminal en tu ordenador. Está pensado teniendo eso en cuenta:</p>
      <ul>
        <li><strong>Solo localhost por defecto.</strong> La red local y el acceso remoto hay que activarlos.</li>
        <li><strong>Enlace de configuración de un solo uso:</strong> solo quien puede ver tu terminal puede crear la cuenta.</li>
        <li><strong>Contraseñas:</strong> al menos 6 caracteres con una letra, un número y un símbolo, comprobadas frente a contraseñas comunes y tu nombre de usuario, con hash Argon2id.</li>
        <li><strong>Passkeys</strong> (WebAuthn) y <strong>doble factor</strong> con cualquier app TOTP, además de códigos de recuperación de un solo uso.</li>
        <li><strong>Bloqueo:</strong> 5 intentos fallidos (contraseña o passkey) bloquean el inicio de sesión durante 15 minutos.</li>
        <li><strong>Sesiones por dispositivo:</strong> cookies HttpOnly y SameSite de 30 días, listadas en Ajustes y revocables una a una. Cambiar la contraseña cierra la sesión en todos los demás dispositivos.</li>
        <li><strong>Protección entre sitios:</strong> las peticiones que cambian el estado y los WebSockets deben venir de la propia página de CloudCC.</li>
        <li><strong>Los archivos no salen de los proyectos:</strong> el gestor de archivos rechaza rutas fuera del proyecto, enlaces simbólicos incluidos.</li>
        <li><strong>El código solo se ejecuta cuando tú lo dices:</strong> instalar plugins o añadir servidores MCP stdio pide confirmación antes.</li>
        <li><strong>Los permisos de Claude se siguen aplicando:</strong> los modos y las reglas de tu <code>settings.json</code> funcionan como en la CLI; las aprobaciones simplemente aparecen en el navegador.</li>
      </ul>
      <p>¿Has encontrado una vulnerabilidad? Consulta <a href={`${GITHUB}/blob/main/SECURITY.md`}>SECURITY.md</a>.</p>

      <h2 id="troubleshooting">{toc.troubleshooting}</h2>
      <h3>El navegador no se abrió</h3>
      <p>Copia el enlace que aparece en el terminal. ¿Lo has perdido? Ejecuta <code>cloudcc setup</code>.</p>
      <h3>El puerto 4317 ya está en uso</h3>
      <p>
        Ejecuta <code>cloudcc start --port 4318</code>. Si el propio CloudCC ya se está ejecutando (por ejemplo, como
        servicio), <code>cloudcc</code> simplemente lo abre. <code>cloudcc service status</code> muestra qué está instalado
        y en marcha.
      </p>
      <h3>He olvidado la contraseña o he perdido el móvil</h3>
      <p>En el ordenador, ejecuta <code>cloudcc reset-password</code>. También desactiva el doble factor y cierra la sesión en todos los dispositivos.</p>
      <h3>&quot;Sin sesión en Claude&quot; o errores de autenticación en un chat</h3>
      <p>
        CloudCC usa tu sesión actual de Claude Code. Ejecuta <code>claude</code> en un terminal e inicia sesión (o{' '}
        <code>/login</code>). Para un segundo perfil, ejecuta <code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code> una vez e
        inicia sesión allí.
      </p>
      <h3>El móvil no llega a la dirección LAN</h3>
      <p>Activa Red local en Ajustes, comprueba que ambos dispositivos están en la misma Wi-Fi y permite Node.js (o la app de CloudCC) en el firewall.</p>
      <h3>Las notificaciones no llegan al móvil</h3>
      <p>Web Push requiere HTTPS (Tailscale o un dominio propio). En iPhone y iPad solo funciona en la app añadida a la pantalla de inicio. Envía una prueba desde Ajustes › Notificaciones.</p>
      <h3>El micrófono está bloqueado</h3>
      <p>Los navegadores solo permiten el micrófono en direcciones <code>https://</code> o en <code>localhost</code>. Usa Tailscale o un dominio propio, o abre CloudCC en el propio ordenador.</p>
      <h3>El terminal no se abre en macOS</h3>
      <p>Reinstala con <code>npm i -g cloudcc</code>; CloudCC repara los permisos del asistente del terminal al iniciarse.</p>
      <h3>El servicio no se inicia en Linux tras reiniciar</h3>
      <p>Lingering mantiene los servicios de usuario en marcha sin una sesión abierta. Ejecuta <code>loginctl enable-linger $USER</code> (puede que pida tu contraseña una vez).</p>

      <h2 id="faq">{toc.faq}</h2>
      <h3>¿Es un producto oficial de Anthropic?</h3>
      <p>
        No. CloudCC es un proyecto de la comunidad y no está afiliado a Anthropic. Usa el Claude Agent SDK oficial y tu
        propia sesión de Claude Code.
      </p>
      <h3>¿Cuesta algo?</h3>
      <p>CloudCC es gratuito y de código abierto. Tu uso de Claude se factura como siempre a través de tu plan de Claude o tu clave de API.</p>
      <h3>¿Mi código pasa por un servidor de CloudCC?</h3>
      <p>
        No. CloudCC se ejecuta en tu ordenador. Solo sale de él lo que Claude Code ya envía a Anthropic. Con Cloudflare o
        Tailscale, el tráfico pasa cifrado por tu propia cuenta en su red, sin ningún servicio de CloudCC de por medio.
      </p>
      <h3>¿Puedo usarlo con más de una cuenta de Claude?</h3>
      <p>Sí. Cada carpeta <code>~/.claude*</code> es un perfil, cada sesión nueva se ejecuta con el perfil que elijas y la página de uso muestra los límites de cada plan.</p>
      <h3>¿Necesito la app de escritorio?</h3>
      <p>No. <code>npx cloudcc</code> te da el mismo CloudCC en el navegador. La app añade una ventana, un icono en la bandeja y notificaciones nativas, y se instala sin Node.js.</p>
      <h3>¿Dónde informo de errores?</h3>
      <p>Abre una issue en <a href={`${GITHUB}/issues`}>GitHub</a>.</p>
    </>
  ),
};

export default docs;
