// Code blocks are the same in every language.
export const CaddyBlock = () => (
  <pre><code>{`claude.example.com {
  reverse_proxy localhost:4317
}`}</code></pre>
);
export const GlobalInstallBlock = () => (
  <pre><code>{`npm i -g cloudcc
cloudcc start`}</code></pre>
);
export const ServiceBlock = () => (
  <pre><code>{`cloudcc service install
cloudcc service status
cloudcc service uninstall`}</code></pre>
);
export const NpxBlock = () => <pre><code>npx cloudcc</code></pre>;
export const CurlBlock = () => <pre><code>curl -fsSL https://cloudcc.dev/install | sh</code></pre>;
export const PsBlock = () => <pre><code>irm https://cloudcc.dev/install.ps1 | iex</code></pre>;
export const MAC_AGENT = '~/Library/LaunchAgents/dev.cloudcc.plist';
export const LINUX_UNIT = '~/.config/systemd/user/cloudcc.service';
