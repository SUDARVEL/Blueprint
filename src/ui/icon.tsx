import type { SVGProps } from 'react';

type Props = Omit<SVGProps<SVGSVGElement>, 'fill'> & { size?: number; fill?: string };
/** Draws an icon taken from Figma. It follows the text colour, or the colour it is given. */
export const figmaIcon = (viewBox: string, body: string) => function Icon({ size = 24, color, style, fill: _fill, ...rest }: Props) {
  return <svg width={size} height={size} viewBox={viewBox} fill="none" aria-hidden="true" style={{ flex: 'none', ...style, ...(color ? { color } : {}) }} {...rest} dangerouslySetInnerHTML={{ __html: body }} />;
};
