import { parseFieldSpec, parseFieldSpecs } from '../src/parsers/fields';

describe('field parser', () => {
  it('parses scalar fields', () => {
    expect(parseFieldSpec('email:string')).toEqual({
      success: true,
      data: {
        message: 'Field parsed.',
        data: { name: 'email', type: 'string' },
      },
    });
  });

  it('parses relation fields', () => {
    const parsed = parseFieldSpec('owner:relation=user');
    expect(parsed.success).toBe(true);
    expect(parsed.data.data).toEqual({
      name: 'owner',
      type: 'relation',
      relation: 'user',
    });
  });

  it('rejects unknown types and empty lists', () => {
    expect(parseFieldSpec('email:money').success).toBe(false);
    expect(parseFieldSpec('owner:relation').success).toBe(false);
    expect(parseFieldSpecs([]).success).toBe(false);
  });

  it('parses a list of fields', () => {
    const parsed = parseFieldSpecs(['email:string', 'age:number']);
    expect(parsed.success).toBe(true);
    expect(parsed.data.data).toHaveLength(2);
  });
});
