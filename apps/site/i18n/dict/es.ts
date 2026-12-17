import type { Dict } from './en';

const dict: Dict = {
  meta: {
    title: 'CloudCC · tu propia nube para Claude Code',
    description:
      'Interfaz web de código abierto para Claude Code que se ejecuta en tu ordenador. Abre tus proyectos, chats, sesiones en vivo, terminal, archivos y Git desde el móvil, el portátil o tu propio dominio. Un solo comando: npx cloudcc.',
    keywords: ['Claude Code', 'Claude Code web', 'Claude Code en el móvil', 'Claude Code remoto', 'autoalojado', 'agente de programación con IA', 'terminal', 'cloudcc'],
  },
  nav: {
    features: 'Funciones',
    how: 'Cómo funciona',
    remote: 'Acceso remoto',
    docs: 'Documentación',
    star: 'Danos una estrella en GitHub',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
    main: 'Principal',
    mobile: 'Móvil',
    language: 'Idioma',
  },
  install: {
    label: 'Método de instalación',
    npxHint: 'Requiere Node.js 22 o posterior. Abre tu navegador cuando está listo.',
    curlHint: 'Comprueba que tienes Node.js y después instala e inicia CloudCC.',
    psHint: 'PowerShell. No necesitas permisos de administrador.',
    copy: 'Copiar',
    copied: 'Copiado',
    copyCommand: 'Copiar comando',
  },
  hero: {
    badge: 'Código abierto · para Claude Code · macOS, Windows y Linux',
    title1: 'Tu propia nube',
    title2: 'para Claude Code.',
    lead: 'Se ejecuta en tu ordenador. Abre tus proyectos, chats y sesiones en vivo desde el móvil, el portátil o tu propio dominio.',
    docs: 'Leer la documentación',
  },
  mock: {
    projects: 'Proyectos',
    running: 'En curso',
    task: 'Cupones en el checkout',
    user: 'Añade códigos de cupón al checkout. De momento, solo descuentos en porcentaje.',
    claude: 'Aplicaré el descuento a cada artículo y ejecutaré los tests.',
    passed: '8 superados',
    composer: 'Pregunta a Claude… / para comandos, @ para archivos',
  },
  features: {
    eyebrow: 'Funciones',
    title: 'Todo lo que hace Claude Code. Ahora en el navegador.',
    chat: ['Chat completo', 'Modelos, nivel de razonamiento, modos Auto, Plan, Accept edits y Manual. Adjuntos, comandos con barra, uso de tokens.'],
    shell: ['Terminal de verdad', 'La CLI de Claude en una terminal real, con pestañas y una fila de teclas para el teclado del móvil.'],
    projects: ['Proyectos y chats', 'Lee todas tus carpetas .claude y separa automáticamente los proyectos de los chats sueltos.'],
    files: ['Gestor de archivos', 'Explora, edita, sube y descarga archivos en cualquier proyecto.'],
    git: ['Control de versiones', 'Diffs, commits, ramas, push y pull con tu cuenta de GitHub o GitLab.'],
    phone: ['Pensado para el móvil', 'Se instala como una app, así que aprobar un comando desde el sofá es un solo toque.'],
  },
  how: {
    eyebrow: 'Cómo funciona',
    title: 'Un comando. Y te olvidas de que está ahí.',
    run: {
      title: '1. Ejecútalo',
      body: 'Encuentra tus carpetas de Claude y abre solo la página de configuración en tu navegador.',
      found: '2 perfiles · 34 proyectos',
      listening: 'Funcionando en localhost:4317',
      opening: 'Abriendo tu navegador…',
    },
    setup: {
      title: '2. Configúralo en el navegador',
      body: 'Un asistente breve: cuenta, perfiles de Claude, Git y acceso remoto.',
      account: 'Cuenta y contraseña',
      github: 'GitHub conectado',
      twoFactor: 'Doble factor (opcional)',
    },
    always: {
      title: '3. Siempre activo',
      body: 'Se registra como servicio nativo en segundo plano en macOS, Windows o Linux.',
      login: 'Arranca al iniciar sesión',
    },
  },
  remote: {
    eyebrow: 'Acceso remoto',
    title: 'Sin puertos abiertos. Con tu propio dominio.',
    lead: 'Elige cómo llegas a tu ordenador. CloudCC se encarga del túnel, el certificado y el inicio de sesión.',
    lan: ['Red local', 'Misma Wi-Fi, escanea un código QR'],
    tailscale: ['Tailscale', 'Red privada para tus dispositivos, sin necesidad de dominio'],
    domain: ['Dominio propio', 'Cloudflare Tunnel con tu dominio, HTTPS automático'],
    proxy: ['Avanzado: usa tu propio proxy', 'Caddy, nginx, un VPS… apúntalo al puerto local'],
    free: 'gratis',
    recommended: 'recomendado',
    manual: 'manual',
  },
  cta: {
    title: 'Listo en 30 segundos.',
    docs: 'Leer la documentación',
  },
  footer: {
    legal: '© 2026 CloudCC · Licencia MIT · Proyecto de la comunidad, sin afiliación con Anthropic.',
    docs: 'Documentación',
    changelog: 'Novedades',
  },
};

export default dict;
