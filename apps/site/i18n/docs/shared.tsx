// Code blocks are the same in every language.
export const CaddyBlock = () => (
  <pre><code>{`claude.example.com {
  reverse_proxy localhost:4317
}`}</code></pre>
);
export const GlobalInstallBlock = () => (
  <pre><code>{`npm install -g cloudcc
cloudcc`}</code></pre>
);
export const ServiceBlock = () => (
  <pre><code>{`cloudcc service install
cloudcc service status
cloudcc service stop
cloudcc service start
cloudcc service uninstall`}</code></pre>
);
export const FirstRunBlock = () => (
  <pre><code>{` >_  CloudCC

  ✓ Data folder      ~/.cloudcc
  ✓ Claude profiles  ~/.claude, ~/.claude-work
  ✓ Running on       http://localhost:4317

  → Finish the setup here (one-time link):
    http://localhost:4317/setup?token=…`}</code></pre>
);
export const SshTunnelBlock = () => <pre><code>ssh -L 4317:localhost:4317 your-machine</code></pre>;
export const NpxBlock = () => <pre><code>npx cloudcc</code></pre>;
export const CurlBlock = () => <pre><code>curl -fsSL https://cloudcc.dev/install | sh</code></pre>;
export const PsBlock = () => <pre><code>irm https://cloudcc.dev/install.ps1 | iex</code></pre>;
export const CloudflaredBlock = () => (
  <pre><code>{`brew install cloudflared                  # macOS
winget install Cloudflare.cloudflared     # Windows`}</code></pre>
);
export const SecondProfileBlock = () => <pre><code>CLAUDE_CONFIG_DIR=~/.claude-work claude</code></pre>;
export const MacQuarantineBlock = () => <pre><code>xattr -dr com.apple.quarantine /Applications/CloudCC.app</code></pre>;
export const LinuxRunBlock = () => (
  <pre><code>{`chmod +x CloudCC-linux-x86_64.AppImage && ./CloudCC-linux-x86_64.AppImage
# or
sudo apt install ./CloudCC-linux-amd64.deb`}</code></pre>
);
export const MAC_AGENT = '~/Library/LaunchAgents/dev.cloudcc.plist';
export const LINUX_UNIT = '~/.config/systemd/user/cloudcc.service';
export const CLOUDFLARED_LINUX = 'https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/';
export const CLAUDE_CODE_DOCS = 'https://docs.claude.com/en/docs/claude-code';
export const TAILSCALE_DOWNLOAD = 'https://tailscale.com/download';
