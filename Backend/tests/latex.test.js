// Unit tests for LaTeX escaping. Unescaped specials (&, %, _, $, #) break the
// Tectonic compile, so this guards the resume pipeline against bad AI output.
const { cleanLatexString } = require('../src/services/ai.service');

describe('cleanLatexString', () => {
    it('escapes LaTeX special characters', () => {
        expect(cleanLatexString('R&D')).toBe('R\\&D');
        expect(cleanLatexString('99% uptime')).toBe('99\\% uptime');
        expect(cleanLatexString('user_name')).toBe('user\\_name');
        expect(cleanLatexString('$100k')).toBe('\\$100k');
        expect(cleanLatexString('C# developer')).toBe('C\\# developer');
    });

    it('does not double-escape already-escaped characters', () => {
        expect(cleanLatexString('R\\&D')).toBe('R\\&D');
        expect(cleanLatexString('99\\% uptime')).toBe('99\\% uptime');
    });

    it('handles multiple specials in one string', () => {
        expect(cleanLatexString('Cut cost_per_unit by 30% at AT&T')).toBe(
            'Cut cost\\_per\\_unit by 30\\% at AT\\&T'
        );
    });

    it('passes through non-string values untouched', () => {
        expect(cleanLatexString(42)).toBe(42);
        expect(cleanLatexString(null)).toBe(null);
        expect(cleanLatexString(undefined)).toBe(undefined);
    });

    it('leaves ordinary text unchanged', () => {
        expect(cleanLatexString('Built a React dashboard')).toBe('Built a React dashboard');
    });
});
