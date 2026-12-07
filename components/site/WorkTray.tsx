import Tray, { type TrayItem } from './Tray';
import { clipFor, domainOf, type Project } from '@/lib/projects';

/** Dark type on a light spine, light type on a dark one (relative luminance). */
function inkOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const l = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return l > 0.2 ? '#0a0a0a' : '#ffffff';
}

/**
 * The pictured projects as a tray of coloured spines (see Tray). Resolves
 * files on the server, so the client part only gets plain data.
 */
export default function WorkTray({ projects }: { projects: Project[] }) {
  const items: TrayItem[] = projects.map((p) => {
    const pigment = p.pigment ?? p.ground?.[0] ?? p.phones?.colors[0] ?? '#5f5f5f';
    return {
      name: p.name,
      desc: p.desc,
      client: p.client,
      kind: p.kind,
      href: p.study ?? p.href,
      external: !p.study,
      link: p.study ? 'How we made it' : `Visit ${domainOf(p.href)}`,
      shot: p.shot,
      clip: clipFor(p.shot),
      phones: p.phones,
      scene: p.scene,
      pigment,
      ink: p.ink ?? inkOn(pigment),
      texture: p.texture,
      glow: p.glow,
      mark: p.mark,
      markAt: p.markAt,
      markClosed: p.markClosed,
    };
  });
  return <Tray items={items} />;
}
