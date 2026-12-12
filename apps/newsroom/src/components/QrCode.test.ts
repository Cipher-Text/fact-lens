import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { QrCode } from './QrCode';

const url = 'otpauth://totp/Fact%20Lens%3Aa%40b.org?secret=MFXK4JZQKA6UNIKXWMCTWRQHLE7KPBMH&issuer=Fact+Lens&algorithm=SHA1&digits=6&period=30';
const draw = (value: string) => renderToStaticMarkup(createElement(QrCode, { value, label: 'QR code for the authenticator app' }));

describe('the QR code', () => {
  it('is an SVG image with a label, dark modules on a light ground, and no text of the value in it', () => {
    const svg = draw(url);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="QR code for the authenticator app"');
    expect((svg.match(/<rect /g) ?? []).length).toBeGreaterThan(200);
    expect(svg).not.toContain('MFXK4JZQ');
    expect(svg).not.toContain('<script');
  });

  it('is square, the same for the same value, and different for another value', () => {
    const svg = draw(url);
    const box = /viewBox="0 0 (\d+) (\d+)"/.exec(svg)!;
    expect(box[1]).toBe(box[2]);
    expect(draw(url)).toBe(svg);
    expect(draw(url.replace('MFXK', 'ZZZZ'))).not.toBe(svg);
  });
});
