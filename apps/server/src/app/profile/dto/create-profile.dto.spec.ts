import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateProfileDto } from './create-profile.dto';

const file = { key: 'V1StGXR8_Z5jdHi6B-myT.pdf', mimeType: 'application/pdf' };

const valid = {
  role: 'Product designer',
  'experience-level': 'experienced',
  goals: 'Plan my week.',
  'reference-file': file,
};

async function errorsFor(answers: object) {
  const dto = plainToInstance(CreateProfileDto, { answers });

  const errors = await validate(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  return { dto, properties: errors.map((error) => error.property) };
}

describe('CreateProfileDto', () => {
  it('accepts a complete set of answers', async () => {
    expect((await errorsFor(valid)).properties).toEqual([]);
  });

  it('accepts answers without the optional questions', async () => {
    const { role, 'experience-level': level } = valid;

    expect(
      (await errorsFor({ role, 'experience-level': level })).properties,
    ).toEqual([]);
  });

  it('trims text answers', async () => {
    const { dto, properties } = await errorsFor({
      ...valid,
      role: '  Product designer  ',
    });

    expect(properties).toEqual([]);
    expect(dto.answers.role).toBe('Product designer');
  });

  it.each([
    ['no role', { role: undefined }],
    ['a blank role', { role: '   ' }],
    ['an 81-character role', { role: 'x'.repeat(81) }],
    ['an unknown option', { 'experience-level': 'wizard' }],
    ['a 1001-character goal', { goals: 'x'.repeat(1001) }],
    ['an unknown question', { colour: 'blue' }],
    [
      'a key that is not an upload key',
      { 'reference-file': { ...file, key: '../x.pdf' } },
    ],
    [
      'a file type outside the allowlist',
      {
        'reference-file': {
          key: 'V1StGXR8_Z5jdHi6B-myT.gif',
          mimeType: 'image/gif',
        },
      },
    ],
    ['a file given as text', { 'reference-file': 'brief.pdf' }],
    ['extra file fields', { 'reference-file': { ...file, path: 'users/x' } }],
  ])('rejects %s', async (_, override) => {
    expect((await errorsFor({ ...valid, ...override })).properties).toEqual([
      'answers',
    ]);
  });
});
