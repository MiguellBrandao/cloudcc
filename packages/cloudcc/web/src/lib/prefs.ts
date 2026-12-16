export type DefaultView = 'chat' | 'shell';
export function getDefaultView(): DefaultView {
  return localStorage.getItem('cloudcc.defaultView') === 'shell' ? 'shell' : 'chat';
}
export function setDefaultView(v: DefaultView) { localStorage.setItem('cloudcc.defaultView', v); }

export function getLastModel(): { model?: string; effort?: string; mode?: string } {
  try { return JSON.parse(localStorage.getItem('cloudcc.chatPrefs') || '{}'); } catch { return {}; }
}
export function setLastModel(p: { model?: string; effort?: string; mode?: string }) {
  localStorage.setItem('cloudcc.chatPrefs', JSON.stringify({ ...getLastModel(), ...p }));
}
